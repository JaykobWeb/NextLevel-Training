// Pega aquí el ID de YouTube de cada ejercicio. Ej: "central-0": "ID_DEL_VIDEO"
const VIDEOS = {};
const $ = s => document.querySelector(s);

$("#menu").addEventListener("click", e => {
  const abierto = $("#nav").classList.toggle("abierto");
  e.target.setAttribute("aria-expanded", abierto);
});

// Video guía: usa tu video si hay ID; si no, muestra los pasos animados
let reloj;
document.querySelectorAll(".ver").forEach(boton => boton.addEventListener("click", () => {
  const art = boton.closest("article");
  const nombre = art.querySelector("h2").textContent;
  const escena = $("#escena");
  $("#mt").textContent = nombre;
  $("#yt").href = "https://www.youtube.com/results?search_query=" + encodeURIComponent("voleibol " + nombre);
  if (VIDEOS[art.id]) {
    escena.innerHTML = `<iframe src="https://www.youtube.com/embed/${VIDEOS[art.id]}" title="${nombre}" allowfullscreen></iframe>`;
  } else {
    const pasos = [...art.querySelectorAll("ol li")].map(li => li.textContent);
    let i = 0;
    const mostrar = () => {
      escena.innerHTML = `<div class="balon" aria-hidden="true"></div><p aria-live="polite">Paso ${i + 1} de ${pasos.length}: ${pasos[i]}</p>`;
      i = (i + 1) % pasos.length;
    };
    mostrar();
    reloj = setInterval(mostrar, 4000);
  }
  $("#modal").showModal();
}));
$("#cerrar")?.addEventListener("click", () => $("#modal").close());
$("#modal")?.addEventListener("close", () => { clearInterval(reloj); $("#escena").innerHTML = ""; });

// Progreso guardado en el navegador
const cajas = [...document.querySelectorAll("[data-id]")];
const contar = () => {
  document.querySelectorAll(".progreso").forEach(p => {
    const c = [...p.parentElement.querySelectorAll("[data-id]")];
    p.textContent = `Progreso: ${c.filter(x => x.checked).length} de ${c.length} ejercicios`;
  });
};
cajas.forEach(c => {
  c.checked = localStorage.getItem(c.dataset.id) === "1";
  c.addEventListener("change", () => { localStorage.setItem(c.dataset.id, c.checked ? "1" : "0"); contar(); });
});
contar();

// Perfil
const leer = (k, d) => JSON.parse(localStorage.getItem(k)) ?? d;
let perfil = leer("perfil", null);
const form = $("#form");
if (form) {
  if (perfil) Object.entries(perfil).forEach(([k, v]) => $("#" + k).value = v);
  form.addEventListener("submit", e => {
    e.preventDefault();
    const campos = [$("#nombre"), $("#meta")];
    campos.forEach(c => c.setAttribute("aria-invalid", !c.value.trim()));
    const malo = campos.find(c => !c.value.trim());
    if (malo) { $("#res").textContent = "Completa el campo marcado en rojo."; malo.focus(); return; }
    localStorage.setItem("perfil", JSON.stringify(Object.fromEntries(["nombre", "posicion", "nivel", "meta"].map(k => [k, $("#" + k).value]))));
    $("#res").textContent = "Perfil guardado en este navegador.";
  });
}

// Panel del atleta
if ($("#sesion")) {
  const sesiones = leer("sesiones", []);
  const pintar = () => {
    $("#saludo").textContent = perfil ? `${perfil.nombre}, ${perfil.posicion}, nivel ${perfil.nivel}. Meta: ${perfil.meta}` : "Completa tu perfil para personalizar el panel.";
    const hace7 = Date.now() - 7 * 864e5;
    const semana = sesiones.filter(x => new Date(x.fecha + "T23:59") >= hace7).reduce((t, x) => t + Number(x.min), 0);
    $("#barra").value = semana;
    $("#resumen").textContent = `${sesiones.length} sesiones registradas. ${semana} minutos en los últimos 7 días.`;
    $("#filas").replaceChildren(...sesiones.map(x => {
      const tr = document.createElement("tr");
      [x.fecha, x.min, x.salto || "Sin dato"].forEach(v => tr.insertCell().textContent = v);
      return tr;
    }));
  };
  $("#sesion").addEventListener("submit", e => {
    e.preventDefault();
    sesiones.push({ fecha: $("#fecha").value, min: $("#min").value, salto: $("#salto").value });
    sesiones.sort((a, b) => b.fecha.localeCompare(a.fecha));
    localStorage.setItem("sesiones", JSON.stringify(sesiones));
    e.target.reset();
    pintar();
  });
  pintar();
  addEventListener("hashchange", () => { perfil = leer("perfil", null); pintar(); });
}

// Accesibilidad: se recuerda en todas las páginas
[["texto", "grande"], ["contraste", "contraste"]].forEach(([id, clase]) => {
  const b = $("#" + id);
  const aplicar = activo => {
    document.documentElement.classList.toggle(clase, activo);
    b.setAttribute("aria-pressed", activo);
    localStorage.setItem(clase, activo ? "1" : "0");
  };
  aplicar(localStorage.getItem(clase) === "1");
  b.addEventListener("click", () => aplicar(b.getAttribute("aria-pressed") !== "true"));
});

// Navegación robusta: funciona con mouse, teclado y pantallas táctiles.
const paginas = [...document.querySelectorAll(".pagina")];
const mostrarPagina = () => {
  const id = decodeURIComponent(location.hash.slice(1) || "index");
  const destino = paginas.find(p => p.id === id);
  if (!destino) return;
  paginas.forEach(p => { p.hidden = p !== destino; });
  document.querySelectorAll('#nav a, .cancha a.ficha').forEach(a => {
    if (a.hash === "#" + id) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  $("#nav").classList.remove("abierto");
  $("#menu").setAttribute("aria-expanded", "false");
  window.scrollTo({top:0, behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
};
document.addEventListener("click", e => {
  const enlace = e.target.closest(".cancha a.ficha");
  if (!enlace) return;
  const id = enlace.getAttribute("href");
  if (!id || !paginas.some(p => "#" + p.id === id)) return;
  e.preventDefault();
  if (location.hash === id) mostrarPagina();
  else location.hash = id;
});
addEventListener("hashchange", mostrarPagina);
mostrarPagina();