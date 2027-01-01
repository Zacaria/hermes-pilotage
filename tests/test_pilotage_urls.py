import importlib.util
from pathlib import Path

import pytest

spec = importlib.util.spec_from_file_location('pilotage_urls_test', Path(__file__).resolve().parents[1] / 'dashboard/pilotage_urls.py')
urls = importlib.util.module_from_spec(spec)
spec.loader.exec_module(urls)


@pytest.mark.parametrize('url', ['file:///etc/passwd', 'javascript:alert(1)', 'ftp://example.com/', 'https://user:pw@example.com/'])
def test_invalid_web_url(url):
    assert urls.web_url(url) is None


def test_web_url_acceptance():
    assert urls.web_url(' https://example.com/x ') == 'https://example.com/x'


@pytest.mark.parametrize('url', [
    'http://169.254.169.254/latest/meta-data', 'http://127.0.0.1/',
    'http://[::1]/', 'http://10.0.0.1/', 'http://192.168.1.5/',
    'http://[::ffff:127.0.0.1]/', 'http://100.64.0.1/',
])
def test_non_public_url(url):
    assert urls.public_url(url) is None


@pytest.mark.parametrize('path', ['http://169.254.169.254/', 'file:///etc/passwd', '//evil.com/x', '/\\evil.com/x'])
def test_illegal_legal_path(path):
    assert urls.legal_url('https://example.com', path) is None


def test_legal_path_keeps_host_root():
    assert urls.legal_url('https://example.com/app', '/mentions') == 'https://example.com/mentions'


def test_public_resolution_must_be_all_public(monkeypatch):
    monkeypatch.setattr(urls.socket, 'getaddrinfo', lambda *a, **k: [(2, 1, 6, '', ('8.8.8.8', 0)), (2, 1, 6, '', ('127.0.0.1', 0))])
    assert urls.public_url('https://example.com/x') is None
    monkeypatch.setattr(urls.socket, 'getaddrinfo', lambda *a, **k: [(2, 1, 6, '', ('8.8.8.8', 0))])
    assert urls.public_url('https://example.com/x') == 'https://example.com/x'


@pytest.fixture
def server():
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
    from threading import Thread
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path.startswith('/redirect/'):
                self.send_response(302)
                self.send_header('Location', self.path[len('/redirect/'):])
                self.end_headers()
            else:
                self.send_response(200)
                self.send_header('X-Example', 'ok')
                self.end_headers()
                self.wfile.write(b'hello')
        def log_message(self, *args):
            pass
    httpd = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    thread = Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    yield f'http://127.0.0.1:{httpd.server_port}'
    httpd.shutdown()
    thread.join()
    httpd.server_close()


def test_fetch_strict_refuses_loopback(server):
    with pytest.raises(ValueError):
        urls.fetch(server)


def test_fetch_private_server(server):
    status, body, headers = urls.fetch(server, allow_private=True)
    assert (status, body, headers['x-example']) == (200, 'hello', 'ok')


def test_authenticated_open_requires_https_before_connecting(server, monkeypatch):
    def unexpected_connection(*args, **kwargs):
        pytest.fail('opened a connection for an HTTP request')
    monkeypatch.setattr(urls.socket, 'create_connection', unexpected_connection)
    with pytest.raises(ValueError, match='require HTTPS'):
        urls.authenticated_open(urls.urllib.request.Request(server))


def test_authenticated_open_refuses_redirect(server, monkeypatch):
    # Keep urllib's real redirect handling, using the local fixture for transport.
    origin = server.replace('http://', 'https://')
    requests = []
    def local_open(handler, req):
        requests.append(req.full_url)
        return handler.do_open(urls.http.client.HTTPConnection, req)
    monkeypatch.setattr(urls.urllib.request, 'getproxies', dict)
    monkeypatch.setattr(urls.urllib.request.HTTPSHandler, 'https_open', local_open)
    req = urls.urllib.request.Request(origin + '/redirect/' + origin + '/next')
    with pytest.raises(urls.urllib.error.HTTPError) as error:
        urls.authenticated_open(req)
    with error.value as response:
        assert response.code == 302
    assert requests == [req.full_url]


@pytest.mark.parametrize('target', ['http://169.254.169.254/', 'file:///etc/passwd'])
def test_fetch_refuses_redirect(server, monkeypatch, target):
    import socket
    monkeypatch.setattr(urls, 'public_address', lambda ip: ip == '127.0.0.1')
    original = socket.create_connection
    calls = []
    def record(address, *args, **kwargs):
        calls.append(address[0])
        return original(address, *args, **kwargs)
    monkeypatch.setattr(socket, 'create_connection', record)
    with pytest.raises((OSError, ValueError)):
        urls.fetch(server + '/redirect/' + target)
    assert calls == ['127.0.0.1']


def test_peer_rebinding_is_rejected(server, monkeypatch):
    monkeypatch.setattr(urls, 'public_url', lambda value: value)
    with pytest.raises(OSError):
        urls.fetch(server)


def test_https_handler_passes_only_stdlib_arguments(monkeypatch):
    # The stdlib https_open passes context= only; any other keyword breaks every HTTPS fetch.
    seen = {}
    handler = urls._PublicHTTPSHandler()
    monkeypatch.setattr(handler, 'do_open', lambda cls, req, **kw: seen.update(cls=cls, kw=kw))
    handler.https_open(object())
    assert seen == {'cls': urls._PublicHTTPSConnection, 'kw': {'context': handler._context}}


def test_fetch_allow_private_refuses_file(server):
    with pytest.raises(ValueError):
        urls.fetch('file:///etc/passwd', allow_private=True)
    with pytest.raises((OSError, ValueError)):
        urls.fetch(server + '/redirect/file:///etc/passwd', allow_private=True)


def test_frontend_url_guards():
    root = Path(__file__).resolve().parents[1]
    for path in ('desktop/plugin.js', 'dashboard/dist/index.js'):
        text = (root / path).read_text()
        assert 'const webUrl = ' in text
        assert 'item.links.filter(l=>webUrl(l.url)).map(' in text
        assert 'item.links.map((l,i)=>' not in text
