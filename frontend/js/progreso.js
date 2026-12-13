/*Lleva el registro de lo que el usuario ya vio o completó (guía inicial, avisos y lecciones).
Lo guarda en memoria durante la sesión y lo sincroniza con la base de datos.*/
import { api } from "./api.js";

const datos = new Map();                   

export async function cargarProgreso() {
  const r = await api.progreso();
  datos.clear();
  Object.entries(r.progreso).forEach(([k, v]) => datos.set(k, v));
}
export const visto = clave => datos.has(clave);
export const puntaje = clave => datos.get(clave);
export const completadas = () => [...datos.keys()].filter(k => k.startsWith("leccion:")).length;

export function marcar(clave, pts = null) {
  const antes = datos.get(clave);
  datos.set(clave, pts === null ? (antes ?? null) : Math.max(antes ?? 0, pts));
  return api.marcarProgreso(clave, pts).catch(() => {});   
}
