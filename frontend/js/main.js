/* Es el coordinador principal del simulador. Conecta el servidor, la interfaz y los gráficos; controla el tiempo de la ronda,
las compras y ventas, los cambios de pestaña o filtro, los avisos educativos (tips) y el arranque de la aplicación.*/
import { api } from "./api.js";
import { money, price, sg, pct, cls, unidades, minutos } from "./formato.js";
import { $, filtro, crearLista, pintarCabecera, pintarLista, pintarPanel, pintarRegistro, pintarPortafolio,
         pintarHistorial, mensajeNoticia, aviso, confirmar, menuRonda, toast } from "./ui.js";
import { dibujar } from "./grafico.js";
import { abrirConsejos } from "./consejos.js";
import { abrirAcademia } from "./lecciones.js";
import { iniciarTour } from "./tour.js";
import { cargarProgreso, visto, marcar } from "./progreso.js";

document.documentElement.dataset.listo = "1";   

let est = null;
let sel = "BTC";
let qn = -1;
let reloj = null, ocupado = false, durElegida = 60, historial = [];

const activo = () => est.activos.find(a => a.s === sel);

/* avisos educativos: */
const TIPS = {
  "tip:ronda": ["Tu primera ronda", "Observa los precios y las noticias. Compra un activo cuando creas que va a subir y véndelo para asegurar la ganancia. Cuando confirmas una operación, el tiempo se pausa.", "precios"],
  "tip:noticia": ["Una noticia movió un precio", "Las noticias cambian lo que la gente espera de un activo y por eso su precio sube o baja. Fíjate en cuál activo nombra la noticia.", "precios"],
  "tip:cripto": ["Estás viendo una criptomoneda", "Las criptomonedas son muy volátiles: su precio se mueve mucho más que el de una empresa estable. Más posibilidad de ganar, pero también de perder.", "cripto"],
  "tip:compra": ["Compraste tu primer activo", "Comprar no es ganar todavía: ganas si el precio sube y vendes. Mira «Mi portafolio» para ver cuánto ganas o pierdes en cada activo.", "ganancia"],
  "tip:concentrado": ["Tu dinero está muy concentrado", "Casi todo lo invertido está en un solo activo. Si ese activo cae, tu patrimonio cae con él. Repartir en varios activos reduce ese riesgo.", "diversificar"],
  "tip:venta": ["Hiciste tu primera venta", "Al vender la ganancia o pérdida se vuelve real: (precio de venta − precio de compra) × cantidad. Mientras no vendes, es solo «en papel».", "ganancia"],
  "tip:fin": ["Terminó tu primera ronda", "Revisa la pestaña «Historial»: ahí ves cada ronda y cada operación. Preguntarte qué salió bien y qué no es la mejor forma de mejorar.", "plan"],
};
function tip(clave) {
  const t = TIPS[clave];
  if (!t || visto(clave)) return;
  marcar(clave);
  toast({ titulo: t[0], texto: t[1], boton: "Aprender más", alBoton: () => academia(t[2]) });
}

async function academia(lec = null) {
  detener();                                    
  const r = await abrirAcademia(lec);
  if (r === "tour") { await iniciarTour(); marcar("tour"); }
  if (est.corriendo) arrancar();
}

function pintar() {
  pintarCabecera(est);
  pintarLista(est, sel);
  qn = pintarPanel(est, sel, qn);
  pintarRegistro(est);
  pintarPortafolio(est);
  dibujar($("grafico"), est.grafico, activo().inicial, est.total);
}

function aplicar(nuevo) {
  const termino = est && est.corriendo && !nuevo.corriendo && nuevo.resultado;
  const antesNoticia = est && est.noticia;
  est = nuevo;
  pintar();
  if (est.noticia && !antesNoticia && est.corriendo) tip("tip:noticia");
  if (termino) finalizar();
}

// Si la sesión se venció o no existe, se vuelve a la pantalla de inicio de sesión.
function manejarError(e) {
  if (e.estado === 401) { location.href = "login.html"; return true; }
  return false;
}

function arrancar() {
  detener();
  reloj = setInterval(async () => {
    if (ocupado || !est || !est.corriendo) return;
    ocupado = true;
    try { aplicar(await api.tick(sel)); }
    catch (e) { detener(); if (!manejarError(e)) aviso("Conexión perdida", `<p>${e.message}</p>`); }
    finally { ocupado = false; }
  }, 100);
}
function detener() { clearInterval(reloj); reloj = null; }

async function cargarHistorial() {
  historial = (await api.historial()).rondas;
  pintarHistorial(historial);
}

async function iniciar(dur) {
  durElegida = dur;
  qn = -1;
  const nuevo = await api.iniciar(dur, sel);
  mensajeNoticia("Ronda en marcha. Elige un activo y compra si crees que va a subir.");
  aplicar(nuevo);
  arrancar();
  activarTab("ops");
  tip("tip:ronda");
}

async function abrirMenu() {
  const dur = await menuRonda("Nueva ronda",
    `<p>Tienes <b>${money(est.saldo)}</b> disponibles y <b>${money(est.invertido)}</b> invertidos.</p>
     <p>Lo que ya compraste <b>sigue guardado en tu cuenta</b> y puedes seguir invirtiéndolo. Compra cuando creas que el precio va a subir y vende para quedarte con la ganancia.</p>
     <p>Con la X puedes cerrar este menú y mirar los precios. ¿Cuánto quieres que dure la ronda?</p>`,
    "Empezar", durElegida);
  if (dur) await ejecutar(() => iniciar(dur));
}

async function finalizar() {
  detener();
  await cargarHistorial();
  tip("tip:fin");
  const r = est.resultado, tot = historial.reduce((s, x) => s + x.ganancia, 0);
  const msg = r.pct > 0.02 ? "Excelente lectura del mercado." : r.pct > 0 ? "Terminaste en positivo."
    : r.pct > -0.02 ? "Casi: el mercado no te lo puso fácil." : "Esta vez ganó el mercado. Inténtalo de nuevo.";
  const dur = await menuRonda("Se acabó la ronda",
    `<p class="grande ${cls(r.ganancia)}">${sg(r.ganancia)} (${pct(r.pct)})</p>
     <p>Terminaste con un patrimonio de <b>${money(r.final)}</b>. ${msg}</p>
     <p>Mejor activo de la ronda: <b>${r.mejor.n}</b> (${pct(r.mejor.cambio)})</p>
     <p>Balance total de todas tus rondas: <b class="${cls(tot)}">${sg(tot)}</b></p>
     <p>Tus inversiones siguen guardadas en tu cuenta. ¿Otra ronda? Elige cuánto durará:</p>`, "Jugar de nuevo", durElegida);
  if (dur) await ejecutar(() => iniciar(dur));
}

async function terminarYa() {
  const ok = await confirmar("Terminar la ronda", "<p>La ronda termina ahora. Lo que compraste se queda guardado en tu cuenta.</p>", "Terminar", "Seguir jugando");
  if (ok) await ejecutar(async () => { detener(); aplicar(await api.terminar(sel)); });
  else if (est.corriendo) arrancar();
}

async function reiniciarCuenta() {
  const ok = await confirmar("Reiniciar tu cuenta",
    `<p>Se borrarán tus inversiones y volverás a tener <b>${money(est.saldoInicial)}</b>.</p><p>Tu historial de rondas se conserva.</p>`, "Reiniciar", "Cancelar");
  if (!ok) return;
  await ejecutar(async () => {
    detener();
    qn = -1;
    mensajeNoticia(`Cuenta reiniciada: tienes de nuevo ${money(est.saldoInicial)}.`);
    aplicar(await api.reiniciar(sel));
    await abrirMenu();
  });
}

// Ejecuta una acción mostrando cualquier error en una ventana (o volviendo al login si la sesión venció).
async function ejecutar(accion) {
  try { await accion(); }
  catch (e) { if (!manejarError(e)) await aviso("No se pudo completar", `<p>${e.message}</p>`); }
}

async function operar(tipo, fraccion = 1) {
  if (!est.corriendo) return;
  const a = activo(), acc = a.t === "Acción", u = acc ? "acción" : "unidad";
  detener();                                    // el tiempo se detiene mientras decides
  try {
    if (tipo === "c") {
      const mx = Math.floor(est.saldo / a.precio + 1e-9);
      if (mx < 1) {
        await aviso("Tu saldo no alcanza", `<p>No puedes comprar <b>${a.n}</b>: una ${u} cuesta <b>${price(a.precio)}</b>, que supera tu saldo de <b>${money(est.saldo)}</b>.</p><p>Elige un activo más barato o vende algo para tener más saldo.</p>`);
      } else if (qn <= 0) {
        await aviso("Elige una cantidad", `<p>Mueve la barra para elegir cuántas ${acc ? "acciones" : "unidades"} de ${a.n} quieres comprar.</p>`);
      } else {
        const total = qn * a.precio;
        const ok = await confirmar("Confirmar inversión",
          `<p>Vas a invertir en <b>${a.n}</b></p>
           <p>Cantidad: <b>${unidades(a, qn)}</b><br>Precio de cada ${u}: <b>${price(a.precio)}</b><br>Total a invertir: <b>${money(total)}</b></p>
           <p>Tu saldo pasará de ${money(est.saldo)} a <b>${money(est.saldo - total)}</b>.</p>`);
        if (ok) {
          const q = qn; qn = -1;
          aplicar(await api.comprar(sel, q));
          const inv = est.posiciones.reduce((s, p) => s + p.valor, 0), mayor = Math.max(...est.posiciones.map(p => p.valor));
          if (inv > 0 && mayor / inv > 0.7 && est.posiciones.length <= 2) tip("tip:concentrado"); else tip("tip:compra");
        }
      }
    } else if (a.tenencia <= 0) {
      await aviso(`No tienes ${a.n}`, `<p>Primero compra ${a.n} para poder venderlo.</p>`);
    } else {
      const q = fraccion === 1 ? a.tenencia : Math.max(1, Math.floor(a.tenencia * fraccion));
      const ingreso = q * a.precio;
      const ok = await confirmar("Confirmar venta",
        `<p>Vas a vender <b>${a.n}</b></p>
         <p>Cantidad: <b>${unidades(a, q)}</b> de las ${unidades(a, a.tenencia)} que tienes<br>Precio actual: <b>${price(a.precio)}</b><br>Recibirás: <b>${money(ingreso)}</b></p>
         <p>Tu saldo pasará de ${money(est.saldo)} a <b>${money(est.saldo + ingreso)}</b>.</p>`);
      if (ok) { qn = -1; aplicar(await api.vender(sel, q)); tip("tip:venta"); }
    }
  } catch (e) {
    if (!manejarError(e)) await aviso("No se pudo completar", `<p>${e.message}</p>`);
  } finally {
    if (est.corriendo) arrancar();
  }
}

function activarTab(t) {
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  $("tabOps").hidden = t !== "ops";
  $("tabPort").hidden = t !== "port";
  $("tabHist").hidden = t !== "hist";
}

function elegir(sym) {
  sel = sym;
  qn = -1;
  if (activo().t === "Cripto") tip("tip:cripto");
  if (est.corriendo) pintar(); else api.estado(sel).then(aplicar).catch(manejarError);
}

function conectarEventos() {
  $("btnRonda").onclick = abrirMenu;
  $("btnTerminar").onclick = terminarYa;
  $("btnReiniciar").onclick = reiniciarCuenta;
  $("btnAprender").onclick = () => academia();
  $("btnConsejos").onclick = async () => { detener(); await abrirConsejos(); if (est.corriendo) arrancar(); };   
  $("btnSalir").onclick = async () => { detener(); await api.logout().catch(() => {}); location.href = "login.html"; };
  $("btnComprar").onclick = () => operar("c");
  $("btnMitad").onclick = () => operar("v", 0.5);
  $("btnTodo").onclick = () => operar("v", 1);
  $("slider").oninput = e => { qn = +e.target.value; pintar(); };
  document.querySelectorAll(".chip").forEach(b => (b.onclick = () => {
    const mx = Math.floor(est.saldo / activo().precio + 1e-9);
    qn = mx < 1 ? 0 : Math.max(1, Math.floor((mx * +b.dataset.p) / 100));
    pintar();
  }));
  document.querySelectorAll(".tab").forEach(b => (b.onclick = () => activarTab(b.dataset.tab)));
  $("buscar").oninput = e => { filtro.texto = e.target.value; pintarLista(est, sel); };
  document.querySelectorAll(".fchip").forEach(b => (b.onclick = () => {
    filtro.tipo = b.dataset.f;
    document.querySelectorAll(".fchip").forEach(x => x.classList.toggle("on", x === b));
    pintarLista(est, sel);
  }));
  $("btnBorrar").onclick = async () => {
    if (!historial.length) return;
    const ok = await confirmar("Borrar historial", "<p>¿Seguro que quieres borrar todo el historial de rondas?</p>", "Borrar", "Cancelar");
    if (ok) await ejecutar(async () => { await api.borrarHistorial(); await cargarHistorial(); });
  };
  window.addEventListener("resize", () => est && pintar());
}

async function iniciarApp() {
  try {
    const yo = await api.yo();                       
    $("uNombre").textContent = "Hola, " + yo.usuario.nombre.split(" ")[0];
    est = await api.estado(sel);
    await cargarProgreso().catch(() => {});          // qué guías, avisos y lecciones ya viste
    crearLista(est.activos, elegir);
    conectarEventos();
    pintar();
    await cargarHistorial();
    if (!visto("tour")) { await iniciarTour(); marcar("tour"); }   // primera vez: guía paso a paso
    if (est.corriendo) arrancar(); else abrirMenu();
  } catch (e) {
    if (manejarError(e)) return;
    document.body.insertAdjacentHTML("afterbegin",
      `<p style="padding:20px;color:#d63f5a">${e.message} Ejecuta <b>python main.py</b> y abre la dirección que aparece en la terminal.</p>`);
  }
}
iniciarApp();
