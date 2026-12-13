"""Servidor HTTP y API REST del simulador: 
sirve los archivos estáticos del frontend y procesa las rutas /api/* con control de sesión mediante cookies y respuestas JSON."""
import json
import mimetypes
import os
import re
import threading
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from .datos import SALDO_INICIAL
from . import repositorio as repo
from .errores import ErrorAuth, ErrorBaseDatos, ErrorOperacion
from .mercado import Juegos
from .usuarios import DURACION_SESION, Usuarios

FRONTEND = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend")

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("image/png", ".png")


def crear_servidor(puerto):
    usuarios, juegos, cerrojo = Usuarios(), Juegos(), threading.Lock()

    # rutas públicas (sin sesión). Devuelven un dict o (dict, token_de_sesion) 
    def registro(d, s, u):
        usr, token = usuarios.registrar(d.get("nombre"), d.get("cedula"), d.get("correo"), d.get("clave"), d["_ip"])
        return {"usuario": usuarios.publico(usr), "bono": SALDO_INICIAL}, token

    def login(d, s, u):
        usr, token = usuarios.entrar(d.get("correo"), d.get("clave"), d["_ip"])
        return {"usuario": usuarios.publico(usr)}, token

    def logout(d, s, u):
        return {"ok": True}, ""

    def yo(d, s, u):
        if not u:
            raise ErrorAuth("No has iniciado sesión.")
        return {"usuario": usuarios.publico(u)}

    # rutas privadas  
    def estado(d, s, u):
        return juegos.de(u).estado(s)

    def iniciar(d, s, u):
        j = juegos.de(u)
        j.iniciar(d.get("dur"))
        return j.estado(s)

    def tick(d, s, u):
        j = juegos.de(u)
        j.avanzar()
        return j.estado(s)

    def terminar(d, s, u):
        j = juegos.de(u)
        j.terminar()
        return j.estado(s)

    def reiniciar(d, s, u):
        j = juegos.de(u)
        j.reiniciar_cuenta()
        return j.estado(s)

    def comprar(d, s, u):
        j = juegos.de(u)
        j.comprar(s, d.get("qty"))
        return j.estado(s)

    def vender(d, s, u):
        j = juegos.de(u)
        j.vender(s, d.get("qty"))
        return j.estado(s)

    def ver_historial(d, s, u):
        return {"rondas": juegos.de(u).historial()}

    def borrar_historial(d, s, u):
        juegos.de(u).borrar_historial()
        return {"rondas": []}

    def ver_progreso(d, s, u):
        return {"progreso": repo.progreso(u["id"])}

    def guardar_progreso(d, s, u):
        clave, puntaje = d.get("clave"), d.get("puntaje")
        if not isinstance(clave, str) or not re.fullmatch(r"[a-z0-9_:-]{1,60}", clave):
            raise ValueError
        if puntaje is not None and (isinstance(puntaje, bool) or not isinstance(puntaje, int) or not 0 <= puntaje <= 100):
            raise ValueError
        repo.marcar_progreso(u["id"], clave, puntaje)
        return {"ok": True}

    publicas = {("POST", "/api/registro"): registro, ("POST", "/api/login"): login,
                ("POST", "/api/logout"): logout, ("GET", "/api/yo"): yo}
    privadas = {("GET", "/api/estado"): estado, ("POST", "/api/iniciar"): iniciar, ("POST", "/api/tick"): tick,
                ("POST", "/api/terminar"): terminar, ("POST", "/api/reiniciar"): reiniciar,
                ("POST", "/api/comprar"): comprar, ("POST", "/api/vender"): vender,
                ("GET", "/api/historial"): ver_historial, ("DELETE", "/api/historial"): borrar_historial,
                ("GET", "/api/progreso"): ver_progreso, ("POST", "/api/progreso"): guardar_progreso}

    def texto_cookie(token):
        if token:
            return f"sid={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={DURACION_SESION}"
        return "sid=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0"

    class Manejador(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=FRONTEND, **kwargs)

        def log_message(self, *args):  # consola limpia
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            super().end_headers()

        def _responder(self, codigo, datos, cookie=None):
            cuerpo = json.dumps(datos, ensure_ascii=False).encode("utf-8")
            self.send_response(codigo)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(cuerpo)))
            if cookie is not None:
                self.send_header("Set-Cookie", cookie)
            self.end_headers()
            self.wfile.write(cuerpo)

        def _token(self):
            c = SimpleCookie(self.headers.get("Cookie", ""))
            return c["sid"].value if "sid" in c else None

        def _api(self, metodo):
            url = urlparse(self.path)
            publica = publicas.get((metodo, url.path))
            funcion = publica or privadas.get((metodo, url.path))
            if funcion is None:
                return self._responder(404, {"error": "Ruta no encontrada."})
            try:
                largo = int(self.headers.get("Content-Length") or 0)
                if largo > 100_000:
                    return self._responder(413, {"error": "Datos demasiado grandes."})
                datos = json.loads(self.rfile.read(largo) or b"{}") if largo else {}
                if not isinstance(datos, dict):
                    raise ValueError
                sym = datos.get("sym") or parse_qs(url.query).get("sym", [None])[0]
                datos["_ip"] = self.client_address[0]          # lo pone el servidor, nunca el navegador
                token = self._token()
                usuario = usuarios.por_token(token)
                if publica:
                    resp = funcion(datos, sym, usuario)
                    if metodo == "POST" and url.path == "/api/logout":
                        usuarios.salir(token, datos["_ip"])
                else:
                    if not usuario:
                        raise ErrorAuth("Inicia sesión para continuar.")
                    with cerrojo:
                        resp = funcion(datos, sym, usuario)
                if isinstance(resp, tuple):
                    return self._responder(200, resp[0], texto_cookie(resp[1]))
                self._responder(200, resp)
            except ErrorAuth as e:
                self._responder(401, {"error": str(e)})
            except ErrorBaseDatos as e:
                print("Error de base de datos:", e)
                self._responder(503, {"error": "No se pudo usar la base de datos. Revisa que MySQL esté encendido."})
            except ErrorOperacion as e:
                self._responder(400, {"error": str(e)})
            except (ValueError, TypeError, AttributeError):
                self._responder(400, {"error": "Datos inválidos."})
            except Exception as e:  # error inesperado
                print("Error interno:", repr(e))
                self._responder(500, {"error": "Error interno del servidor. Revisa la terminal."})

        def do_GET(self):
            self._api("GET") if self.path.startswith("/api/") else super().do_GET()

        def do_POST(self):
            self._api("POST")

        def do_DELETE(self):
            self._api("DELETE")

    return ThreadingHTTPServer(("127.0.0.1", puerto), Manejador)
