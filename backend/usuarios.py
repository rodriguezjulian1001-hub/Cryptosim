"""Cuentas y sesiones guardadas en MySQL.

- La clave se guarda con PBKDF2-SHA256 y una sal aleatoria (nunca en texto plano).
- El token de sesión viaja en una cookie; en la base solo se guarda su SHA-256.
- Tras 5 claves incorrectas seguidas, la cuenta se bloquea 15 minutos.
- Se mantiene un caché de 30 segundos para no consultar la base en cada petición.
"""
import hashlib
import hmac
import re
import secrets
import threading
import time

from . import repositorio as repo
from .db import IntegrityError
from .errores import ErrorOperacion

DURACION_SESION = 7 * 24 * 3600          
MAX_INTENTOS, BLOQUEO_MINUTOS = 5, 15
ITERACIONES = 200_000
CACHE_SEGUNDOS = 30                     


def hashear(clave):
    sal = secrets.token_bytes(16)
    h = hashlib.pbkdf2_hmac("sha256", clave.encode("utf-8"), sal, ITERACIONES)
    return f"pbkdf2_sha256${ITERACIONES}${sal.hex()}${h.hex()}"


def verificar(clave, guardado):
    try:
        _, it, sal, h = guardado.split("$")
        calc = hashlib.pbkdf2_hmac("sha256", clave.encode("utf-8"), bytes.fromhex(sal), int(it))
        return hmac.compare_digest(calc.hex(), h)
    except (ValueError, AttributeError):
        return False


_FALSO = hashear("clave-falsa")         

def validar_registro(nombre, cedula, correo, clave):
    nombre = " ".join(str(nombre or "").split())
    cedula = str(cedula or "").strip()
    correo = str(correo or "").strip().lower()
    clave = str(clave or "")
    if not re.fullmatch(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'’ .-]{2,100}", nombre):
        raise ErrorOperacion("Escribe tu nombre (solo letras y espacios).")
    if not re.fullmatch(r"\d{6,12}", cedula):
        raise ErrorOperacion("La cédula debe tener entre 6 y 12 números, sin puntos ni espacios.")
    if len(correo) > 120 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", correo):
        raise ErrorOperacion("Escribe un correo electrónico válido.")
    if not 8 <= len(clave) <= 128:
        raise ErrorOperacion("La clave debe tener entre 8 y 128 caracteres.")
    return nombre, cedula, correo, clave


class Usuarios:
    def __init__(self):
        self.cerrojo = threading.Lock()
        self.cache = {}                   # hash del token -> (usuario, hasta cuándo es válido el dato)

    @staticmethod
    def publico(u):
        return {"id": u["id"], "nombre": u["nombre"], "correo": u["correo"]}

    @staticmethod
    def _hash_token(token):
        return hashlib.sha256(token.encode("utf-8")).hexdigest()

    def _sesion(self, usuario):
        token = secrets.token_urlsafe(32)
        repo.crear_sesion(usuario["id"], self._hash_token(token), DURACION_SESION)
        return token

    def registrar(self, nombre, cedula, correo, clave, ip=None):
        nombre, cedula, correo, clave = validar_registro(nombre, cedula, correo, clave)
        repetido = repo.existe(correo, cedula)
        if repetido == "correo":
            raise ErrorOperacion("Ese correo ya está en uso. Inicia sesión con él.")
        if repetido == "cedula":
            raise ErrorOperacion("Esa cédula ya tiene una cuenta. Inicia sesión con tu correo.")
        try:
            uid = repo.crear_usuario(nombre, cedula, correo, hashear(clave), ip)
        except IntegrityError as e:       
            raise ErrorOperacion("Esa cédula ya tiene una cuenta." if "cedula" in str(e).lower()
                                 else "Ese correo ya está en uso. Inicia sesión con él.") from e
        usuario = {"id": uid, "nombre": nombre, "correo": correo}
        return usuario, self._sesion(usuario)

    def entrar(self, correo, clave, ip=None):
        correo = " ".join(str(correo or "").split()).lower()[:120]
        clave = str(clave or "")
        if not correo or not clave:
            raise ErrorOperacion("Escribe tu correo y tu clave.")
        fila = repo.usuario_por_correo(correo)
        if fila and fila["bloqueo_seg"] > 0:
            minutos = -(-int(fila["bloqueo_seg"]) // 60)
            raise ErrorOperacion(f"Demasiados intentos fallidos. Intenta de nuevo en {minutos} min.")
        if not verificar(clave, fila["clave_hash"] if fila else _FALSO) or not fila:
            if fila:
                bloqueada = repo.registrar_fallo(fila["id"], MAX_INTENTOS, BLOQUEO_MINUTOS)
                repo.anotar_acceso(fila["id"], correo, "bloqueo" if bloqueada else "login_fallido", ip)
                if bloqueada:
                    raise ErrorOperacion(f"Demasiados intentos fallidos. La cuenta se bloqueó {BLOQUEO_MINUTOS} minutos.")
            raise ErrorOperacion("Correo o clave incorrectos.")
        repo.entrada_correcta(fila["id"])
        repo.anotar_acceso(fila["id"], correo, "login", ip)
        usuario = {"id": fila["id"], "nombre": fila["nombre"], "correo": fila["correo"]}
        return usuario, self._sesion(usuario)

    def por_token(self, token):
        if not token:
            return None
        h = self._hash_token(token)
        with self.cerrojo:
            en_cache = self.cache.get(h)
            if en_cache and en_cache[1] > time.monotonic():
                return en_cache[0]
        usuario = repo.usuario_por_sesion(h)
        with self.cerrojo:
            if usuario:
                self.cache[h] = (usuario, time.monotonic() + CACHE_SEGUNDOS)
            else:
                self.cache.pop(h, None)
        return usuario

    def salir(self, token, ip=None):
        if not token:
            return
        h = self._hash_token(token)
        with self.cerrojo:
            en_cache = self.cache.pop(h, None)
        usuario = en_cache[0] if en_cache else repo.usuario_por_sesion(h)
        repo.borrar_sesion(h)
        if usuario:
            repo.anotar_acceso(usuario["id"], usuario["correo"], "logout", ip)
