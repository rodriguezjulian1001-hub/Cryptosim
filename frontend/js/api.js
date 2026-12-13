// Comunicación con el servidor Python (backend/servidor.py).
/* Llama a la API REST del servidor y devuelve los datos en JSON.
Si hay error, lanza una excepción con el mensaje de error. */
async function llamar(ruta, opciones = {}) {
  let r;
  try {
    r = await fetch(ruta, { headers: { "Content-Type": "application/json" }, credentials: "same-origin", ...opciones });
  } catch {
    throw new Error("No se pudo conectar con el servidor. ¿Sigue ejecutándose main.py?");
  }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(datos.error || "Error del servidor.");
    e.estado = r.status;               // 401 = hay que iniciar sesión
    throw e;
  }
  return datos;
}
const enviar = (ruta, cuerpo = {}) => llamar(ruta, { method: "POST", body: JSON.stringify(cuerpo) });

export const api = {
  registro: datos => enviar("/api/registro", datos),
  login: (correo, clave) => enviar("/api/login", { correo, clave }),
  logout: () => enviar("/api/logout"),
  yo: () => llamar("/api/yo"),
  estado: sym => llamar(`/api/estado?sym=${encodeURIComponent(sym)}`),
  iniciar: (dur, sym) => enviar("/api/iniciar", { dur, sym }),
  tick: sym => enviar("/api/tick", { sym }),
  terminar: sym => enviar("/api/terminar", { sym }),
  reiniciar: sym => enviar("/api/reiniciar", { sym }),
  comprar: (sym, qty) => enviar("/api/comprar", { sym, qty }),
  vender: (sym, qty) => enviar("/api/vender", { sym, qty }),
  historial: () => llamar("/api/historial"),
  borrarHistorial: () => llamar("/api/historial", { method: "DELETE" }),
  progreso: () => llamar("/api/progreso"),
  marcarProgreso: (clave, puntaje = null) => enviar("/api/progreso", { clave, puntaje }),
};
