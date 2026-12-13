// Reúne funciones para dar formato visual a los textos y números (moneda, precios, porcentajes, reloj, minutos y frases de compra/venta).
const agrupar = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export const money = n => (n < -0.5 ? "-" : "") + "$" + agrupar(String(Math.round(Math.abs(n))));
export const price = n => {
  if (n >= 1000) return money(n);
  const [e, d] = n.toFixed(2).split(".");
  return "$" + agrupar(e) + "," + d;
};
export const sg = n => (n >= 0 ? "+" : "-") + money(Math.abs(n));
export const pct = x => (x >= 0 ? "+" : "") + (x * 100).toFixed(2).replace(".", ",") + "%";
export const cls = x => (x >= 0 ? "up" : "dn");
export const unidades = (a, q) => (a.t === "Acción" ? `${q} ${q === 1 ? "acción" : "acciones"}` : `${q} ${a.s}`);


export const reloj = seg => `${Math.floor(seg / 60)}:${String(Math.floor(seg % 60)).padStart(2, "0")}`;

export const minutos = seg => { const m = Math.round(seg / 60); return `${m} ${m === 1 ? "minuto" : "minutos"}`; };

export const textoOperacion = o => {
  const u = unidades({ t: o.t, s: o.sym }, o.qty);
  const base = `[${(o.tick / 10).toFixed(1)} s] `;
  return o.tipo === "c"
    ? `${base}Compraste ${u} de ${o.nombre} por ${money(o.monto)}. Ganarás si el precio sube.`
    : `${base}Vendiste ${u} de ${o.nombre} por ${money(o.monto)}. ${o.ganancia >= 0 ? "Ganaste" : "Perdiste"} ${money(Math.abs(o.ganancia))} en esta venta.`;
};
