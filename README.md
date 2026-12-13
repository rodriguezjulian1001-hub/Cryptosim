# CryptoSim · Simulador de Inversiones

Aplicación web educativa para practicar operaciones de compra y venta sobre criptomonedas y acciones en rondas de tiempo simulado, con persistencia de cuentas, portafolio, historial y progreso en MySQL.

Creado por Julián Rodríguez y Nicolás Vargas.

## Características principales
- **Autenticación y sesiones:** Registro e inicio de sesión con contraseñas cifradas (`PBKDF2-SHA256` con sal), bloqueo temporal tras intentos fallidos y control de sesión mediante cookies `HttpOnly`.
- **Simulación de mercado por rondas:** Rondas de 1 a 5 minutos sobre 52 activos (11 criptomonedas y 41 acciones) con saldo inicial de práctica de $10.000.000 COP, noticias, estado de ánimo del mercado y gráfico en `<canvas>`.
- **Persistencia en MySQL:** Guarda saldo, posiciones abiertas, precios continuos entre rondas, historial de rondas, operaciones, registro de accesos y avance educativo.
- **Módulo de aprendizaje:** Guía interactiva inicial de 11 pasos, avisos contextuales, academia con lecciones y evaluación, glosario, calculadora de interés compuesto y sección de consejos.


## Arquitectura del proyecto
- **Frontend (`HTML`, `CSS`, `JavaScript`):** Interfaz de autenticación y simulador, renderizado de gráficos y vistas, consumo de API y guía interactiva.
- **Backend (`Python` + `http.server`):** Servidor HTTP multihilo que sirve el frontend y expone los endpoints `/api/*`, gestiona usuarios/sesiones y ejecuta el motor de simulación.
- **Base de datos (`MySQL`):** Esquema relacional en `database/esquema.sql` inicializado automáticamente al arrancar.


### Cómo ejecutarlo localmente

### Requisitos previos
- Python 3.10+ (recomendado; compatible con entornos actuales del proyecto)
- MySQL 5.7 / 8.x o MariaDB 10.3+ encendido
- Dependencias en `requirements.txt` (`mysql-connector-python>=8.0`)

### Pasos
1. **Enciende MySQL** (XAMPP, MySQL Workbench / MySQL Installer, o el servicio de Windows).
2. En la terminal, dentro de la carpeta `simulador-mercado`:
   ```
   pip install -r requirements.txt
   ```
3. Copia `.env.example` con el nombre `.env` y escribe tu usuario y clave de MySQL:
   ```
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=tu_clave
   DB_NAME=cryptosim
   ```

4. `python main.py`. Se abre http://127.0.0.1:8000.

## Persistencia y reglas de simulación
- **Compras y ventas:** Actualizan saldo, posición y operación en MySQL dentro de una transacción.
- **Cierre de ronda:** Guarda el resumen de la ronda, asocia las operaciones realizadas y conserva los últimos precios de cada activo.
- **Estado en memoria:** El avance en tiempo real de la ronda activa vive en memoria hasta que finaliza o se guarda.
- **Reinicio de cuenta:** Restablece el saldo inicial y limpia posiciones/precios guardados conservando el historial de rondas.

## Estructura de carpetas
```text
simulador-mercado/
├── main.py                  <- PUNTO DE ENTRADA: prepara la base de datos y arranca el servidor
├── requirements.txt         <- mysql-connector-python
├── .env.example             <- copia como .env con los datos de tu MySQL
├── database/esquema.sql     <- tablas (también se puede importar a mano)
├── backend/
│   ├── config.py            <- lee .env
│   ├── db.py                <- conexión MySQL, crea la base y las tablas
│   ├── repositorio.py       <- TODAS las consultas SQL
│   ├── usuarios.py          <- registro, login, sesiones, claves cifradas
│   ├── mercado.py           <- motor de la ronda; guarda operaciones y rondas
│   ├── datos.py  errores.py
│   └── servidor.py          <- servidor web + API (/api/...)
└── frontend/
    ├── login.html  index.html  css/estilos.css  img/
    └── js/ login.js  main.js  api.js  ui.js  grafico.js  logos.js  formato.js
          consejos.js   <- buenas prácticas
          lecciones.js  <- Academia (lecciones, glosario, calculadora)
          tour.js       <- guía paso a paso
          progreso.js   <- qué ha visto/completado el usuario (se guarda en MySQL)


## Tablas de la base de datos
| Tabla | Para qué sirve |
|---|---|
| `usuarios` | nombre, cédula, correo, clave cifrada, intentos fallidos, último acceso |
| `sesiones` | sesiones abiertas (se guarda el hash del token) |
| `accesos` | registro de eventos: registro, login, login fallido, bloqueo, logout (con IP) |
| `cuentas` | saldo disponible de cada usuario |
| `posiciones` | portafolio actual: qué tiene comprado, cuántas unidades y cuánto pagó |
| `precios_guardados` | últimos precios de cada activo para cada usuario |
| `rondas` | historial: una fila por ronda terminada |
| `operaciones` | cada compra y venta (ligada a su ronda) |
| `progreso` | guía vista, avisos mostrados y lecciones completadas con su puntaje |


Relación: `usuarios` 1 — N `sesiones`, `accesos`, `rondas`, `operaciones`, `posiciones`, `progreso`; `usuarios` 1 — 1 `cuentas`; `rondas` 1 — N `operaciones`. Al borrar un usuario se borran sus datos en cascada.

Consultas útiles:
```sql
USE cryptosim;
SELECT id, nombre, correo, creado_en, ultimo_acceso FROM usuarios;
SELECT * FROM accesos ORDER BY fecha DESC LIMIT 20;
SELECT u.nombre, c.saldo FROM cuentas c JOIN usuarios u ON u.id = c.usuario_id;
SELECT u.nombre, COUNT(*) rondas, SUM(r.ganancia) total FROM rondas r JOIN usuarios u ON u.id = r.usuario_id GROUP BY u.id;
```

## Mejoras futuras
- Ajustes visuales y de interfaz (como opciones de fondo o detalles de diseño).
- Corrección de errores menores detectados durante pruebas de uso.
- Incorporación gradual de nuevas funciones y mejoras en la simulación.

## Si algo falla
- **«No se pudo conectar a MySQL»:** el servidor MySQL está apagado o el puerto es otro (revisa `DB_PORT`).
- **«MySQL rechazó el usuario o la clave»:** revisa `DB_USER` y `DB_PASSWORD` en `.env`.
- **«Falta el conector de MySQL»:** ejecuta `pip install -r requirements.txt`.
- **«Iniciar sesión» no hace nada:** entra por http://127.0.0.1:8000, no abriendo el HTML con doble clic. Prueba Ctrl + F5.
- **Las cuentas del modo demostración anterior ya no existen:** ahora hay que crear cuenta; las claves se verifican de verdad.

## Notas
- Los logos se cargan de internet; sin conexión se ven las letras del símbolo.
- Los precios son de práctica (4.000 COP por dólar) y simulados al azar: no son reales.
- Todo el contenido educativo es informativo y no constituye asesoría financiera.
- Proyecto diseñado para uso local (127.0.0.1) con fines de aprendizaje y práctica.