"""Milestone state and safe, fast-forward-only Git operations."""
import contextlib
import http.client
import json
import os
import re
import signal
import subprocess
import tempfile
import time
import tomllib
from datetime import UTC, datetime
from pathlib import Path

import pilotage_lock
import pilotage_store
import pilotage_urls
from pilotage_messages import MESSAGES

STEPS = ('tests', 'release', 'stable')
CHECK_EVERY = 5
CHECK_SECONDS = 300


def steps(state):
    return ('tests', 'release', 'deploy', 'online', 'stable') if state.get('site') is not None else STEPS


def message(key, language='en', **params):
    if key == 'unconnected':
        params['missing'] = '\n'.join('- ' + message('need_' + item, language, **values) for item, values in params['missing'])
    return MESSAGES.get(language, MESSAGES['en'])['release_' + key].format(**params)


class ReleaseError(ValueError):
    """A refusal or failure: `key` names a translated message, `detail` is the raw output."""

    def __init__(self, key, detail=None, **params):
        self.key, self.detail, self.params = key, detail, params
        super().__init__(message(key, **params) + (f'\n{detail}' if detail else ''))


def _path(directory, slug):
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]*', slug):
        raise ValueError('invalid project')
    return Path(directory) / 'releases.json'


def scope(directory, deliverable):
    if deliverable is None:
        return directory
    if not isinstance(deliverable, str) or not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,63}', deliverable):
        raise ValueError('invalid deliverable')
    return Path(directory) / 'deliverables' / deliverable


def stable_branch(deliverable=None):
    scope('', deliverable)
    return f'pilotage/{deliverable}/stable' if deliverable is not None else 'stable'


def tag_name(version, deliverable=None):
    scope('', deliverable)
    if not isinstance(version, str) or not re.fullmatch(r'[0-9A-Za-z][0-9A-Za-z._-]*', version) or '..' in version or version.endswith(('.', '.lock')):
        raise ReleaseError('bad_version')
    return f'pilotage/{deliverable}/v{version}' if deliverable is not None else 'v' + version


def _default():
    return {'stage': 'building', 'folder': '', 'pending': None, 'history': [], 'stable_commit': None, 'last': None}


def read_all(directory):
    try:
        return json.loads(pilotage_lock.read_text(Path(directory) / 'releases.json'))
    except FileNotFoundError:
        return {}


def read(directory, slug, deliverable=None):
    directory = scope(directory, deliverable)
    _path(directory, slug)
    state = read_all(directory).get(slug) or _default()
    if (state.get('pending') or {}).get('status') == 'publishing':
        # A publication holds the project lock from start to end: a free lock means its process died.
        def died(s):
            p = s.get('pending')
            if p and p['status'] == 'publishing':
                steps = {k: 'failed' if v == 'running' else v for k, v in p.get('steps', {}).items()}
                p.update(status='failed', error='interrupted', error_args={}, detail=None, steps=steps)
        with contextlib.suppress(ReleaseError), project_lock(directory, slug):
            state = update(directory, slug, died)
    if state.get('returning'):
        def died_return(s):
            returning = s.get('returning')
            if returning:
                s.update(returning=None, last={'kind': 'back_failed', 'to': returning['version'],
                                               'error': 'interrupted', 'error_args': {}, 'detail': None})
        with contextlib.suppress(ReleaseError), project_lock(directory, slug):
            state = update(directory, slug, died_return)
    return state


def update(directory, slug, change, deliverable=None):
    directory = scope(directory, deliverable)
    path = _path(directory, slug)
    with pilotage_store.lock(path):
        data = read_all(directory)
        state = data.setdefault(slug, _default())
        change(state)
        pilotage_store.write(path, data)
        return state


@contextlib.contextmanager
def project_lock(directory, slug, deliverable=None):
    directory = scope(directory, deliverable)
    _path(directory, slug)
    Path(directory).mkdir(parents=True, exist_ok=True)
    with open(Path(directory) / f'release-{slug}.lock', 'a') as stream:
        lock = pilotage_lock.locked(stream, nonblocking=True)
        try:
            lock.__enter__()
        except BlockingIOError:
            raise ReleaseError('busy') from None
        try:
            yield
        finally:
            lock.__exit__(None, None, None)


def _run(args, cwd, *, check=True, input=None, timeout=120):
    env = dict(os.environ, GIT_TERMINAL_PROMPT='0', GH_PROMPT_DISABLED='1')
    result = subprocess.run(args, cwd=cwd, input=input, encoding='utf-8', errors='replace', capture_output=True,
                            timeout=timeout, env=env, check=False)
    if check and result.returncode:
        # A remote URL may carry a token, and this text reaches the page.
        raise ValueError(re.sub(r'://[^/\s]+@', '://', (result.stderr or result.stdout).strip()) or 'git command failed')
    return result.stdout.strip() if result.returncode == 0 else None


def git(folder, *args, **kwargs):
    return _run(['git', *args], folder, **kwargs)


def commit_links(folder, main, stable):
    remote = git(folder, 'remote', 'get-url', 'origin', check=False) or ''
    # shortcut: only public GitHub and GitLab URL layouts are known; add other hosts when identified.
    match = re.fullmatch(r'(?:https://|ssh://git@|git@)(github\.com|gitlab\.com)(?:/|:)([A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)+)', remote.removesuffix('.git'))
    if not match or any(part in ('.', '..') for part in match[2].split('/')):
        return None, None
    base = f'https://{match[1]}/{match[2]}' + ('/-/commit/' if match[1] == 'gitlab.com' else '/commit/')
    return tuple(base + sha if isinstance(sha, str) and re.fullmatch(r'[0-9a-f]{40,64}', sha) else None for sha in (main, stable))


def unpublished(folder, stable, head, deliverable=None):
    if not stable:
        return []
    args = ['log', '--no-merges', '--format=%s', f'{stable}..{head}']
    if deliverable is not None:
        path = release_config(folder, head, deliverable).get('version_file')
        if path is not None:
            if not isinstance(path, str) or not re.fullmatch(r'[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*/VERSION', path):
                raise ValueError('invalid version_file')
            args.extend(['--', str(Path(path).parent)])
    return [title for title in git(folder, *args).splitlines() if not re.match(r'^\s*wip\b', title, re.IGNORECASE)]


def unpublished_tickets(folder, stable, head, project, deliverable=None):
    if not stable:
        return []
    args = ['log', '--no-merges', '--format=%H%x00%s', f'{stable}..{head}']
    if deliverable is not None:
        path = release_config(folder, head, deliverable).get('version_file')
        if path is not None:
            if not isinstance(path, str) or not re.fullmatch(r'[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*/VERSION', path):
                raise ValueError('invalid version_file')
            args.extend(['--', str(Path(path).parent)])
    commits = [line.split('\0', 1) for line in git(folder, *args).splitlines()]
    commits = [(sha, title) for sha, title in commits if not re.match(r'^\s*wip\b', title, re.IGNORECASE)]
    matches = {sha: set() for sha, _ in commits}
    refs = git(folder, 'for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes/origin').splitlines()
    tips = []
    for ref in refs:
        name = ref.removeprefix('refs/heads/').removeprefix('refs/remotes/origin/')
        match = re.fullmatch(r'[^/]+/(t_[0-9a-f]{8})-.+', name)
        if match:
            tips.append((ref, match[1]))
    objects = git(folder, 'cat-file', '--batch-check=%(objectname) %(objecttype)',
                  input=''.join(ref + '^{commit}\n' for ref in [head, *(ref for ref, _ in tips)])).splitlines()
    if len(objects) != len(tips) + 1 or any(not line.endswith(' commit') for line in objects):
        raise ValueError('invalid commit reference')
    head_sha, *tip_shas = (line.split()[0] for line in objects)
    lines = git(folder, 'rev-list', '--parents', '--stdin',
                input='\n'.join([head_sha, *tip_shas, '^' + stable, ''])).splitlines()
    parents = {parts[0]: parts[1] if len(parts) > 1 else None for parts in map(str.split, lines)}
    def walk(sha, stop=()):
        while sha in parents and sha not in stop:
            yield sha
            sha = parents[sha]
    mainline = set(walk(head_sha))
    for tip, (_, ticket) in zip(tip_shas, tips):
        for sha in walk(tip, mainline):
            if sha in matches:
                matches[sha].add(ticket)
    merges = git(folder, 'log', '--merges', '--format=%P%x00%s', f'{stable}..{head}').splitlines()
    for merge in merges:
        parents, title = merge.split('\0', 1)
        parents = parents.split()
        match = re.fullmatch(r"Merge (?:branch '|remote-tracking branch 'origin/)([^/\s']+/(t_[0-9a-f]{8})-[^\s']+)'(?: into [^\s]+)?", title)
        if not match or len(parents) != 2 or git(folder, 'check-ref-format', 'refs/heads/' + match[1], check=False) is None:
            continue
        for sha in git(folder, 'rev-list', '--first-parent', parents[1], '^' + parents[0], '^' + stable).splitlines():
            if sha in matches:
                matches[sha].add(match[2])
    return [next(iter(matches[sha])) if len(matches[sha]) == 1 else None for sha, _ in commits]


def fetch(folder, online=True, deliverable=None):
    """Default branch, its head and origin/stable; `online=False` reads what the last fetch left."""
    try:
        if not folder or not Path(folder).is_dir() or git(folder, 'remote', 'get-url', 'origin', check=False) is None:
            raise ReleaseError('no_repo')
        if online:
            git(folder, 'fetch', '--no-tags', 'origin', '+refs/heads/*:refs/remotes/origin/*')
            head = git(folder, 'ls-remote', '--symref', 'origin', 'HEAD')
            match = re.search(r'^ref: refs/heads/(.+)\s+HEAD$', head, re.MULTILINE)
            branch = match.group(1) if match else 'main'
            git(folder, 'remote', 'set-head', 'origin', branch, check=False)
        else:
            ref = git(folder, 'symbolic-ref', 'refs/remotes/origin/HEAD', check=False)
            branch = (ref or 'refs/remotes/origin/main').removeprefix('refs/remotes/origin/')
        sha = git(folder, 'rev-parse', '--verify', f'refs/remotes/origin/{branch}^{{commit}}')
        if online:
            ref = f'refs/heads/{stable_branch(deliverable)}'
            remote = git(folder, 'ls-remote', '--refs', 'origin', ref)
            stable = remote.split('\t', 1)[0] if remote else None
            if stable and git(folder, 'rev-parse', '--verify', f'{stable}^{{commit}}', check=False) != stable:
                raise ValueError('stable changed during fetch')
        else:
            stable = git(folder, 'rev-parse', '--verify', f'refs/remotes/origin/{stable_branch(deliverable)}^{{commit}}', check=False)
    except ReleaseError:
        raise
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        raise ReleaseError('unreachable', str(exc)) from exc
    return branch, sha, stable


def ancestor(folder, old, new):
    return git(folder, 'merge-base', '--is-ancestor', old, new, check=False) is not None


def tree(folder, ref):
    return git(folder, 'rev-parse', f'{ref}^{{tree}}')


def show(folder, ref, name):
    return git(folder, 'show', f'{ref}:{name}', check=False)


def version_at(folder, ref, deliverable=None):
    if deliverable is not None:
        path = release_config(folder, ref, deliverable).get('version_file')
        if path is not None:
            if not isinstance(path, str) or not re.fullmatch(r'[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*/VERSION', path):
                raise ValueError('invalid version_file')
            return show(folder, ref, path) or None
    text = show(folder, ref, 'plugin.yaml')
    match = re.search(r'^version:\s*[\"\']?([^\s\"\']+)', text or '', re.MULTILINE)
    if match:
        return match.group(1)
    text = show(folder, ref, 'package.json')
    if text:
        try:
            value = json.loads(text).get('version')
            if isinstance(value, str):
                return value
        except (ValueError, AttributeError):
            pass
    for name, section in (('pyproject.toml', 'project'), ('Cargo.toml', 'package')):
        text = show(folder, ref, name)
        if text:
            try:
                value = tomllib.loads(text).get(section, {}).get('version')
                if isinstance(value, str):
                    return value
            except (ValueError, AttributeError):
                pass
    return show(folder, ref, 'VERSION') or None


def release_config(folder, ref, deliverable=None):
    scope('', deliverable)
    try:
        config = json.loads(show(folder, ref, 'pilotage.json') or '{}').get('release', {})
        if deliverable is not None:
            config = config.get('deliverables', {}).get(deliverable)
            if not isinstance(config, dict):
                raise ValueError('unknown deliverable')
        return config if isinstance(config, dict) else {}
    except (ValueError, AttributeError):
        if deliverable is not None:
            raise ValueError('unknown or invalid deliverable') from None
        return {}


def site_config(folder, ref, deliverable=None):
    value = release_config(folder, ref, deliverable).get('site')
    return value if isinstance(value, dict) else None


def _undeclared(site):
    site = site or {}
    missing = []
    url, preview = pilotage_urls.web_url(site.get('url')), pilotage_urls.web_url(site.get('preview_url'))
    if not url:
        missing.append(('url', {}))
    if not isinstance(site.get('deploy'), str) or not site['deploy'].strip():
        missing.append(('deploy', {}))
    if not preview or preview == url:
        missing.append(('preview_url', {}))
    if not isinstance(site.get('preview'), str) or not site['preview'].strip():
        missing.append(('preview', {}))
    db = site.get('database')
    if db is not False and not (isinstance(db, dict) and all(isinstance(db.get(k), str) and db[k].strip() for k in ('public', 'preview')) and db['public'] != db['preview']):
        missing.append(('database', {}))
    if 'env_file' in site:
        path = site['env_file']
        if not isinstance(path, str) or not (path.startswith('~') or os.path.isabs(path)) or not Path(path).expanduser().is_file() or not os.access(Path(path).expanduser(), os.R_OK):
            missing.append(('env_file', {'path': str(path)}))
    return missing


def online(url, folder):
    try:
        status, text, _ = pilotage_urls.fetch(url.rstrip('/') + '/version.txt?' + str(time.time_ns()), allow_private=True)
        if status != 200 or len(text) > 1000 or '<' in text:
            return None
        for word in re.findall(r'\b[0-9a-fA-F]{7,40}\b', text):
            sha = git(folder, 'rev-parse', '--verify', f'{word}^{{commit}}', check=False)
            if sha:
                return sha
    except (OSError, ValueError, subprocess.SubprocessError, AttributeError, http.client.HTTPException):
        pass
    return None


def test_command(folder, ref, deliverable=None):
    value = release_config(folder, ref, deliverable).get('test')
    if not isinstance(value, str) or not value.strip():
        raise ReleaseError('no_test')
    return value


def remote_tag(folder, version, deliverable=None):
    tag = tag_name(version, deliverable)
    lines = git(folder, 'ls-remote', 'origin', f'refs/tags/{tag}', f'refs/tags/{tag}^{{}}')
    refs = dict(line.split('\t', 1)[::-1] for line in lines.splitlines())
    return refs.get(f'refs/tags/{tag}^{{}}') or refs.get(f'refs/tags/{tag}')


def _free_tag(folder, version, sha, deliverable=None):
    tagged = remote_tag(folder, version, deliverable)
    if tagged and tagged != sha:
        raise ReleaseError('tag_taken', version=version)
    return tagged


def released(state, stable):
    """The commit testers run: what Pilotage released when stable is still where it left it."""
    if stable == state.get('stable_commit') and state.get('history'):
        return state['history'][-1]['sha']
    return stable


def _eligible(folder, sha, state, stable):
    if stable is None and state.get('stable_commit'):
        raise ReleaseError('outside')
    if not git(folder, 'for-each-ref', '--count=1', '--contains', sha, 'refs/remotes/origin/'):
        raise ReleaseError('not_pushed')
    base = released(state, stable)
    if base == sha:
        raise ReleaseError('released')
    if base and not ancestor(folder, base, sha):
        raise ReleaseError('not_contained', base=base[:7])


def targets(folder, state, stable, deliverable=None):
    """Existing origin tags within the drafted milestone, with their own change summaries."""
    pending = state['pending']
    base = released(state, stable)
    lines = git(folder, 'ls-remote', '--tags', 'origin')
    refs = dict(line.split('\t', 1)[::-1] for line in lines.splitlines())
    result = []
    for ref, obj in refs.items():
        prefix = f'pilotage/{deliverable}/' if deliverable is not None else ''
        scope('', deliverable)
        match = re.fullmatch(r'refs/tags/' + re.escape(prefix) + r'v([0-9A-Za-z][0-9A-Za-z._-]*)', ref)
        if not match:
            continue
        version = match[1]
        sha = refs.get(ref + '^{}', obj)
        if git(folder, 'rev-parse', '--verify', sha + '^{commit}', check=False) is None:
            continue
        if sha == pending['sha'] and version == pending['version']:
            continue
        if not ancestor(folder, sha, pending['sha']):
            continue
        try:
            _eligible(folder, sha, state, stable)
            test_command(folder, sha, deliverable)
            _site_at(folder, sha, state, deliverable)
            manifest = version_at(folder, sha, deliverable)
            if manifest and manifest != version:
                continue
        except ValueError:
            continue
        changes = git(folder, 'log', '--format=- %s', f'{base}..{sha}' if base else sha)
        result.append({'sha': sha, 'version': version, 'changelog': changes})
    return result


def draft(directory, slug, changelog, tries=(), commit=None, version=None, deliverable=None):
    directory = scope(directory, deliverable)
    with project_lock(directory, slug):
        state = read(directory, slug)
        pending = state.get('pending')
        if state['stage'] != 'testers':
            raise ReleaseError('building')
        if not pending and not commit:
            raise ReleaseError('no_draft')
        if not changelog.strip():
            raise ReleaseError('empty_changelog')
        folder = state['folder']
        _, _, stable = fetch(folder, deliverable=deliverable)
        sha = git(folder, 'rev-parse', '--verify', f'{commit or pending["sha"]}^{{commit}}', check=False)
        if not sha:
            raise ReleaseError('unknown_commit')
        _eligible(folder, sha, state, stable)
        test_command(folder, sha, deliverable)
        manifest = version_at(folder, sha, deliverable)
        if manifest and version and manifest != version:
            raise ReleaseError('version_differs')
        if not manifest and not version and state['history']:
            match = re.fullmatch(r'(\d+)\.(\d+)\.\d+', state['history'][-1]['version'])
            if not match:
                raise ReleaseError('need_version')
            major, minor = int(match[1]), int(match[2])
            while True:  # after going back, the next numbers are already tagged
                minor += 1
                version = f'{major}.{minor}.0'
                if remote_tag(folder, version, deliverable) in (None, sha):
                    break
        version = manifest or version or '0.1.0'
        _free_tag(folder, version, sha, deliverable)
        site = _site_at(folder, sha, state, deliverable)
        if site is not None and online(site['preview_url'], folder) != sha:
            _put_online(folder, sha, version, site, site['preview'], site['preview_url'], prefix='preview')
        def save(s):
            s['pending'] = {'card': None, 'remark': None, **(s.get('pending') or {}),
                            'sha': sha, 'version': version, 'changelog': changelog, 'tries': list(tries),
                            'status': 'ready', 'existing_tag': False, 'steps': {}, 'error': None, 'error_args': {}, 'detail': None}
        return update(directory, slug, save)


def _connect(folder, deliverable=None):
    _, head, stable = fetch(folder, deliverable=deliverable)
    selected = release_config(folder, head, deliverable)
    try:
        data = json.loads(show(folder, head, 'pilotage.json') or '{}')
        declared = selected.get('site')
    except (ValueError, AttributeError):
        data, declared = {}, None
    files = git(folder, 'ls-tree', '-r', '--name-only', head).splitlines()
    names = {'wrangler.toml', 'wrangler.json', 'wrangler.jsonc', 'vercel.json', 'netlify.toml', 'railway.toml', 'railway.json', 'fly.toml', 'firebase.json', 'render.yaml'}
    is_site = isinstance(declared, dict) or (deliverable is None and declared is not False and ('site' in data or any(Path(f).name in names for f in files)))
    if not is_site:
        test_command(folder, head, deliverable)
        return None, None, stable
    site = declared if isinstance(declared, dict) else {}
    missing = []
    try:
        test_command(folder, head, deliverable)
    except ReleaseError:
        missing.append(('test', {}))
    missing.extend(_undeclared(site))
    deploy = re.compile(r'\b(?:wrangler|vercel|netlify|railway|flyctl|fly|firebase)\b[^#\n]*?(?:\bdeploy\b|\bup\b|--prod\b|\bmigrations\s+apply\b)|\b(?:npm|pnpm|yarn|bun)(?: run)? deploy(?![\w:-])', re.IGNORECASE)
    for name in files:
        if not re.fullmatch(r'\.github/workflows/[^/]+\.ya?ml', name):
            continue
        text = show(folder, head, name) or ''
        if re.search(r'(?m)^[\"\']?on[\"\']?\s*:.*\bpush\b|^\s+(?:-\s*)?push\s*(?::\s*(?:[\[{#].*)?)?$', text) and any(
                deploy.search(line) for line in text.splitlines() if not line.lstrip().startswith('#') and not re.search(r'preview|dry-run', line, re.IGNORECASE)):
            missing.append(('workflow', {'name': name}))
    public = online(site['url'], folder) if pilotage_urls.web_url(site.get('url')) else None
    if pilotage_urls.web_url(site.get('url')):
        if not public:
            missing.append(('online', {'url': site['url']}))
        else:
            old = site_config(folder, public, deliverable) or {}
            if not isinstance(old.get('deploy'), str) or not old['deploy'].strip():
                missing.append(('redeploy', {}))
            if pilotage_urls.web_url(site.get('preview_url')):
                ahead = online(site['preview_url'], folder)
                if not ahead or ahead == public or not ancestor(folder, public, ahead) or not ancestor(folder, ahead, head):
                    missing.append(('ahead', {}))
    if missing:
        raise ReleaseError('unconnected', missing=[list(item) for item in missing])
    return site, public, stable


def set_stage(directory, slug, stage, folder, restore=False, deliverable=None):
    """Switch stage without touching Git. Leaving testers closes the milestone; `restore` undoes that."""
    directory = scope(directory, deliverable)
    with project_lock(directory, slug):
        current = read(directory, slug)
        connection = _connect(folder, deliverable) if stage == 'testers' and current['stage'] != 'testers' else None
        def change(s):
            if connection:
                site, public, stable = connection
                s['site'] = {k: site[k] for k in ('url', 'preview_url')} if site is not None else None
                if site is not None and (not s['history'] or s['history'][-1]['sha'] != public):
                    s['history'].append({'version': version_at(folder, public, deliverable) or public[:7], 'sha': public, 'at': None, 'changelog': ''})
                    s['stable_commit'] = stable
            if stage != s['stage']:
                if stage == 'building':
                    s.update(closed=s.get('pending'), pending=None, last=None)
                else:
                    if restore and s.get('closed'):
                        s['pending'] = s['closed']
                    s['closed'] = None
            s.update(stage=stage, folder=folder)
        return update(directory, slug, change)


def _shell(command, folder, home, extra=None, hide=()):
    env = {k: v for k, v in os.environ.items() if not k.startswith(('HERMES_', 'PILOTAGE_')) and k != 'PYTHONPATH'
           and not re.search(r'KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL', k, re.IGNORECASE)}
    env.update(HERMES_HOME=home, GIT_TERMINAL_PROMPT='0')
    env.update(extra or {})
    with tempfile.TemporaryFile(mode='w+t', encoding='utf-8', errors='replace') as output:
        process = subprocess.Popen(command, cwd=folder, shell=True, env=env, stdout=output,
                                   stderr=subprocess.STDOUT, start_new_session=True)
        try:
            code = process.wait(timeout=1800)
        except subprocess.TimeoutExpired:
            if os.name == 'nt':
                subprocess.run(['taskkill', '/T', '/F', '/PID', str(process.pid)], capture_output=True, check=False)
            else:
                os.killpg(process.pid, signal.SIGKILL)
            process.wait()
            code = -1
        output.seek(0)
        detail = output.read()
        for value in sorted((v for v in hide if len(v) >= 4), key=len, reverse=True):
            detail = detail.replace(value, '***')
        detail = re.sub(r'://[^/\s]+@', '://', detail)
        detail = ''.join(detail.splitlines(keepends=True)[-20:])[-8000:]
        if code:
            raise ValueError(detail or f'exit status {code}')


def _clone(folder, directory):
    """A throwaway clone that reaches the same origin, so nothing is created in the project's folder."""
    git(folder, 'clone', '--shared', '--no-checkout', folder, directory)
    urls = []
    for extra in ((), ('--push',)):
        url = git(folder, 'remote', 'get-url', *extra, 'origin')
        local = Path(folder) / url  # a relative path is relative to the project's folder
        urls.append(str(local.resolve()) if local.exists() else url)
        git(directory, 'remote', 'set-url', *extra, 'origin', urls[-1])
    for key in ('user.name', 'user.email', 'core.sshCommand'):
        value = git(folder, 'config', '--get', key, check=False)
        if value:
            git(directory, 'config', key, value)
    return urls[0]


def _site_at(folder, sha, state, deliverable=None):
    site = site_config(folder, sha, deliverable)
    if (site is None) != (state.get('site') is None):
        raise ReleaseError('site_changed')
    if site is not None:
        missing = _undeclared(site)
        if missing:
            raise ReleaseError('unconnected', missing=[list(item) for item in missing])
    return site


def _put_online(folder, sha, version, site, command, url, progress=None, prefix=''):
    env = {}
    if site.get('env_file'):
        for line in Path(site['env_file']).expanduser().read_text(encoding='utf-8').splitlines():
            line = line.strip()
            if line.startswith('export '):
                line = line[7:].lstrip()
            if not line or line.startswith('#') or '=' not in line:
                continue
            key, value = line.split('=', 1)
            if re.fullmatch(r'[A-Za-z_][A-Za-z0-9_]*', key.strip()):
                env[key.strip()] = value.strip().strip('\"\'')
    hide = tuple(env.values())  # the env_file secrets, not the release names added next
    env.update(RELEASE_COMMIT=sha, RELEASE_VERSION=version)
    try:
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temp:
            clone, home = str(Path(temp) / 'repo'), str(Path(temp) / 'home')
            _clone(folder, clone)
            git(clone, 'checkout', '--detach', sha)
            Path(home).mkdir()
            _shell(command, clone, home, env, hide)
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        raise ReleaseError('preview' if prefix else 'deploy', str(exc)) from exc
    if progress:
        progress()
    deadline, answer = time.monotonic() + CHECK_SECONDS, 'no response'
    while True:
        try:
            current = online(url, folder)
            status, _, _ = pilotage_urls.fetch(url, allow_private=True)
            answer = f'HTTP {status}, commit {current or "unknown"}'
            if status < 400 and current == sha:
                return
        except (OSError, ValueError, http.client.HTTPException) as exc:
            answer = str(exc).replace('\n', ' ')
        if time.monotonic() >= deadline:
            raise ReleaseError('preview_online' if prefix else 'online', f'{url}: {answer}')
        time.sleep(min(CHECK_EVERY, max(0, deadline - time.monotonic())))


def preview(directory, slug, folder=None, commit=None, deliverable=None):
    directory = scope(directory, deliverable)
    with project_lock(directory, slug):
        state = read(directory, slug)
        folder = os.path.abspath(folder or state.get('folder') or os.getcwd())
        _, head, _ = fetch(folder, deliverable=deliverable)
        sha = git(folder, 'rev-parse', '--verify', f'{commit or head}^{{commit}}', check=False)
        if not sha:
            raise ReleaseError('unknown_commit')
        site = site_config(folder, sha, deliverable)
        missing = _undeclared(site)
        if site is None or missing:
            raise ReleaseError('unconnected', missing=[list(item) for item in missing])
        version = version_at(folder, sha, deliverable) or sha[:7]
        if online(site['preview_url'], folder) != sha:
            _put_online(folder, sha, version, site, site['preview'], site['preview_url'], prefix='preview')
        return version, site['preview_url']


def _landed(folder, state, stable, sha):
    """True when an earlier run moved stable to this commit but died before recording it."""
    if not stable or stable == state.get('stable_commit'):
        return False
    if stable == sha:
        return True
    parents = git(folder, 'rev-list', '--parents', '-n', '1', stable).split()[1:]
    return parents[1:] == [sha] and tree(folder, stable) == tree(folder, sha)


def publish(directory, slug, deliverable=None):
    """Publish the pending milestone while the caller owns the project lock."""
    directory = scope(directory, deliverable)
    state = read(directory, slug)
    steps, step, error = {}, 'tests', 'unreachable'
    def mark(**values):
        update(directory, slug, lambda s: s['pending'].update(values))
    def progress(key, value):
        steps[key] = value
        mark(steps=dict(steps))
    mark(status='publishing', steps={}, error=None, error_args={}, detail=None)
    try:
        pending, folder = state['pending'], state['folder']
        sha, version = pending['sha'], pending['version']
        progress(step, 'running')
        _, _, stable = fetch(folder, deliverable=deliverable)
        landed = _landed(folder, state, stable, sha)
        if not landed:
            _eligible(folder, sha, state, stable)
        tagged = _free_tag(folder, version, sha, deliverable)
        if pending.get('existing_tag') and tagged != sha:
            raise ReleaseError('changed')
        command = test_command(folder, sha, deliverable)
        site = _site_at(folder, sha, state, deliverable)
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temp:
            clone, home, notes = (str(Path(temp) / name) for name in ('repo', 'home', 'notes'))
            origin = _clone(folder, clone)
            git(clone, 'checkout', '--detach', sha)
            Path(home).mkdir()
            error = 'tests'
            _shell(command, clone, home)
            progress(step, 'done')
            step = error = 'release'
            progress(step, 'running')
            Path(notes).write_text(pending['changelog'], encoding='utf-8')
            tag = tag_name(version, deliverable)
            if not tagged:
                # -f: the clone may carry a local tag that origin does not have.
                git(clone, 'tag', '-f', '-a', tag, sha, '--cleanup=verbatim', '-F', notes)
                git(clone, 'push', 'origin', 'refs/tags/' + tag)
            if 'github.com' in origin.lower():
                generate = release_config(folder, sha, deliverable).get('generate_notes') is True
                body = _run(['gh', 'release', 'view', tag, '--json', 'body', '--jq', '.body'], clone, check=False)
                if body is None:
                    _run(['gh', 'release', 'create', tag, '--verify-tag', '--title', tag, '--notes-file', notes]
                         + (['--generate-notes'] if generate else []), clone)
                # A retry keeps the generated part: `gh release edit` cannot write it again.
                elif not (generate and body.replace('\r\n', '\n').startswith(pending['changelog'].strip())):
                    _run(['gh', 'release', 'edit', tag, '--notes-file', notes], clone)
            progress(step, 'done')
            if site is not None:
                step = error = 'deploy'
                progress(step, 'running')
                def checking():
                    nonlocal step, error
                    progress(step, 'done')
                    step = error = 'online'
                    progress(step, 'running')
                _put_online(folder, sha, version, site, site['deploy'], site['url'], checking)
                progress(step, 'done')
            step = error = 'stable'
            progress(step, 'running')
            target = stable if landed else sha
            if not landed:
                if stable and not ancestor(folder, stable, sha):
                    target = git(clone, 'commit-tree', tree(clone, sha), '-p', stable, '-p', sha, input=f'Publish v{version}\n')
                ref = f'refs/heads/{stable_branch(deliverable)}'
                git(clone, 'push', f'--force-with-lease={ref}:{stable or ""}', 'origin', f'{target}:{ref}')
            def finish(s):
                if not landed and stable and stable != s.get('stable_commit'):
                    s['history'].append({'version': version_at(folder, stable, deliverable) or stable[:7], 'sha': stable, 'at': None, 'changelog': ''})
                s['history'].append({'version': version, 'sha': sha, 'at': datetime.now(UTC).isoformat(), 'changelog': pending['changelog']})
                s.update(stable_commit=target, pending=None, last={'kind': 'published'},
                         site={k: site[k] for k in ('url', 'preview_url')} if site is not None else None)
            update(directory, slug, finish)
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        steps[step] = 'failed'
        mark(status='failed', steps=steps, error=getattr(exc, 'key', error), error_args=getattr(exc, 'params', {}),
             detail=getattr(exc, 'detail', str(exc)))
    return read(directory, slug)


def back(directory, slug, version, again=False, *, locked=False, deliverable=None):
    """Return to a previous release, optionally restoring the current site."""
    directory = scope(directory, deliverable)
    with contextlib.nullcontext() if locked else project_lock(directory, slug):
        state = read(directory, slug)
        history = state['history']
        if state['stage'] != 'testers':
            raise ReleaseError('building')
        site = state.get('site')
        if again and not site:
            return state
        eligible = history[-1:] if again else history[-5:-1]
        matches = [item for item in eligible if item['version'] == version]
        if len(matches) != 1 or (not again and history[-1]['version'] == version):
            return state
        folder = state['folder']
        _, _, stable = fetch(folder, deliverable=deliverable)
        if not again and (not stable or stable != state.get('stable_commit')):
            raise ReleaseError('outside')
        current, previous = history[-1]['version'], matches[0]
        steps = {}
        def progress(key, value):
            steps[key] = value
            update(directory, slug, lambda s: s['returning'].update(steps=dict(steps)))
        if site is not None:
            update(directory, slug, lambda s: s.update(returning={'version': version, 'sha': previous['sha'], 'again': again, 'steps': {}}))
        try:
            if site is not None:
                config = _site_at(folder, previous['sha'], state, deliverable)
                progress('deploy', 'running')
                def checking():
                    progress('deploy', 'done')
                    progress('online', 'running')
                _put_online(folder, previous['sha'], version, config, config['deploy'], config['url'], checking)
                progress('online', 'done')
                if again:
                    return update(directory, slug, lambda s: s.update(returning=None, last={'kind': 'back', 'from': None, 'to': version}))
                progress('stable', 'running')
            with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temp:
                clone = str(Path(temp) / 'repo')
                _clone(folder, clone)
                target = git(clone, 'commit-tree', tree(clone, previous['sha']), '-p', stable, input=f'Back to v{version}\n')
                ref = f'refs/heads/{stable_branch(deliverable)}'
                git(clone, 'push', f'--force-with-lease={ref}:{stable or ""}', 'origin', f'{target}:{ref}')
        except (OSError, ValueError, subprocess.SubprocessError) as exc:
            if site is None:
                raise ReleaseError('stable', str(exc)) from exc
            failed = {'kind': 'back_failed', 'to': version, 'error': getattr(exc, 'key', 'stable'),
                      'error_args': getattr(exc, 'params', {}), 'detail': getattr(exc, 'detail', str(exc))}
            return update(directory, slug, lambda s: s.update(returning=None, last=failed))
        def finish(s):
            s['history'] = s['history'][:s['history'].index(previous) + 1]
            s.update(stable_commit=target, returning=None, last={'kind': 'back', 'from': current, 'to': version})
        return update(directory, slug, finish)