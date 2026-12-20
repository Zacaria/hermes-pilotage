"""URL validation and bounded, proxy-free HTTP fetching for Pilotage."""
import http.client
import ipaddress
import socket
import urllib.error
import urllib.parse
import urllib.request


def web_url(url):
    if not isinstance(url, str):
        return None
    url = url.strip()
    if not url or any(c.isspace() or ord(c) < 32 or ord(c) == 127 or c == '\\' for c in url):
        return None
    try:
        parsed = urllib.parse.urlsplit(url)
        if (parsed.scheme.lower() not in ('http', 'https') or not parsed.hostname
                or '@' in parsed.netloc or parsed.username is not None or parsed.password is not None):
            return None
        _ = parsed.port
    except ValueError:
        return None
    return url


def public_address(ip):
    try:
        address = ipaddress.ip_address(ip.split('%', 1)[0])
        if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped:
            address = address.ipv4_mapped
        return address.is_global and not address.is_multicast
    except (ValueError, AttributeError):
        return False


def public_url(url):
    url = web_url(url)
    if not url:
        return None
    try:
        host = urllib.parse.urlsplit(url).hostname
        addresses = socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)
        return url if addresses and all(public_address(item[4][0]) for item in addresses) else None
    except (OSError, ValueError, UnicodeError):
        return None


def legal_url(site, path):
    site = web_url(site)
    if not site or not isinstance(path, str) or not path.startswith('/') or path.startswith('//') or '\\' in path:
        return None
    try:
        if urllib.parse.urlsplit(path).scheme:
            return None
        result = web_url(urllib.parse.urljoin(site.rstrip('/') + '/', path))
        if not result:
            return None
        a, b = urllib.parse.urlsplit(site), urllib.parse.urlsplit(result)
        return result if (a.scheme, a.netloc) == (b.scheme, b.netloc) else None
    except ValueError:
        return None


class _PublicConnectionMixin:
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        create = self._create_connection

        def checked(*args, **kwargs):
            sock = create(*args, **kwargs)
            try:
                if not public_address(sock.getpeername()[0]):
                    raise OSError('refused non-public HTTP peer')
                return sock
            except BaseException:
                sock.close()
                raise
        self._create_connection = checked


class _PublicHTTPConnection(_PublicConnectionMixin, http.client.HTTPConnection):
    pass


class _PublicHTTPSConnection(_PublicConnectionMixin, http.client.HTTPSConnection):
    pass


class _PublicHTTPHandler(urllib.request.HTTPHandler):
    def http_open(self, req):
        return self.do_open(_PublicHTTPConnection, req)


class _PublicHTTPSHandler(urllib.request.HTTPSHandler):
    def https_open(self, req):
        # Same arguments as the stdlib https_open (3.11-3.14): the context carries hostname checking.
        return self.do_open(_PublicHTTPSConnection, req, context=self._context)


class _RedirectHandler(urllib.request.HTTPRedirectHandler):
    def __init__(self, allow_private):
        self.allow_private = allow_private

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not (web_url(newurl) if self.allow_private else public_url(newurl)):
            raise urllib.error.HTTPError(newurl, code, 'refused redirect target', headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url, *, allow_private=False, timeout=5):
    url = web_url(url) if allow_private else public_url(url)
    if not url:
        raise ValueError('refused HTTP URL')
    opener = urllib.request.OpenerDirector()
    for handler in ((urllib.request.HTTPHandler() if allow_private else _PublicHTTPHandler()),
                    (urllib.request.HTTPSHandler() if allow_private else _PublicHTTPSHandler()),
                    _RedirectHandler(allow_private), urllib.request.HTTPDefaultErrorHandler(),
                    urllib.request.HTTPErrorProcessor()):
        opener.add_handler(handler)
    req = urllib.request.Request(url, headers={'User-Agent': 'hermes-pilotage'})
    with opener.open(req, timeout=timeout) as response:
        return (response.status, response.read(2_000_000).decode('utf-8', 'replace'),
                {k.lower(): v for k, v in response.headers.items()})
