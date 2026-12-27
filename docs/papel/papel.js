(function () {
  const $ = id => document.getElementById(id);
  const libro = $('libro'), hojas = $('hojas'), indice = $('indice'), lista = $('lista');
  const NOTAS = {'-7': 'Fa', '-6': 'Sol♭ / Fa♯', '-5': 'Sol', '-4': 'La♭ / Sol♯', '-3': 'La', '-2': 'Si♭ / La♯', '-1': 'Si', 0: 'Do', 1: 'Re♭ / Do♯', 2: 'Re', 3: 'Mi♭ / Re♯', 4: 'Mi', 5: 'Fa', 6: 'Sol♭ / Fa♯', 7: 'Sol'};
  const CARPETAS = {H: 'Himnario', L: 'Letras Proyector', C: 'Alabanzas', Cuarteto: 'Cuarteto', Coro: 'Coro', Otras: 'Otras'};
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const guardado = {
    leer(clave, defecto) { try { return JSON.parse(localStorage.getItem('himnario-papel-' + clave)) ?? defecto; } catch (_) { return defecto; } },
    poner(clave, valor) { try { localStorage.setItem('himnario-papel-' + clave, JSON.stringify(valor)); } catch (_) {} }
  };

  let canciones = [];
  let doble = false, W = 0, H = 0;
  let pos = {c: 0, p: 0};            // canción y hoja dentro de la canción
  let enIndice = false, abierto = false, giro = null, filtro = 'H', limite = 300;
  let letra = guardado.leer('letra', 19);
  let papel = guardado.leer('hoja', 'blanco');      // la clave antigua, «papel», guardaba crema sin que nadie la eligiera
  let corrido = guardado.leer('corrido', false);   // la canción completa en una sola hoja que se desliza
  const marcas = new Set(guardado.leer('marcas', []));
  const paginas = new Map();         // id de canción → hojas ya compuestas

  /* ---------- Datos ---------- */
  const signo = t => (t > 0 ? '+' : t < 0 ? '−' : '') + Math.abs(t);
  const notaCorta = c => c.tono === null ? '' : NOTAS[c.tono].split(' / ')[0] + (c.menor ? ' m' : '');

  function preparar(filas) {
    const orden = Object.keys(CARPETAS);
    const lugar = f => orden.includes(f) ? orden.indexOf(f) : orden.length;
    return filas.map(f => {
      const n = f.tone === null || f.tone === '' || f.tone === undefined ? null : Number(f.tone);
      const c = {id: String(f.id || f.code), codigo: String(f.code), carpeta: String(f.folder), titulo: String(f.title || 'Sin título'), tono: n in NOTAS ? n : null, menor: f.harmony === 'Menor', letra: String(f.lyrics || '')};
      c.nCodigo = Letra.normalizar(c.codigo); c.nTitulo = Letra.normalizar(c.titulo);
      c.nTodo = ' ' + Letra.normalizar([c.letra, ...(f.lyricVariants || []).map(v => v.title + ' ' + v.lyrics)].join(' '));
      return c;
    }).sort((a, b) => lugar(a.carpeta) - lugar(b.carpeta) || a.carpeta.localeCompare(b.carpeta) || a.codigo.localeCompare(b.codigo, 'es', {numeric: true}));
  }

  function jsonp(accion) {
    return new Promise((bien, mal) => {
      const nombre = 'himnarioPapel' + Date.now(), url = new URL(window.SHEET_SYNC_URL), s = document.createElement('script');
      url.searchParams.set('action', accion); url.searchParams.set('callback', nombre); url.searchParams.set('_', Date.now());
      const fin = () => { clearTimeout(reloj); s.remove(); window[nombre] = () => {}; };
      const reloj = setTimeout(() => { fin(); mal(new Error('tiempo')); }, 25000);
      window[nombre] = r => { fin(); r && r.success && (Array.isArray(r.rows) || r.revision) ? bien(r) : mal(new Error('respuesta')); };
      s.onerror = () => { fin(); mal(new Error('red')); };
      s.src = url; document.head.append(s);
    });
  }

  function usar(filas) {
    const actual = canciones[pos.c], pedido = decodeURIComponent(location.hash.slice(1)) || guardado.leer('ultima', '');
    canciones = preparar(filas); paginas.clear();
    const i = actual ? canciones.findIndex(c => c.id === actual.id) : canciones.findIndex(c => c.codigo === pedido);
    // Si borraron la canción abierta, el libro queda en el mismo lugar.
    pos = {c: i >= 0 ? i : actual ? Math.min(pos.c, canciones.length - 1) : 0, p: actual && i >= 0 ? pos.p : 0};
    pintarFiltros(); pintarLista(); pintar();
    if (!abierto) {
      textoTapa();
      // Un enlace a otra canción la abre directo. Volver a la que ya se leía empieza por la portada.
      if (location.hash && i >= 0 && pedido !== guardado.leer('ultima', '')) abrir(false);
    }
  }

  // La planilla es una sola: lo que se guarda en Tonos Himnario aparece aquí en la siguiente lectura.
  let textoActual = '', revision = '', leyendo = false, ultimaLectura = 0;
  let ritmo = 8000;                  // cada cuánto se pregunta si hay cambios, con el libro a la vista

  async function cargar() {
    if (leyendo) return;
    leyendo = true; ultimaLectura = Date.now();
    if (!canciones.length) {
      const copia = guardado.leer('canciones', null);
      if (copia) { textoActual = JSON.stringify(copia); usar(copia); } else $('abrir').textContent = 'Cargando las canciones…';
    }
    try {
      let r;
      if (window.HIMNARIO_COPIA) r = {rows: await (await fetch(window.HIMNARIO_COPIA)).json()};
      else {
        // Primero la pregunta liviana. Un servicio sin «version» contesta con la lista completa: sirve igual, pero se pregunta menos.
        r = await jsonp(revision ? 'version' : 'list');
        if (revision) ritmo = r.rows ? 60000 : 8000;
        if (!r.rows && r.revision !== revision) r = await jsonp('list');
      }
      const filas = r.rows || JSON.parse(textoActual);
      revision = r.revision || revision || 'sin-revision';
      const texto = JSON.stringify(filas);
      if (texto !== textoActual) {
        while (giro || dedo) await new Promise(r => setTimeout(r, 200));     // no cambiar la hoja mientras se da vuelta
        textoActual = texto; guardado.poner('canciones', filas);
        const lugar = lista.scrollTop; usar(filas); lista.scrollTop = lugar;
      }
      const hora = new Date().toLocaleTimeString('es', {hour: '2-digit', minute: '2-digit'});
      $('estado').textContent = window.HIMNARIO_COPIA ? `Vista previa con una copia de ${filas.length} canciones.` : `${filas.length} canciones, al día con la planilla a las ${hora}.`;
    } catch (_) {
      ritmo = 30000;
      $('estado').textContent = canciones.length ? 'Sin conexión: se muestran las canciones guardadas en este dispositivo.' : '';
      if (!canciones.length) $('abrir').textContent = 'No se pudieron cargar las canciones. Toca para reintentar.';
    } finally { leyendo = false; }
  }

  function refrescar(minimo) {
    if (!window.HIMNARIO_COPIA && document.visibilityState === 'visible' && Date.now() - ultimaLectura >= minimo) cargar();
  }
  document.addEventListener('visibilitychange', () => refrescar(2000));
  window.addEventListener('online', () => refrescar(0));
  // En el mismo navegador, Tonos Himnario deja una señal al guardar un tono: se lee al instante.
  window.addEventListener('storage', e => { if (/^tonos-himnario-(correcciones|armonias)/.test(e.key || '')) refrescar(0); });
  setInterval(() => refrescar(ritmo), 2000);

  /* ---------- Composición de las hojas ---------- */
  function medir() {
    const alto = $('mesa').clientHeight, ancho = $('mesa').clientWidth;
    doble = ancho >= 900 && alto >= 460;
    if (doble) { H = Math.min(alto - 44, 980); W = Math.floor(Math.min((ancho - 70) / 2, H * .8)); }
    else { W = Math.min(ancho - 20, 640); H = alto - 20; }
    const s = libro.style;
    s.setProperty('--w', W + 'px'); s.setProperty('--h', H + 'px'); s.setProperty('--x', (doble ? W : 0) + 'px');
    s.setProperty('--m-lado', Math.round(Math.max(20, W * (doble ? .1 : .068))) + 'px');
    s.setProperty('--m-alto', (doble ? 42 : 30) + 'px'); s.setProperty('--m-bajo', '40px');
    document.documentElement.style.setProperty('--letra', letra + 'px');
    libro.classList.toggle('doble', doble);
    paginas.clear();
  }

  function encabezado(c) {
    const tono = c.tono === null ? '<div class="nota">Sin tono registrado</div>' : `<div class="nota">${esc(NOTAS[c.tono])} ${c.menor ? 'Menor' : 'Mayor'} <span aria-label="Tono ${signo(c.tono)}">(${signo(c.tono)})</span></div>`;
    return `<header class="encabezado"><div><div class="codigo"><b>${esc(c.codigo)}</b> ${esc(CARPETAS[c.carpeta] || c.carpeta)}</div><h2>${esc(c.titulo)}</h2>${tono}</div></header>`;
  }

  function estrofaHTML(e, desde, hasta) {
    const inicio = desde === 0;
    const marca = !inicio || !e.marca ? '' : e.tipo === 'coro' ? `<div class="rotulo">${esc(e.marca)}</div>` : `<span class="num">${esc(e.marca)}</span>`;
    return `<div class="estrofa ${e.tipo}">${marca}${e.versos.slice(desde, hasta).map((v, i) => `<div class="v${v.aire && i ? ' aire' : ''}">${esc(v.texto)}</div>`).join('')}</div>`;
  }

  // Mide la canción completa una vez y la corta en hojas, sin partir estrofas salvo que no quepan.
  function componer(i) {
    const c = canciones[i];
    if (paginas.has(c.id)) return paginas.get(c.id);
    const es = Letra.estrofas(c.letra);
    if (corrido && es.length) {
      const una = [encabezado(c) + es.map(e => estrofaHTML(e, 0)).join('')];
      paginas.set(c.id, una); return una;
    }
    const prueba = document.createElement('div');
    prueba.className = 'hoja'; prueba.style.visibility = 'hidden';
    prueba.innerHTML = `<div class="cuerpo">${encabezado(c)}${es.map(e => estrofaHTML(e, 0)).join('')}</div>`;
    hojas.append(prueba);
    const cuerpo = prueba.firstChild, alto = cuerpo.clientHeight, base = cuerpo.getBoundingClientRect().top;
    const cajas = [...cuerpo.querySelectorAll('.estrofa')].map(el => [...el.querySelectorAll('.v')].map(v => { const r = v.getBoundingClientRect(); return [r.top - base, r.bottom - base]; }));
    const topes = [...cuerpo.querySelectorAll('.estrofa')].map(el => el.getBoundingClientRect().top - base);
    prueba.remove();

    const salida = [];
    let html = encabezado(c), corte = 0, vacia = true;
    const cerrar = y => { salida.push(html); html = ''; corte = y; vacia = true; };
    es.forEach((e, k) => {
      const v = cajas[k];
      if (!v.length) { html += estrofaHTML(e, 0); return; }
      const fin = v[v.length - 1][1], entera = fin - topes[k];
      if (fin - corte > alto && !vacia && (entera <= alto * .5 || topes[k] - corte > alto * .6)) cerrar(topes[k]);
      let desde = 0;
      while (desde < v.length) {
        let hasta = v.length;
        while (hasta > desde && v[hasta - 1][1] - corte > alto) hasta--;
        const queda = v.length - hasta;
        if (queda === 1 && hasta - desde > 2) hasta--;                      // no dejar un verso solo en la hoja siguiente
        if (hasta === desde || (hasta - desde === 1 && queda && !vacia)) {
          if (!vacia || (html && salida.length === 0 && corte === 0)) { cerrar(desde ? v[desde][0] : topes[k]); continue; }
          hasta = desde + 1;
        }
        html += estrofaHTML(e, desde, hasta); vacia = false; desde = hasta;
        if (desde < v.length) cerrar(v[desde][0]);
      }
    });
    if (!es.length) html += '<p class="sin-letra">Esta canción todavía no tiene letra en la planilla.</p>';
    if (html) salida.push(html);
    paginas.set(c.id, salida);
    return salida;
  }

  function mover(desde, pasos) {
    let {c, p} = desde;
    for (; pasos > 0; pasos--) { if (p + 1 < componer(c).length) p++; else if (c + 1 < canciones.length) { c++; p = 0; } else return null; }
    for (; pasos < 0; pasos++) { if (p > 0) p--; else if (c > 0) { c--; p = componer(c).length - 1; } else return null; }
    return {c, p};
  }

  function hoja(q, clase = '') {
    const d = document.createElement('article');
    d.className = 'hoja ' + clase;
    if (!q) return d;
    const c = canciones[q.c], ps = componer(q.c);
    q.p = Math.min(q.p, ps.length - 1);
    const sigue = q.p + 1 < ps.length ? ', sigue' : '';
    d.innerHTML = `${marcas.has(c.id) && q.p === 0 ? '<i class="cinta"></i>' : ''}<div class="cuerpo">${ps[q.p]}</div><footer class="pie"><span>${q.p ? esc(c.codigo + ' ' + c.titulo) : ''}</span><span>${ps.length > 1 ? `${q.p + 1} de ${ps.length}${sigue}` : ''}</span></footer>`;
    return d;
  }

  // Las hojas que se ven en una posición: una en el celular, dos en pantalla ancha.
  const vista = q => doble && !enIndice ? {izq: q, der: mover(q, 1)} : {izq: null, der: q};

  function pintar() {
    if (!canciones.length) return;
    terminarGiro();
    const v = vista(pos), partes = [];
    if (doble) partes.push(hoja(v.izq, 'izquierda'));
    partes.push(hoja(v.der));
    hojas.replaceChildren(...partes);
    indice.hidden = !enIndice;
    canto(pos.c / canciones.length);
    controles();
  }

  function canto(q) {
    libro.style.setProperty('--gi', 1 + 5 * q + 'px'); libro.style.setProperty('--gd', 1 + 5 * (1 - q) + 'px');
  }

  function controles() {
    const c = canciones[pos.c]; if (!c) return;
    const marcada = marcas.has(c.id);
    $('b-indice').setAttribute('aria-pressed', enIndice && abierto);
    $('b-marca').setAttribute('aria-pressed', marcada);
    $('b-marca').lastChild.textContent = marcada ? 'Marcada' : 'Marcar';
    const fuera = !abierto || (enIndice && !doble);
    $('b-portada').hidden = !abierto; $('b-apps').hidden = abierto;      // en la portada, ese lugar lleva a las otras apps
    $('compartir').disabled = fuera;
    $('b-antes').disabled = fuera; $('b-despues').disabled = fuera || !destino(1);
    $('b-marca').disabled = fuera; $('b-indice').disabled = !canciones.length;
    if (abierto) {
      guardado.poner('ultima', c.codigo);
      try { history.replaceState(null, '', '#' + encodeURIComponent(c.codigo)); } catch (_) {}
    }
    lista.querySelectorAll('[data-id]').forEach(b => b.dataset.id === c.id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  }

  function destino(sentido) {
    if (!doble || enIndice) return mover(pos, sentido);
    return sentido > 0 ? mover(pos, 2) : mover(pos, -2) || mover(pos, -1);
  }

  /* ---------- Dar vuelta la hoja ----------
     El papel se dobla desde la esquina tomada, igual que en la app de la revista Unidos: la esquina va a (x, y)
     y el doblez es la mediatriz entre la esquina y ese punto. x va de 1 (sin girar) a -1 (ya dada vuelta);
     y se mide en altos de hoja. Volver atrás es el mismo giro al revés. */
  function armarGiro(sentido, meta, frente, base = 1) {
    const antes = sentido > 0 ? pos : meta, despues = sentido > 0 ? meta : pos;
    const a = vista(antes), b = vista(despues), capas = [], viejo = hojas.querySelector('.hoja:not(.izquierda) .cuerpo');
    const bajado = viejo ? viejo.scrollTop : 0;
    const nueva = (clase, dentro) => { const d = document.createElement('div'); d.className = clase; if (dentro) d.append(dentro); return d; };
    if (doble) capas.push(hoja(a.izq, 'izquierda'));
    capas.push(hoja(b.der));
    const g = {sentido, meta, base, vuelo: .14, frente: frente || hoja(a.der)};
    g.dorso = doble ? hoja(b.izq, 'izquierda dorso') : hoja(frente ? null : antes, 'dorso sola');
    g.sombra = nueva('sombra'); g.pliegue = nueva('pliegue'); g.borde = nueva('hoja borde');
    g.dorso.append(g.pliegue);
    capas.push(nueva('velo', g.sombra)); if (!frente) capas.push(g.frente); capas.push(g.borde, g.dorso);
    hojas.replaceChildren(...capas);
    if (corrido && bajado) {                                     // la hoja que se da vuelta sigue donde se estaba leyendo
      const quieta = sentido > 0 ? g.frente : capas[doble ? 1 : 0];
      const cuerpo = quieta.querySelector('.cuerpo'); if (cuerpo) cuerpo.scrollTop = bajado;
    }
    giro = g; doblar(sentido, 0);
    return g;
  }

  function doblar(gx, gy) {
    const g = giro, w = W, h = H, lomo = doble ? W : 0, cy = g.base * h, oy = h - cy;
    g.x = gx; g.y = gy;
    let x = Math.min(gx * w, w - .5), y = cy + gy * h;
    const cenir = (ay, r) => { const l = Math.hypot(x, y - ay); if (l > r) { x = x * r / l; y = ay + (y - ay) * r / l; } };
    cenir(cy, w - .25); cenir(oy, Math.hypot(w, h) - .25);       // el papel no se estira ni se suelta del lomo
    const l = Math.hypot(w - x, cy - y), nx = (w - x) / l, ny = (cy - y) / l;
    const mx = (w + x) / 2, my = (cy + y) / 2, k = mx * nx + my * ny, esquinas = [[0, 0], [w, 0], [w, h], [0, h]];
    const cortar = lado => {
      const r = [];
      esquinas.forEach((p, i) => {
        const s = esquinas[(i + 1) % 4], dp = (p[0] * nx + p[1] * ny - k) * lado, ds = (s[0] * nx + s[1] * ny - k) * lado;
        if (dp >= 0) r.push(p);
        if (dp * ds < 0) { const u = dp / (dp - ds); r.push([p[0] + (s[0] - p[0]) * u, p[1] + (s[1] - p[1]) * u]); }
      });
      return r;
    };
    const poligono = ps => ps.length ? `polygon(${ps.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})` : 'inset(100%)';
    g.frente.style.clipPath = poligono(cortar(-1));
    g.dorso.style.clipPath = g.borde.style.clipPath = poligono(cortar(1).map(p => [w - p[0], p[1]]));
    const A = 1 - 2 * nx * nx, B = -2 * nx * ny, D = 1 - 2 * ny * ny;             // reflejo a través del doblez
    const matriz = c => `matrix(${-A},${-B},${B},${D},${lomo + A * w + 2 * k * nx - c},${B * w + 2 * k * ny + c * .6})`;
    g.dorso.style.transform = matriz(0); g.borde.style.transform = matriz(5);
    const t = Math.max(0, Math.min(1, (1 - gx) / 2)), curva = Math.sin(Math.PI * t), largo = 3 * h;
    const franja = (e, x0, ang, tam) => { e.style.height = largo + 'px'; e.style.transform = `translate(${x0}px,${my}px) rotate(${ang}rad) translateY(${-largo / 2}px) scaleX(${Math.max(1, tam) / 100})`; };
    franja(g.sombra, mx, Math.atan2(ny, nx), Math.min(l * .6, w * .4)); g.sombra.style.opacity = curva;
    franja(g.pliegue, w - mx, Math.atan2(ny, -nx), Math.min(l * .5, w * .45)); g.pliegue.style.opacity = .25 + .75 * curva;
    const antes = g.sentido > 0 ? pos : g.meta, despues = g.sentido > 0 ? g.meta : pos;
    canto((antes.c + (despues.c - antes.c) * t) / canciones.length);
  }

  function soltar(completa) {
    const g = giro; if (!g) return;
    const fin = (g.sentido > 0) === completa ? -1 : 1, x0 = g.x, y0 = g.y, dura = quieto.matches ? 0 : 200 + 300 * Math.abs(fin - x0), t0 = performance.now();
    g.completa = completa;
    const paso = ahora => {
      if (giro !== g) return;
      const u = dura ? Math.min(1, Math.max(0, (ahora - t0) / dura)) : 1, s = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
      if (u >= 1) { pintar(); return; }
      doblar(x0 + (fin - x0) * s, y0 * (1 - s) - g.vuelo * Math.sin(Math.PI * s) * (g.base ? 1 : -1));
      g.cuadro = requestAnimationFrame(paso);
    };
    g.cuadro = requestAnimationFrame(paso);
  }

  function terminarGiro() {
    const g = giro; if (!g) return;
    giro = null; cancelAnimationFrame(g.cuadro);
    if (g.completa) pos = g.meta;
    g.frente.style.clipPath = '';
  }

  function girar(sentido) {
    if (!abierto || (enIndice && !doble)) return;
    if (giro) pintar();
    const meta = destino(sentido);
    if (!meta) { if (sentido < 0) cerrar(); return; }             // antes de la primera hoja está la portada
    if (enIndice || quieto.matches) { pos = meta; pintar(); return; }
    armarGiro(sentido, meta); soltar(true);
  }

  function irA(i) {
    if (giro) pintar();
    const meta = {c: i, p: 0};
    if (doble) { pos = meta; pintar(); return; }
    enIndice = false;
    if (quieto.matches) { pos = meta; pintar(); return; }
    // En el celular el índice mismo es la hoja que se da vuelta.
    pos = meta; hojas.replaceChildren(hoja(meta));
    const capa = armarGiro(1, meta, indice);
    capa.meta = meta; indice.style.zIndex = 0;
    hojas.style.zIndex = 4; hojas.style.pointerEvents = 'none';
    hojas.firstChild.style.visibility = 'hidden';                 // la canción se ve debajo del índice
    const debajo = hoja(meta); debajo.id = 'debajo'; libro.insertBefore(debajo, indice);
    soltar(true);
    const espera = () => { if (giro === capa) return requestAnimationFrame(espera); debajo.remove(); indice.style.zIndex = hojas.style.zIndex = hojas.style.pointerEvents = ''; };
    espera();
  }

  /* ---------- Índice ---------- */
  function pintarFiltros() {
    const hay = [...new Set(canciones.map(c => c.carpeta))];
    if (filtro !== '*' && filtro !== 'marcadas' && !hay.includes(filtro)) filtro = '*';
    const opciones = [...hay.map(f => [f, CARPETAS[f] || f]), ['*', 'Todas'], ['marcadas', 'Marcadas']];
    $('carpetas').innerHTML = opciones.map(([v, n]) => `<button type="button" data-f="${esc(v)}" aria-pressed="${v === filtro}">${esc(n)}</button>`).join('');
    const antes = $('tono').value;
    $('tono').innerHTML = '<option value="">Todos</option>' + Object.keys(NOTAS).map(Number).sort((a, b) => a - b).map(t => `<option value="${t}">${signo(t)} ${NOTAS[t]}</option>`).join('');
    $('tono').value = antes;
  }

  function trozo(c, busca) {
    const lineas = c.letra.split('\n').map(l => l.trim()).filter(Boolean);
    const l = lineas.find(x => Letra.hallar(x, busca));
    return l ? `<span class="r">${resaltar(l, busca)}</span>` : '';
  }
  function resaltar(texto, busca) {
    const p = Letra.hallar(texto, busca);
    return p ? `${esc(p[0])}<mark>${esc(p[1])}</mark>${esc(p[2])}` : esc(texto);
  }

  function encontrar() {
    const busca = Letra.normalizar($('buscar').value), tono = $('tono').value, numero = /^\d+$/.test(busca) ? Number(busca) : null;
    const puntaje = c => {
      if (!busca) return 1;
      const m = c.nCodigo.match(/^([a-z]+)(\d+)(?: (\d+))?$/);
      if (c.nCodigo === busca || (numero !== null && m && Number(m[2]) === numero)) return 5;
      if (c.nCodigo.startsWith(busca) || c.nCodigo.replace(/^[a-z]+/, '') === busca) return 4;
      if (numero !== null) return c.nTodo.includes(' ' + busca) ? 1 : 0;
      if (c.nTitulo.startsWith(busca)) return 3;
      return (' ' + c.nTitulo).includes(' ' + busca) ? 2 : c.nTodo.includes(' ' + busca) ? 1 : 0;
    };
    const r = [];
    canciones.forEach((c, i) => {
      // Al escribir se busca en todo el himnario; las carpetas ordenan la lectura sin búsqueda.
      if (filtro === 'marcadas' ? !marcas.has(c.id) : !busca && filtro !== '*' && c.carpeta !== filtro) return;
      if (tono !== '' && c.tono !== Number(tono)) return;
      const p = puntaje(c); if (p) r.push({c, i, p});
    });
    if ($('orden').value === 'titulo') r.sort((a, b) => b.p - a.p || a.c.nTitulo.localeCompare(b.c.nTitulo));
    else if (busca) r.sort((a, b) => b.p - a.p || a.i - b.i);
    return {r, busca};
  }

  function pintarLista() {
    const {r, busca} = encontrar(), actual = canciones[pos.c];
    $('cuenta').textContent = r.length ? `${r.length} ${r.length === 1 ? 'canción' : 'canciones'}${busca && filtro !== 'marcadas' ? ' en todo el himnario' : ''}` : filtro === 'marcadas' && !busca ? 'Todavía no marcas ninguna canción. Ábrela y toca «Marcar».' : 'No hay canciones con esa búsqueda.';
    lista.innerHTML = r.slice(0, limite).map(({c, i, p}) => `<button type="button" data-i="${i}" data-id="${esc(c.id)}"${actual && c.id === actual.id ? ' aria-current="true"' : ''}><span class="c">${esc(c.codigo.replace(/^[A-Za-z]{3,}0*/, ''))}</span><span class="t"><span>${resaltar(c.titulo, busca)}</span></span><span class="n">${esc(notaCorta(c))}</span>${busca && p === 1 ? trozo(c, busca) : ''}</button>`).join('') + (r.length > limite ? `<button type="button" class="mas" data-mas>Ver las ${r.length - limite} que faltan</button>` : '');
  }
  const deNuevo = () => { limite = 300; pintarLista(); lista.scrollTop = 0; };

  /* ---------- Abrir, controles y gestos ---------- */
  function abrir(conIndice) {
    if (!canciones.length) { cargar(); return; }
    abierto = true; enIndice = conIndice;
    libro.classList.remove('cerrado'); libro.classList.add('abierto');
    $('tapa').tabIndex = -1; pintar();
  }
  function textoTapa() { $('abrir').textContent = pos.c > 0 ? 'Seguir en ' + canciones[pos.c].codigo : 'Abrir'; }
  function cerrar() {
    if (!abierto) return;
    if (giro) pintar();
    ajustar(false); abierto = false; textoTapa();
    libro.classList.remove('abierto'); libro.classList.add('cerrado');
    $('tapa').tabIndex = 0; $('buscar').blur(); controles();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
  }
  $('b-portada').addEventListener('click', cerrar);
  $('b-apps').addEventListener('click', () => window.AppsICU?.abrir());
  $('tapa').addEventListener('click', () => abrir(pos.c === 0));
  $('b-indice').addEventListener('click', () => {
    if (!abierto) return abrir(true);
    pintar(); enIndice = !enIndice; if (enIndice) pintarLista(); pintar();
    const fila = enIndice && lista.querySelector('[aria-current]'); if (fila) fila.scrollIntoView({block: 'center'});
  });
  $('b-antes').addEventListener('click', () => girar(-1));
  $('b-despues').addEventListener('click', () => girar(1));
  $('b-marca').addEventListener('click', () => {
    if (giro) pintar();
    const id = canciones[pos.c].id; marcas.has(id) ? marcas.delete(id) : marcas.add(id);
    guardado.poner('marcas', [...marcas]); pintarLista(); pintar();
    avisar(marcas.has(id) ? 'Canción marcada. La encuentras en Índice, en «Marcadas».' : 'Marca quitada.');
  });
  $('carpetas').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; filtro = b.dataset.f; $('buscar').value = ''; $('carpetas').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); deNuevo(); });
  $('buscar').addEventListener('input', deNuevo);
  $('buscar').addEventListener('keydown', e => { if (e.key === 'Enter') { const b = lista.querySelector('[data-i]'); if (b) { $('buscar').blur(); irA(Number(b.dataset.i)); } } });
  $('tono').addEventListener('change', deNuevo); $('orden').addEventListener('change', deNuevo);
  lista.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('mas' in b.dataset) { limite = Infinity; pintarLista(); } else irA(Number(b.dataset.i));
  });

  function avisar(t) {
    $('aviso').textContent = t; $('aviso').classList.add('ver');
    clearTimeout(avisar.reloj); avisar.reloj = setTimeout(() => $('aviso').classList.remove('ver'), 2600);
  }
  $('compartir').addEventListener('click', async () => {
    const c = canciones[pos.c], url = location.href.split('#')[0] + '#' + encodeURIComponent(c.codigo), title = `${c.codigo} ${c.titulo}`;
    ajustar(false);
    if (navigator.share) { try { await navigator.share({title, text: title, url}); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${title}\n${url}`); avisar('Enlace a esta canción copiado'); }
    catch (_) { avisar('No se pudo copiar el enlace.'); }
  });
  if (!window.HIMNARIO_COPIA && !matchMedia('(display-mode:standalone)').matches && !navigator.standalone) {
    if (/iPhone|iPad/.test(navigator.userAgent)) {
      $('instalar-texto').textContent = 'Para tenerlo como app: en Safari, toca Compartir y luego «Agregar a inicio».';
      $('instalar-texto').hidden = false;
    }
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault(); $('instalar').hidden = false;
      $('instalar').onclick = async () => { e.prompt(); await e.userChoice; $('instalar').hidden = true; };
    });
  }
  function ponerModo(c) {
    corrido = c; guardado.poner('corrido', c);
    document.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.modo === 'corrido') === c));
  }

  const ajustar = ver => { if (ver) $('aviso').classList.remove('ver'); $('ajustes').hidden = !ver; $('b-letra').setAttribute('aria-expanded', ver); };
  $('b-letra').addEventListener('click', () => ajustar($('ajustes').hidden));
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#ajustes,#b-letra')) ajustar(false); });
  function ponerPapel(p) {
    papel = p; document.documentElement.dataset.papel = p; guardado.poner('hoja', p);
    document.querySelectorAll('[data-papel]:not(html)').forEach(b => b.setAttribute('aria-pressed', b.dataset.papel === p));
    document.querySelector('[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--mesa').trim();
  }
  $('ajustes').addEventListener('click', e => { const b = e.target.closest('[data-papel]'); if (b) ponerPapel(b.dataset.papel);
    const m = e.target.closest('[data-modo]'); if (m) { ponerModo(m.dataset.modo === 'corrido'); pos.p = 0; recomponer(); } });
  const ponerLetra = d => { letra = Math.min(31, Math.max(15, letra + d)); guardado.poner('letra', letra); $('menos').disabled = letra <= 15; $('mas').disabled = letra >= 31; recomponer(); };
  $('menos').addEventListener('click', () => ponerLetra(-2)); $('mas').addEventListener('click', () => ponerLetra(2));

  let dedo = null;
  hojas.addEventListener('pointerdown', e => {
    if (!abierto || e.button) return;
    if (giro) pintar();
    dedo = {id: e.pointerId, x: e.clientX, y: e.clientY, cuando: e.timeStamp, tipo: e.pointerType};
  });
  window.addEventListener('pointermove', e => {
    if (!dedo || e.pointerId !== dedo.id || enIndice) return;
    const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y;
    if (!dedo.gira) {
      if (dedo.tipo === 'mouse' || Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const s = dx < 0 ? 1 : -1, meta = destino(s);
      if (!meta || quieto.matches) { girar(s); dedo = null; return; }
      dedo.gira = armarGiro(s, meta, null, dedo.y - hojas.getBoundingClientRect().top > H / 2 ? 1 : 0);
      dedo.gira.vuelo = 0;
    }
    const g = dedo.gira, s = g.sentido, avance = Math.min(.98, Math.max(0, -dx * s / (W * (doble ? 1.7 : 1))));
    if (giro === g) doblar(s * (1 - 2 * avance), Math.max(-.45, Math.min(.45, dy / H)) - .05 * Math.sin(Math.PI * avance) * (g.base ? 1 : -1));
  });
  const levantar = e => {
    const d = dedo; if (!d || e.pointerId !== d.id) return;
    dedo = null;
    const dx = e.clientX - d.x, rapido = Math.abs(dx) / Math.max(1, e.timeStamp - d.cuando) > .35;
    if (d.gira) { if (giro === d.gira) soltar(e.type === 'pointerup' && -dx * d.gira.sentido > (rapido ? 12 : W * .3)); return; }
    if (e.type !== 'pointerup' || Math.abs(dx) > 8 || Math.abs(e.clientY - d.y) > 8 || String(getSelection())) return;
    const caja = hojas.getBoundingClientRect(), x = (e.clientX - caja.left) / caja.width;    // tocar el borde también da vuelta la hoja
    if (x > .8) girar(1); else if (x < .2 && !enIndice) girar(-1);
  };
  window.addEventListener('pointerup', levantar); window.addEventListener('pointercancel', levantar);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { ajustar(false); return; }
    if (e.target.closest('input,select')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') girar(1);
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') girar(-1);
  });
  window.addEventListener('hashchange', () => {
    const i = canciones.findIndex(c => c.codigo === decodeURIComponent(location.hash.slice(1)));
    if (i >= 0 && i !== pos.c) { terminarGiro(); pos = {c: i, p: 0}; enIndice = false; abierto ? pintar() : abrir(false); }
  });

  function recomponer() { medir(); pintar(); }
  let ancho = 0, alto = 0;
  const vigia = new ResizeObserver(() => {
    const m = $('mesa');
    // El teclado del celular achica la ventana: no rehacer el libro mientras se escribe en el buscador.
    if (document.activeElement === $('buscar') && m.clientWidth === ancho) return;
    if (m.clientWidth === ancho && m.clientHeight === alto) return;
    ancho = m.clientWidth; alto = m.clientHeight; recomponer();
  });

  ponerPapel(papel); ponerModo(corrido); medir(); controles(); vigia.observe($('mesa'));
  $('buscar').addEventListener('blur', () => setTimeout(() => { const m = $('mesa'); if (m.clientHeight !== alto) { alto = m.clientHeight; recomponer(); } }, 300));
  document.fonts.ready.then(recomponer);
  Promise.all(['400 19px Alegreya', '700 19px Alegreya', 'italic 19px Alegreya', '500 16px "Alegreya Sans"', '700 16px "Alegreya Sans"'].map(f => document.fonts.load(f))).then(recomponer, () => {});
  cargar();
  if ('serviceWorker' in navigator && !window.HIMNARIO_COPIA) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
