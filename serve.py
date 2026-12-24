# serve.py: a tiny local web server for development.
# It works like `python3 -m http.server 8000`, but tells the browser NOT to cache files,
# so after you change or replace a file, a normal refresh always loads the new version.
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')    # "always ask the server again"
        super().end_headers()

if __name__ == '__main__':
    print('Open http://localhost:8000   (press Ctrl+C to stop)')
    ThreadingHTTPServer(('', 8000), NoCache).serve_forever()
