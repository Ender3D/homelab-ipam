import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

BACKUP_FILE = os.environ.get("IPAM_BACKUP_FILE", os.path.join(os.path.dirname(__file__), "ipam-data.json"))
PORT = int(os.environ.get("IPAM_PORT", 5010))

class IPAMHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/api/data":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            if os.path.exists(BACKUP_FILE):
                with open(BACKUP_FILE, "r", encoding="utf-8") as f:
                    self.wfile.write(f.read().encode("utf-8"))
            else:
                self.wfile.write(b"null")
        else:
            super().do_GET()

    def do_POST(self):
        if self.path == "/api/data":
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length).decode("utf-8")
            try:
                parsed = json.loads(body)
                os.makedirs(os.path.dirname(BACKUP_FILE), exist_ok=True)
                with open(BACKUP_FILE, "w", encoding="utf-8") as f:
                    json.dump(parsed, f, indent=2)
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(b'{"status":"ok"}')
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(str(e).encode("utf-8"))

if __name__ == "__main__":
    print(f"Serving IPAM on port {PORT} -> {BACKUP_FILE}")
    ThreadingHTTPServer(("0.0.0.0", PORT), IPAMHandler).serve_forever()
