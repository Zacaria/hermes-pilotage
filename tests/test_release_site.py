"""A real site, deployed by its own script to two local addresses, through the release journey."""
import http.client
import json
import os
import shutil
import sqlite3
import subprocess
import sys
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from types import SimpleNamespace

import pytest
from test_release import (  # noqa: F401 (api and git_identity are fixtures)
    Project,
    api,
    git_identity,
    load_cli,
    python,
    refused,
    release,
    run,
    wait_published,
    wait_refreshed,
)

SECRET = 'deploy-' + 'secret-value'
DEPLOY = """import os, shutil, sqlite3, sys, time
from pathlib import Path
folder, database = Path(sys.argv[1]), sys.argv[2]
print(os.environ['DEPLOY_TOKEN'], os.environ['RELEASE_VERSION'], flush=True)
with open(f'{folder}.runs', 'a') as runs:
    runs.write('x')
if Path(f'{folder}.slow').exists():
    time.sleep(1.5)
if any(Path(name).exists() for name in ('broken', 'broken-' + folder.name, 'junk')):
    sys.exit(1)
db = sqlite3.connect(database)
db.execute('create table if not exists applied (name text)')
for path in sorted(Path('migrations').glob('*.sql')):
    if not db.execute('select 1 from applied where name = ?', (path.name,)).fetchone():
        db.execute(path.read_text())
        db.execute('insert into applied values (?)', (path.name,))
db.commit()
shutil.copy('page.txt', folder / 'index.html')
sha = '0' * 40 if Path('lies-' + folder.name).exists() else os.environ['RELEASE_COMMIT']
(folder / 'version.txt').write_text(os.environ['RELEASE_VERSION'] + ' ' + sha)
"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def write(project, **files):
    for name, text in files.items():
        path = project.repo / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)


def configure(site, **changes):
    """Write pilotage.json; a None value removes the key, `test` sits beside the site keys."""
    config = {**site.config, **{k: v for k, v in changes.items() if k != 'test'}}
    declared = {'test': changes.get('test', site.test), 'site': {k: v for k, v in config.items() if v is not None}}
    write(site.project, **{'pilotage.json': json.dumps({'release': {k: v for k, v in declared.items() if v is not None}})})


def deploy(site, sha, version, where='public'):
    """The deployment run by hand, outside Pilotage."""
    clone = site.tmp / f'hand-{time.time_ns()}'
    run(site.tmp, 'clone', '-q', str(site.project.repo), str(clone))
    run(clone, 'checkout', '-q', sha)
    subprocess.run([sys.executable, 'deploy.py', str(site.folders[where]), str(site.db[where])], cwd=clone, check=True,
                   capture_output=True, env=dict(os.environ, DEPLOY_TOKEN=SECRET, RELEASE_VERSION=version, RELEASE_COMMIT=sha))


def release_commit(site, version, **files):
    write(site.project, **{'page.txt': f'page {version}'}, **files)
    return site.project.commit(version)


@pytest.fixture
def servers(tmp_path, monkeypatch):
    monkeypatch.setattr(release, 'CHECK_SECONDS', 1.5)
    monkeypatch.setattr(release, 'CHECK_EVERY', 0.05)
    running = {}
    for name in ('public', 'preview'):
        (tmp_path / name).mkdir()
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(tmp_path / name)))
        Thread(target=server.serve_forever, daemon=True).start()
        running[name] = server
    yield running
    for server in running.values():
        server.shutdown()
        server.server_close()


def make_site(project, tmp_path, servers):
    """Commit A online by hand, commit B on main and on the preview: ready to connect."""
    folders = {name: tmp_path / name for name in servers}
    db = {name: tmp_path / f'{name}.sqlite' for name in servers}
    urls = {name: f'http://127.0.0.1:{server.server_port}' for name, server in servers.items()}
    env_file = tmp_path / 'deploy.env'
    env_file.write_text(f'DEPLOY_TOKEN={SECRET}\n')
    commands = {name: f'"{sys.executable}" deploy.py "{folders[name]}" "{db[name]}"' for name in servers}
    site = SimpleNamespace(
        project=project, tmp=tmp_path, folders=folders, db=db, urls=urls, env_file=env_file,
        test=python("open('junk','w').close()"),
        config={'url': urls['public'], 'preview_url': urls['preview'], 'deploy': commands['public'], 'preview': commands['preview'],
                'database': {name: str(path) for name, path in db.items()}, 'env_file': str(env_file)})
    configure(site)
    site.a = release_commit(site, '1.0.0', **{'deploy.py': DEPLOY, 'migrations/001.sql': 'create table visits (name text);'})
    deploy(site, site.a, '1.0.0')
    site.b = release_commit(site, '1.1.0')
    release.preview(project.state, 'example', str(project.repo))
    return site


@pytest.fixture
def site(tmp_path, servers):
    return make_site(Project(tmp_path), tmp_path, servers)


def page(site, where='public'):
    return (site.folders[where] / 'index.html').read_text()


def shown(site, where='public'):
    return (site.folders[where] / 'version.txt').read_text()


def columns(path):
    with sqlite3.connect(path) as db:
        return [row[1] for row in db.execute('pragma table_info(visits)')]


def test_the_gate_lists_what_is_missing_and_stays_in_building(site):
    project = site.project
    (project.repo / 'pilotage.json').write_text(json.dumps({'release': {'site': {}}}))
    sha = project.commit()
    assert release.site_config(project.repo, sha) == {}
    assert [key for key, _ in release._undeclared({})] == ['url', 'deploy', 'preview_url', 'preview', 'database']

    def gate(*expected, **changes):
        configure(site, **changes)
        project.commit()
        error = refused(project.testers, 'unconnected')
        assert {item[0] for item in error.params['missing']} == set(expected), (changes, error)
        assert project.read()['stage'] == 'building'

    gate('test', 'url', 'deploy', 'preview_url', 'preview', 'database', test=None, url=None, deploy=None,
         preview_url=None, preview=None, database=None, env_file=None)
    gate('test', test=None)
    gate('url', url=None)
    gate('deploy', deploy=None)
    gate('preview_url', 'ahead', preview_url=site.urls['public'])
    gate('preview', preview=None)
    gate('database', database={'public': 'same', 'preview': 'same'})
    gate('database', database=None)
    gate('env_file', env_file='deploy.env')
    gate('env_file', env_file=str(site.tmp / 'absent.env'))
    workflow = project.repo / '.github/workflows/ci.yml'
    steps = 'jobs:\n  site:\n    steps:\n      - run: npx wrangler '
    for trigger in ('on: {push: {branches: [main]}}\n', '"on": [push]\n', 'on:\n  - push\n'):
        write(project, **{'.github/workflows/ci.yml': trigger + steps + 'deploy\n'})
        gate('workflow')
    write(project, **{'.github/workflows/ci.yml': 'on: {push: {}}\n' + steps + 'd1 migrations apply app --remote\n'})
    gate('workflow')
    write(project, **{'.github/workflows/ci.yml': 'on: {push: {}}\n' + steps + 'deploy --env preview\n'})
    configure(site)
    project.commit()
    assert release._connect(str(project.repo))[1] == site.a
    workflow.unlink()
    project.commit()

    public, preview = site.folders['public'] / 'version.txt', site.folders['preview'] / 'version.txt'
    public.unlink()
    gate('online')
    configure(site, deploy=None)
    old = project.commit()
    public.write_text('0.9.0 ' + old)
    preview.write_text('0.9.1 ' + project.commit(name='newer'))
    gate('redeploy')
    public.write_text('1.0.0 ' + site.a[:9])  # a short commit id is enough
    preview.write_text('1.0.0 ' + site.a)
    gate('ahead')

    write(project, **{'pilotage.json': json.dumps({'release': {'test': site.test, 'site': False}}), 'wrangler.toml': ''})
    project.commit()
    project.testers()
    assert (project.read()['stage'], project.read()['site']) == ('testers', None)


def test_connect_publish_and_survive_a_broken_or_lying_deployment(site, monkeypatch):
    project, refs = site.project, run(site.project.origin, 'show-ref')
    project.testers()
    state = project.read()
    assert state['stage'] == 'testers' and run(project.origin, 'show-ref') == refs
    assert [(h['version'], h['sha']) for h in state['history']] == [('1.0.0', site.a)]

    seen, update = [], release.update

    def spy(*args):
        result = update(*args)
        seen.append(dict((result.get('pending') or {}).get('steps') or {}))
        return result

    monkeypatch.setattr(release, 'update', spy)
    project.released(site.b)
    assert [s for s in seen if s][-1] == {**dict.fromkeys(('tests', 'release', 'deploy', 'online'), 'done'), 'stable': 'running'}
    assert page(site) == 'page 1.1.0' and shown(site) == f'1.1.0 {site.b}'
    assert project.tag('1.1.0') == project.stable() == site.b

    broken = release_commit(site, '1.2.0', **{'broken-public': ''})
    failed = project.publish(broken)['pending']
    assert (failed['error'], failed['steps']['deploy']) == ('deploy', 'failed')
    assert '1.2.0' in failed['detail'] and '***' in failed['detail']
    assert SECRET not in (project.state / 'releases.json').read_text()
    assert page(site) == 'page 1.1.0' and project.stable() == site.b

    (project.repo / 'broken-public').unlink()
    fixed = release_commit(site, '1.2.1')
    project.released(fixed)
    assert page(site) == 'page 1.2.1' and project.stable() == fixed

    lying = project.publish(release_commit(site, '1.3.0', **{'lies-public': ''}))['pending']
    assert (lying['error'], lying['steps']['online']) == ('online', 'failed')
    assert project.stable() == fixed


def test_selecting_an_existing_tag_deploys_that_site_version(api, tmp_path, servers):  # noqa: F811 (fixture)
    site = make_site(api.project, tmp_path, servers)
    project = site.project
    run(project.repo, 'tag', '-a', 'v1.1.0', '-m', 'version', site.b)
    run(project.repo, 'push', 'origin', 'refs/tags/v1.1.0')
    configure(site, deploy=None)
    invalid = release_commit(site, '1.2.0')
    run(project.repo, 'tag', '-a', 'v1.2.0', '-m', 'version', invalid)
    run(project.repo, 'push', 'origin', 'refs/tags/v1.2.0')
    configure(site)
    latest = release_commit(site, '1.3.0')
    api.post('stage', {'stage': 'testers'})
    release.draft(project.state, 'example', 'Latest notes', commit=latest)
    target, = wait_refreshed(api)['pending']['targets']
    assert (target['version'], target['sha']) == ('1.1.0', site.b)
    api.post('publish', {'sha': latest, 'target_sha': site.b, 'target_version': '1.1.0', 'changelog': target['changelog']})
    view = wait_published(api)
    assert view['pending'] is None and view['published']['version'] == '1.1.0'
    assert project.stable() == site.b and shown(site) == f'1.1.0 {site.b}'
    assert page(site) == 'page 1.1.0' and shown(site, 'preview') == f'1.3.0 {latest}'


def test_going_back_keeps_the_database(site):
    project = site.project
    project.testers()
    sha = release_commit(site, '1.2.0', **{'migrations/002.sql': 'alter table visits add column city text;'})
    project.draft(sha)
    assert columns(site.db['preview']) == ['name', 'city'] and columns(site.db['public']) == ['name']
    project.released(sha)
    assert columns(site.db['public']) == ['name', 'city']
    with sqlite3.connect(site.db['public']) as db:
        db.execute("insert into visits values ('robin', 'Lyon')")
    release.back(project.state, 'example', '1.0.0')
    assert page(site) == 'page 1.0.0' and shown(site) == f'1.0.0 {site.a}'
    with sqlite3.connect(site.db['public']) as db:
        assert db.execute('select * from visits').fetchall() == [('robin', 'Lyon')]
    assert project.tree(project.stable()) == project.tree(site.a)


def test_api_drift_return_once_and_readable_failures(api, servers, tmp_path):  # noqa: F811 (fixture)
    site = make_site(api.project, tmp_path, servers)
    project = site.project

    def clean(data):
        assert SECRET not in json.dumps(data)
        return data

    def post(action, body, status=200):
        return clean(api.post(action, body, status))

    def view():
        return clean(api.view())

    def returned():
        for _ in range(100):
            current = view()
            if not current['returning']:
                return current
            time.sleep(0.1)
        raise AssertionError('return did not end')

    def publish(sha):
        release.draft(project.state, 'example', 'Changes', commit=sha)
        post('publish', {'sha': sha, 'changelog': 'Changes'})
        return clean(wait_published(api))

    post('stage', {'stage': 'testers'})
    assert publish(site.b)['pending'] is None
    failed = publish(release_commit(site, '1.2.0', **{'broken-public': ''}))['pending']
    assert failed['status'] == 'failed' and '***' in failed['detail']
    post('cancel', {})

    history, stable = project.read()['history'], project.stable()
    deploy(site, site.a, '1.0.0')
    drifted = view()['site']
    assert (drifted['drift'], drifted['online'], drifted['current']) == (True, '1.0.0', '1.1.0')

    runs = tmp_path / 'public.runs'
    before = len(runs.read_text())
    (tmp_path / 'public.slow').touch()
    body = {'version': '1.1.0', 'again': True}
    assert post('back', body)['returning']['version'] == '1.1.0'
    post('back', body)
    post('stage', {'stage': 'building'}, status=409)
    current = returned()
    (tmp_path / 'public.slow').unlink()
    assert len(runs.read_text()) == before + 1
    assert current['site']['drift'] is False and current['back_error'] is None
    assert project.read()['history'] == history and project.stable() == stable

    shutil.move(site.env_file, tmp_path / 'moved.env')
    post('back', {'version': '1.0.0'})
    error = returned()['back_error']
    assert error['to'] == '1.0.0' and str(site.env_file) in error['error']
    assert project.read()['history'] == history and project.stable() == stable

    release.update(project.state, 'example', lambda s: s.update(last=None, returning={'version': '1.0.0', 'steps': {}}))
    assert view()['back_error']['error'] == release.message('interrupted', 'fr')
    last = project.read()['last']
    assert (last['kind'], last['error'], project.read()['returning']) == ('back_failed', 'interrupted', None)


def test_cli_preview_accepts_a_relative_folder(site, monkeypatch):
    sha = release_commit(site, '1.2.0')
    monkeypatch.chdir(site.tmp)
    ctx = SimpleNamespace(services=SimpleNamespace(profile_home=site.tmp / 'root' / 'profiles' / 'alex'))
    result = load_cli().release_preview(ctx, {'slug': 'example', 'commit': sha, 'folder': 'repo'})
    assert result == f"Preview online: 1.2.0 {site.urls['preview']}", getattr(result, 'text', result)
    assert shown(site, 'preview') == f'1.2.0 {sha}'

    def cut(*args, **kwargs):
        raise http.client.IncompleteRead(b'')  # not an OSError

    monkeypatch.setattr(release.pilotage_urls, 'fetch', cut)
    assert release.online(site.urls['preview'], site.project.repo) is None


def test_shell_redacts_before_truncating_and_only_secrets(tmp_path):
    command = python("import os,sys; print(os.environ['TOKEN'], os.environ['RELEASE_VERSION']); sys.exit(1)")
    with pytest.raises(ValueError) as caught:
        release._shell(command, tmp_path, str(tmp_path), {'TOKEN': 'secret-value', 'RELEASE_VERSION': '1.2.3'}, ('secret-value',))
    assert str(caught.value).strip() == '*** 1.2.3'
