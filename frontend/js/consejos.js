// Apartado educativo: Muestra una ventana con recomendaciones educativas divididas en pestañas (Buenas prácticas, Cómo invertir y Consejos).
import { modal } from "./ui.js";

const SECCIONES = [
  { id: "practicas", titulo: "Buenas prácticas", items: [
    ["🛡️", "Invierte solo lo que puedas perder", "Nunca uses el dinero del arriendo, la comida o las deudas. Si perderlo te haría daño, no es dinero para invertir."],
    ["🧺", "Diversifica", "No pongas todo en un solo activo. Mezclar empresas de distintos sectores y algo de criptomonedas reparte el riesgo: si uno cae, los otros pueden compensar."],
    ["🔎", "Investiga antes de comprar", "Pregúntate: ¿qué hace esta empresa o moneda? ¿Por qué sube o baja? Si no puedes explicarlo con tus palabras, todavía no lo entiendes bien."],
    ["🎯", "Ten un objetivo y un plazo", "¿Es para dentro de un mes o de cinco años? Cuanto más corto el plazo, más riesgo corres de salir perdiendo."],
    ["🧘", "No decidas por emoción", "El miedo te hace vender barato y la euforia te hace comprar caro. Decide con calma y con un plan."],
    ["🚩", "Desconfía de las ganancias «garantizadas»", "Nadie puede asegurar ganancias. Las promesas de «duplicar tu dinero rápido» son la señal típica de una estafa."],
    ["📓", "Lleva un registro", "Anota qué compraste, por qué y a qué precio. En CryptoSim lo ves en «Operaciones», «Mi portafolio» e «Historial»."],
  ]},
  { id: "invertir", titulo: "Cómo invertir", items: [
    ["1️⃣", "Elige un activo", "Mira la lista, usa el buscador o los filtros (Cripto, Acciones). Lee la descripción y observa el gráfico."],
    ["2️⃣", "Decide cuánto", "Mueve la barra de cantidad o usa 25 %, 50 %, 75 % y Máx. Solo puedes comprar unidades completas y lo que te alcance con tu saldo."],
    ["3️⃣", "Confirma", "Antes de comprar verás un resumen: qué compras, cuántas unidades, cuánto pagas y cómo queda tu saldo. Puedes «Declinar»."],
    ["4️⃣", "Observa el mercado", "Mira las noticias y el ánimo del mercado (optimista, pesimista o tranquilo). Los precios cambian con ellos."],
    ["5️⃣", "Vende con un plan", "Puedes vender la mitad para asegurar ganancia y dejar el resto, o vender todo si la inversión no salió como esperabas."],
    ["6️⃣", "Revisa tu portafolio", "Lo que compras se guarda en tu cuenta. En «Mi portafolio» ves cuánto tienes en cada activo y si ganas o pierdes."],
    ["🌍", "Del simulador a la vida real", "Empieza con poco, mantén un fondo de emergencia aparte y usa solo entidades vigiladas por la Superintendencia Financiera de Colombia (superfinanciera.gov.co)."],
  ]},
  { id: "consejos", titulo: "Consejos", items: [
    ["📅", "Invierte por etapas", "En vez de poner todo el dinero de una vez, compra una parte cada cierto tiempo. Así no dependes de acertar el mejor momento."],
    ["⚖️", "No arriesgues demasiado en una sola cosa", "Una regla práctica (no una ley) es no poner en un solo activo arriesgado más del 5 % o 10 % de lo que tienes."],
    ["⛔", "Define tu límite de pérdida y tu meta", "Decide antes de comprar en cuánto venderás si baja y en cuánto si sube. Así evitas decidir en caliente."],
    ["📈", "No persigas lo que ya subió mucho", "Comprar algo solo porque «todos lo compran» suele salir caro. Un precio alto no garantiza que siga subiendo."],
    ["🎢", "Entiende la volatilidad", "Las criptomonedas se mueven mucho más que las acciones de empresas grandes y estables. Más posibilidad de ganar también significa más de perder."],
    ["💰", "La ganancia se asegura al vender", "Mientras no vendes, la ganancia o pérdida es solo «en papel» y puede cambiar. Revisa siempre cuánto te costó comprar."],
    ["🧪", "Practica aquí antes de usar dinero real", "CryptoSim usa precios inventados y al azar: sirve para aprender, no para predecir el mercado real."],
  ]},
];

const html = () => `
  <div class="ctabs">${SECCIONES.map((s, i) => `<button type="button" class="ctab${i ? "" : " on"}" data-c="${s.id}">${s.titulo}</button>`).join("")}</div>
  ${SECCIONES.map((s, i) => `<div class="cpanel" data-c="${s.id}"${i ? " hidden" : ""}><ul>${
    s.items.map(([ico, t, d]) => `<li><span class="ico">${ico}</span><div><b>${t}</b><span class="t">${d}</span></div></li>`).join("")}</ul></div>`).join("")}
  <p class="nota">Información educativa general, no es asesoría financiera.</p>`;

export async function abrirConsejos() {
  const espera = modal({ titulo: "💡 Aprende a invertir", cuerpo: html(), clase: "ancha",
                         botones: [{ texto: "Cerrar", clase: "primario", valor: true }] });
  const tabs = document.querySelectorAll("#hoja .ctab"), paneles = document.querySelectorAll("#hoja .cpanel");
  tabs.forEach(t => (t.onclick = () => {
    tabs.forEach(x => x.classList.toggle("on", x === t));
    paneles.forEach(p => (p.hidden = p.dataset.c !== t.dataset.c));
  }));
  await espera;
}
