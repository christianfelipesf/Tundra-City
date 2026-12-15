"""Servidor local para testar o jogo sem erro de CORS.

Módulos ES (type="module") não funcionam abrindo o index.html
com duplo clique (file://). Rode este servidor e abra o endereço
http://localhost:8000 no navegador.
"""
import http.server
import functools
import os

PORT = 8000
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

class Handler(http.server.SimpleHTTPRequestHandler):
    # Garante o MIME correto dos módulos JS em qualquer plataforma
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
    }

    def end_headers(self):
        # Sem cache durante o desenvolvimento do jogo
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        print(f"[{self.address_string()}] {fmt % args}")

if __name__ == "__main__":
    handler = functools.partial(Handler, directory=BASE_DIR)
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler) as httpd:
        print(f"Servindo {BASE_DIR}")
        print(f"Abra no navegador: http://localhost:{PORT}/index.html")
        print("Pressione Ctrl+C para parar.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServidor encerrado.")
