"""
Configuración de conexión a MySQL para el backend.
Resuelve los parámetros de base de datos (host, puerto, usuario, clave y nombre
de la base) buscando primero en variables de entorno del sistema, luego en el
archivo .env de la raíz del proyecto y finalmente usando valores por defecto.
"""
import os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _leer_env():
    datos = {}
    ruta = os.path.join(RAIZ, ".env")
    if os.path.isfile(ruta):
        with open(ruta, encoding="utf-8-sig") as f:
            for linea in f:
                linea = linea.strip()
                if linea and not linea.startswith("#") and "=" in linea:
                    clave, valor = linea.split("=", 1)
                    datos[clave.strip()] = valor.strip().strip('"').strip("'")
    return datos


_env = _leer_env()


def _dato(nombre, defecto):
    return os.environ.get(nombre, _env.get(nombre, defecto))


DB_HOST = _dato("DB_HOST", "127.0.0.1")
DB_PORT = int(_dato("DB_PORT", "3306") or 3306)
DB_USER = _dato("DB_USER", "root")
DB_PASSWORD = _dato("DB_PASSWORD", "")
DB_NAME = _dato("DB_NAME", "cryptosim")
