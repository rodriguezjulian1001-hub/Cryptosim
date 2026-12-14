# Apoyo de Demo y Depuración — CryptoSim

> Documento de apoyo técnico para mostrar el funcionamiento del simulador mediante capturas y registrar cómo se revisan y resuelven incidencias del flujo completo (backend en Python, base de datos relacional en MySQL y frontend en HTML, CSS y JavaScript).

---

## 1. Pantallazos del Funcionamiento (Demo Visual)

### Acceso y autenticación
![Pantalla de inicio de sesión y registro](docs/captura-1registro.png)

- **Qué muestra:** Formulario de ingreso y registro, y validación de campos para iniciar sesión o crear cuenta.

### Simulador por rondas y operaciones
![Vista principal del simulador y compra/venta](docs/captura-2simulador.png)

- **Qué muestra:** Vista posterior al inicio de sesión con la ronda activa, cotizaciones de criptomonedas y acciones, y controles para ejecutar operaciones de compra o venta.

### Portafolio, historial y gráficos
![Portafolio, historial de operaciones y gráficos](docs/captura-3historial.png)

- **Qué muestra:** Tenencias actuales, saldo disponible, historial de movimientos persistido y gráficos interactivos.

### Vista adaptada a distintas resoluciones
![Vista responsive de paneles y tablas](docs/captura-4adaptabilidad.png)

- **Qué muestra:** Comportamiento de botones, paneles, modales y tablas en distintas resoluciones sin desbordes ni superposiciones.

---

## 2. Incidencias Comunes del Flujo y Cómo se Abordaron

### 1. Conexión o agotamiento del pool de conexiones con MySQL
- **Error:** La aplicación fallaba al conectar con MySQL al arrancar, quedaba sin respuesta o perdía la conexión tras varias peticiones seguidas.
- **Causa raíz:** Falta de cierre o liberación adecuada de conexiones o cursores, configuración insuficiente del *pool* o parámetros de conexión mal alineados con el entorno.
- **Solución y verificación:** Se estandarizó la apertura y el cierre o devolución de conexiones en el acceso a datos, se verificaron los parámetros de conexión y se comprobó el arranque junto con varias consultas consecutivas sin bloqueos.

---

### 2. Contraseñas sin hashear o error al validar el hash
- **Error:** Fallos o inconsistencias al guardar contraseñas o validar credenciales durante el registro y el inicio de sesión.
- **Causa raíz:** Almacenamiento sin *hash* seguro o diferencia entre la función que genera el *hash* al registrar y la que verifica la contraseña al ingresar.
- **Solución y verificación:** Se aplicó un *hash* seguro al guardar contraseñas y se alineó la verificación en el inicio de sesión, probando credenciales válidas e inválidas para confirmar el resultado esperado.

---

### 3. Sesiones que no persisten o cierran antes de tiempo
- **Error:** Al iniciar sesión, recargar la página o cambiar de vista, la aplicación perdía el estado de sesión o trataba al usuario como no autenticado.
- **Causa raíz:** Manejo incompleto de la sesión, configuración inestable de clave secreta, *cookies* o *tokens* entre rutas, puertos o recargas.
- **Solución y verificación:** Se revisó la gestión de sesión entre *backend* y *frontend*, y se probó navegar entre vistas y recargar la página verificando que la sesión se mantuviera activa.

---

### 4. Estado desincronizado entre rondas
- **Error:** Al avanzar de ronda, los precios, el valor del portafolio o el historial de transacciones no mostraban el estado actualizado.
- **Causa raíz:** Actualización parcial en memoria, base de datos o interfaz al cambiar de ronda sin refrescar todos los elementos dependientes.
- **Solución y verificación:** Se ordenó el cambio de ronda para actualizar precios, valorar el portafolio y refrescar el historial de forma coherente, comprobando el estado tras avanzar varias rondas.

---

### 5. Saldo insuficiente o cálculo erróneo al comprar o vender
- **Error:** Al operar por rondas, no se descontaba bien el saldo disponible, se permitía vender más cantidad de la disponible o los decimales se redondeaban mal.
- **Causa raíz:** Validaciones insuficientes antes de ejecutar la operación, tipos numéricos imprecisos o redondeo inconsistente entre cantidades, precios y totales.
- **Solución y verificación:** Se reforzaron las validaciones de saldo y tenencias disponibles, se unificó el manejo decimal de montos y cantidades y se probaron compras, ventas y casos límite (como saldo insuficiente o venta total).

---

### 6. Gráficos o tablas que no se redibujan bien
- **Error:** Al cambiar de ronda o realizar una operación, el gráfico interactivo o la tabla de historial no refrescaban sus datos o se desbordaban en pantallas pequeñas.
- **Causa raíz:** Falta de actualización o nuevo renderizado del gráfico o de la tabla tras cambios de estado, junto con contenedores sin ajuste horizontal.
- **Solución y verificación:** Se vinculó el refresco de gráficos y tablas a los cambios de ronda y operación, y se ajustaron los contenedores para evitar desbordes.

---

### 7. Diseño responsive o estilos rotos
- **Error:** En distintas resoluciones, algún botón, modal o tabla se superponía o perdía formato en CSS.
- **Causa raíz:** Anchos fijos, posicionamiento rígido o reglas CSS que no contemplaban pantallas estrechas ni el contenido interno de modales y tablas.
- **Solución y verificación:** Se ajustaron las reglas CSS, el comportamiento de modales y el ajuste o desplazamiento de tablas, revisando la vista en distintos tamaños de pantalla.