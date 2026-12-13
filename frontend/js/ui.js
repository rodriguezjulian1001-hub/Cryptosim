/* Capa visual de la interfaz: actualiza el HTML con los datos del simulador,
filtra la lista de activos y controla ventanas emergentes y avisos flotantes. */
import { money, price, sg, pct, cls, unidades, textoOperacion, reloj, minutos } from "./formato.js";
import { crearLogo } from "./logos.js";

export const $ = id => document.getElementById(id);
export const filtro = { tipo: "todos", texto: "" };
const filas = {};                                

/* ---------- lista de activos (con logo, búsqueda y filtros) ---------- */
export function crearLista(activos, alElegir) {
  const cont = $("lista");
  cont.innerHTML = "";  
  activos.forEach(a => {
    const b = document.createElement("button");
    b.className = "fila";
    b.innerHTML = `<span class="nom"><span class="slot"></span><span><b>${a.s}</b><small>${a.n} · ${a.t}</small></span></span>
      <span class="der"><b class="p"></b><small class="c"></small></span><small class="tiene"></small>`;
    b.querySelector(".slot").appendChild(crearLogo(a, 34));
    b.onclick = () => alElegir(a.s);
    cont.appendChild(b);
    filas[a.s] = { el: b, p: b.querySelector(".p"), c: b.querySelector(".c"), t: b.querySelector(".tiene"), a };
  });
}

export function pintarLista(est, sel) {
  const q = filtro.texto.trim().toLowerCase();
  est.activos.forEach(a => {
    const f = filas[a.s];
    if (!f) return;
    const ch = a.precio / a.inicial - 1;
    f.p.textContent = price(a.precio);
    f.c.textContent = pct(ch);
    f.c.className = "c " + cls(ch);
    f.t.textContent = a.tenencia > 0
      ? `Tienes ${unidades(a, a.tenencia)} · ${money(a.valor)} (${a.valor >= a.costo ? "ganas" : "pierdes"} ${money(Math.abs(a.valor - a.costo))})` : "";
    f.el.classList.toggle("sel", a.s === sel);
    const okTipo = filtro.tipo === "todos" || (filtro.tipo === "mios" ? a.tenencia > 0 : a.t === filtro.tipo);
    const okTexto = !q || a.n.toLowerCase().includes(q) || a.s.toLowerCase().includes(q);
    f.el.hidden = !(okTipo && okTexto);
  });
}

/* ---------- encabezado, barra y noticias ---------- */
export function pintarCabecera(est) {
  $("saldo").textContent = money(est.saldo);
  $("invertido").textContent = money(est.invertido);
  $("patrimonio").textContent = money(est.patrimonio);
  const g = $("ganancia");
  g.textContent = `${sg(est.ganancia)} (${pct(est.ganancia / est.saldoInicial)}) en total` +
    (est.corriendo ? ` · ronda ${sg(est.gananciaRonda)}` : "");
  g.className = cls(est.ganancia);
  const resta = Math.max(0, (est.total - est.tick) / 10);
  $("reloj").textContent = reloj(Math.ceil(resta));
  $("reloj").classList.toggle("alerta", est.corriendo && resta <= 10);
  $("barra").style.width = (resta / (est.total / 10)) * 100 + "%";
  $("btnRonda").hidden = est.corriendo;
  $("btnTerminar").hidden = !est.corriendo;
  const n = est.noticia;
  if (n) {
    $("notBadge").textContent = n.s;
    $("notBadge").className = n.sube ? "sube" : "baja";
    $("notTexto").textContent = n.texto;
  }
  const frases = { optimista: "El mercado está optimista: los precios tienden a subir",
    pesimista: "El mercado está pesimista: los precios tienden a bajar", tranquilo: "El mercado está tranquilo: sin rumbo claro" };
  $("animo").textContent = est.corriendo ? frases[est.animo] : "";
}

export function mensajeNoticia(texto) {
  $("notBadge").textContent = "Mercado";
  $("notBadge").className = "";
  $("notTexto").textContent = texto;
}

/* ---------- panel de operar (devuelve la cantidad ya ajustada al saldo) ---------- */
export function pintarPanel(est, sel, qn) {
  const a = est.activos.find(x => x.s === sel), acc = a.t === "Acción";
  const mx = Math.floor(est.saldo / a.precio + 1e-9);
  if (qn < 0) qn = mx > 0 ? Math.min(mx, Math.max(1, Math.floor(mx * 0.25))) : 0;
  qn = Math.min(qn, mx);
  const ch = a.precio / a.inicial - 1;
  if ($("aLogo").dataset.s !== a.s) {
    $("aLogo").dataset.s = a.s;
    $("aLogo").replaceChildren(crearLogo(a, 44));
  }
  $("aNombre").textContent = `${a.n} (${a.s})`;
  $("aDesc").textContent = `${a.t} · ${a.d}`;
  $("aPrecio").textContent = price(a.precio);
  $("aCambio").textContent = pct(ch);
  $("aCambio").className = cls(ch);
  $("tTiene").textContent = `Tienes en ${a.n}: ${unidades(a, a.tenencia)} (${money(a.valor)})`;
  const r = $("slider");
  r.max = Math.max(mx, 1);
  r.disabled = mx < 1;
  if (+r.value !== qn) r.value = qn;
  $("tCant").textContent = unidades(a, qn);
  $("tEq").innerHTML = mx < 1
    ? `<span class="dn">No puedes comprar ${a.n}: una ${acc ? "acción" : "unidad"} cuesta ${price(a.precio)} y supera tu saldo (${money(est.saldo)}).</span>`
    : `Total a pagar: <b>${money(qn * a.precio)}</b><br>Máximo que puedes comprar con tu saldo: <b>${unidades(a, mx)}</b> (${money(mx * a.precio)})`;
  ["btnComprar", "btnMitad", "btnTodo"].forEach(id => ($(id).disabled = !est.corriendo));
  return qn;
}

export function pintarRegistro(est) {
  $("registro").innerHTML = est.registro.length
    ? est.registro.map(o => `<li>${textoOperacion(o)}</li>`).join("") : "<li>Todavía no has operado en esta ronda.</li>";
}

/* ---------- portafolio guardado en la cuenta ---------- */
export function pintarPortafolio(est) {
  const ul = $("portafolio");
  if (!est.posiciones.length) { ul.innerHTML = "<li>Aún no tienes inversiones. Empieza una ronda y compra algo.</li>"; return; }
  const total = est.posiciones.reduce((s, p) => s + p.valor, 0);
  ul.replaceChildren(...est.posiciones.map(p => {
    const li = document.createElement("li"), g = p.valor - p.costo;
    li.innerHTML = `<div class="pos"><span class="slot"></span><span class="t"><b>${p.n}</b><small>${unidades(p, p.tenencia)}</small></span>
      <span class="v"><b>${money(p.valor)}</b><small class="${cls(g)}">${sg(g)}</small></span></div>`;
    li.querySelector(".slot").appendChild(crearLogo(p, 30));
    return li;
  }));
  const t = document.createElement("li");
  t.innerHTML = `<div class="pos"><span class="t"><b>Total invertido</b></span><span class="v"><b>${money(total)}</b></span></div>`;
  ul.appendChild(t);
}

/* ---------- historial ---------- */
export function pintarHistorial(rondas) {
  const gan = rondas.filter(r => r.ganancia > 0), total = rondas.reduce((s, r) => s + r.ganancia, 0);
  const ganado = gan.reduce((s, r) => s + r.ganancia, 0), perdido = rondas.filter(r => r.ganancia <= 0).reduce((s, r) => s - r.ganancia, 0);
  const set = (id, txt, c = "") => { $(id).textContent = txt; $(id).className = c; };
  if (!rondas.length) {
    ["hsBalance", "hsGanado", "hsPerdido"].forEach(i => set(i, "-"));
    set("hsRondas", "0 de 0");
    $("rondas").innerHTML = "<li>Aún no has terminado ninguna ronda.</li>";
    return;
  }
  set("hsBalance", sg(total), cls(total));
  set("hsGanado", "+" + money(ganado), "up");
  set("hsPerdido", "-" + money(perdido), "dn");
  set("hsRondas", `${gan.length} de ${rondas.length}`);
  $("rondas").innerHTML = rondas.map((r, i) => {
    const ops = r.ops.length ? r.ops.map(o => `<li>${textoOperacion(o)}</li>`).join("") : "<li>No hiciste operaciones en esta ronda.</li>";
    return `<li><details><summary><span>Ronda ${i + 1} (${minutos(r.dur)})</span><span>Terminaste con ${money(r.final)}</span>
      <b class="${cls(r.ganancia)}">${sg(r.ganancia)} (${pct(r.pct)})</b></summary><ul>${ops}</ul></details></li>`;
  }).reverse().join("");
}

/* ---------- ventanas emergentes  ---------- */
const DURACIONES = [60, 120, 180, 240, 300];

export function modal({ titulo, cuerpo = "", botones, duraciones = false, durElegida = 60, clase = "" }) {
  return new Promise(resolver => {
    const raiz = $("modal"), hoja = $("hoja");
    let dur = durElegida;
    const durs = duraciones
      ? `<div class="durs">${DURACIONES.map(d => `<button type="button" data-d="${d}" class="${d === dur ? "on" : ""}">${minutos(d)}</button>`).join("")}</div>` : "";
    hoja.className = "hoja " + clase;
    hoja.innerHTML = `<button class="x" aria-label="Cerrar">×</button><h2>${titulo}</h2><div>${cuerpo}</div>${durs}<div class="botones"></div>`;
    const tecla = e => { if (e.key === "Escape") cierra(null); };
    const cierra = v => {
      raiz.hidden = true;
      raiz.onclick = null;
      document.removeEventListener("keydown", tecla);
      resolver(v);
    };
    hoja.querySelector(".x").onclick = () => cierra(null);
    hoja.querySelectorAll(".durs button").forEach(b => (b.onclick = () => {
      dur = +b.dataset.d;
      hoja.querySelectorAll(".durs button").forEach(x => x.classList.toggle("on", x === b));
    }));
    const zona = hoja.querySelector(".botones");
    botones.forEach(b => {
      const el = document.createElement("button");
      el.className = "btn " + (b.clase || "");
      el.textContent = b.texto;
      el.onclick = () => cierra(duraciones && b.valor === true ? dur : b.valor);
      zona.appendChild(el);
    });
    raiz.onclick = e => { if (e.target === raiz) cierra(null); };
    document.addEventListener("keydown", tecla);
    raiz.hidden = false;
  });
}

export const aviso = (titulo, cuerpo, boton = "Entendido") =>
  modal({ titulo, cuerpo, botones: [{ texto: boton, clase: "primario", valor: true }] });
export const confirmar = (titulo, cuerpo, si = "Continuar", no = "Declinar") =>
  modal({ titulo, cuerpo, botones: [{ texto: no, valor: false }, { texto: si, clase: "primario", valor: true }] });
export const menuRonda = (titulo, cuerpo, boton, durElegida) =>
  modal({ titulo, cuerpo, duraciones: true, durElegida, botones: [{ texto: boton, clase: "primario", valor: true }] });

/* ---------- avisos flotantes  ---------- */
export function toast({ titulo, texto, boton, alBoton, ms = 16000 }) {
  let zona = $("toasts");
  if (!zona) { zona = document.createElement("div"); zona.id = "toasts"; zona.setAttribute("aria-live", "polite"); document.body.appendChild(zona); }
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = `<button class="x" aria-label="Cerrar aviso">×</button><b>💡 ${titulo}</b><p>${texto}</p>`;
  const quitar = () => { clearTimeout(t); el.remove(); };
  if (boton) {
    const b = document.createElement("button");
    b.className = "btn";
    b.textContent = boton;
    b.onclick = () => { quitar(); alBoton && alBoton(); };
    el.appendChild(b);
  }
  el.querySelector(".x").onclick = quitar;
  const t = setTimeout(quitar, ms);
  zona.appendChild(el);
  while (zona.children.length > 3) zona.firstChild.remove();
}
