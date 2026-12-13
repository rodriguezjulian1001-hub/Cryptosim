"""Capa de acceso a datos en MySQL:
centraliza las consultas y transacciones para usuarios, sesiones, cuentas, rondas, operaciones y progreso educativo."""
from . import db
from .datos import SALDO_INICIAL

f = float


def crear_usuario(nombre, cedula, correo, clave_hash, ip):
    """Crea el usuario, su cuenta con el saldo inicial y deja constancia del registro (todo o nada)."""
    with db.transaccion() as cur:
        cur.execute("INSERT INTO usuarios (nombre, cedula, correo, clave_hash, ultimo_acceso) "
                    "VALUES (%s, %s, %s, %s, UTC_TIMESTAMP())", (nombre, cedula, correo, clave_hash))
        uid = cur.lastrowid
        cur.execute("INSERT INTO cuentas (usuario_id, saldo) VALUES (%s, %s)", (uid, SALDO_INICIAL))
        cur.execute("INSERT INTO accesos (usuario_id, correo, evento, ip) VALUES (%s, %s, 'registro', %s)",
                    (uid, correo, ip))
        return uid


def existe(correo, cedula):
    """Devuelve 'correo', 'cedula' o None según qué dato ya está registrado."""
    fila = db.una("SELECT correo FROM usuarios WHERE correo = %s", (correo,))
    if fila:
        return "correo"
    return "cedula" if db.una("SELECT id FROM usuarios WHERE cedula = %s", (cedula,)) else None


def usuario_por_correo(correo):
    return db.una("SELECT id, nombre, correo, clave_hash, intentos_fallidos, "
                  "GREATEST(0, IFNULL(TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), bloqueado_hasta), 0)) AS bloqueo_seg "
                  "FROM usuarios WHERE correo = %s", (correo,))


def registrar_fallo(uid, maximo, minutos):
    """Suma un intento fallido; al llegar al máximo bloquea la cuenta unos minutos. Devuelve True si quedó bloqueada."""
    with db.transaccion() as cur:
        cur.execute("UPDATE usuarios SET intentos_fallidos = intentos_fallidos + 1 WHERE id = %s", (uid,))
        cur.execute("SELECT intentos_fallidos FROM usuarios WHERE id = %s", (uid,))
        bloquear = cur.fetchone()["intentos_fallidos"] >= maximo
        if bloquear:
            cur.execute("UPDATE usuarios SET intentos_fallidos = 0, "
                        "bloqueado_hasta = DATE_ADD(UTC_TIMESTAMP(), INTERVAL %s MINUTE) WHERE id = %s", (minutos, uid))
        return bloquear


def entrada_correcta(uid):
    """Limpia los intentos fallidos y marca el momento del último acceso."""
    db.ejecutar("UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL, "
                "ultimo_acceso = UTC_TIMESTAMP() WHERE id = %s", (uid,))


def anotar_acceso(uid, correo, evento, ip):
    db.ejecutar("INSERT INTO accesos (usuario_id, correo, evento, ip) VALUES (%s, %s, %s, %s)",
                (uid, correo[:120], evento, ip))


def crear_sesion(uid, token_hash, segundos):
    with db.transaccion() as cur:
        cur.execute("DELETE FROM sesiones WHERE expira_en <= UTC_TIMESTAMP()")        
        cur.execute("INSERT INTO sesiones (token_hash, usuario_id, expira_en) "
                    "VALUES (%s, %s, DATE_ADD(UTC_TIMESTAMP(), INTERVAL %s SECOND))", (token_hash, uid, segundos))


def usuario_por_sesion(token_hash):
    return db.una("SELECT u.id, u.nombre, u.correo FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id "
                  "WHERE s.token_hash = %s AND s.expira_en > UTC_TIMESTAMP()", (token_hash,))


def borrar_sesion(token_hash):
    db.ejecutar("DELETE FROM sesiones WHERE token_hash = %s", (token_hash,))


def cargar_cuenta(uid):
    """Saldo, portafolio y últimos precios guardados del usuario."""
    with db.transaccion() as cur:
        cur.execute("SELECT saldo FROM cuentas WHERE usuario_id = %s", (uid,))
        fila = cur.fetchone()
        if fila is None:                                                                 
            cur.execute("INSERT INTO cuentas (usuario_id, saldo) VALUES (%s, %s)", (uid, SALDO_INICIAL))
            saldo = f(SALDO_INICIAL)
        else:
            saldo = f(fila["saldo"])
        cur.execute("SELECT simbolo, cantidad, costo FROM posiciones WHERE usuario_id = %s", (uid,))
        pos = cur.fetchall()
        cur.execute("SELECT simbolo, precio FROM precios_guardados WHERE usuario_id = %s", (uid,))
        precios = cur.fetchall()
    return {"saldo": saldo, "tenencia": {p["simbolo"]: int(p["cantidad"]) for p in pos},
            "costo": {p["simbolo"]: f(p["costo"]) for p in pos},
            "precios": {p["simbolo"]: f(p["precio"]) for p in precios}}


def guardar_operacion(uid, saldo, simbolo, cantidad, costo, op):
    """Guarda una compra o venta completa: saldo, portafolio y movimiento (todo o nada)."""
    with db.transaccion() as cur:
        cur.execute("UPDATE cuentas SET saldo = %s WHERE usuario_id = %s", (round(saldo, 2), uid))
        if cantidad > 0:
            cur.execute("INSERT INTO posiciones (usuario_id, simbolo, cantidad, costo) VALUES (%s, %s, %s, %s) "
                        "ON DUPLICATE KEY UPDATE cantidad = VALUES(cantidad), costo = VALUES(costo)",
                        (uid, simbolo, cantidad, round(costo, 2)))
        else:
            cur.execute("DELETE FROM posiciones WHERE usuario_id = %s AND simbolo = %s", (uid, simbolo))
        cur.execute("INSERT INTO operaciones (usuario_id, tick, tipo, simbolo, nombre, tipo_activo, cantidad, precio, monto, ganancia) "
                    "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
                    (uid, op["tick"], op["tipo"], op["sym"], op["nombre"], op["t"], op["qty"],
                     op["precio"], round(op["monto"], 2), round(op["ganancia"], 2)))


def guardar_ronda(uid, r, precios):
    """Guarda la ronda terminada, enlaza sus operaciones y recuerda los últimos precios."""
    with db.transaccion() as cur:
        cur.execute("INSERT INTO rondas (usuario_id, duracion, tiempo, patrimonio_inicial, patrimonio_final, ganancia, "
                    "porcentaje, mejor_activo, mejor_cambio) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
                    (uid, r["dur"], r["tiempo"], round(r["inicial"], 2), round(r["final"], 2), round(r["ganancia"], 2),
                     round(r["pct"], 6), r["mejor"]["n"][:60], round(r["mejor"]["cambio"], 6)))
        rid = cur.lastrowid
        cur.execute("UPDATE operaciones SET ronda_id = %s WHERE usuario_id = %s AND ronda_id IS NULL", (rid, uid))
        cur.executemany("INSERT INTO precios_guardados (usuario_id, simbolo, precio) VALUES (%s, %s, %s) "
                        "ON DUPLICATE KEY UPDATE precio = VALUES(precio)",
                        [(uid, s, round(p, 6)) for s, p in precios.items()])


def reiniciar_cuenta(uid):
    with db.transaccion() as cur:
        cur.execute("UPDATE cuentas SET saldo = %s WHERE usuario_id = %s", (SALDO_INICIAL, uid))
        cur.execute("DELETE FROM posiciones WHERE usuario_id = %s", (uid,))
        cur.execute("DELETE FROM precios_guardados WHERE usuario_id = %s", (uid,))


def historial(uid):
    """Rondas terminadas con sus operaciones, en el mismo formato que usa la pantalla."""
    with db.transaccion() as cur:
        cur.execute("SELECT * FROM rondas WHERE usuario_id = %s ORDER BY id", (uid,))
        rondas = cur.fetchall()
        cur.execute("SELECT * FROM operaciones WHERE usuario_id = %s AND ronda_id IS NOT NULL ORDER BY id", (uid,))
        ops = cur.fetchall()
    por_ronda = {}
    for o in ops:
        por_ronda.setdefault(o["ronda_id"], []).append(
            {"tick": o["tick"], "tipo": o["tipo"], "sym": o["simbolo"], "nombre": o["nombre"], "t": o["tipo_activo"],
             "qty": int(o["cantidad"]), "monto": f(o["monto"]), "ganancia": f(o["ganancia"]), "precio": f(o["precio"])})
    return [{"dur": r["duracion"], "tiempo": f(r["tiempo"]), "inicial": f(r["patrimonio_inicial"]),
             "final": f(r["patrimonio_final"]), "ganancia": f(r["ganancia"]), "pct": f(r["porcentaje"]),
             "mejor": {"n": r["mejor_activo"], "cambio": f(r["mejor_cambio"])}, "ops": por_ronda.get(r["id"], []),
             "gananciaTotal": f(r["patrimonio_final"]) - SALDO_INICIAL, "fecha": r["terminada_en"].strftime("%Y-%m-%d %H:%M:%S")}
            for r in rondas]


def borrar_historial(uid):
    db.ejecutar("DELETE FROM rondas WHERE usuario_id = %s", (uid,))      


MAX_CLAVES = 200


def progreso(uid):
    return {r["clave"]: r["puntaje"] for r in
            db.consultar("SELECT clave, puntaje FROM progreso WHERE usuario_id = %s", (uid,))}


def marcar_progreso(uid, clave, puntaje=None):
    with db.transaccion() as cur:
        cur.execute("SELECT COUNT(*) AS n FROM progreso WHERE usuario_id = %s", (uid,))
        if cur.fetchone()["n"] >= MAX_CLAVES:
            return
        cur.execute("INSERT INTO progreso (usuario_id, clave, puntaje) VALUES (%s, %s, %s) "
                    "ON DUPLICATE KEY UPDATE puntaje = GREATEST(IFNULL(puntaje, 0), IFNULL(VALUES(puntaje), 0))",
                    (uid, clave, puntaje))
