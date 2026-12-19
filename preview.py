"""Run with python preview.py [port] [--open]. Stop with Ctrl+C."""

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote
import webbrowser


ROOT = Path(__file__).resolve().parent


class Preview(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".woff2": "font/woff2",
    }

    def translate_path(self, path):
        return str(self.asset)

    def send_head(self):
        path = unquote(self.path.split("?", 1)[0].split("#", 1)[0])
        name = "index.html" if path == "/" else path.removeprefix("/")
        parts = name.split("/")
        public = (
            name in {"index.html", "styles.css"}
            or (len(parts) == 1 and name.endswith(".js"))
            or parts[0] in {"assets", "fonts", "images"}
        )
        if public and not any(c in name for c in "\\:\x00") and all(
            p and not p.startswith(".") and not p.endswith((" ", ".")) for p in parts
        ):
            try:
                self.asset = ROOT / name
                if self.asset.resolve() == self.asset and self.asset.is_file():
                    return super().send_head()
            except (OSError, RuntimeError):
                pass
        self.send_error(404)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("port", nargs="?", type=int, default=4173)
    parser.add_argument("--open", action="store_true", help="Open the default browser")
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Preview) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Preview at {url}  (Ctrl+C to stop)", flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
