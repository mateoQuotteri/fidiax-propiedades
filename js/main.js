/* =================================================================
   FIDIAX PROPIEDADES — interacciones
   ================================================================= */
(function () {
  "use strict";
  const CFG = window.FIDIAX_CONFIG || {};
  const WA = CFG.whatsapp || "5491173620775";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Nav: se vuelve sólida al scrollear + menú mobile ---------- */
  const nav = $("#nav");
  const burger = $("#burger");
  const menu = $("#menu");
  const actualizarNav = () => nav.classList.toggle("solida", window.scrollY > 40 || menu.classList.contains("abierto"));
  window.addEventListener("scroll", actualizarNav, { passive: true });
  actualizarNav();

  burger.addEventListener("click", () => {
    const abierto = menu.classList.toggle("abierto");
    burger.setAttribute("aria-expanded", abierto);
    document.body.style.overflow = abierto ? "hidden" : "";
    actualizarNav();
  });
  $$("a", menu).forEach(a => a.addEventListener("click", () => {
    menu.classList.remove("abierto");
    burger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    actualizarNav();
  }));

  /* ---------- Acordeón: uno abierto por vez ---------- */
  $$(".acordeon__item").forEach(item => item.addEventListener("toggle", () => {
    if (item.open) $$(".acordeon__item").forEach(o => { if (o !== item) o.open = false; });
  }));

  /* ---------- Propiedades ---------- */
  const listado = $("#listado");
  const contador = $("#contador");
  let propiedades = [];
  const filtro = { op: "todas", zona: "todas", orden: "recientes" };

  const ICON = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    amb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h9V3M12 16v5"/></svg>',
    dorm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8M4 10V5h16v5M2 17h20"/></svg>',
    bano: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.7 3 4 3.7 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5H2M7 19v2M17 19v2"/></svg>',
    sup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3H3v18h18V3ZM21 9H15M9 21v-6"/></svg>',
    tot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.7.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3ZM12 21.8c-1.7 0-3.4-.5-4.9-1.3l-.4-.2-3.6.9 1-3.5-.2-.4A9.8 9.8 0 1 1 12 21.8Zm0-21.6A11.8 11.8 0 0 0 1.9 18l-1.7 6 6.2-1.6A11.8 11.8 0 1 0 12 .2Z"/></svg>'
  };

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => { const n = Number(String(v ?? "").replace(/[^\d.,]/g, "").replace(/\./g, "").replace(",", ".")); return isFinite(n) ? n : 0; };
  const verdadero = v => v === true || /^(si|sí|true|1|x|yes)$/i.test(String(v ?? "").trim());

  // Normaliza una propiedad (venga de la API o del JSON local)
  function normalizar(p) {
    const fotos = Array.isArray(p.fotos) ? p.fotos : String(p.fotos || "").split(/[,\n]/);
    return {
      id: String(p.id || ""),
      publicado: p.publicado === undefined || p.publicado === "" ? true : verdadero(p.publicado),
      ejemplo: verdadero(p.ejemplo),
      operacion: String(p.operacion || "").trim().toLowerCase(),
      etiqueta: String(p.etiqueta || "").trim(),
      titulo: String(p.titulo || "").trim(),
      barrio: String(p.barrio || "").trim(),
      zona: String(p.zona || "").trim(),
      moneda: String(p.moneda || "USD").trim(),
      precio: num(p.precio),
      expensas: String(p.expensas || "").trim(),
      ambientes: p.ambientes, dormitorios: p.dormitorios, banos: p.banos,
      m2_cubiertos: p.m2_cubiertos, m2_totales: p.m2_totales,
      descripcion: String(p.descripcion || "").trim(),
      fotos: fotos.map(f => f.trim()).filter(Boolean),
      fecha: String(p.fecha || "")
    };
  }

  async function cargar() {
    try {
      let datos;
      if (CFG.apiUrl) {
        const r = await fetch(CFG.apiUrl + "?api=propiedades");
        datos = await r.json();
      } else {
        const r = await fetch("data/propiedades.json", { cache: "no-store" });
        datos = await r.json();
      }
      propiedades = datos.map(normalizar).filter(p => p.publicado && p.titulo);
    } catch (e) {
      console.error("No se pudieron cargar las propiedades", e);
      propiedades = [];
    }
    render();
  }

  const precioTexto = p => p.precio ? `${esc(p.moneda)} ${p.precio.toLocaleString("es-AR")}` : "Consultar";
  const waLink = p => `https://wa.me/${WA}?text=${encodeURIComponent(`Hola FIDIAX, quiero consultar por: ${p.titulo}${p.id ? " (ref. " + p.id + ")" : ""}`)}`;

  function feats(p) {
    const f = [];
    if (p.ambientes) f.push([ICON.amb, p.ambientes, "ambientes"]);
    if (p.dormitorios) f.push([ICON.dorm, p.dormitorios, "dormitorios"]);
    if (p.banos) f.push([ICON.bano, p.banos, "baños"]);
    if (p.m2_cubiertos) f.push([ICON.sup, p.m2_cubiertos + " m²", "cubiertos"]);
    if (p.m2_totales) f.push([ICON.tot, p.m2_totales + " m²", "totales"]);
    return `<div class="feats">${f.map(([i, v, t]) => `<span class="feat" title="${t}">${i}${esc(v)}<span class="sr-only"> ${t}</span></span>`).join("")}</div>`;
  }

  function badges(p) {
    return `<div class="prop__badges">
      ${p.operacion ? `<span class="badge">${esc(p.operacion)}</span>` : ""}
      ${p.etiqueta ? `<span class="badge badge--alt">${esc(p.etiqueta)}</span>` : ""}
      ${p.ejemplo ? `<span class="badge badge--ejemplo">Ejemplo</span>` : ""}
    </div>`;
  }

  const foto = (src, alt) => src
    ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'prop__sinfoto',innerHTML:'<img src=&quot;img/marca.png&quot; alt=&quot;&quot;>'}))">`
    : `<div class="prop__sinfoto"><img src="img/marca.png" alt=""></div>`;

  function tarjeta(p, i) {
    return `<article class="prop aparece">
      <div class="prop__foto" data-i="${i}" role="button" tabindex="0" aria-label="Ver fotos de ${esc(p.titulo)}">
        ${badges(p)}${foto(p.fotos[0], p.titulo)}
      </div>
      <div class="prop__info">
        <div class="prop__top">
          <h3 class="prop__titulo">${esc(p.titulo)}</h3>
          <div class="prop__precio"><strong>${precioTexto(p)}</strong>${p.expensas ? `<span>Expensas: ${esc(p.expensas)}</span>` : ""}</div>
        </div>
        <p class="prop__ubic">${ICON.pin}${esc([p.barrio, p.zona].filter(Boolean).join(", "))}</p>
        <p class="prop__desc">${esc(p.descripcion)}</p>
        <div class="prop__pie">
          ${feats(p)}
          <div class="prop__acciones">
            <a class="btn-wa-cuadrado" href="${waLink(p)}" target="_blank" rel="noopener" aria-label="Consultar por WhatsApp">${ICON.wa}</a>
            <button class="btn btn--oscuro" data-i="${i}">Más info</button>
          </div>
        </div>
      </div>
    </article>`;
  }

  let visibles = [];
  function render() {
    visibles = propiedades.filter(p =>
      (filtro.op === "todas" || p.operacion === filtro.op) &&
      (filtro.zona === "todas" || p.zona.toLowerCase() === filtro.zona.toLowerCase()));

    if (filtro.orden === "precio-asc") visibles.sort((a, b) => (a.precio || Infinity) - (b.precio || Infinity));
    else if (filtro.orden === "precio-desc") visibles.sort((a, b) => b.precio - a.precio);
    else visibles.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));

    contador.innerHTML = `Mostrando <strong>${visibles.length}</strong> ${visibles.length === 1 ? "propiedad" : "propiedades"}`;
    listado.innerHTML = visibles.length
      ? visibles.map(tarjeta).join("")
      : `<div class="vacio"><p>No hay propiedades con estos filtros por ahora.</p><a class="btn btn--oscuro" href="https://wa.me/${WA}" target="_blank" rel="noopener">Contanos qué buscás</a></div>`;
    observar();
  }

  $$(".pildora").forEach(b => b.addEventListener("click", () => {
    $$(".pildora").forEach(x => x.classList.toggle("activo", x === b));
    filtro.op = b.dataset.op; render();
  }));
  $("#filtro-zona").addEventListener("change", e => { filtro.zona = e.target.value; render(); });
  $("#filtro-orden").addEventListener("change", e => { filtro.orden = e.target.value; render(); });

  /* ---------- Modal con galería ---------- */
  const modal = $("#modal");
  const contenido = $("#modal-contenido");

  function abrir(i) {
    const p = visibles[i]; if (!p) return;
    const fotos = p.fotos.length ? p.fotos : [""];
    contenido.innerHTML = `
      <div class="galeria__principal">${badges(p)}${foto(fotos[0], p.titulo)}</div>
      ${fotos.length > 1 ? `<div class="galeria__thumbs">${fotos.map((f, k) => `<button class="${k ? "" : "activo"}" data-src="${esc(f)}" aria-label="Foto ${k + 1}"><img src="${esc(f)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
      <div class="modal__cuerpo">
        <div class="prop__top">
          <h3 class="prop__titulo" id="modal-titulo">${esc(p.titulo)}</h3>
          <div class="prop__precio"><strong>${precioTexto(p)}</strong>${p.expensas ? `<span>Expensas: ${esc(p.expensas)}</span>` : ""}</div>
        </div>
        <p class="prop__ubic">${ICON.pin}${esc([p.barrio, p.zona].filter(Boolean).join(", "))}</p>
        ${feats(p)}
        <p class="prop__desc">${esc(p.descripcion)}</p>
        <a class="btn btn--wa btn--grande" href="${waLink(p)}" target="_blank" rel="noopener">${ICON.wa} Consultar por WhatsApp</a>
      </div>`;
    $$(".galeria__thumbs button", contenido).forEach(b => b.addEventListener("click", () => {
      $(".galeria__principal img", contenido).src = b.dataset.src;
      $$(".galeria__thumbs button", contenido).forEach(x => x.classList.toggle("activo", x === b));
    }));
    modal.showModal();
    document.body.style.overflow = "hidden";
  }
  const cerrar = () => { modal.close(); };
  modal.addEventListener("close", () => { document.body.style.overflow = ""; });
  $("#modal-cerrar").addEventListener("click", cerrar);
  modal.addEventListener("click", e => { if (e.target === modal) cerrar(); });

  listado.addEventListener("click", e => {
    const t = e.target.closest("[data-i]");
    if (t) abrir(Number(t.dataset.i));
  });
  listado.addEventListener("keydown", e => {
    const t = e.target.closest(".prop__foto");
    if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(Number(t.dataset.i)); }
  });

  /* ---------- Aparición al scrollear ---------- */
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } }), { threshold: .12 })
    : null;
  function observar() { $$(".aparece:not(.visible)").forEach(el => io ? io.observe(el) : el.classList.add("visible")); }
  $$(".cuadro, .elegirnos__item, .banner-boutique__destacado").forEach(el => el.classList.add("aparece"));
  observar();

  $("#anio").textContent = new Date().getFullYear();
  cargar();
})();
