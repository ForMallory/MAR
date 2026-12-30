"""Local preview. Serve only the public assets."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
from teacher import KEY, MAX_BODY, dispatch

ROOT = Path(__file__).parent
CONFIG = {"cloud": bool(KEY)}

PUBLIC = {"repair.js":"text/javascript", "mentor.js":"text/javascript", "directions.webp": "image/webp", "hero.webp": "image/webp", "index.html": "text/html", "style.css": "text/css",
          "editor.js": "text/javascript", "studio.js": "text/javascript", "pro.js": "text/javascript", "scene.js": "text/javascript"}


class Site(BaseHTTPRequestHandler):
    def send_json(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type","application/json")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.path != "/api/teach" or self.headers.get_content_type() != "application/json":
            return self.send_error(400)
        length=self.headers.get("Content-Length","")
        if not length.isdigit() or not 0 < int(length) <= MAX_BODY:
            return self.send_error(413)
        self.send_json(*dispatch(self.rfile.read(int(length))))

    def do_GET(self):
        if self.path == "/api/config":
            return self.send_json(200, CONFIG)
        name = self.path.split("?", 1)[0][1:] or "index.html"
        if name not in PUBLIC:
            self.send_error(404)
            return
        data = Path(__file__).with_name(name).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", PUBLIC[name] + ("; charset=utf-8" if PUBLIC[name].startswith("text/") else ""))
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    print("MAR  http://127.0.0.1:8000", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 8000), Site).serve_forever()
