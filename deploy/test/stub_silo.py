"""A stand-in for Silo: an HTML page, a JSON answer, and a file served in ranges."""
import http.server
import sys

PAGE = b"<!doctype html><html><head><title>Silo</title></head><body>silo</body></html>"
MEDIA = bytes(range(256)) * 4


class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send(self, status, ctype, body, extra=None):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/api/"):
            return self.send(200, "application/json", b'{"head":"</head>"}')
        if self.path == "/media.bin":
            rng = self.headers.get("Range")
            if rng:
                start, end = (int(x) for x in rng.split("=")[1].split("-"))
                part = MEDIA[start : end + 1]
                return self.send(206, "application/octet-stream", part,
                                 {"Content-Range": f"bytes {start}-{end}/{len(MEDIA)}"})
            return self.send(200, "application/octet-stream", MEDIA)
        self.send(200, "text/html; charset=utf-8", PAGE)


http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), Handler).serve_forever()
