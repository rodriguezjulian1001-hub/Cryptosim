"""Clasifica los fallos de la aplicación en errores de operación/validación
(HTTP 400), falta o vencimiento de sesión (HTTP 401) y errores de conexión o
consulta a MySQL (HTTP 503)."""


class ErrorOperacion(Exception):
    """Dato inválido, saldo insuficiente, ronda terminada, etc. (HTTP 400)."""


class ErrorAuth(ErrorOperacion):
    """El usuario no ha iniciado sesión (HTTP 401)."""


class ErrorBaseDatos(Exception):
    """No se pudo usar MySQL (apagado, datos de conexión incorrectos, etc.). HTTP 503."""
