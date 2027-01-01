"""Milestone release behaviour using disposable repositories."""
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path
from types import SimpleNamespace

import pytest
from hermes_cli import kanban_db as kb
from hermes_cli import kanban_db_connect as kbc
from hermes_cli import projects_db

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'dashboard'))
import pilotage_release as release


@pytest.fixture(autouse=True)
def git_identity(monkeypatch, tmp_path):
    monkeypatch.setenv('GIT_CONFIG_GLOBAL', str(tmp_path / 'gitconfig'))
    monkeypatch.setenv('GIT_CONFIG_NOSYSTEM', '1')
    for who in ('AUTHOR', 'COMMITTER'):
        monkeypatch.setenv(f'GIT_{who}_NAME', 'Alex')
        monkeypatch.setenv(f'GIT_{who}_EMAIL', 'alex@example.com')


def run(cwd, *args):
    return subprocess.run(['git', *args], cwd=cwd, encoding='utf-8', capture_output=True, check=True).stdout.strip()


def python(code):
    return f'"{sys.executable}" -c "{code}"'


class Project:
    """A clone with a bare origin and its own release state."""

    def __init__(self, tmp_path, test='exit 0', host='example.com'):
        self.origin, self.repo, self.state = tmp_path / host / 'origin.git', tmp_path / 'repo', tmp_path / 'state'
        self.origin.parent.mkdir(exist_ok=True)
        run(tmp_path, 'init', '--bare', '--initial-branch=main', str(self.origin))
        run(tmp_path, 'init', '--initial-branch=main', str(self.repo))
        run(self.repo, 'remote', 'add', 'origin', str(self.origin))
        (self.repo / 'pilotage.json').write_text(json.dumps({'release': {'test': test}}))

    def commit(self, version=None, name=None, branch='main'):
        if version:
            (self.repo / 'VERSION').write_text(version)
        if name:
            (self.repo / name).write_text(name)
        run(self.repo, 'add', '-A')
        run(self.repo, 'commit', '--allow-empty', '-m', version or name or 'change')
        run(self.repo, 'push', 'origin', f'HEAD:refs/heads/{branch}')
        return run(self.repo, 'rev-parse', 'HEAD')

    def testers(self):
        if not self.ref('refs/heads/main'):
            self.commit()
        release.set_stage(self.state, 'example', 'testers', str(self.repo))

    def draft(self, sha, **kwargs):
        return release.draft(self.state, 'example', 'Changes for testers', commit=sha, **kwargs)

    def publish(self, sha=None):
        if sha:
            self.draft(sha)
        with release.project_lock(self.state, 'example'):
            return release.publish(self.state, 'example')

    def released(self, sha):
        result = self.publish(sha)
        assert result['pending'] is None, result['pending']
        return result

    def read(self):
        return release.read(self.state, 'example')

    def ref(self, name):
        result = subprocess.run(['git', 'rev-parse', '--verify', name], cwd=self.origin, encoding='utf-8', capture_output=True, check=False)
        return result.stdout.strip() if result.returncode == 0 else None

    def stable(self):
        return self.ref('refs/heads/stable')

    def tag(self, version):
        return self.ref(f'refs/tags/v{version}^{{}}')

    def tree(self, ref):
        return run(self.origin, 'rev-parse', f'{ref}^{{tree}}')

    def files(self, ref):
        return set(run(self.origin, 'ls-tree', '--name-only', ref).split())

    def forward(self, old, new):
        run(self.origin, 'merge-base', '--is-ancestor', old, new)


@pytest.fixture
def project(tmp_path):
    return Project(tmp_path)


def refused(call, key):
    with pytest.raises(release.ReleaseError) as caught:
        call()
    assert caught.value.key == key, caught.value
    return caught.value


@pytest.mark.parametrize(('remote', 'base'), [
    ('git@github.com:Example/drive.git', 'https://github.com/Example/drive/commit/'),
    ('https://github.com/Other/project', 'https://github.com/Other/project/commit/'),
    ('ssh://git@gitlab.com/group/sub/project.git', 'https://gitlab.com/group/sub/project/-/commit/'),
    ('/local/repo.git', None), ('https://example.com/group/project.git', None),
    ('javascript://github.com/group/project', None), ('https://user:token@github.com/group/project', None),
    ('https://github.com/../project', None), ('', None),
])
def test_commit_links_use_known_remote_and_exact_commits(monkeypatch, remote, base):
    monkeypatch.setattr(release, 'git', lambda *args, **kwargs: remote)
    main, stable = 'a' * 40, 'b' * 40
    assert release.commit_links(None, main, stable) == ((base + main, base + stable) if base else (None, None))
    assert release.commit_links(None, 'bad', None) == (None, None)


def test_back_to_selected_older_version(project):
    project.testers()
    commits = []
    for number in range(1, 6):
        sha = project.commit(f'0.{number}.0')
        project.released(sha)
        commits.append(sha)
    old_stable = project.stable()
    result = release.back(project.state, 'example', '0.2.0')
    assert project.tree(project.stable()) == project.tree(commits[1])
    project.forward(old_stable, project.stable())
    assert [entry['version'] for entry in result['history']] == ['0.1.0', '0.2.0']
    unchanged = project.stable()
    release.back(project.state, 'example', '0.5.0')
    assert project.stable() == unchanged


def test_publish_tags_moves_stable_and_records_history(project):
    project.testers()
    sha = project.commit('0.1.0')
    result = project.released(sha)
    assert project.stable() == project.tag('0.1.0') == result['stable_commit'] == sha
    assert [(h['version'], h['sha'], h['changelog']) for h in result['history']] == [('0.1.0', sha, 'Changes for testers')]
    assert result['last'] == {'kind': 'published'}


def test_named_deliverables_publish_and_rollback_independently(project):
    (project.repo / 'pilotage.json').write_text(json.dumps({'release': {'deliverables': {
        'web': {'test': 'exit 0'}, 'desktop': {'test': 'exit 0'}}}}))
    first = project.commit('1.0.0')
    for name in ('web', 'desktop'):
        release.set_stage(project.state, 'example', 'testers', str(project.repo), deliverable=name)
        release.draft(project.state, 'example', 'First', commit=first, deliverable=name)
        with release.project_lock(project.state, 'example', deliverable=name):
            assert release.publish(project.state, 'example', deliverable=name)['pending'] is None
    second = project.commit('2.0.0')
    release.draft(project.state, 'example', 'Second', commit=second, deliverable='web')
    with release.project_lock(project.state, 'example', deliverable='web'):
        assert release.publish(project.state, 'example', deliverable='web')['pending'] is None
    desktop_before = release.read(project.state, 'example', deliverable='desktop')
    release.back(project.state, 'example', '1.0.0', deliverable='web')
    assert release.read(project.state, 'example', deliverable='desktop') == desktop_before
    assert project.ref('refs/heads/pilotage/desktop/stable') == first
    assert project.tree('refs/heads/pilotage/web/stable') == project.tree(first)
    assert project.ref('refs/tags/pilotage/desktop/v1.0.0^{}') == first
    assert project.ref('refs/tags/pilotage/web/v1.0.0^{}') == first
    assert project.stable() is None and project.tag('1.0.0') is None


def test_named_back_refuses_deleted_remote_stable(project):
    (project.repo / 'pilotage.json').write_text(json.dumps({'release': {'deliverables': {'web': {'test': 'exit 0'}}}}))
    first = project.commit('1.0.0')
    release.set_stage(project.state, 'example', 'testers', str(project.repo), deliverable='web')
    for sha in (first, project.commit('2.0.0')):
        release.draft(project.state, 'example', 'Notes', commit=sha, deliverable='web')
        with release.project_lock(project.state, 'example', 'web'):
            assert release.publish(project.state, 'example', 'web')['pending'] is None
    release.fetch(project.repo, deliverable='web')
    run(project.origin, 'update-ref', '-d', 'refs/heads/pilotage/web/stable')
    refused(lambda: release.back(project.state, 'example', '1.0.0', deliverable='web'), 'outside')
    assert project.ref('refs/heads/pilotage/web/stable') is None
    assert len(release.read(project.state, 'example', 'web')['history']) == 2


def test_named_back_refuses_stable_deleted_after_fetch(project, monkeypatch):
    (project.repo / 'pilotage.json').write_text(json.dumps({'release': {'deliverables': {'web': {'test': 'exit 0'}}}}))
    first = project.commit('1.0.0')
    release.set_stage(project.state, 'example', 'testers', str(project.repo), deliverable='web')
    for sha in (first, project.commit('2.0.0')):
        release.draft(project.state, 'example', 'Notes', commit=sha, deliverable='web')
        with release.project_lock(project.state, 'example', 'web'):
            assert release.publish(project.state, 'example', 'web')['pending'] is None
    clone = release._clone
    def delete_after_fetch(folder, directory):
        result = clone(folder, directory)
        run(project.origin, 'update-ref', '-d', 'refs/heads/pilotage/web/stable')
        return result
    monkeypatch.setattr(release, '_clone', delete_after_fetch)
    refused(lambda: release.back(project.state, 'example', '1.0.0', deliverable='web'), 'stable')
    assert project.ref('refs/heads/pilotage/web/stable') is None
    assert len(release.read(project.state, 'example', 'web')['history']) == 2


def test_named_targets_skip_tags_from_before_deliverable_existed(project):
    first = project.commit('1.0.0')
    run(project.repo, 'tag', 'pilotage/web/v1.0.0', first)
    run(project.repo, 'push', 'origin', 'refs/tags/pilotage/web/v1.0.0')
    (project.repo / 'pilotage.json').write_text(json.dumps({'release': {'deliverables': {'web': {'test': 'exit 0'}}}}))
    second = project.commit('2.0.0')
    release.set_stage(project.state, 'example', 'testers', str(project.repo), deliverable='web')
    state = release.draft(project.state, 'example', 'Notes', commit=second, deliverable='web')
    _, _, stable = release.fetch(project.repo, deliverable='web')
    assert release.targets(project.repo, state, stable, 'web') == []


def test_named_publish_refuses_deleted_stable_after_draft(project):
    (project.repo / 'pilotage.json').write_text(json.dumps({'release': {'deliverables': {'web': {'test': 'exit 0'}}}}))
    first = project.commit('1.0.0')
    release.set_stage(project.state, 'example', 'testers', str(project.repo), deliverable='web')
    release.draft(project.state, 'example', 'Notes', commit=first, deliverable='web')
    with release.project_lock(project.state, 'example', 'web'):
        assert release.publish(project.state, 'example', 'web')['pending'] is None
    second = project.commit('2.0.0')
    release.draft(project.state, 'example', 'Notes', commit=second, deliverable='web')
    run(project.origin, 'update-ref', '-d', 'refs/heads/pilotage/web/stable')
    with release.project_lock(project.state, 'example', 'web'):
        pending = release.publish(project.state, 'example', 'web')['pending']
    assert pending['error'] == 'outside'
    assert project.ref('refs/heads/pilotage/web/stable') is None
    assert project.ref('refs/tags/pilotage/web/v2.0.0') is None
    refused(lambda: release.draft(project.state, 'example', 'Notes', commit=second, deliverable='web'), 'outside')


def test_failing_tests_leave_stable_and_tags_then_retry_succeeds(tmp_path):
    marker = tmp_path / 'broken'
    project = Project(tmp_path, python(f'import os,sys; print(1234); sys.exit(os.path.exists({str(marker)!r}))'))
    project.testers()
    first = project.commit('0.1.0')
    project.released(first)
    marker.touch()
    failed = project.publish(project.commit('0.2.0'))['pending']
    assert (failed['status'], failed['error'], failed['steps']) == ('failed', 'tests', {'tests': 'failed'})
    assert '1234' in failed['detail']
    assert project.stable() == first and project.tag('0.2.0') is None
    marker.unlink()
    done = project.publish()
    assert done['pending'] is None
    assert project.stable() == project.tag('0.2.0') == done['history'][-1]['sha']


@pytest.mark.skipif(os.name == 'nt', reason='the fake gh is a shell script')
def test_failing_gh_leaves_stable_then_retry_succeeds(tmp_path, monkeypatch):
    project = Project(tmp_path, host='github.com')
    log, broken, binaries = tmp_path / 'gh.log', tmp_path / 'gh-broken', tmp_path / 'bin'
    binaries.mkdir()
    (binaries / 'gh').write_text(f'#!/bin/sh\n[ -e "{broken}" ] && exit 1\n[ "$2" = view ] && exit 1\necho "$@" >> "{log}"\n')
    (binaries / 'gh').chmod(0o755)
    monkeypatch.setenv('PATH', f'{binaries}{os.pathsep}{os.environ["PATH"]}')
    broken.touch()
    project.testers()
    sha = project.commit('0.1.0')
    failed = project.publish(sha)['pending']
    assert (failed['error'], failed['steps']) == ('release', {'tests': 'done', 'release': 'failed'})
    assert project.stable() is None
    broken.unlink()
    assert project.publish()['pending'] is None  # the tag is already on origin and missing locally
    assert project.stable() == sha
    assert log.read_text().startswith('release create v0.1.0 --verify-tag')


@pytest.mark.skipif(os.name == 'nt', reason='the fake gh and the git hook are shell scripts')
@pytest.mark.parametrize(('generate', 'existing', 'edited'), [
    (True, 'Changes for testers\r\n\r\nGenerated', False),
    (True, 'Older notes', True),
    (False, 'Changes for testers', True),
])
def test_generated_release_notes_are_opt_in_and_kept_on_retry(tmp_path, monkeypatch, generate, existing, edited):
    project = Project(tmp_path, host='github.com')
    (project.repo / 'pilotage.json').write_text(json.dumps({'release': {'test': 'exit 0', 'generate_notes': generate}}))
    log, body, binaries, broken = tmp_path / 'gh.log', tmp_path / 'body', tmp_path / 'bin', tmp_path / 'broken'
    binaries.mkdir()
    (binaries / 'gh').write_text(f'#!/bin/sh\n[ "$2" = view ] && exec cat "{body}"\necho "$@" >> "{log}"\n')
    (binaries / 'gh').chmod(0o755)
    hook = project.origin / 'hooks' / 'update'
    hook.write_text(f'#!/bin/sh\n[ "$1" != refs/heads/stable ] || [ ! -e "{broken}" ]\n')
    hook.chmod(0o755)
    monkeypatch.setenv('PATH', f'{binaries}{os.pathsep}{os.environ["PATH"]}')
    broken.touch()
    project.testers()
    assert project.publish(project.commit('0.1.0'))['pending']['error'] == 'stable'
    assert log.read_text().startswith('release create v0.1.0 --verify-tag')
    assert ('--generate-notes' in log.read_text()) is generate
    body.write_bytes(existing.encode())
    broken.unlink()
    assert project.publish()['pending'] is None
    assert ('release edit v0.1.0' in log.read_text()) is edited


def test_a_tag_on_another_commit_is_refused_and_unchanged(project):
    project.testers()
    first = project.commit('0.1.0')
    project.released(first)
    second = project.commit(name='feature')  # same VERSION, so the same tag
    assert refused(lambda: project.draft(second), 'tag_taken').params == {'version': '0.1.0'}
    assert project.tag('0.1.0') == project.stable() == first


def test_back_and_republish_are_fast_forwards_and_back_runs_once(project):
    project.testers()
    first = project.commit('0.1.0')
    project.released(first)
    second = project.commit('0.2.0')
    project.released(second)
    result = release.back(project.state, 'example', '0.1.0')
    reverted = project.stable()
    project.forward(second, reverted)
    assert project.tree(reverted) == project.tree(first)
    assert result['last'] == {'kind': 'back', 'from': '0.2.0', 'to': '0.1.0'}
    release.back(project.state, 'example', '0.1.0')  # a second click
    assert project.stable() == reverted and len(project.read()['history']) == 1
    third = project.commit('0.3.0')
    project.released(third)
    project.forward(reverted, project.stable())
    assert project.tree(project.stable()) == project.tree(third)


def test_a_commit_without_the_stable_version_is_refused(project):
    project.testers()
    old = project.commit(name='start')
    project.draft(old, version='0.1.0')  # accepted while nothing is stable
    release.update(project.state, 'example', lambda s: s['pending'].update(version='0.3.0'))
    current = project.commit('0.2.0')
    run(project.repo, 'push', 'origin', f'{current}:refs/heads/stable')
    error = refused(lambda: project.draft(old), 'not_contained')
    assert error.params == {'base': current[:7]} and current[:7] in str(error)
    failed = project.publish()['pending']
    assert (failed['error'], failed['error_args']) == ('not_contained', {'base': current[:7]})
    assert project.stable() == current and project.tag('0.3.0') is None
    local = run(project.repo, 'commit-tree', 'HEAD^{tree}', '-p', current, '-m', 'unpushed')
    refused(lambda: project.draft(local), 'not_pushed')


def urgent_fix(project, base, version):
    run(project.repo, 'checkout', '-B', 'urgent', base)
    sha = project.commit(version, name='fix', branch='urgent')
    run(project.repo, 'checkout', 'main')
    return sha


def merge_fix(project):
    run(project.repo, 'merge', '-X', 'ours', '--no-edit', 'urgent')
    (project.repo / 'VERSION').write_text('1.0.0')
    return project.commit()


def test_urgent_fix_ships_alone_and_main_waits_for_its_merge(project):
    project.testers()
    project.released(project.commit('0.1.0'))
    project.commit(name='feature')
    fix = urgent_fix(project, project.stable(), '0.1.1')
    project.released(fix)
    assert project.stable() == fix and 'feature' not in project.files(fix)
    head = project.commit('0.2.0')
    refused(lambda: project.draft(head), 'not_contained')
    merged = merge_fix(project)
    project.released(merged)
    assert {'feature', 'fix'} <= project.files(project.stable())


def test_urgent_fix_after_going_back_keeps_the_features_of_main(project):
    project.testers()
    first = project.commit('0.1.0')
    project.released(first)
    project.released(project.commit('0.2.0', name='feature'))
    release.back(project.state, 'example', '0.1.0')
    reverted = project.stable()
    fix = urgent_fix(project, first, '0.1.1')  # from the released commit, not origin/stable
    project.released(fix)
    project.forward(reverted, project.stable())
    assert project.tree(project.stable()) == project.tree(fix)
    project.released(merge_fix(project))
    assert {'feature', 'fix'} <= project.files(project.stable())


def test_stable_moved_outside_pilotage_is_contained_and_kept_in_history(project):
    outside = project.commit('0.1.0')
    run(project.repo, 'push', 'origin', 'main:refs/heads/stable')
    project.testers()
    project.released(project.commit('0.2.0'))
    assert next((h['version'], h['sha']) for h in project.read()['history']) == ('0.1.0', outside)
    release.back(project.state, 'example', '0.1.0')
    assert project.tree(project.stable()) == project.tree(outside)


def test_stage_switch_closes_and_restores_the_milestone(project):
    project.testers()
    first = project.commit('0.1.0')
    project.released(first)
    pending = project.draft(project.commit('0.2.0'))['pending']
    closed = release.set_stage(project.state, 'example', 'building', str(project.repo))
    assert closed['pending'] is None and closed['last'] is None
    release.set_stage(project.state, 'example', 'building', str(project.repo))  # repeated: nothing is lost
    refused(lambda: project.draft(pending['sha']), 'building')
    assert release.set_stage(project.state, 'example', 'testers', str(project.repo), restore=True)['pending'] == pending
    release.set_stage(project.state, 'example', 'building', str(project.repo))
    back_to_testers = release.set_stage(project.state, 'example', 'testers', str(project.repo))
    assert back_to_testers['pending'] is None and back_to_testers['closed'] is None
    assert back_to_testers['stable_commit'] == project.stable() == first
    assert len(back_to_testers['history']) == 1 and project.tag('0.1.0') == first and project.tag('0.2.0') is None


def test_stage_and_draft_are_refused_while_publishing(project):
    project.testers()
    sha = project.commit('0.1.0')
    with release.project_lock(project.state, 'example'):
        refused(lambda: release.set_stage(project.state, 'example', 'building', str(project.repo)), 'busy')
        refused(lambda: project.draft(sha), 'busy')
    assert project.read()['stage'] == 'testers'


def test_a_dead_publication_reads_as_interrupted(project):
    project.testers()
    project.draft(project.commit('0.1.0'))
    release.update(project.state, 'example', lambda s: s['pending'].update(status='publishing', steps={'tests': 'running'}))
    with release.project_lock(project.state, 'example'):
        assert project.read()['pending']['status'] == 'publishing'
    pending = project.read()['pending']
    assert (pending['status'], pending['error'], pending['steps']) == ('failed', 'interrupted', {'tests': 'failed'})


def test_a_stable_push_that_was_never_recorded_is_finished(project):
    project.testers()
    sha = project.commit('0.1.0')
    project.draft(sha)
    run(project.repo, 'push', 'origin', 'main:refs/heads/stable')
    result = project.publish()
    assert result['pending'] is None and result['stable_commit'] == sha and len(result['history']) == 1


def load_cli():
    spec = importlib.util.spec_from_file_location('pilotage_cli_test', ROOT / '__init__.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_real_hermes_draft_release_version(tmp_path):
    home = tmp_path / '.hermes'
    shutil.copytree(ROOT, home / 'plugins' / 'pilotage',
                    ignore=shutil.ignore_patterns('tests', '.git', '__pycache__', 'docs', '.pytest_cache', '.test-run*'))
    (home / 'config.yaml').write_text('plugins:\n  enabled: [pilotage]\n')
    project = Project(tmp_path)
    sha = project.commit()
    release.set_stage(home / 'plugin-data' / 'pilotage', 'example', 'testers', str(project.repo))
    changelog = tmp_path / 'changelog'
    changelog.write_text('Faster search', encoding='utf-8')
    env = {k: v for k, v in os.environ.items() if not k.startswith(('HERMES_', 'PILOTAGE_'))}
    env.update(HOME=str(tmp_path), HERMES_HOME=str(home))
    agent = Path(__import__('hermes_cli').__file__).resolve().parent.parent
    # Keep runtime installation out of the disposable CLI invocation.
    code = ('import sys, types; sys.path.insert(0, sys.argv.pop(1)); '
            'sys.modules["hermes_bootstrap"] = types.ModuleType("hermes_bootstrap"); '
            'import hermes_cli.boot_bootstrap as boot; boot.maybe_run_boot_bootstrap = lambda *a: None; '
            'from hermes_cli.main import main; main()')
    result = subprocess.run([sys.executable, '-c', code, str(agent), 'pilotage', 'draft', 'example',
                             '--changelog-file', str(changelog), '--try', 'Search', '--commit', sha,
                             '--release-version', '2.3.4'], env=env, cwd=tmp_path,
                            capture_output=True, check=False, text=True, timeout=120)
    assert result.returncode == 0, result.stdout + result.stderr
    assert 'Draft ready: 2.3.4' in result.stdout
    pending = release.read(home / 'plugin-data' / 'pilotage', 'example')['pending']
    assert (pending['version'], pending['sha'], pending['tries']) == ('2.3.4', sha, ['Search'])


def test_cli_stage_and_draft(tmp_path, monkeypatch):
    home = tmp_path / 'root' / 'profiles' / 'alex'
    state = home / 'plugin-data' / 'pilotage'
    project, cli = Project(tmp_path), load_cli()
    ctx = SimpleNamespace(services=SimpleNamespace(profile_home=home))
    assert cli.release_stage(ctx, {'slug': 'example'}) == 'building'
    project.commit()
    release.set_stage(state, 'example', 'testers', str(project.repo))
    assert cli.release_stage(ctx, {'slug': 'example'}) == 'testers'
    sha = project.commit('0.1.0')
    changelog = tmp_path / 'changelog'
    changelog.write_text('Faster search', encoding='utf-8')
    args = {'slug': 'example', 'changelog_file': str(changelog), 'try': ('Search',), 'commit': None, 'release_version': None}
    assert cli.release_draft(ctx, args).status == 1  # nothing waits and no commit was proposed
    assert cli.release_draft(ctx, dict(args, commit=sha)) == 'Draft ready: 0.1.0'
    pending = release.read(state, 'example')['pending']
    assert (pending['status'], pending['changelog'], pending['tries']) == ('ready', 'Faster search', ['Search'])
    release.set_stage(state, 'example', 'building', str(project.repo))
    closed = cli.release_draft(ctx, dict(args, commit=sha))
    assert closed.status == 1 and 'back in construction' in closed.text


# API

@pytest.fixture
def api(env, tmp_path):
    client, _ = env
    kb.create_board('work')
    runs = tmp_path / 'runs'
    project = Project(tmp_path, python(f"import time; open({str(runs)!r},'a').write('x'); time.sleep(1)"))
    project.commit('0.1.0')
    with projects_db.connect_closing() as conn:
        projects_db.create_project(conn, name='Example', slug='example', folders=[str(project.repo)])
    project.state = Path(os.environ['HERMES_HOME']) / 'plugin-data' / 'pilotage'
    project.runs = runs

    def post(action, body=None, status=200):
        response = client.post(f'/projects/example/release/{action}', json=body or {})
        assert response.status_code == status, response.text
        return response.json()

    def view():
        response = client.get('/projects/example/release')
        assert response.status_code == 200, response.text
        return response.json()

    return SimpleNamespace(client=client, project=project, post=post, view=view)


def cards():
    with kbc.connect_closing(board='work') as conn:
        return kb.list_tasks(conn, include_archived=True)


def wait_refreshed(api, deliverable=None):
    url = '/projects/example/release'
    for _ in range(100):
        view = api.client.get(url, params={'deliverable': deliverable} if deliverable else {}).json()
        if not view.get('refreshing'):
            return view
        time.sleep(0.1)
    raise AssertionError('refresh did not end')


def wait_published(api):
    for _ in range(300):
        view = api.view()
        if (not view['pending'] or view['pending']['status'] != 'publishing') and not view.get('refreshing'):
            return view
        time.sleep(0.1)
    raise AssertionError('publication did not end')


def test_api_unpublished_titles_follow_stable_and_deliverable(api):
    p = api.project
    (p.repo / 'pilotage.json').write_text(json.dumps({'release': {'test': 'exit 0', 'deliverables': {'web': {'test': 'exit 0', 'version_file': 'web/VERSION'}}}}))
    (p.repo / 'web').mkdir()
    (p.repo / 'web/VERSION').write_text('1.0')
    base = p.commit(name='baseline')
    run(p.origin, 'update-ref', 'refs/heads/stable', base)
    run(p.origin, 'update-ref', 'refs/heads/pilotage/web/stable', base)
    api.post('stage', {'stage': 'testers'})
    assert api.view()['unpublished'] == []
    assert api.client.post('/projects/example/release/stage?deliverable=web', json={'stage': 'testers'}).status_code == 200
    (p.repo / 'web/feature').write_text('feature')
    run(p.repo, 'add', '-A'); run(p.repo, 'commit', '-m', 'Add web feature')
    p.commit(name='other')
    (p.repo / 'web/wip').write_text('x')
    run(p.repo, 'add', '-A'); run(p.repo, 'commit', '-m', 'WIP: unfinished')
    run(p.repo, 'checkout', '-b', 'example/t_abcdef12-side', base)
    (p.repo / 'web/side').write_text('side')
    run(p.repo, 'add', '-A'); run(p.repo, 'commit', '-m', 'Side feature')
    run(p.repo, 'checkout', 'main'); run(p.repo, 'merge', '--no-ff', 'example/t_abcdef12-side', '-m', 'Merge side')
    run(p.repo, 'push', 'origin', 'main')
    assert api.view()['unpublished'] == ['Side feature', 'other', 'Add web feature']
    named = api.client.get('/projects/example/release?deliverable=web').json()
    assert named['unpublished'] == ['Side feature', 'Add web feature']
    assert named['unpublished_tickets'] == ['t_abcdef12', None]
    assert api.view()['unpublished_tickets'] == ['t_abcdef12', None, None]


def test_unpublished_ticket_refs_from_real_branches_only(api):
    p = api.project
    base = p.commit(name='baseline')
    run(p.origin, 'update-ref', 'refs/heads/stable', base)
    api.post('stage', {'stage': 'testers'})
    run(p.repo, 'checkout', '-b', 'example/t_abcdef12-feature')
    feature = p.commit(name='feature', branch='example/t_abcdef12-feature')
    run(p.repo, 'checkout', 'main')
    run(p.repo, 'merge', '--no-ff', 'example/t_abcdef12-feature', '-m', 'Merge feature')
    p.commit(name='title t_deadbeef')
    view = api.view()
    assert view['unpublished'] == ['title t_deadbeef', 'feature']
    assert view['unpublished_tickets'] == [None, 't_abcdef12']
    run(p.repo, 'branch', 'example/t_12345678-conflict', feature)
    assert api.view()['unpublished_tickets'] == [None, None]
    run(p.repo, 'branch', '-D', 'example/t_12345678-conflict', 'example/t_abcdef12-feature')
    run(p.origin, 'update-ref', '-d', 'refs/heads/example/t_abcdef12-feature')
    run(p.repo, 'update-ref', '-d', 'refs/remotes/origin/example/t_abcdef12-feature')
    assert api.view()['unpublished_tickets'] == [None, None]


def test_unpublished_tickets_from_deleted_merge_branches(api):
    p = api.project
    base = p.commit(name='baseline')
    run(p.origin, 'update-ref', 'refs/heads/stable', base)
    api.post('stage', {'stage': 'testers'})
    p.commit(name='existing main')
    run(p.repo, 'checkout', '-b', 'different-prefix/t_12345678-first', base)
    p.commit(name='first ticket', branch='different-prefix/t_12345678-first')
    run(p.repo, 'checkout', 'main')
    run(p.repo, 'merge', '--no-ff', 'different-prefix/t_12345678-first')
    run(p.repo, 'branch', '-D', 'different-prefix/t_12345678-first')
    run(p.repo, 'update-ref', '-d', 'refs/remotes/origin/different-prefix/t_12345678-first')
    run(p.repo, 'checkout', '-b', 'other/t_abcdef12-second')
    p.commit(name='second ticket', branch='other/t_abcdef12-second')
    run(p.repo, 'checkout', 'main')
    run(p.repo, 'merge', '--no-ff', 'origin/other/t_abcdef12-second')
    run(p.repo, 'branch', '-D', 'other/t_abcdef12-second')
    run(p.repo, 'update-ref', '-d', 'refs/remotes/origin/other/t_abcdef12-second')
    run(p.repo, 'push', 'origin', 'main')
    view = api.view()
    assert dict(zip(view['unpublished'], view['unpublished_tickets'])) == {
        'existing main': None, 'first ticket': 't_12345678', 'second ticket': 't_abcdef12'}


def test_unpublished_ticket_batched_branch_walk_matches_old_git_walk(project, monkeypatch):
    p = project
    base = p.commit(name='baseline')
    run(p.repo, 'checkout', '-b', 'example/t_11111111-first')
    p.commit(name='shared', branch='example/t_11111111-first')
    shared = run(p.repo, 'rev-parse', 'HEAD')
    run(p.repo, 'branch', 'example/t_22222222-other', shared)
    run(p.repo, 'checkout', '-b', 'side')
    p.commit(name='side commit', branch='side')
    run(p.repo, 'checkout', 'example/t_11111111-first')
    p.commit(name='identified', branch='example/t_11111111-first')
    run(p.repo, 'merge', '--no-ff', 'side', '-m', 'Merge side')
    run(p.repo, 'checkout', 'main')
    p.commit(name='mainline')
    run(p.repo, 'merge', '--no-ff', 'example/t_11111111-first', '-m', 'Merge feature')
    run(p.repo, 'branch', 'example/t_33333333-after-main')
    head = run(p.repo, 'rev-parse', 'HEAD')

    mainline = set(run(p.repo, 'rev-list', '--first-parent', head, '^' + base).splitlines())
    titles = run(p.repo, 'log', '--no-merges', '--format=%H%x00%s', f'{base}..{head}').splitlines()
    expected = {line.split('\0')[0]: set() for line in titles}
    for ref, ticket in [('example/t_11111111-first', 't_11111111'),
                        ('example/t_22222222-other', 't_22222222'),
                        ('example/t_33333333-after-main', 't_33333333')]:
        for sha in run(p.repo, 'rev-list', '--first-parent', ref, '^' + base).splitlines():
            if sha in mainline:
                break
            if sha in expected:
                expected[sha].add(ticket)
    calls, real_git = [], release.git
    def counted(folder, *args, **kwargs):
        calls.append(args)
        return real_git(folder, *args, **kwargs)
    monkeypatch.setattr(release, 'git', counted)
    actual = release.unpublished_tickets(p.repo, base, head, 'example')
    assert actual == [next(iter(expected[sha])) if len(expected[sha]) == 1 else None
                      for sha, _ in (line.split('\0') for line in titles)]
    assert dict(zip((line.split('\0')[1] for line in titles), actual)) == {
        'identified': 't_11111111', 'shared': None, 'mainline': None, 'side commit': None}
    assert sum(args[:3] == ('rev-list', '--parents', '--stdin') for args in calls) == 1
    assert not any(args[:2] == ('rev-list', '--first-parent') for args in calls)


def test_unpublished_ticket_live_branch_prefix_need_not_match_project(project):
    p = project
    base = p.commit(name='baseline')
    run(p.repo, 'checkout', '-b', 'different/t_12345678-feature')
    p.commit(name='feature', branch='different/t_12345678-feature')
    run(p.repo, 'checkout', 'main')
    run(p.repo, 'merge', '--no-ff', 'different/t_12345678-feature', '-m', 'Merge feature')
    head = run(p.repo, 'rev-parse', 'HEAD')
    assert release.unpublished_tickets(p.repo, base, head, 'example') == ['t_12345678']


def test_unpublished_ticket_merge_ambiguity_and_noncanonical_titles(project):
    p = project
    base = p.commit(name='baseline')
    run(p.repo, 'checkout', '-b', 'different/t_12345678-first')
    shared = p.commit(name='shared', branch='different/t_12345678-first')
    run(p.repo, 'checkout', 'main')
    run(p.repo, 'merge', '--no-ff', 'different/t_12345678-first')
    run(p.repo, 'branch', '-D', 'different/t_12345678-first')
    run(p.repo, 'update-ref', '-d', 'refs/remotes/origin/different/t_12345678-first')
    run(p.repo, 'checkout', '-b', 'another/t_abcdef12-conflict', base)
    run(p.repo, 'merge', '--no-ff', shared, '-m', "Merge branch 'another/t_abcdef12-conflict'")
    run(p.repo, 'checkout', 'main')
    run(p.repo, 'merge', '--no-ff', 'another/t_abcdef12-conflict')
    run(p.repo, 'branch', '-D', 'another/t_abcdef12-conflict')
    run(p.repo, 'checkout', '-b', 'other/t_87654321-fake')
    p.commit(name='untrusted', branch='other/t_87654321-fake')
    run(p.repo, 'checkout', 'main')
    run(p.repo, 'merge', '--no-ff', 'other/t_87654321-fake', '-m', 'Merge feature t_87654321')
    run(p.repo, 'branch', '-D', 'other/t_87654321-fake')
    run(p.repo, 'update-ref', '-d', 'refs/remotes/origin/other/t_87654321-fake')
    head = run(p.repo, 'rev-parse', 'HEAD')
    assert dict(zip(release.unpublished(p.repo, base, head), release.unpublished_tickets(p.repo, base, head, 'example'))) == {
        'shared': None, 'untrusted': None}


def test_api_building_is_the_default_and_runs_no_git(api, monkeypatch):
    monkeypatch.setattr(subprocess, 'run', lambda *a, **k: pytest.fail('no command in the building stage'))
    assert api.view() == {'stage': 'building'}
    api.post('prepare', status=409)
    assert api.client.get('/overview').json()['releases'] == {}


def test_release_read_returns_local_state_while_remote_is_slow(api, monkeypatch):
    from threading import Event, Thread

    api.post('stage', {'stage': 'testers'})
    wait_refreshed(api)
    sha = api.project.ref('refs/heads/main')
    module = sys.modules['pilotage_test_api']
    module._release_refresh.clear()
    backend = module.pilotage_release
    original = backend.fetch
    entered, unblock, done = Event(), Event(), Event()
    result = []

    def slow(folder, online=True, deliverable=None):
        if online:
            entered.set()
            unblock.wait(10)
        return original(folder, online=online, deliverable=deliverable)

    monkeypatch.setattr(backend, 'fetch', slow)
    def request():
        try:
            result.append(api.view())
        finally:
            done.set()

    worker = Thread(target=request, daemon=True)
    worker.start()
    try:
        assert done.wait(3), 'release read waited for the remote'
        assert entered.wait(1), 'remote refresh was not started'
        assert result[0]['main_sha'] == sha and result[0]['refreshing']
        assert not result[0]['remote_verified']
    finally:
        unblock.set()
        worker.join(10)
    assert wait_refreshed(api)['remote_verified']


def test_publish_response_does_not_wait_for_publication_or_start_refresh(api, monkeypatch):
    from threading import Event

    api.post('stage', {'stage': 'testers'})
    wait_refreshed(api)
    sha = api.project.ref('refs/heads/main')
    release.draft(api.project.state, 'example', 'Notes', commit=sha)
    module = sys.modules['pilotage_test_api']
    entered, unblock, finished = Event(), Event(), Event()
    calls = []

    def fake_publish(*args):
        entered.set()
        unblock.wait(10)
        finished.set()

    original = module.pilotage_release.fetch
    def fetch(folder, online=True, deliverable=None):
        if online:
            calls.append('network')
        return original(folder, online=online, deliverable=deliverable)

    monkeypatch.setattr(module.pilotage_release, 'publish', fake_publish)
    monkeypatch.setattr(module.pilotage_release, 'fetch', fetch)
    try:
        start = time.monotonic()
        result = api.post('publish', {'sha': sha, 'changelog': 'Notes'})
        assert time.monotonic() - start < 3
        assert entered.wait(1) and result['pending']['status'] == 'publishing'
        assert calls == []
    finally:
        unblock.set()
        assert finished.wait(10)


def test_refresh_discards_changed_state_and_does_not_start_a_second_worker(api, monkeypatch):
    from threading import Event

    api.post('stage', {'stage': 'testers'})
    wait_refreshed(api)
    module = sys.modules['pilotage_test_api']
    module._release_refresh.clear()
    original = module.pilotage_release.fetch
    entered, unblock, finished = Event(), Event(), Event()
    calls = []

    def fetch(folder, online=True, deliverable=None):
        if online:
            calls.append(1)
            if len(calls) == 1:
                entered.set()
                unblock.wait(10)
                finished.set()
        return original(folder, online=online, deliverable=deliverable)

    monkeypatch.setattr(module.pilotage_release, 'fetch', fetch)
    try:
        assert api.view()['refreshing'] and entered.wait(1)
        release.update(api.project.state, 'example', lambda state: state.update(language='en'))
        view = api.view()
        assert view['language'] == 'en' and view['refreshing'] and not view['remote_verified']
        assert len(calls) == 1
    finally:
        unblock.set()
        assert finished.wait(10)
    view = wait_refreshed(api)
    assert view['language'] == 'en' and view['remote_verified'] and len(calls) == 2


def test_api_deliverables_never_reach_the_network(api, monkeypatch):
    calls, real = [], subprocess.run
    api.project.commit('1.0.0')
    monkeypatch.setattr(subprocess, 'run', lambda args, **kwargs: calls.extend(args) or real(args, **kwargs))
    assert api.client.get('/projects/example/release/deliverables').json() == {'deliverables': []}
    assert 'git' in calls and not {'fetch', 'ls-remote', 'push', 'clone'} & set(calls)
    run(api.project.repo, 'remote', 'remove', 'origin')
    assert api.client.get('/projects/example/release/deliverables').json() == {'deliverables': []}


def test_api_named_deliverables_and_cli_draft(api, tmp_path):
    (api.project.repo / 'pilotage.json').write_text(json.dumps({'release': {'deliverables': {
        'web': {'test': 'exit 0'}, 'desktop': {'test': 'exit 0'}}}}))
    sha = api.project.commit('1.0.0')
    url = '/projects/example/release'
    assert api.client.get(url + '/deliverables').json() == {'deliverables': ['web', 'desktop']}
    assert api.client.post(url + '/stage', params={'deliverable': 'missing'}, json={'stage': 'testers'}).status_code == 422
    for name in ('web', 'desktop'):
        response = api.client.post(url + '/stage', params={'deliverable': name}, json={'stage': 'testers'})
        assert response.status_code == 200, response.text
    ctx = SimpleNamespace(services=SimpleNamespace(profile_home=Path(os.environ['HERMES_HOME'])))
    notes = tmp_path / 'notes'
    notes.write_text('First')
    args = {'slug': 'example', 'deliverable': 'web', 'changelog_file': str(notes), 'commit': sha}
    assert load_cli().release_draft(ctx, args) == 'Draft ready: 1.0.0'
    assert api.client.get(url, params={'deliverable': 'web'}).json()['pending']['version'] == '1.0.0'
    assert api.client.get(url, params={'deliverable': 'desktop'}).json()['pending'] is None
    assert api.client.get(url, params={'deliverable': '../web'}).status_code == 422


def test_api_named_publication_and_back_do_not_change_other_deliverable(api):
    (api.project.repo / 'pilotage.json').write_text(json.dumps({'release': {'deliverables': {
        'web': {'test': 'exit 0'}, 'desktop': {'test': 'exit 0'}}}}))
    first = api.project.commit('1.0.0')
    url = '/projects/example/release'
    def post(name, action, body):
        response = api.client.post(f'{url}/{action}', params={'deliverable': name}, json=body)
        assert response.status_code == 200, response.text
        return response.json()
    def publish(name, sha):
        release.draft(api.project.state, 'example', 'Notes', commit=sha, deliverable=name)
        post(name, 'publish', {'sha': sha, 'changelog': 'Notes'})
        for _ in range(100):
            state = api.client.get(url, params={'deliverable': name}).json()
            if state['pending'] is None:
                return state
            assert state['pending']['status'] != 'failed', state
            time.sleep(.1)
        pytest.fail('publication did not finish')
    for name in ('web', 'desktop'):
        post(name, 'stage', {'stage': 'testers'})
        publish(name, first)
    second = api.project.commit('2.0.0')
    publish('web', second)
    desktop = wait_refreshed(api, 'desktop')
    post('web', 'back', {'version': '1.0.0'})
    assert wait_refreshed(api, 'web')['stable'] == '1.0.0'
    assert api.client.get(url, params={'deliverable': 'desktop'}).json() == desktop
    assert api.project.ref('refs/heads/pilotage/desktop/stable') == first


def test_named_versions_use_independent_version_files(project):
    (project.repo / 'pilotage.json').write_text(json.dumps({'release': {'deliverables': {
        'web': {'test': 'exit 0', 'version_file': 'web/VERSION'},
        'desktop': {'test': 'exit 0', 'version_file': 'desktop/VERSION'}}}}))
    for name, version in (('web', '1.0.0'), ('desktop', '3.0.0')):
        (project.repo / name).mkdir()
        (project.repo / name / 'VERSION').write_text(version)
    sha = project.commit()
    for name, version in (('web', '1.0.0'), ('desktop', '3.0.0')):
        release.set_stage(project.state, 'example', 'testers', str(project.repo), deliverable=name)
        assert release.draft(project.state, 'example', 'First', commit=sha, deliverable=name)['pending']['version'] == version
        with release.project_lock(project.state, 'example', deliverable=name):
            assert release.publish(project.state, 'example', deliverable=name)['pending'] is None
        assert project.ref(f'refs/tags/pilotage/{name}/v{version}^{{}}') == sha


def test_api_prepare_invalid_named_version_file_returns_error(api):
    (api.project.repo / 'pilotage.json').write_text(json.dumps({'release': {'deliverables': {
        'web': {'test': 'exit 0', 'version_file': '../VERSION'}}}}))
    api.project.commit('1.0.0')
    url = '/projects/example/release'
    assert api.client.post(url + '/stage', params={'deliverable': 'web'}, json={'stage': 'testers'}).status_code == 200
    response = api.client.post(url + '/prepare', params={'deliverable': 'web'}, json={})
    assert response.status_code == 422
    assert 'version_file' in response.text
    assert not cards()


def test_api_commit_links(api, monkeypatch):
    api.post('stage', {'stage': 'testers'})
    sha = api.project.commit('0.2.0')
    api.project.released(sha)
    backend = sys.modules['pilotage_test_api'].pilotage_release
    original = backend.git
    def git(folder, *args, **kwargs):
        return 'git@github.com:Example/drive.git' if args == ('remote', 'get-url', 'origin') else original(folder, *args, **kwargs)
    monkeypatch.setattr(backend, 'git', git)
    view = api.view()
    assert view['main_url'] == f'https://github.com/Example/drive/commit/{sha}'
    assert wait_refreshed(api)['stable_url'] == view['main_url']


def test_api_prepare_draft_revise_cancel(api):
    view = api.post('stage', {'stage': 'testers'})
    assert view.pop('refreshing') in (True, False)
    assert view.pop('remote_verified') in (True, False)
    assert view == {'stage': 'testers', 'language': 'fr', 'error': None, 'branch': 'main', 'main': '0.1.0', 'main_sha': api.project.ref('refs/heads/main'), 'main_url': None, 'stable_url': None, 'stable': None, 'news': True,
                    'pending': None, 'unpublished': [], 'unpublished_tickets': [], 'previous': None, 'history': [], 'published': None, 'back': None, 'site': None, 'returning': None, 'back_error': None}
    assert api.client.get('/overview').json()['releases'] == {'example': {'ready': False}}
    pending = api.post('prepare')['pending']
    sha = api.project.commit(name='later')
    assert api.post('prepare')['pending'] == pending and pending['sha'] != sha
    card, = cards()
    assert (card.assignee, card.status, card.workspace_kind, card.title) == ('builder', 'ready', 'worktree', 'Rédiger le jalon de Example')
    assert card.project_id and len(card.body.split()) < 220
    assert pending['language'] == 'fr' and 'changelog écrit en français pour les testeurs' in card.body
    assert api.post('language', {'language': 'en'})['pending']['language'] == 'fr'
    api.post('language', {'language': 'es'}, status=422)
    assert 'hermes -p default pilotage draft example --changelog-file' in card.body
    assert pending['status'] == 'drafting' and pending['version'] == '0.1.0'
    assert [s['state'] for s in pending['steps']] == ['waiting'] * 3 and [s['key'] for s in pending['steps']] == list(release.STEPS)
    api.post('publish', {'sha': pending['sha'], 'changelog': 'x'}, status=409)
    release.draft(api.project.state, 'example', 'Faster search', ['Search'])
    assert api.client.get('/overview').json()['releases'] == {'example': {'ready': True}}
    api.post('revise', {'sha': pending['sha'], 'remark': ' '}, status=400)
    revised = api.post('revise', {'sha': pending['sha'], 'remark': 'Say it simply'})['pending']
    assert (revised['status'], revised['remark']) == ('drafting', 'Say it simply')
    second = next(c for c in cards() if c.id == revised['card']['task_id'])
    assert second.id != card.id and 'Say it simply' in second.body and 'Faster search' in second.body
    assert revised['language'] == 'en' and 'changelog écrit en anglais pour les testeurs' in second.body
    assert 'liste de choses à essayer en français' in second.body
    assert api.post('cancel')['pending'] is None
    assert next(c for c in cards() if c.id == second.id).status == 'archived'
    again = api.post('prepare')['pending']
    assert again['card']['task_id'] not in (card.id, second.id)


def test_api_language_survives_stage_changes(api):
    api.post('language', {'language': 'en'})
    assert api.post('stage', {'stage': 'testers'})['language'] == 'en'
    api.post('stage', {'stage': 'building'})
    assert api.post('stage', {'stage': 'testers'})['language'] == 'en'
    pending = api.post('prepare')['pending']
    assert pending['language'] == 'en'
    assert 'changelog écrit en anglais pour les testeurs' in cards()[0].body
    assert api.post('language', {'language': 'de'})['language'] == 'de'


def test_german_release_messages():
    assert release.message('card_title', 'de', name='Example') == 'Meilenstein für Example entwerfen'
    body = release.message('card_body', 'de', folder='/tmp/p', range='v1..v2',
                           log_language=release.message('language_de', 'de'), sha='abc', branch='main',
                           profile='default', slug='example')
    assert 'geschrieben auf Deutsch' in body and 'zum Ausprobieren auf Deutsch' in body


def test_api_publish_once_then_back(api):
    api.post('stage', {'stage': 'testers'})
    sha = api.project.commit(name='first')
    release.draft(api.project.state, 'example', 'Draft', commit=sha)
    api.post('publish', {'sha': 'other', 'changelog': 'Edited'}, status=409)
    body = {'sha': sha, 'changelog': 'Edited'}
    first = api.post('publish', body)
    assert first['pending']['status'] == 'publishing'
    assert api.post('publish', body)['pending']['status'] == 'publishing'
    api.post('stage', {'stage': 'building'}, status=409)
    api.post('cancel', status=409)
    view = wait_published(api)
    assert view['pending'] is None and api.project.runs.read_text() == 'x'
    assert (view['stable'], view['news'], view['published']['changelog']) == ('0.1.0', False, 'Edited')
    assert view['history'] == [{'version': '0.1.0', 'sha': sha, 'changelog': 'Edited', 'at': view['history'][0]['at']}]
    api.post('prepare', status=409)
    (api.project.repo / 'VERSION').write_text('0.2.0')
    second = api.project.commit(name='second')
    release.draft(api.project.state, 'example', 'Second', commit=second)
    api.post('publish', {'sha': second, 'changelog': 'Second'})
    assert wait_published(api)['previous'] == '0.1.0'
    api.post('back', {'version': '0.1.0'})
    view = wait_refreshed(api)
    assert (view['stable'], view['back'], view['published'], view['previous']) == ('0.1.0', {'from': '0.2.0', 'to': '0.1.0'}, None, None)
    reverted = api.project.stable()
    assert api.post('back', {'version': '0.1.0'})['back'] == view['back'] and api.project.stable() == reverted


def test_api_selected_tag_notes_and_publication_target(api):
    api.post('stage', {'stage': 'testers'})
    first = api.project.commit('0.2.0', name='feature')
    run(api.project.repo, 'tag', '-a', 'v0.2.0', '-m', 'version', first)
    run(api.project.repo, 'push', 'origin', 'refs/tags/v0.2.0')
    later = api.project.commit('0.3.0', name='later')
    release.draft(api.project.state, 'example', 'Draft for later', commit=later)
    target, = wait_refreshed(api)['pending']['targets']
    assert (target['version'], target['sha']) == ('0.2.0', first)
    assert '- 0.2.0' in target['changelog'] and '- 0.3.0' not in target['changelog']
    api.post('publish', {'sha': later, 'target_sha': first, 'target_version': '0.3.0', 'changelog': 'x'}, status=409)
    api.post('publish', {'sha': later, 'target_sha': first, 'target_version': '0.2.0', 'changelog': target['changelog']})
    view = wait_published(api)
    assert api.project.stable() == api.project.tag('0.2.0') == first
    assert view['published']['version'] == '0.2.0' and view['published']['changelog'] == target['changelog']
    assert api.project.tag('0.3.0') is None


def test_selected_tag_removed_before_publication_is_not_recreated(project):
    project.testers()
    sha = project.commit('0.1.0')
    project.draft(sha)
    release.update(project.state, 'example', lambda s: s['pending'].update(existing_tag=True))
    pending = project.publish()['pending']
    assert pending['error'] == 'changed'
    assert project.stable() is None and project.tag('0.1.0') is None


def test_api_says_why_the_repository_cannot_be_read(api):
    api.post('stage', {'stage': 'testers'})
    run(api.project.repo, 'remote', 'set-url', 'origin', str(api.project.origin) + '-gone')
    view = wait_refreshed(api)
    assert view['error'] == 'Le dépôt origin est injoignable.' and view['main'] == '0.1.0'
    api.post('prepare', status=409)
    run(api.project.repo, 'remote', 'remove', 'origin')
    assert 'origin' in api.view()['error']
