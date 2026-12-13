"""Se encarga de inicializar la base de datos y las tablas desde database/esquema.sql, crear el pool de conexiones (MySQLConnectionPool), 
traducir errores comunes de MySQL a mensajes comprensibles y ofrecer helpers (consultar, una, ejecutar)."""
import os
import re
from contextlib import contextmanager

try:
    import mysql.connector
    from mysql.connector import errors, pooling
except ImportError:                                  
    mysql = None

from . import config
from .errores import ErrorBaseDatos

ESQUEMA = os.path.join(config.RAIZ, "database", "esquema.sql")
_pool = None


def _parametros(con_base=True):
    p = dict(host=config.DB_HOST, port=config.DB_PORT, user=config.DB_USER, password=config.DB_PASSWORD,
             charset="utf8mb4", collation="utf8mb4_unicode_ci", connection_timeout=5, use_pure=True)
    if con_base:
        p["database"] = config.DB_NAME
    return p


def _explicar(e):
    """Convierte el error del conector en una explicación que un estudiante pueda resolver."""
    n = getattr(e, "errno", None)
    if n == 1045:
        return "MySQL rechazó el usuario o la clave. Revisa DB_USER y DB_PASSWORD en el archivo .env."
    if n in (2003, 2002, 2055) or "Can't connect" in str(e):
        return (f"No se pudo conectar a MySQL en {config.DB_HOST}:{config.DB_PORT}. "
                "¿Está encendido el servidor MySQL (XAMPP, MySQL Workbench o el servicio de Windows)?")
    if n == 1044:
        return f"El usuario «{config.DB_USER}» no tiene permiso para crear/usar la base «{config.DB_NAME}»."
    return f"Error de MySQL: {e}"


def _sentencias(texto):
    sin_comentarios = "\n".join(l for l in texto.splitlines() if not l.strip().startswith("--"))
    return [s.strip() for s in sin_comentarios.split(";") if s.strip()]


def inicializar():
    """Crea la base de datos y las tablas si no existen. Debe llamarse una vez al arrancar."""
    global _pool
    if mysql is None:
        raise ErrorBaseDatos("Falta el conector de MySQL. En la terminal ejecuta:  pip install -r requirements.txt")
    if not re.fullmatch(r"[A-Za-z0-9_]{1,64}", config.DB_NAME):
        raise ErrorBaseDatos("DB_NAME solo puede tener letras, números y guion bajo.")
    try:
        con = mysql.connector.connect(**_parametros(False))
    except errors.Error as e:
        raise ErrorBaseDatos(_explicar(e)) from e
    try:
        cur = con.cursor()
        cur.execute(f"CREATE DATABASE IF NOT EXISTS `{config.DB_NAME}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
        cur.execute(f"USE `{config.DB_NAME}`")
        with open(ESQUEMA, encoding="utf-8") as f:
            for s in _sentencias(f.read()):
                if not re.match(r"(CREATE DATABASE|USE)\b", s, re.I):   
                    cur.execute(s)
        con.commit()
    except errors.Error as e:
        raise ErrorBaseDatos(_explicar(e)) from e
    finally:
        con.close()
    _pool = pooling.MySQLConnectionPool(pool_name="cryptosim", pool_size=10, **_parametros())


def _conexion():
    if _pool is None:
        raise ErrorBaseDatos("La base de datos no está inicializada.")
    try:
        return _pool.get_connection()
    except pooling.PoolError:                         
        return mysql.connector.connect(**_parametros())


@contextmanager
def transaccion():
    """Entrega un cursor; hace commit si todo sale bien y rollback si algo falla (todo o nada)."""
    try:
        con = _conexion()
    except errors.Error as e:
        raise ErrorBaseDatos(_explicar(e)) from e
    try:
        cur = con.cursor(dictionary=True)
        yield cur
        con.commit()
    except errors.IntegrityError:
        con.rollback()
        raise
    except errors.Error as e:
        con.rollback()
        raise ErrorBaseDatos(_explicar(e)) from e
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()


def consultar(sql, params=()):
    with transaccion() as cur:
        cur.execute(sql, params)
        return cur.fetchall()


def una(sql, params=()):
    filas = consultar(sql, params)
    return filas[0] if filas else None


def ejecutar(sql, params=()):
    with transaccion() as cur:
        cur.execute(sql, params)
        return cur.lastrowid


IntegrityError = errors.IntegrityError if mysql else Exception
