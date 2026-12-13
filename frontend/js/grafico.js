// Dibuja el gráfico de precios en el <canvas>, incluyendo la línea de tendencia, el precio inicial, el relleno y las marcas de compra o venta.
import { price } from "./formato.js";

export function dibujar(canvas, g, base, total) {
  const dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const x = canvas.getContext("2d");
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, w, h);
  const css = getComputedStyle(document.documentElement), v = k => css.getPropertyValue(k).trim();
  const hs = g.hist, idx = g.idx;               // el servidor envía como máximo ~600 puntos
  let mn = Math.min(...hs, base), mx = Math.max(...hs, base);
  const pad = (mx - mn) * 0.2 || base * 0.004;
  mn -= pad; mx += pad;
  const L = 8, R = w - 92, T = 10, B = h - 10;
  const X = i => L + (i / total) * (R - L), Y = p => B - ((p - mn) / (mx - mn)) * (B - T);

  x.font = "11px 'Segoe UI', sans-serif";
  x.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    const py = T + (i * (B - T)) / 4;
    x.strokeStyle = v("--ln"); x.lineWidth = 1;
    x.beginPath(); x.moveTo(L, py); x.lineTo(R, py); x.stroke();
    x.fillStyle = v("--mu");
    x.fillText(price(mx - (i * (mx - mn)) / 4).replace("$", ""), R + 8, py);
  }
  x.setLineDash([4, 4]); x.strokeStyle = v("--mu");
  x.beginPath(); x.moveTo(L, Y(base)); x.lineTo(R, Y(base)); x.stroke(); x.setLineDash([]);

  const col = hs[hs.length - 1] >= base ? v("--up") : v("--dn");
  x.beginPath();
  hs.forEach((p, k) => (k ? x.lineTo(X(idx[k]), Y(p)) : x.moveTo(X(idx[k]), Y(p))));
  const lx = X(idx[idx.length - 1]), ly = Y(hs[hs.length - 1]);
  x.strokeStyle = col; x.lineWidth = 2.2; x.lineJoin = "round"; x.stroke();
  x.lineTo(lx, B); x.lineTo(X(idx[0]), B); x.closePath();
  const gr = x.createLinearGradient(0, T, 0, B);
  gr.addColorStop(0, col + "33"); gr.addColorStop(1, col + "00");
  x.fillStyle = gr; x.fill();

  g.operaciones.forEach(o => {                    // triángulos de compra (▲) y venta (▼)
    const tx = X(o.i), ty = Y(o.p);
    x.fillStyle = o.tipo === "c" ? v("--up") : v("--dn");
    x.beginPath();
    if (o.tipo === "c") { x.moveTo(tx, ty + 4); x.lineTo(tx - 6, ty + 15); x.lineTo(tx + 6, ty + 15); }
    else { x.moveTo(tx, ty - 4); x.lineTo(tx - 6, ty - 15); x.lineTo(tx + 6, ty - 15); }
    x.closePath(); x.fill();
  });
  x.fillStyle = col; x.beginPath(); x.arc(lx, ly, 4, 0, 7); x.fill();
}
