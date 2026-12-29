/* Pantallas de la app: inicio con teclado, lista y canción en el atril.
   La búsqueda, los datos y la edición siguen en app.js, catalog-manager.js y auth.js; aquí solo se decide qué se ve. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const app = window.TonosApp;
  const numero = $('hymn-number'), carpeta = $('folder-select'), resultado = $('result');
  const nombres = {H: 'Himnario', L: 'Letras', C: 'Alabanzas', S: 'Por revisar', ALL: 'Todas'};
  let origen = null;      // códigos de la lista desde la que se abrió la canción, en su orden
  let enInicio = false;   // esa lista es la del inicio, bajo el teclado
  let altura = 0;         // desplazamiento de esa lista, para volver al mismo lugar

  const hayCancion = () => Boolean(resultado.querySelector('.result-card'));

  /* ---------- Pantallas ---------- */
  function ver(vista) {
    document.body.dataset.vista = vista;
    $('letra').hidden = true;
    $('abrir-letra').setAttribute('aria-expanded', 'false');
    if (vista === 'inicio') { visor(); recorrer(); }
    alDeslizar();
    if (vista === 'cancion') prepararCancion();
    if (vista === 'lista') prepararLista();
  }
  function mostrar() {
    if (hayCancion()) ver('cancion');
    else if (resultado.querySelector('.not-found') && $('number-tab').classList.contains('active')) { ver('inicio'); return; }
    else if ($('number-tab').classList.contains('active')) { ver('inicio'); irALista(); return; }
    else { origen = null; ver('lista'); }
    window.scrollTo(0, 0);
  }

  // app.js atiende primero cada evento; estos avisos llegan después, en document.
  document.addEventListener('submit', (e) => {
    if (e.target.classList.contains('tone-editor')) { ver('cancion'); return; }
    if (!['search-form', 'tone-search-form', 'text-search-form'].includes(e.target.id)) return;
    if (document.activeElement) document.activeElement.blur();
    origen = null; enInicio = false;
    if (e.target.id === 'text-search-form' && !$('song-text').value.trim()) return;
    mostrar();
  });
  $('view-folder').addEventListener('click', () => { visor(); irALista(); });
  $('folder-sort').addEventListener('change', () => { visor(); recorrer(); });
  // En captura: hay que leer la lista antes de que app.js la cambie por la canción.
  resultado.addEventListener('click', (e) => {
    if (!e.target.closest('[data-open]')) return;
    origen = [...resultado.querySelectorAll('[data-open]')].map((b) => b.dataset.open);
    enInicio = false;
    altura = window.scrollY;
  }, true);
  resultado.addEventListener('click', (e) => { if (e.target.closest('[data-open]')) mostrar(); });

  function volverALista() {
    for (let i = 0; i < 24 && hayCancion() && !$('back-button').disabled; i += 1) $('back-button').click();
    return !hayCancion();
  }
  function volver() {
    const vista = hayCancion() ? resultado.querySelector('.number-kicker span').textContent : '';
    if (origen && enInicio) {
      origen = null;
      numero.value = marcado;
      ver('inicio');
      window.scrollTo(0, altura);
      mostrarFila($('recorrer-lista').querySelector(`[data-abrir="${CSS.escape(vista)}"]`));
      return;
    }
    if (document.body.dataset.vista === 'cancion' && origen && volverALista()) {
      ver('lista');
      window.scrollTo(0, altura);
      // Si se avanzó a otras canciones, la lista muestra la última que se vio.
      mostrarFila(resultado.querySelector(`[data-open="${CSS.escape(vista)}"]`));
      return;
    }
    inicio();
  }
  function mostrarFila(fila) {
    const caja = fila && fila.getBoundingClientRect();
    if (caja && (caja.top < 80 || caja.bottom > window.innerHeight)) fila.scrollIntoView({block: 'center'});
  }
  function inicio() {
    origen = null;
    ver('inicio');
    window.scrollTo(0, 0);
  }
  $('volver').addEventListener('click', volver);
  $('ir-inicio').addEventListener('click', () => {
    if (origen && !enInicio) volverALista();
    numero.value = '';
    inicio();
  });

  /* ---------- Lista bajo el teclado ---------- */
  let marcado = '', dibujada = '';
  const limpio = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  function ordenadas() {
    const orden = $('folder-sort').value, porCodigo = (a, b) => app.comparar({number: a.codigo}, {number: b.codigo});
    const sin = (c) => c.tono === null || c.tono === '' || c.tono === undefined;
    const reglas = {
      'code-desc': (a, b) => porCodigo(b, a),
      'tone-asc': (a, b) => sin(a) - sin(b) || (sin(a) ? 0 : a.tono - b.tono) || porCodigo(a, b),
      'title-asc': (a, b) => a.titulo.localeCompare(b.titulo, 'es', {numeric: true, sensitivity: 'base'}) || porCodigo(a, b)
    };
    return app.canciones().filter((c) => c.carpeta === carpeta.value).sort(reglas[orden] || porCodigo);
  }
  function recorrer() {
    $('recorrer-titulo').textContent = nombreLargo(carpeta.value);
    const html = ordenadas().map((c) => `<li class="tone-result-item"><button class="tone-result-code" type="button" data-abrir="${limpio(c.codigo)}">${limpio(c.codigo)}</button>` +
      `<span class="tone-result-title">${limpio(c.titulo)}</span><span class="tone-result-harmony">${limpio(tonoDe(c))}</span></li>`).join('');
    if (html !== dibujada) { $('recorrer-lista').innerHTML = html; dibujada = html; }
  }
  const suave = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  function irALista() { $('recorrer').scrollIntoView({behavior: suave(), block: 'start'}); }
  function alDeslizar() {
    $('subir').hidden = document.body.dataset.vista !== 'inicio' || $('recorrer').getBoundingClientRect().top > window.innerHeight * .4;
  }
  window.addEventListener('scroll', alDeslizar, {passive: true});
  $('subir').addEventListener('click', () => window.scrollTo({top: 0, behavior: suave()}));
  $('recorrer-lista').addEventListener('click', (e) => {
    const boton = e.target.closest('[data-abrir]');
    if (!boton) return;
    const codigos = [...$('recorrer-lista').querySelectorAll('[data-abrir]')].map((b) => b.dataset.abrir), donde = window.scrollY;
    marcado = numero.value;
    numero.value = boton.dataset.abrir;
    $('search-form').requestSubmit();
    origen = codigos; enInicio = true; altura = donde;
    if (hayCancion()) prepararCancion();
  });

  /* ---------- Teclado ---------- */
  $('visor-numero').appendChild(numero);
  numero.setAttribute('form', 'search-form');
  // El teclado propio no abre el del teléfono; al tocar el número grande sí, para escribir códigos como L083.
  numero.addEventListener('click', () => { if (numero.readOnly) { numero.blur(); numero.readOnly = false; numero.focus(); } });
  numero.addEventListener('blur', () => { numero.readOnly = true; });
  numero.addEventListener('input', visor);
  function pulsar(tecla) {
    if (tecla === 'borrar') numero.value = numero.value.slice(0, -1);
    else if (tecla === ',') { if (/\d$/.test(numero.value) && !numero.value.includes(',')) numero.value += ','; }
    else if (numero.value.length < 7) numero.value += tecla;
    visor();
  }
  document.querySelectorAll('[data-tecla]').forEach((b) => b.addEventListener('click', () => pulsar(b.dataset.tecla)));
  document.addEventListener('keydown', (e) => {
    if (document.body.dataset.vista !== 'inicio' || document.querySelector('dialog[open]') || !$('number-tab').classList.contains('active')) return;
    if (!numero.readOnly || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[0-9,]$/.test(e.key)) pulsar(e.key);
    else if (e.key === 'Backspace') pulsar('borrar');
    else if (e.key === 'Enter' && !e.target.closest('button')) $('search-form').requestSubmit();
  });

  const tonoDe = (c) => c.tono === null || c.tono === '' || c.tono === undefined
    ? 'Sin tono registrado' : `${app.nombres[String(c.tono)] || ''} ${c.armonia.toLowerCase()} (${app.formato(c.tono)})`;

  function visor() {
    const modo = $('tone-tab').classList.contains('active') ? 'tono' : $('text-tab').classList.contains('active') ? 'texto' : 'numero';
    document.body.dataset.modo = modo;
    const titulo = $('visor-titulo'), tono = $('visor-tono');
    if (modo !== 'numero') {
      titulo.textContent = modo === 'tono' ? '¿En qué tono?' : '¿Qué dice la canción?';
      tono.textContent = modo === 'tono' ? 'Toca un tono y verás todas sus canciones.' : 'Busca en los títulos y en las letras, con o sin tildes.';
      return;
    }
    const escrito = numero.value.trim().toUpperCase(), letras = escrito.match(/^([A-Z]+)\d/);
    $('visor-carpeta').textContent = /^[A-Z]/.test(escrito) ? '' : carpeta.value;
    numero.style.width = `${Math.max(3, numero.value.length) * .56 + .1}em`;
    $('visor-numero').classList.toggle('largo', ($('visor-carpeta').textContent + (numero.value || '000')).length > 6);
    const todas = app.canciones();
    const suCarpeta = letras ? (todas.find((c) => c.carpeta.toUpperCase() === letras[1]) || {}).carpeta : carpeta.value;
    const lista = todas.filter((c) => c.carpeta === suCarpeta);
    if (!escrito) {
      titulo.textContent = 'Marca el número';
      tono.textContent = lista.length ? `${lista.length} ${lista.length === 1 ? 'canción' : 'canciones'} en ${nombreLargo(suCarpeta)}` : '';
      return;
    }
    const buscado = app.normalizar(escrito);
    const halladas = lista.filter((c) => { const n = app.normalizar(c.codigo); return n === buscado || (!buscado.includes(',') && n.startsWith(buscado + ',')); });
    titulo.textContent = halladas.length ? halladas[0].titulo : 'No está en esta carpeta';
    tono.textContent = !halladas.length ? '' : halladas.length > 1 ? `${halladas.length} canciones con este número` : tonoDe(halladas[0]);
  }
  function nombreLargo(c) { return c === 'L' ? 'Letras Proyector' : nombres[c] || c; }

  /* ---------- Carpetas: botones sobre los selectores de app.js ---------- */
  function carpetas(caja) {
    const selector = $(caja.dataset.carpetas);
    caja.replaceChildren(...[...selector.options].map((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = nombres[o.value] || o.value;
      b.dataset.valor = o.value;
      b.setAttribute('aria-pressed', String(o.value === selector.value));
      b.addEventListener('click', () => {
        if (selector.value === o.value) return;
        selector.value = o.value;
        const texto = $('song-text').value, cifra = numero.value;
        selector.dispatchEvent(new Event('change', {bubbles: true}));
        if (selector === carpeta) numero.value = /^[A-Z]/i.test(cifra) ? '' : cifra;
        $('song-text').value = texto;
        marcarCarpetas();
        visor();
        recorrer();
      });
      return b;
    }));
  }
  function marcarCarpetas() {
    document.querySelectorAll('[data-carpetas]').forEach((caja) => {
      const valor = $(caja.dataset.carpetas).value;
      caja.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.valor === valor)));
    });
  }
  document.querySelectorAll('[data-carpetas]').forEach((caja) => {
    carpetas(caja);
    new MutationObserver(() => { carpetas(caja); visor(); }).observe($(caja.dataset.carpetas), {childList: true});
  });

  /* ---------- Tono y texto ---------- */
  document.querySelectorAll('[data-tono]').forEach((b) => b.addEventListener('click', () => {
    $('tone-select').value = b.dataset.tono;
    $('tone-select').dispatchEvent(new Event('change', {bubbles: true}));
    origen = null;
    mostrar();
  }));
  ['number-tab', 'tone-tab', 'text-tab'].forEach((id) => $(id).addEventListener('click', visor));

  /* ---------- Atril ---------- */
  function vecinas() {
    const codigo = resultado.querySelector('.number-kicker span').textContent;
    let codigos = origen;
    if (!codigos || !codigos.includes(codigo)) {
      const todas = app.canciones(), esta = todas.find((c) => c.codigo === codigo);
      codigos = !esta ? [] : todas.filter((c) => c.carpeta === esta.carpeta)
        .sort((a, b) => app.comparar({number: a.codigo}, {number: b.codigo})).map((c) => c.codigo);
    }
    // Un número con subnúmeros muestra varias canciones juntas: se avanza desde la última.
    const vistas = [...resultado.querySelectorAll('.number-kicker span')].map((s) => codigos.indexOf(s.textContent)).filter((i) => i >= 0);
    return [codigos[(origen ? codigos.indexOf(codigo) : Math.min(...vistas)) - 1], codigos[(origen ? codigos.indexOf(codigo) : Math.max(...vistas)) + 1]];
  }
  // El orden ya se lee en su selector: el título de la lista es la carpeta.
  function prepararLista() {
    const rotulo = resultado.querySelector('.tone-results-kicker'), titulo = resultado.querySelector('.tone-results-heading h3');
    if (!rotulo) return;
    if ($('number-tab').classList.contains('active')) { rotulo.textContent = 'Carpeta'; titulo.textContent = nombreLargo(carpeta.value); }
    else rotulo.textContent = rotulo.textContent.charAt(0) + rotulo.textContent.slice(1).toLowerCase();
  }
  function prepararCancion() {
    resultado.querySelectorAll('.tone-block:last-child .tone-value').forEach((v) => {
      const [uno, otro] = v.textContent.split(' / ');
      if (otro && !v.querySelector('small')) { v.textContent = uno; const s = document.createElement('small'); s.textContent = `o ${otro}`; v.append(' ', s); }
    });
    vecinas().forEach((codigo, i) => {
      const b = $(i ? 'siguiente' : 'anterior');
      b.disabled = !codigo;
      b.dataset.codigo = codigo || '';
      b.lastElementChild.textContent = codigo || (i ? 'Última' : 'Primera');
    });
  }
  function pasar(e) {
    const codigo = e.currentTarget.dataset.codigo, lista = origen, donde = altura, deInicio = enInicio;
    const cancion = app.canciones().find((c) => c.codigo === codigo);
    if (!cancion) return;
    if (lista && !deInicio) volverALista();      // así «Volver» regresa siempre a la lista, sin recorrer cada canción
    if (!$('number-tab').classList.contains('active')) {
      const abrir = resultado.querySelector(`[data-open="${CSS.escape(codigo)}"]`);
      if (abrir) { abrir.click(); origen = lista; altura = donde; ver('cancion'); return; }
    }
    carpeta.value = cancion.carpeta;
    marcarCarpetas();
    numero.value = codigo;
    $('search-form').requestSubmit();
    origen = lista; altura = donde; enInicio = deInicio;
    if (hayCancion()) ver('cancion');
  }
  $('anterior').addEventListener('click', pasar);
  $('siguiente').addEventListener('click', pasar);

  // La planilla puede llegar con la canción abierta: app.js la vuelve a dibujar.
  new MutationObserver(() => {
    marcarCarpetas();
    if (document.body.dataset.vista === 'inicio') { visor(); recorrer(); }
    else if (hayCancion()) prepararCancion();
    else prepararLista();
  }).observe(resultado, {childList: true});

  /* ---------- Letra y hoja ---------- */
  const clave = 'tonos-himnario-letra';
  let letra = 24;
  try { letra = Number(localStorage.getItem(clave)) || 24; } catch (_) {}
  const ponerLetra = () => document.documentElement.style.setProperty('--letra', `${letra}px`);
  ponerLetra();
  document.querySelectorAll('[data-letra]').forEach((b) => b.addEventListener('click', () => {
    letra = Math.min(44, Math.max(16, letra + 2 * Number(b.dataset.letra)));
    ponerLetra();
    try { localStorage.setItem(clave, String(letra)); } catch (_) {}
  }));
  const tema = $('theme-select');
  const marcarHoja = () => document.querySelectorAll('[data-hoja]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.hoja === document.documentElement.dataset.tema)));
  document.querySelectorAll('[data-hoja]').forEach((b) => b.addEventListener('click', () => {
    tema.value = b.dataset.hoja;
    tema.dispatchEvent(new Event('change'));
    marcarHoja();
  }));
  marcarHoja();
  tema.addEventListener('change', () => setTimeout(marcarHoja));
  $('abrir-letra').addEventListener('click', () => {
    $('letra').hidden = !$('letra').hidden;
    $('abrir-letra').setAttribute('aria-expanded', String(!$('letra').hidden));
  });

  /* ---------- Opciones y estado de la planilla ---------- */
  const mas = $('mas');
  $('abrir-mas').addEventListener('click', () => mas.showModal());
  $('cerrar-mas').addEventListener('click', () => mas.close());
  mas.addEventListener('click', (e) => { if (e.target === mas) mas.close(); });
  mas.querySelectorAll('.catalog-toolbar button').forEach((b) => b.addEventListener('click', () => mas.close()));
  const estado = $('sync-status');
  const avisar = () => { $('aviso-red').hidden = estado.hidden || !estado.classList.contains('error'); $('aviso-red').textContent = estado.textContent; };
  new MutationObserver(avisar).observe(estado, {childList: true, attributes: true});
  avisar();

  ver('inicio');
})();
