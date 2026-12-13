/* Se encarga de mostrar el logo de cada empresa o criptomoneda.
Intenta cargar el ícono desde internet según el dominio del activo y, si falla o no carga, 
dibuja un recuadro con las iniciales y un color.*/
const colores = ["#0b8f72", "#d63f5a", "#3b6fd4", "#c27c0e", "#7a4fd0", "#128a9e", "#b5446e", "#4a5d7a"];
const colorDe = s => colores[[...s].reduce((t, c) => t + c.charCodeAt(0), 0) % colores.length];

export function crearLogo(a, tam = 32) {
  const caja = document.createElement("span");
  caja.className = "logo";
  caja.style.width = caja.style.height = tam + "px";
  const letras = () => {
    caja.textContent = a.s.slice(0, 2);
    caja.style.background = colorDe(a.s);
    caja.classList.add("sin-img");
  };
  const img = new Image();
  img.alt = "";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  img.onerror = letras;
  img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(a.dom)}&sz=64`;
  caja.appendChild(img);
  return caja;
}
