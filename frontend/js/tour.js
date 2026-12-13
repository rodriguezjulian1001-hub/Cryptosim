/* Ejecuta la guía interactiva paso a paso. 
Resalta distintas zonas de la pantalla y muestra explicaciones breves para que el usuario entienda cómo se usa la aplicación. */
import { $ } from "./ui.js";

const PASOS = [
  { t: "¡Bienvenido a CryptoSim! 👋", sel: null,
    x: "Aquí aprendes a invertir <b>sin arriesgar dinero real</b>. Tienes $10.000.000 de práctica para comprar criptomonedas y acciones de empresas famosas. Te explico cada parte en 1 minuto." },
  { t: "1. Tu dinero", sel: [".top > .card"],
    x: "<b>Saldo disponible</b> es el dinero libre para comprar. <b>Invertido</b> es lo que valen hoy tus compras. <b>Patrimonio total</b> = saldo + invertido: es el número que dice si vas ganando o perdiendo." },
  { t: "2. El reloj de la ronda", sel: [".reloj", ".barra"],
    x: "El mercado funciona por <b>rondas de 1 a 5 minutos</b>. La barra muestra cuánto falta. Cuando confirmas una compra o venta, <b>el tiempo se pausa</b> para que decidas con calma." },
  { t: "3. Empieza una ronda", sel: ["#btnRonda", "#btnTerminar"],
    x: "Con <b>▶ Empezar ronda</b> eliges cuánto dura. Lo que compras <b>se guarda en tu cuenta</b> y sigue contigo en la siguiente ronda." },
  { t: "4. Noticias y ánimo del mercado", sel: [".noticia"],
    x: "Aquí salen las noticias que mueven los precios (buenas o malas) y el <b>ánimo del mercado</b>: optimista, pesimista o tranquilo. Aprende a leerlas: invertir es interpretar información." },
  { t: "5. Los activos", sel: [".col-lista"],
    x: "Hay <b>11 criptomonedas y 41 empresas</b>. Usa el buscador y los filtros. El porcentaje muestra cuánto ha cambiado el precio en la ronda. Haz clic en uno para ver su gráfico." },
  { t: "6. El gráfico", sel: [".panel-cab", "#grafico"],
    x: "Muestra cómo se mueve el precio del activo elegido. La línea punteada es el precio con el que empezó la ronda. Los triángulos <b>▲ verdes</b> son tus compras y los <b>▼ rojos</b> tus ventas." },
  { t: "7. Comprar y vender", sel: ["#slider", ".chips", "#tEq", ".trade"],
    x: "Mueve la barra (o usa 25 %, 50 %, 75 %, Máx) para elegir cuántas unidades comprar. Antes de cada operación verás un <b>resumen para confirmar</b>. Para vender elige «mitad» o «todo»: <b>solo ganas o pierdes de verdad cuando vendes</b>." },
  { t: "8. Tu historial", sel: [".lateral"],
    x: "<b>Operaciones</b>: lo que hiciste en esta ronda. <b>Mi portafolio</b>: lo que tienes ahora y si ganas o pierdes en cada activo. <b>Historial</b>: todas tus rondas. Todo se guarda en la base de datos." },
  { t: "9. Reiniciar y aprender", sel: ["#btnReiniciar", "#btnAprender", "#btnConsejos"],
    x: "<b>↻ Reiniciar cuenta</b> te devuelve a $10.000.000 sin inversiones. En <b>🎓 Aprender</b> hay lecciones cortas con pruebas, un glosario y una calculadora de interés compuesto. En <b>💡 Consejos</b> hay buenas prácticas." },
  { t: "¡Listo para tu primera ronda! 🚀", sel: null,
    x: "Una idea para empezar: <b>reparte tu dinero en 3 o más activos distintos</b> (por ejemplo una cripto y dos empresas) y mira qué pasa. Cuando quieras repetir esta guía, entra a <b>🎓 Aprender</b> → «Ver la guía otra vez»." },
];

const visible = el => el.getClientRects().length > 0;
function zona(sel) {                                    
  const rs = (sel || []).flatMap(s => [...document.querySelectorAll(s)]).filter(visible).map(e => e.getBoundingClientRect());
  if (!rs.length) return null;
  const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top));
  return { left: l, top: t, right: Math.max(...rs.map(r => r.right)), bottom: Math.max(...rs.map(r => r.bottom)) };
}

export function iniciarTour() {
  return new Promise(resolver => {
    let i = 0;
    const capa = document.createElement("div"), foco = document.createElement("div"), tip = document.createElement("div");
    capa.className = "tour-capa"; foco.className = "tour-foco"; tip.className = "tour-tip";
    tip.setAttribute("role", "dialog"); tip.setAttribute("aria-live", "polite");
    document.body.append(capa, foco, tip);

    const cerrar = () => {
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("resize", mostrar);
      capa.remove(); foco.remove(); tip.remove();
      resolver(true);
    };
    const ir = d => {
      i += d;
      while (i >= 0 && i < PASOS.length && PASOS[i].sel && !zona(PASOS[i].sel)) i += d || 1;   
      if (i < 0) i = 0;
      mostrar();
    };
    const tecla = e => {
      if (e.key === "Escape") cerrar();
      else if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); ir(1); }
      else if (e.key === "ArrowLeft") ir(-1);
    };

    function mostrar() {
      const p = PASOS[i];
      if (p.sel) { const el = [...document.querySelectorAll(p.sel[0])].find(visible); el && el.scrollIntoView({ block: "center" }); }
      const z = p.sel ? zona(p.sel) : null;
      if (z) {
        const m = 6;
        Object.assign(foco.style, { display: "block", left: z.left - m + "px", top: z.top - m + "px",
          width: z.right - z.left + 2 * m + "px", height: z.bottom - z.top + 2 * m + "px", boxShadow: "0 0 0 9999px rgba(8,13,26,.72)" });
      } else {
        Object.assign(foco.style, { display: "block", left: "50%", top: "50%", width: "0", height: "0", boxShadow: "0 0 0 9999px rgba(8,13,26,.72)" });
      }
      const ultimo = i === PASOS.length - 1;
      tip.innerHTML = `<small>Paso ${i + 1} de ${PASOS.length}</small><h3>${p.t}</h3><p>${p.x}</p>
        <div class="tour-barra"><i style="width:${((i + 1) / PASOS.length) * 100}%"></i></div>
        <div class="tour-bot"><button type="button" class="btn" data-a="saltar">${ultimo ? "Cerrar" : "Saltar guía"}</button>
        <span>${i ? '<button type="button" class="btn" data-a="atras">← Atrás</button>' : ""}
        <button type="button" class="btn primario" data-a="sig">${ultimo ? "¡Empezar!" : "Siguiente →"}</button></span></div>`;
      tip.querySelector("[data-a=saltar]").onclick = cerrar;
      const atras = tip.querySelector("[data-a=atras]"); if (atras) atras.onclick = () => ir(-1);
      tip.querySelector("[data-a=sig]").onclick = () => ir(1);
      colocar(z);
      tip.querySelector("[data-a=sig]").focus({ preventScroll: true });
    }

    function colocar(z) {                               
      const W = window.innerWidth, H = window.innerHeight, w = Math.min(380, W - 24), g = 16;
      tip.style.width = w + "px";
      const h = tip.offsetHeight;
      let x = (W - w) / 2, y = (H - h) / 2;
      if (z) {
        const cx = Math.min(Math.max(12, (z.left + z.right) / 2 - w / 2), W - w - 12);
        if (z.bottom + g + h < H) { x = cx; y = z.bottom + g; }
        else if (z.top - g - h > 0) { x = cx; y = z.top - g - h; }
        else if (z.right + g + w < W) { x = z.right + g; y = Math.min(Math.max(12, z.top), H - h - 12); }
        else if (z.left - g - w > 0) { x = z.left - g - w; y = Math.min(Math.max(12, z.top), H - h - 12); }
        else { x = (W - w) / 2; y = H - h - 16; }
      }
      tip.style.left = x + "px"; tip.style.top = y + "px";
    }

    document.addEventListener("keydown", tecla);
    window.addEventListener("resize", mostrar);
    mostrar();
  });
}
