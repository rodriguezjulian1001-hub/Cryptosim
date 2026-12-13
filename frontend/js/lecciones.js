// Academia: lecciones cortas con prueba, glosario y calculadora de interés compuesto.
// El avance de cada lección se guarda en MySQL (tabla «progreso»).
import { modal, $ } from "./ui.js";
import { money } from "./formato.js";
import { marcar, puntaje, completadas } from "./progreso.js";

export const LECCIONES = [
  { id: "que-es-invertir", ico: "🌱", titulo: "Qué es invertir", min: 3,
    html: `<p><b>Ahorrar</b> es guardar dinero. <b>Invertir</b> es poner ese dinero a trabajar (comprando una empresa, una moneda, un título…) con la esperanza de que valga más en el futuro.</p>
      <p>La regla que nunca cambia: <b>a mayor ganancia posible, mayor riesgo de perder</b>. Nadie puede ofrecerte mucho retorno sin riesgo.</p>
      <p>¿Por qué invertir? Por la <b>inflación</b>: con el tiempo los precios suben y el dinero guardado sin rendir compra cada vez menos.</p>
      <div class="ejemplo">En CryptoSim practicas con dinero ficticio: los errores no cuestan nada, pero te enseñan cómo se siente que un precio suba y baje.</div>`,
    preguntas: [
      { p: "¿Qué relación suele haber entre riesgo y ganancia posible?", op: ["Más ganancia posible, más riesgo", "Más ganancia posible, menos riesgo", "No tienen relación"], ok: 0,
        why: "Quien ofrece mucha ganancia sin riesgo está mintiendo o estafando. Más retorno potencial casi siempre implica más riesgo." },
      { p: "Si guardas dinero sin que rinda nada durante años, ¿qué suele pasar por la inflación?", op: ["Compra cada vez más cosas", "Compra cada vez menos cosas", "Su poder de compra no cambia"], ok: 1,
        why: "Los precios suben con el tiempo, así que la misma cantidad de dinero alcanza para menos." },
    ] },
  { id: "acciones", ico: "🏢", titulo: "Qué es una acción", min: 3,
    html: `<p>Una <b>acción</b> es un pedacito de una empresa. Si compras una acción de Apple, eres dueño de una parte (muy pequeña) de Apple.</p>
      <p>Puedes ganar de dos formas: porque <b>el precio sube</b> y vendes más caro, o porque la empresa reparte parte de sus ganancias entre sus dueños (<b>dividendos</b>; en el simulador no se reparten).</p>
      <p>El precio depende de lo que la gente espera de la empresa: si se espera que venda y gane más, suele subir; si se espera lo contrario, baja.</p>
      <div class="ejemplo">En el simulador hay 41 empresas, como Apple, Coca-Cola, Ecopetrol o Bancolombia. Las grandes y estables (Coca-Cola, Walmart) suelen moverse menos que las tecnológicas (Nvidia, Tesla).</div>`,
    preguntas: [
      { p: "Comprar una acción de una empresa significa que…", op: ["Le prestaste dinero a la empresa", "Eres dueño de una pequeña parte de la empresa", "La empresa te garantiza una ganancia"], ok: 1,
        why: "La acción es una parte de la propiedad. No hay ganancia garantizada: el precio puede bajar." },
      { p: "¿Cómo puedes ganar con una acción?", op: ["Solo si la empresa quiebra", "Si el precio sube y vendes (o con dividendos)", "Solo comprando muchas el mismo día"], ok: 1,
        why: "Vendiendo más caro de lo que pagaste, o recibiendo dividendos cuando la empresa los reparte." },
    ] },
  { id: "cripto", ico: "🪙", titulo: "Criptomonedas y volatilidad", min: 3,
    html: `<p>Una <b>criptomoneda</b> es dinero digital que funciona en una red de computadores (blockchain) sin un banco en el medio. Bitcoin fue la primera.</p>
      <p>A diferencia de una acción, la mayoría de las criptomonedas <b>no están respaldadas por una empresa</b> ni por ganancias: su precio depende sobre todo de la demanda y de la confianza.</p>
      <p>Por eso son muy <b>volátiles</b>: pueden subir o bajar mucho en poco tiempo. <b>Volatilidad</b> = qué tanto se mueve un precio.</p>
      <div class="ejemplo">Prueba en el simulador: compara el gráfico de Dogecoin con el de Coca-Cola durante una ronda. Verás que la cripto se mueve bastante más.</div>`,
    preguntas: [
      { p: "¿Qué significa que un activo sea «volátil»?", op: ["Que su precio casi no cambia", "Que su precio sube y baja mucho", "Que solo sube"], ok: 1,
        why: "Volatilidad es la intensidad de los movimientos del precio, hacia arriba o hacia abajo." },
      { p: "En general, ¿qué activo se mueve más?", op: ["Una cripto como Dogecoin", "Una empresa estable como Coca-Cola", "Se mueven exactamente igual"], ok: 0,
        why: "Las criptomonedas suelen ser mucho más volátiles que las empresas grandes y estables: más posibilidad de ganar, y de perder." },
    ] },
  { id: "precios", ico: "📰", titulo: "Por qué cambian los precios", min: 3,
    html: `<p>Un precio sube cuando hay <b>más gente queriendo comprar que vender</b> (demanda alta) y baja cuando pasa lo contrario. Es la ley de oferta y demanda.</p>
      <p>Lo que mueve a la gente: <b>noticias</b> (resultados de la empresa, problemas, productos nuevos), el <b>ánimo general</b> del mercado (optimismo o miedo) y las expectativas sobre el futuro.</p>
      <p>Si el mercado está optimista y los precios suben en general, se llama <b>mercado alcista</b> (toro). Si baja en general, <b>bajista</b> (oso).</p>
      <div class="ejemplo">En la franja de noticias del simulador verás eventos que empujan un precio hacia arriba o abajo, y el «ánimo» que afecta a todos los activos. Nota cómo reaccionan.</div>`,
    preguntas: [
      { p: "Si mucha gente quiere comprar un activo y poca quiere venderlo, el precio tiende a…", op: ["Subir", "Bajar", "Quedarse igual"], ok: 0,
        why: "Más demanda que oferta empuja el precio hacia arriba." },
      { p: "Un mercado en el que los precios suben en general se llama…", op: ["Bajista", "Alcista", "Neutro"], ok: 1,
        why: "Alcista (o «toro»). El bajista (o «oso») es cuando los precios bajan en general." },
    ] },
  { id: "diversificar", ico: "🧺", titulo: "Riesgo y diversificación", min: 4,
    html: `<p>Diversificar es repartir tu dinero en cosas distintas para que <b>un mal resultado no te hunda</b>. Es el «no pongas todos los huevos en la misma canasta».</p>
      <p>Si inviertes todo en un solo activo, tu suerte depende de él. Si repartes entre varios (empresas de sectores distintos, algo de cripto), cuando uno cae otro puede subir o caer menos.</p>
      <div class="ejemplo"><b>Ejemplo:</b> inviertes $3.000.000 en cada uno de 3 activos. Uno baja 30 %, otro sube 10 % y otro sube 20 %. Pierdes $900.000, ganas $300.000 y $600.000: <b>quedas en $0</b>, sin pérdida. Con todo en el primero habrías perdido $2.700.000 de $9.000.000.</div>
      <p>Diversificar <b>no elimina</b> el riesgo ni garantiza ganancias: lo reduce.</p>`,
    preguntas: [
      { p: "¿Para qué sirve diversificar?", op: ["Para asegurar ganancias", "Para que un solo mal resultado no te afecte tanto", "Para comprar más barato"], ok: 1,
        why: "Reparte el riesgo. No garantiza ganancias ni elimina las pérdidas." },
      { p: "¿Cuál portafolio está más diversificado?", op: ["Todo en Bitcoin", "Todo en Apple", "Partes en una cripto, un banco, una empresa de bebidas y una tecnológica"], ok: 2,
        why: "Está repartido entre activos y sectores distintos, así que no depende de uno solo." },
    ] },
  { id: "ganancia", ico: "🧮", titulo: "Ganancia, pérdida y costo", min: 4,
    html: `<p>Tu <b>ganancia</b> en una venta es: <b>(precio de venta − precio de compra) × cantidad</b>. Si sale negativa, es una <b>pérdida</b>.</p>
      <div class="ejemplo"><b>Ejemplo:</b> compras 10 acciones a $100.000 cada una (pagas $1.000.000). Si hoy valen $120.000, tu inversión vale $1.200.000: ganas $200.000, o sea <b>20 %</b> (200.000 ÷ 1.000.000).</div>
      <p>Mientras no vendas, la ganancia o pérdida es solo <b>«en papel»</b> (no realizada): puede cambiar. Se vuelve real cuando <b>vendes</b>.</p>
      <p>En «Mi portafolio» ves cuánto ganas o pierdes en cada activo comparando su valor actual con lo que pagaste (el <b>costo</b>).</p>`,
    preguntas: [
      { p: "Compras 5 acciones a $200.000 cada una y las vendes a $240.000 cada una. ¿Cuánto ganaste en total?", op: ["$40.000", "$200.000", "$240.000"], ok: 1,
        why: "(240.000 − 200.000) × 5 = $200.000." },
      { p: "Una inversión que sube pero todavía no has vendido tiene una ganancia…", op: ["Asegurada para siempre", "«En papel»: puede cambiar", "Que ya está en tu saldo"], ok: 1,
        why: "Hasta que vendes, el precio puede volver a bajar. La ganancia se asegura al vender." },
    ] },
  { id: "plan", ico: "🎯", titulo: "Un plan para invertir", min: 4,
    html: `<p>Los inversionistas que lo hacen mejor no adivinan: <b>tienen un plan</b>.</p>
      <ul><li><b>Objetivo y plazo:</b> ¿para qué es este dinero y cuándo lo necesitas?</li>
      <li><b>Cuánto arriesgar:</b> una regla práctica es no poner en un solo activo arriesgado más de 5 % a 10 % de lo que tienes.</li>
      <li><b>Cuándo salir:</b> decide antes de comprar en cuánto venderías si baja (límite de pérdida) y en cuánto si sube (meta).</li>
      <li><b>Compras por etapas:</b> en vez de todo de una vez, compra una parte cada cierto tiempo. Así no dependes de acertar el momento exacto.</li></ul>
      <p>Y cuidado con las emociones: el <b>miedo</b> te hace vender barato y la <b>euforia</b> (comprar porque «todos compran») te hace comprar caro.</p>`,
    preguntas: [
      { p: "¿Cuándo conviene decidir en qué precio vas a vender si baja?", op: ["Antes de comprar", "Cuando ya estás perdiendo mucho", "Nunca, se decide al azar"], ok: 0,
        why: "Decidirlo antes evita tomar decisiones en caliente, cuando el miedo manda." },
      { p: "Comprar un poco cada cierto tiempo, en vez de todo de una vez, ayuda a…", op: ["No depender de acertar el mejor momento", "Garantizar ganancia", "Evitar cualquier pérdida"], ok: 0,
        why: "Reparte el riesgo de comprar justo antes de una caída. No garantiza ganancias." },
    ] },
  { id: "interes", ico: "⏳", titulo: "Interés compuesto y tiempo", min: 4,
    html: `<p>El <b>interés compuesto</b> es ganar rendimientos sobre tus rendimientos anteriores. Con el tiempo crece como una bola de nieve:</p>
      <p style="text-align:center"><b>Valor final = Capital × (1 + tasa)<sup>años</sup></b></p>
      <div class="ejemplo"><b>Ejemplo:</b> $1.000.000 al 10 % anual. Año 1: $1.100.000. Año 2: $1.210.000 (no $1.200.000, porque el 10 % se calcula sobre $1.100.000). A los 10 años: <b>$2.593.742</b>.</div>
      <p>Lo que más ayuda es <b>empezar temprano</b> y <b>ser constante</b>. Prueba tus propios números en la pestaña <b>Calculadora</b>.</p>
      <p>Ojo: es un cálculo <b>hipotético</b>. Una inversión real no rinde lo mismo todos los años y puede perder valor.</p>`,
    preguntas: [
      { p: "Inviertes $1.000.000 al 10 % anual con interés compuesto. ¿Cuánto tienes después de 2 años?", op: ["$1.200.000", "$1.210.000", "$1.100.000"], ok: 1,
        why: "1.000.000 × 1,10 × 1,10 = $1.210.000. El segundo año el 10 % se aplica sobre $1.100.000." },
      { p: "¿Qué ayuda más al interés compuesto?", op: ["Tiempo y constancia", "Cambiar de inversión cada día", "Invertir solo cuando todo sube"], ok: 0,
        why: "El efecto crece con los años: cuanto antes empiezas y más constante eres, más se nota." },
    ] },
  { id: "mundo-real", ico: "🌍", titulo: "Del simulador al mundo real", min: 4,
    html: `<p>CryptoSim usa precios inventados y al azar: sirve para <b>aprender, no para predecir</b> el mercado real.</p>
      <ul><li><b>Primero lo básico:</b> deudas pagadas y un <b>fondo de emergencia</b> (varios meses de gastos) antes de invertir.</li>
      <li><b>Solo dinero que puedas perder</b> en inversiones de alto riesgo, como cripto.</li>
      <li><b>Entidades vigiladas:</b> en Colombia puedes verificar si una entidad financiera o comisionista de bolsa está autorizada en <b>superfinanciera.gov.co</b>.</li>
      <li><b>Opciones comunes:</b> CDT (certificado de depósito a término en un banco), fondos de inversión colectiva y acciones a través de comisionistas de bolsa.</li>
      <li><b>Señales de estafa:</b> «ganancias garantizadas», «duplica tu dinero», presión para decidir ya, o pedir que invites a más gente.</li></ul>
      <p class="nota">Información educativa general. No es asesoría financiera ni una recomendación de inversión.</p>`,
    preguntas: [
      { p: "Te ofrecen «duplicar tu dinero en un mes, garantizado». Lo más probable es que sea…", op: ["Una gran oportunidad", "Una estafa o un riesgo enorme", "Una inversión de bajo riesgo"], ok: 1,
        why: "Nadie puede garantizar ganancias, y menos tan altas. Es la señal clásica de estafa." },
      { p: "¿Dónde puedes verificar en Colombia si una entidad financiera está autorizada?", op: ["En redes sociales", "En la Superintendencia Financiera (superfinanciera.gov.co)", "Preguntándole a la misma empresa"], ok: 1,
        why: "La Superintendencia Financiera vigila a las entidades autorizadas. Verifica siempre antes de entregar dinero." },
    ] },
];

const GLOSARIO = [
  ["Acción", "Parte de la propiedad de una empresa. Puede subir o bajar de precio."],
  ["Activo", "Cualquier cosa que puedes comprar y vender para invertir (una acción, una criptomoneda…)."],
  ["Alcista / bajista", "Mercado alcista: los precios suben en general. Bajista: bajan en general."],
  ["Bolsa de valores", "Lugar (hoy casi siempre digital) donde se compran y venden acciones y otros títulos."],
  ["Costo (de compra)", "Lo que pagaste en total por lo que tienes. Se compara con su valor actual para saber si ganas."],
  ["Criptomoneda", "Dinero digital que funciona en una red de computadores (blockchain), como Bitcoin."],
  ["Diversificar", "Repartir el dinero en activos distintos para reducir el riesgo."],
  ["Dividendo", "Parte de las ganancias que una empresa reparte entre sus accionistas."],
  ["Fondo de emergencia", "Dinero guardado, de fácil acceso, para imprevistos. Va antes que cualquier inversión."],
  ["Ganancia en papel", "Ganancia que aún no has asegurado porque no has vendido. Puede cambiar."],
  ["Inflación", "Subida general de los precios. Hace que el dinero compre menos con el tiempo."],
  ["Interés compuesto", "Ganar rendimientos sobre los rendimientos ya acumulados."],
  ["Liquidez", "Qué tan fácil y rápido puedes convertir algo en dinero sin perder valor."],
  ["Patrimonio", "Todo lo que tienes: saldo disponible + valor de tus inversiones."],
  ["Portafolio", "El conjunto de inversiones que tienes."],
  ["Rentabilidad", "Cuánto ganas o pierdes en una inversión, normalmente como porcentaje."],
  ["Riesgo", "La posibilidad de que el resultado sea peor de lo esperado, incluso perder dinero."],
  ["Volatilidad", "Qué tanto y qué rápido se mueve el precio de un activo."],
];

const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- calculadora ---------- */
function simular(inicial, mensual, tasa, anios) {
  const i = Math.pow(1 + tasa / 100, 1 / 12) - 1;
  let saldo = inicial, aportado = inicial;
  const serie = [];
  for (let m = 1; m <= anios * 12; m++) {
    saldo = saldo * (1 + i) + mensual;
    aportado += mensual;
    if (m % 12 === 0) serie.push({ saldo, aportado });
  }
  return { saldo, aportado, serie };
}

function dibujarCalc(canvas, serie) {
  const dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const x = canvas.getContext("2d");
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(document.documentElement), v = k => css.getPropertyValue(k).trim();
  const max = Math.max(...serie.map(s => s.saldo), 1), B = h - 22, T = 8, ancho = w / serie.length;
  x.font = "11px 'Segoe UI', sans-serif"; x.textAlign = "center";
  serie.forEach((s, k) => {
    const bx = k * ancho + ancho * 0.15, bw = ancho * 0.7;
    const ha = (Math.max(0, Math.min(s.aportado, s.saldo)) / max) * (B - T), hs = (s.saldo / max) * (B - T);
    x.fillStyle = v("--mu"); x.fillRect(bx, B - ha, bw, ha);                    // lo que pusiste
    x.fillStyle = v("--up"); x.fillRect(bx, B - hs, bw, Math.max(0, hs - ha));   // lo que ganaste
    if (serie.length <= 12 || (k + 1) % Math.ceil(serie.length / 10) === 0) {
      x.fillStyle = v("--mu"); x.fillText(String(k + 1), bx + bw / 2, h - 6);
    }
  });
}

function htmlCalc() {
  return `<p class="muted">Mira cómo crece un dinero con el tiempo. Es un cálculo <b>hipotético</b>: las inversiones reales pueden rendir menos o perder valor.</p>
    <div class="calc">
      <label>Dinero inicial ($)<input id="cInicial" type="number" min="0" step="100000" value="1000000"></label>
      <label>Aporte cada mes ($)<input id="cMensual" type="number" min="0" step="50000" value="100000"></label>
      <label>Rentabilidad anual (%)<input id="cTasa" type="number" min="0" max="60" step="0.5" value="8"></label>
      <label>Años<input id="cAnios" type="number" min="1" max="50" step="1" value="10"></label>
    </div>
    <div class="calc-res" id="cRes"></div>
    <canvas id="cGraf" height="170"></canvas>
    <p class="leyenda"><i style="background:var(--mu)"></i> Lo que pusiste <i style="background:var(--up)"></i> Lo que ganaron los intereses · eje: años</p>`;
}

function conectarCalc() {
  const num = (id, mn, mx) => Math.min(mx, Math.max(mn, parseFloat($(id).value) || 0));
  const calcular = () => {
    const ini = num("cInicial", 0, 1e11), men = num("cMensual", 0, 1e10), tasa = num("cTasa", 0, 60), an = Math.round(num("cAnios", 1, 50));
    const r = simular(ini, men, tasa, an);
    $("cRes").innerHTML = `<div><span>Tendrías</span><b>${money(r.saldo)}</b></div>
      <div><span>Tú pusiste</span><b>${money(r.aportado)}</b></div>
      <div><span>Intereses ganados</span><b class="up">${money(r.saldo - r.aportado)}</b></div>`;
    dibujarCalc($("cGraf"), r.serie);
  };
  ["cInicial", "cMensual", "cTasa", "cAnios"].forEach(id => ($(id).oninput = calcular));
  calcular();
}

/* ---------- ventana de la academia ---------- */
let enTour = false;

export async function abrirAcademia(lecId = null) {
  enTour = false;
  const espera = modal({ titulo: "🎓 Academia CryptoSim", cuerpo: `<div id="academia"></div>`, clase: "ancha",
                         botones: [{ texto: "Cerrar", clase: "primario", valor: true }] });
  const raiz = $("academia");
  let pestana = "lecciones";

  const cabecera = () => `<div class="ctabs">${[["lecciones", "Lecciones"], ["glosario", "Glosario"], ["calc", "Calculadora"]]
    .map(([id, t]) => `<button type="button" class="ctab${id === pestana ? " on" : ""}" data-p="${id}">${t}</button>`).join("")}</div>`;

  function lista() {
    const n = completadas();
    raiz.innerHTML = cabecera() + `<div class="cpanel">
      <div class="avance"><div class="avance-barra"><i style="width:${(n / LECCIONES.length) * 100}%"></i></div>
        <small>${n} de ${LECCIONES.length} lecciones completadas</small></div>
      <button type="button" class="btn guia" data-a="tour">❓ Ver la guía de la aplicación otra vez</button>
      <ul class="lecs">${LECCIONES.map(l => {
        const p = puntaje("leccion:" + l.id), hecha = p !== undefined;
        return `<li><button type="button" class="lec" data-l="${l.id}"><span class="ico">${hecha ? "✅" : l.ico}</span>
          <span><b>${l.titulo}</b><small>${l.min} min · 2 preguntas${hecha ? ` · mejor resultado ${p ?? 0} %` : ""}</small></span></button></li>`;
      }).join("")}</ul></div>`;
  }

  function glosario(filtro = "") {
    const q = filtro.trim().toLowerCase();
    const items = GLOSARIO.filter(([t, d]) => !q || t.toLowerCase().includes(q) || d.toLowerCase().includes(q));
    raiz.innerHTML = cabecera() + `<div class="cpanel"><input id="gBuscar" type="search" class="buscar" placeholder="Buscar un término…" value="${esc(filtro)}" aria-label="Buscar en el glosario">
      <ul class="glos">${items.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("") || "<li>No hay resultados.</li>"}</ul></div>`;
    const b = $("gBuscar");
    b.oninput = () => { const pos = b.selectionStart; glosario(b.value); $("gBuscar").focus(); $("gBuscar").setSelectionRange(pos, pos); };
  }

  function calc() { raiz.innerHTML = cabecera() + `<div class="cpanel">${htmlCalc()}</div>`; conectarCalc(); }

  function leccion(id) {
    const l = LECCIONES.find(x => x.id === id), idx = LECCIONES.indexOf(l);
    raiz.innerHTML = `<div class="cpanel"><button type="button" class="btn" data-a="volver">← Lecciones</button>
      <h3 class="lec-t">${l.ico} ${l.titulo}</h3><div class="lec-cuerpo">${l.html}</div>
      <button type="button" class="btn primario" data-a="prueba">Hacer la prueba (${l.preguntas.length} preguntas)</button>
      <p class="nota">Información educativa general, no es asesoría financiera.</p></div>`;
    raiz.dataset.l = id;
    raiz.querySelector("[data-a=prueba]").onclick = () => prueba(l, idx, 0, 0);
  }

  function prueba(l, idx, k, aciertos) {
    const q = l.preguntas[k];
    raiz.innerHTML = `<div class="cpanel"><small class="muted">${l.titulo} · pregunta ${k + 1} de ${l.preguntas.length}</small>
      <h3 class="lec-t">${q.p}</h3>
      <div class="ops">${q.op.map((o, i) => `<button type="button" class="opcion" data-i="${i}">${o}</button>`).join("")}</div>
      <div id="resp" class="resp" hidden></div></div>`;
    raiz.querySelectorAll(".opcion").forEach(b => (b.onclick = () => {
      const i = +b.dataset.i, bien = i === q.ok;
      raiz.querySelectorAll(".opcion").forEach(x => { x.disabled = true; if (+x.dataset.i === q.ok) x.classList.add("bien"); });
      if (!bien) b.classList.add("mal");
      const ac = aciertos + (bien ? 1 : 0), ultima = k === l.preguntas.length - 1;
      const r = $("resp");
      r.hidden = false;
      r.innerHTML = `<p><b class="${bien ? "up" : "dn"}">${bien ? "¡Correcto!" : "No es esa."}</b> ${q.why}</p>
        <button type="button" class="btn primario" data-a="sig">${ultima ? "Ver resultado" : "Siguiente pregunta"}</button>`;
      r.querySelector("[data-a=sig]").onclick = () => (ultima ? fin(l, idx, ac) : prueba(l, idx, k + 1, ac));
    }));
  }

  function fin(l, idx, ac) {
    const pct = Math.round((ac / l.preguntas.length) * 100), sig = LECCIONES[idx + 1];
    marcar("leccion:" + l.id, pct);                                  // se guarda en la base de datos
    raiz.innerHTML = `<div class="cpanel"><p class="grande ${pct === 100 ? "up" : ""}">${ac} de ${l.preguntas.length}</p>
      <p class="muted">${pct === 100 ? "¡Perfecto! Lección completada." : "Lección completada. Puedes repasarla y repetir la prueba cuando quieras."}</p>
      <div class="botones"><button type="button" class="btn" data-a="volver">Todas las lecciones</button>
      ${sig ? `<button type="button" class="btn primario" data-l="${sig.id}">Siguiente: ${sig.titulo}</button>` : ""}</div></div>`;
  }

  raiz.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.p) { pestana = b.dataset.p; ({ lecciones: lista, glosario: () => glosario(), calc })[pestana](); }
    else if (b.dataset.l) leccion(b.dataset.l);
    else if (b.dataset.a === "volver") { pestana = "lecciones"; lista(); }
    else if (b.dataset.a === "tour") { enTour = true; $("hoja").querySelector(".x").click(); }
  };

  if (lecId && LECCIONES.some(l => l.id === lecId)) leccion(lecId); else lista();
  await espera;
  return enTour ? "tour" : null;
}
