/* Controla la pantalla de inicio de sesión y registro. Alterna el formulario entre entrar o crear cuenta,
valida o envía los datos al servidor y redirige a la aplicación principal cuando hay sesión activa o el ingreso es correcto.*/
import { api } from "./api.js";
import { money } from "./formato.js";
import { aviso } from "./ui.js";
import { abrirConsejos } from "./consejos.js";

document.documentElement.dataset.listo = "1";     // avisa a la página que el JavaScript sí cargó
const $ = id => document.getElementById(id);
let modo = "entrar";

function ponerModo(m) {
  modo = m;
  document.querySelectorAll("[data-solo]").forEach(el => (el.hidden = el.dataset.solo !== m));
  $("titulo").textContent = m === "crear" ? "Crear cuenta" : "Iniciar sesión";
  $("subtitulo").textContent = m === "crear"
    ? "Completa tus datos. Al crear tu cuenta recibirás $10.000.000 de práctica para invertir."
    : "Practica invirtiendo en criptomonedas y empresas famosas, sin dinero real.";
  $("enviar").textContent = m === "crear" ? "Crear cuenta" : "Iniciar sesión";
  $("clave").autocomplete = m === "crear" ? "new-password" : "current-password";
  $("clave").placeholder = m === "crear" ? "Mínimo 8 caracteres" : "Tu clave";
  $("error").hidden = true;
}

function cancelarCreacion() {
  ["nombre", "cedula", "correo", "clave"].forEach(id => ($(id).value = ""));
  $("mostrar").checked = false;
  $("clave").type = "password";
  ponerModo("entrar");
}

function mostrarError(txt) { $("error").textContent = txt; $("error").hidden = false; }

async function enviar(e) {
  e.preventDefault();
  $("error").hidden = true;
  const etiqueta = $("enviar").textContent;
  $("enviar").disabled = true;
  $("enviar").textContent = modo === "crear" ? "Creando cuenta…" : "Entrando…";
  try {
    if (modo === "crear") {
      const r = await api.registro({ nombre: $("nombre").value, cedula: $("cedula").value,
                                     correo: $("correo").value, clave: $("clave").value });
      await aviso("¡Cuenta creada!",
        `<p>Bienvenido, <b>${r.usuario.nombre}</b>.</p>
         <p class="grande up">${money(r.bono)}</p>
         <p>Se te darán <b>${money(r.bono)} pesos</b> para que puedas invertir. Lo que compres quedará guardado en tu cuenta.</p>`,
        "Empezar a invertir");
    } else {
      await api.login($("correo").value, $("clave").value);
    }
    location.replace("index.html");
  } catch (err) {
    mostrarError(err.message);
    $("enviar").disabled = false;
    $("enviar").textContent = etiqueta;
  }
}

$("irCrear").onclick = () => ponerModo("crear");
$("cancelar").onclick = cancelarCreacion;
$("verConsejos").onclick = abrirConsejos;
$("mostrar").onchange = e => ($("clave").type = e.target.checked ? "text" : "password");
$("formulario").addEventListener("submit", enviar);
ponerModo("entrar");
api.yo().then(() => location.replace("index.html")).catch(() => {});   // si ya hay sesión, entra directamente.
