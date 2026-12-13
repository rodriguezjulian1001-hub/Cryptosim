"""Punto de entrada de CryptoSim: inicializa MySQL y las tablas, busca un puerto libre, arranca el servidor web/API y abre el navegador."""
import sys
import threading
import webbrowser

from backend import db
from backend.errores import ErrorBaseDatos
from backend.servidor import crear_servidor

def main():
    try:
        db.inicializar()        # Crea la BD "cryptosim" y sus tablas si aún no existen
    except ErrorBaseDatos as e:
        print(f"\n[ERROR] No se pudo conectar con la base de datos: {e}\n")
        print("Revisa estos pasos antes de volver a ejecutar:")
        print("  1. Instala las dependencias: pip install -r requirements.txt")
        print("  2. Crea tu archivo .env a partir de .env.example y configura tus datos de MySQL")
        print("  3. Asegúrate de que el servicio de MySQL esté encendido")
        return 1
    servidor = None
    for puerto in range(8000, 8020):        # busca el primer puerto libre
        try:
            servidor = crear_servidor(puerto)
            break
        except OSError:
            continue
    if servidor is None:
        print("No se encontró un puerto libre entre 8000 y 8019.")
        return 1
    url = f"http://127.0.0.1:{puerto}"
    print(f"CryptoSim en {url}  (Ctrl+C para detener)")
    print("Base de datos MySQL conectada: las cuentas, inversiones e historial se guardan.")
    if "--no-abrir" not in sys.argv:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")
    finally:
        servidor.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())