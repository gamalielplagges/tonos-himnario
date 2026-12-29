(function () {
  const $ = id => document.getElementById(id);
  const libro = $('libro'), hojas = $('hojas'), lista = $('lista');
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
  let abierto = false, filtro = 'H', limite = 300;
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
    pintarFiltros(); pintarLista(); pintarInicio();
    if (abierto) pintar();
    // Un enlace a otra canción la abre directo. Volver a la que ya se leía empieza por la portada.
    else if (location.hash && i >= 0 && pedido !== guardado.leer('ultima', '')) abrir(true);
  }

  // La planilla es una sola: lo que se guarda en Tonos Himnario aparece aquí en la siguiente lectura.
  let textoActual = '', revision = '', leyendo = false, ultimaLectura = 0;
  let ritmo = 8000;                  // cada cuánto se pregunta si hay cambios, con el libro a la vista

  async function cargar() {
    if (leyendo) return;
    leyendo = true; ultimaLectura = Date.now();
    if (!canciones.length) {
      const copia = guardado.leer('canciones', null);
      if (copia) { textoActual = JSON.stringify(copia); usar(copia); } else $('cuantas').textContent = 'Cargando las canciones…';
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
        while ((vuelos.length && !asomo) || dedo) await new Promise(r => setTimeout(r, 200));     // no cambiar la hoja mientras se da vuelta
        textoActual = texto; guardado.poner('canciones', filas);
        const lugar = lista.scrollTop; usar(filas); lista.scrollTop = lugar;
      }
      const hora = new Date().toLocaleTimeString('es', {hour: '2-digit', minute: '2-digit'});
      $('estado').textContent = window.HIMNARIO_COPIA ? `Vista previa con una copia de ${filas.length} canciones.` : `${filas.length} canciones, al día con la planilla a las ${hora}.`;
    } catch (_) {
      ritmo = 30000;
      $('estado').textContent = canciones.length ? 'Sin conexión: se muestran las canciones guardadas en este dispositivo.' : '';
      if (!canciones.length) $('cuantas').textContent = 'No se pudieron cargar las canciones. Toca la portada para reintentar.';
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
    else { W = Math.min(ancho - 22, 640); H = alto - 14; }
    const s = libro.style;
    s.setProperty('--w', W + 'px'); s.setProperty('--h', H + 'px'); s.setProperty('--x', (doble ? W : 0) + 'px');
    s.setProperty('--m-lado', Math.round(Math.max(20, W * (doble ? .1 : .068))) + 'px');
    s.setProperty('--m-alto', (doble ? 74 : 53) + 'px'); s.setProperty('--m-bajo', (doble ? 48 : 41) + 'px');
    document.documentElement.style.setProperty('--letra', letra + 'px');
    libro.classList.toggle('doble', doble);
    paginas.clear();
  }

  const nombreTono = c => c.tono === null ? 'Sin tono' : `${NOTAS[c.tono]} ${c.menor ? 'Menor' : 'Mayor'} (${signo(c.tono)})`;
  const encabezado = c => `<header class="encabezado"><h2>${esc(c.titulo)}</h2></header>`;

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
    // Cabecera y pie como en la revista: código a un lado, tono al otro, y una raya.
    d.innerHTML = `${marcas.has(c.id) && q.p === 0 ? '<i class="cinta"></i>' : ''}<div class="cabezal"><b class="codigo">${esc(c.codigo)}</b><span class="nota">${esc(nombreTono(c))}</span></div><div class="cuerpo">${ps[q.p]}</div><footer class="pie"><span>${ps.length > 1 ? `${q.p + 1} de ${ps.length}${sigue}` : ''}</span><span>${q.p ? esc(c.titulo) : esc(CARPETAS[c.carpeta] || c.carpeta)}</span></footer>`;
    return d;
  }

  // Las hojas que se ven en una posición: una en el celular, dos en pantalla ancha.
  const vista = q => doble ? {izq: q, der: mover(q, 1)} : {izq: null, der: q};

  function pintar() {
    if (!canciones.length || !abierto || !W) return;
    limpiar();
    const v = vista(pos), partes = [];
    if (doble) partes.push(hoja(v.izq, 'izquierda'));
    partes.push(hoja(v.der));
    hojas.replaceChildren(...partes);
    canto(pos.c / canciones.length);
    controles();
  }

  function canto(q) {
    libro.style.setProperty('--gi', 1 + 5 * q + 'px'); libro.style.setProperty('--gd', 1 + 5 * (1 - q) + 'px');
  }

  function controles() {
    const c = canciones[pos.c]; if (!c || !abierto) return;
    const marcada = marcas.has(c.id), n = componer(pos.c).length;
    $('b-marca').setAttribute('aria-pressed', marcada);
    $('b-marca').lastChild.textContent = marcada ? 'Marcada' : 'Marcar';
    $('b-despues').disabled = !destino(1);
    $('l-titulo').textContent = `${c.codigo} · ${c.titulo}`;
    $('l-pag').textContent = nombreTono(c) + (n > 1 ? ` · Hoja ${pos.p + 1} de ${n}` : '');
    guardado.poner('ultima', c.codigo);
    try { history.replaceState(history.state, '', '#' + encodeURIComponent(c.codigo)); } catch (_) {}
    marcarActual();
  }
  function marcarActual() {
    const c = canciones[pos.c];
    lista.querySelectorAll('[data-id]').forEach(b => c && b.dataset.id === c.id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  }

  function destino(sentido) {
    if (!doble) return mover(pos, sentido);
    return sentido > 0 ? mover(pos, 2) : mover(pos, -2) || mover(pos, -1);
  }

  /* ---------- Dar vuelta la hoja ----------
     hojeo.js curva el papel; aquí se decide qué hojas vuelan. Puede haber varias en el aire a la vez, siempre
     hacia el mismo lado: debajo quedan quietas la página izquierda de la más atrasada y la derecha de la más nueva. */
  const vuelo = $('vuelo'), vuelos = [];
  let turno = 0, cuadro = 0, asomo = null;
  const quieta = lado => hojas.querySelector(lado === 'izq' ? '.hoja.izquierda' : '.hoja:not(.izquierda)');

  // Cada lado de la hoja que vuela es un retrato de la página: de la que se ve, o de una que se arma solo para eso.
  function retrato(nodo) {
    const suelta = !nodo.isConnected; if (suelta) vuelo.append(nodo);
    const l = Retrato.pagina(nodo, {w: W, h: H, k: nitidez(), izquierda: nodo.classList.contains('izquierda'), doble});
    if (suelta) nodo.remove();
    return l;
  }
  const nitidez = () => Math.min(3, Math.max(1.5, devicePixelRatio || 1), 2048 / Math.max(W, H));
  const mirada = () => [doble ? 0 : W / 2, H * .45, Math.max(1500, W * 3.2)];

  let escena = null, lugar = null;
  // Sin giro si la persona pidió menos movimiento o si el equipo no puede dibujarlo: la hoja cambia de una vez.
  function sinGiro() {
    if (quieto.matches) return true;
    if (!escena || escena.perdida()) { const l = document.createElement('canvas'); escena = Hojeo.escena(l); if (escena) escena.lienzo = l; }
    return !escena;
  }
  function montar() {
    const l = escena.lienzo, r = libro.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
    lugar = [r.left + (doble ? W : 0), r.top, innerWidth, innerHeight];
    if (l.width !== Math.round(innerWidth * k) || l.height !== Math.round(innerHeight * k)) { l.width = Math.round(innerWidth * k); l.height = Math.round(innerHeight * k); }
    l.style.cssText = `left:${-r.left}px;top:${-r.top}px;width:${innerWidth}px;height:${innerHeight}px`;
    const velos = (doble ? ['izq', 'der'] : ['der']).map(c => { const d = document.createElement('div'); d.className = 'velo ' + c; d.append(document.createElement('i')); return d; });
    vuelo.replaceChildren(...velos, l);
  }

  function lanzar(sentido, desde, hasta, agarre = .6) {
    const a = vista(sentido > 0 ? desde : hasta), b = vista(sentido > 0 ? hasta : desde), der = quieta('der'), izq = quieta('izq');
    if (!vuelos.length) montar();
    const frente = retrato(sentido > 0 ? der : hoja(a.der));
    const dorso = !doble ? Retrato.reves(frente, {w: W, h: H, k: 1, color: getComputedStyle(document.documentElement).getPropertyValue('--papel-dorso')}) : retrato(sentido > 0 ? hoja(b.izq, 'izquierda') : izq);
    const v = {g: Hojeo.geometria(W, H, agarre, 48), frente, dorso, sentido, desde, hasta, vuelta: sentido > 0 ? 0 : Math.PI, curva: (doble ? 1.25 : 1.5) * sentido, bajo: {izq: b.izq, der: a.der}};
    if (sentido > 0) der.replaceWith(hoja(b.der)); else if (doble) izq.replaceWith(hoja(a.izq, 'izquierda'));
    escena.preparar(v); vuelos.push(v); vuelos.forEach(colocar); dibujar();
    if (!cuadro) cuadro = requestAnimationFrame(animar);
    return v;
  }

  // Del lado de donde salen, la hoja más avanzada (la primera de la lista) va encima; del lado al que llegan, debajo.
  function dibujar() {
    const llego = v => (v.vuelta > Math.PI / 2) === (v.sentido > 0);
    escena.dibujar([...vuelos.filter(v => !llego(v)).reverse(), ...vuelos.filter(llego)], lugar, mirada());
  }

  function colocar(v) {
    const Rs = Hojeo.posturas(v.g, v.vuelta, v.curva), k = vuelos.indexOf(v), final = Rs[Rs.length - 1], t = Hojeo.punto(v.g, final, W, 0), b = Hojeo.punto(v.g, final, W, H);
    v.malla = Hojeo.malla(v.g, Rs);
    if (k) return;
    // La sombra sigue al borde libre y se abre mientras más alto va.
    vuelo.querySelectorAll('.velo').forEach(velo => {
      const s = velo.classList.contains('izq') ? -1 : 1, alto = Math.max(t[2], b[2]) / W;
      const xt = s * t[0] + W * (.03 + .16 * alto), xb = s * b[0] + W * (.03 + .16 * alto), sale = Math.max(0, Math.min(1, Math.max(xt, xb) / W * 2.2));
      const i = velo.firstChild, corte = (xb - xt) / H * s;
      i.style.transform = `matrix(${s * (1 + .8 * alto)},0,${corte},1,${s < 0 ? W - xt : xt},0)`;
      i.style.opacity = sale * Math.min(1, alto * 3) * (.62 - .3 * alto);
    });
    const u = v.vuelta / Math.PI, [i, f] = v.sentido > 0 ? [v.desde, v.hasta] : [v.hasta, v.desde];
    canto((i.c + (f.c - i.c) * u) / canciones.length);
  }

  function animar(ahora) {
    cuadro = 0;
    for (const v of [...vuelos]) {
      if (!vuelos.includes(v)) continue;
      if (v.plan) {
        const p = v.plan; p.t0 ??= ahora;
        const u = Math.min(1, Math.max(0, (ahora - p.t0) / p.dura)), s = p.suelta ? 1 - (1 - u) ** 2.4 : .5 - .5 * Math.cos(Math.PI * u ** .92);
        v.vuelta = p.de + (p.a - p.de) * s;
        // La mano levanta el borde primero; al caer, el aire lo frena y es lo último en llegar.
        v.curva = p.curva + (p.cae - p.curva) * Math.min(1, u * 1.15) ** 1.6;
        if (u >= 1) { aterrizar(v); continue; }
      } else {
        const antes = v.vuelta;
        v.vuelta += (v.meta - v.vuelta) * .34;                    // el papel tiene peso: alcanza al dedo, no salta
        if (Math.abs(v.vuelta - antes) < .0004) { v.vuelta = v.meta; continue; }
      }
      colocar(v);
    }
    if (vuelos.length) { dibujar(); cuadro = requestAnimationFrame(animar); }
  }

  function aterrizar(v) {
    if (v.anulada) { pintar(); return; }
    const k = vuelos.indexOf(v);
    vuelos.splice(0, k + 1);
    if (!vuelos.length) { pintar(); return; }
    if (v.sentido < 0) quieta('der').replaceWith(hoja(v.bajo.der));
    else if (doble) quieta('izq').replaceWith(hoja(v.bajo.izq, 'izquierda'));
  }

  function soltar(v, completa, dura) {
    const a = (v.sentido > 0) === completa ? Math.PI : 0;
    v.anulada = !completa;
    v.plan = {de: v.vuelta, a, curva: v.curva, cae: completa ? -.4 * v.sentido : .3 * v.sentido, suelta: !dura, dura: dura || 220 + 170 * Math.abs(a - v.vuelta)};
    if (completa) { pos = v.hasta; controles(); }
    if (!cuadro) cuadro = requestAnimationFrame(animar);
  }

  function limpiar() {
    turno++; asomo = null; cancelAnimationFrame(cuadro); cuadro = 0; vuelos.length = 0;
    if (vuelo.firstChild) { vuelo.replaceChildren(); escena?.vaciar(); }
  }
  // Para lanzar otra hoja, las que están en el aire deben ir hacia el mismo lado.
  function despejar(sentido) { if (vuelos.length > 5 || vuelos.some(v => v.sentido !== sentido || !v.plan || v.anulada)) pintar(); }

  function girar(sentido) {
    if (!abierto) return;
    const meta = destino(sentido);
    if (!meta) { if (sentido < 0) cerrar(); return; }             // antes de la primera hoja está la portada
    if (sinGiro()) { pos = meta; pintar(); return; }
    despejar(sentido);
    soltar(lanzar(sentido, pos, meta), true, doble ? 950 : 800);
  }

  // Ir lejos es pasar varias hojas seguidas, como cuando se busca un número en el libro.
  function hojear(sentido, metas) {
    let desde = pos;
    pos = metas[metas.length - 1]; controles();
    const id = turno;
    metas.forEach((q, k) => {
      const ir = () => {
        if (turno !== id) return;
        const v = lanzar(sentido, desde, q, .6 - .25 * (k % 2));
        desde = q; soltar(v, true, (doble ? 950 : 800) - 60 * (metas.length - 1));
      };
      k ? setTimeout(ir, 120 * k) : ir();
    });
  }

  function irA(i) {
    if (vuelos.length) pintar();
    const meta = {c: i, p: 0}, lejos = Math.abs(i - pos.c), sentido = i < pos.c || (!lejos && pos.p) ? -1 : 1;
    if (sinGiro() || (!lejos && !pos.p)) { pos = meta; pintar(); return; }
    const n = lejos < 6 ? 1 : lejos < 60 ? 2 : doble ? 4 : 3;
    hojear(sentido, Array.from({length: n}, (_, k) => k === n - 1 ? meta : {c: Math.round(pos.c + (i - pos.c) * (k + 1) / n), p: 0}));
  }

  /* Con mouse, la hoja se toma del borde: al acercarse se levanta un poco, y se arrastra o se hace clic. */
  function orilla(e) {
    const r = hojas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    if (e.clientY < r.top || e.clientY > r.bottom || x < 0 || x > 1) return 0;
    return x > (doble ? .91 : .86) ? 1 : x < (doble ? .09 : .1) ? -1 : 0;
  }
  const altura = e => { const r = hojas.getBoundingClientRect(); return Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2.2)); };
  function tomar(s, agarre) {
    const meta = destino(s); if (!meta) return null;
    despejar(s);
    const v = lanzar(s, pos, meta, agarre); v.meta = v.vuelta;
    return v;
  }
  hojas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons || dedo || !abierto || sinGiro()) return;
    const s = orilla(e);
    hojas.style.cursor = s && destino(s) ? 'grab' : '';
    if (asomo && asomo.sentido !== s) { soltar(asomo, false); asomo = null; }
    else if (s && !asomo && !vuelos.length) { asomo = tomar(s, altura(e)); if (asomo) asomo.meta = s > 0 ? .22 : Math.PI - .22; }
  });
  hojas.addEventListener('pointerleave', () => { if (asomo && !dedo) { soltar(asomo, false); asomo = null; } });
  hojas.addEventListener('mousedown', e => { if (orilla(e)) e.preventDefault(); });      // arrastrar el borde no selecciona texto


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

  // Al escribir se busca en todo el himnario; las carpetas ordenan la lectura sin búsqueda.
  function encontrar(texto, {carpeta = '*', tono = '', porTitulo = false} = {}) {
    const busca = Letra.normalizar(texto), numero = /^\d+$/.test(busca) ? Number(busca) : null;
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
      if (carpeta === 'marcadas' ? !marcas.has(c.id) : !busca && carpeta !== '*' && c.carpeta !== carpeta) return;
      if (tono !== '' && c.tono !== Number(tono)) return;
      const p = puntaje(c); if (p) r.push({c, i, p});
    });
    if (porTitulo) r.sort((a, b) => b.p - a.p || a.c.nTitulo.localeCompare(b.c.nTitulo));
    else if (busca) r.sort((a, b) => b.p - a.p || a.i - b.i);
    return {r, busca};
  }

  const filas = (r, busca) => r.map(({c, i, p}) => `<button type="button" data-i="${i}" data-id="${esc(c.id)}"><b>${esc(c.codigo.replace(/^[A-Za-z]{3,}0*/, ''))}</b><strong>${resaltar(c.titulo, busca)}</strong><span>${esc(notaCorta(c))}</span>${busca && p === 1 ? trozo(c, busca) : ''}</button>`).join('');
  const cuantas = n => `${n.toLocaleString('es-CL')} ${n === 1 ? 'canción' : 'canciones'}`;

  function pintarLista() {
    const {r, busca} = encontrar($('buscar').value, {carpeta: filtro, tono: $('tono').value, porTitulo: $('orden').value === 'titulo'});
    $('cuenta').textContent = r.length ? cuantas(r.length) + (busca && filtro !== 'marcadas' ? ' en todo el himnario' : '') : filtro === 'marcadas' && !busca ? 'Todavía no marcas ninguna canción. Ábrela y toca «Marcar».' : 'No hay canciones con esa búsqueda.';
    $('canciones').innerHTML = filas(r.slice(0, limite), busca) + (r.length > limite ? `<button type="button" class="mas" data-mas>Ver las ${r.length - limite} que faltan</button>` : '');
    marcarActual();
  }

  /* ---------- Inicio ---------- */
  function pintarInicio() {
    $('cuantas').textContent = cuantas(canciones.length);
    $('leer').hidden = !canciones.length;
    const c = canciones[pos.c]; $('seguir').hidden = !c || !pos.c;
    if (c) $('seguir').textContent = 'Seguir en ' + c.codigo;
    const hay = [...new Set(canciones.map(x => x.carpeta))], frente = $('portada').innerHTML;
    $('estante').innerHTML = hay.map(f => `<button type="button" data-f="${esc(f)}"><span class="ejemplar" data-f="${esc(f)}">${frente.replace('>Himnario<', `>${esc(CARPETAS[f] || f)}<`)}</span><strong>${esc(CARPETAS[f] || f)}</strong><span>${cuantas(canciones.filter(x => x.carpeta === f).length)}</span></button>`).join('');
    const m = canciones.map((x, i) => ({c: x, i, p: 5})).filter(x => marcas.has(x.c.id));
    $('sec-marcadas').hidden = !m.length; $('i-marcadas').innerHTML = filas(m, '');
    buscarEnInicio();
  }
  function buscarEnInicio() {
    const {r, busca} = encontrar($('i-buscar').value), caben = 8;
    $('i-cuenta').hidden = !busca;
    $('i-cuenta').textContent = !r.length ? 'No hay canciones con esa búsqueda.' : r.length > caben ? `Las primeras ${caben} de ${cuantas(r.length)}` : cuantas(r.length);
    $('i-lista').innerHTML = busca ? filas(r.slice(0, caben), busca) : '';
    $('i-todo').textContent = busca && r.length > caben ? 'Ver todas en el índice' : 'Ver el índice completo';
  }
  $('i-buscar').addEventListener('input', buscarEnInicio);
  const abrirEn = i => { pos = {c: i, p: 0}; abrir(); };
  $('i-buscar').addEventListener('keydown', e => { const b = $('i-lista').querySelector('[data-i]'); if (e.key === 'Enter' && b) { $('i-buscar').blur(); abrirEn(Number(b.dataset.i)); } });
  ['i-lista', 'i-marcadas'].forEach(id => $(id).addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) abrirEn(Number(b.dataset.i)); }));
  $('i-todo').addEventListener('click', () => { filtro = '*'; $('buscar').value = $('i-buscar').value; $('tono').value = ''; pintarFiltros(); deNuevo(); abrir(); indice(true); });
  $('estante').addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    filtro = b.dataset.f; $('buscar').value = ''; $('tono').value = ''; pintarFiltros(); deNuevo();
    abrirEn(canciones.findIndex(c => c.carpeta === filtro)); indice(true);
  });
  $('portada').addEventListener('click', () => abrirEn(0)); $('leer').addEventListener('click', () => abrirEn(0)); $('seguir').addEventListener('click', () => abrir());

  const deNuevo = () => { limite = 300; pintarLista(); lista.scrollTop = 0; };

  /* ---------- Abrir, controles y gestos ---------- */
  let subida = 0;                    // dónde estaba el inicio al abrir el libro
  // Lo que se ve más allá de la página, al estirarla: arriba el color de arriba y al final el de abajo.
  addEventListener('scroll', () => document.documentElement.classList.toggle('abajo-del-todo', !abierto && scrollY > innerHeight), {passive: true});
  function abrir(porEnlace) {
    if (!canciones.length) { cargar(); return; }
    if (abierto) { pintar(); return; }
    abierto = true; subida = scrollY; document.documentElement.classList.remove('abajo-del-todo');
    $('lector').hidden = false; $('inicio').hidden = true;
    // El botón «atrás» del teléfono vuelve a la portada.
    if (!porEnlace) try { history.pushState({libro: true}, ''); } catch (_) {}
    recomponer(); libro.getBoundingClientRect();
    libro.classList.remove('cerrado'); libro.classList.add('abierto');
  }
  function volver() {
    if (!abierto) return;
    limpiar(); ajustar(false); indice(false); abierto = false; dedo = null;
    libro.classList.remove('abierto'); libro.classList.add('cerrado');
    $('lector').hidden = true; $('inicio').hidden = false; pintarInicio(); scrollTo(0, subida);
    $('portada').focus({preventScroll: true});
  }
  function cerrar() {
    if (history.state && history.state.libro) { history.back(); return; }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
    volver();
  }
  window.addEventListener('popstate', () => { if (abierto && !(history.state && history.state.libro)) volver(); });
  $('b-portada').addEventListener('click', cerrar);

  function indice(ver) {
    if (ver === !$('panel').hidden) return;
    $('panel').hidden = !ver; $('b-indice').setAttribute('aria-expanded', ver);
    if (!ver) { if ($('panel').contains(document.activeElement)) $('b-indice').focus(); return; }
    ajustar(false);
    const f = lista.querySelector('[aria-current]'); if (f) f.scrollIntoView({block: 'center'});
    (matchMedia('(hover:hover)').matches ? $('buscar') : $('p-cerrar')).focus({preventScroll: true});
  }
  $('b-indice').addEventListener('click', () => indice($('panel').hidden));
  $('p-cerrar').addEventListener('click', () => indice(false));
  $('mesa').addEventListener('pointerdown', () => indice(false));
  $('b-antes').addEventListener('click', () => girar(-1));
  $('b-despues').addEventListener('click', () => girar(1));
  $('b-marca').addEventListener('click', () => {
    if (vuelos.length) pintar();
    const id = canciones[pos.c].id; marcas.has(id) ? marcas.delete(id) : marcas.add(id);
    guardado.poner('marcas', [...marcas]); if (filtro === 'marcadas') pintarLista(); pintar();
    avisar(marcas.has(id) ? 'Canción marcada. La encuentras en Índice, en «Marcadas».' : 'Marca quitada.');
  });
  $('carpetas').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; filtro = b.dataset.f; $('buscar').value = ''; $('carpetas').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); deNuevo(); });
  $('buscar').addEventListener('input', deNuevo);
  $('buscar').addEventListener('keydown', e => { if (e.key === 'Enter') { const b = lista.querySelector('[data-i]'); if (b) { $('buscar').blur(); indice(false); irA(Number(b.dataset.i)); } } });
  $('tono').addEventListener('change', deNuevo); $('orden').addEventListener('change', deNuevo);
  lista.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('mas' in b.dataset) { limite = Infinity; pintarLista(); } else { indice(false); irA(Number(b.dataset.i)); }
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
      $('instalar-texto').textContent = 'En Safari, toca Compartir y luego «Agregar a inicio». Queda como una app más y se abre también sin conexión.';
      $('sec-instalar').hidden = false;
    }
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault(); $('sec-instalar').hidden = $('instalar').hidden = false;
      $('instalar').onclick = async () => { e.prompt(); await e.userChoice; $('sec-instalar').hidden = true; };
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
    document.querySelector('[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--a').trim() || '#17243f';
  }
  $('ajustes').addEventListener('click', e => { const b = e.target.closest('[data-papel]'); if (b) ponerPapel(b.dataset.papel);
    const m = e.target.closest('[data-modo]'); if (m) { ponerModo(m.dataset.modo === 'corrido'); pos.p = 0; recomponer(); } });
  const ponerLetra = d => { letra = Math.min(31, Math.max(15, letra + d)); guardado.poner('letra', letra); $('menos').disabled = letra <= 15; $('mas').disabled = letra >= 31; recomponer(); };
  $('menos').addEventListener('click', () => ponerLetra(-2)); $('mas').addEventListener('click', () => ponerLetra(2));

  let dedo = null;
  hojas.addEventListener('pointerdown', e => {
    if (!abierto || e.button) return;
    dedo = {id: e.pointerId, x: e.clientX, y: e.clientY, cuando: e.timeStamp, tipo: e.pointerType, orilla: orilla(e), agarre: altura(e), rastro: []};
  });
  window.addEventListener('pointermove', e => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y;
    if (!dedo.gira) {
      if (dedo.tipo === 'mouse' ? !dedo.orilla || Math.abs(dx) < 4 : Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const s = dx < 0 ? 1 : -1;
      if (!destino(s) || sinGiro()) { girar(s); dedo = null; return; }
      if (asomo && asomo.sentido === s && vuelos.includes(asomo)) { dedo.gira = asomo; asomo = null; } else dedo.gira = tomar(s, dedo.agarre);
      const r = hojas.getBoundingClientRect(), lomo = r.right - W;
      dedo.x0 = dedo.x - lomo; dedo.lomo = lomo; document.documentElement.style.cursor = hojas.style.cursor = 'grabbing';
    }
    const v = dedo.gira;
    if (!vuelos.includes(v) || v.plan) return;
    // El borde va donde va el dedo; si se tomó más adentro, lo alcanza en el camino.
    const x = e.clientX - dedo.lomo, lejos = doble ? -W : -W * .3;
    const u = v.sentido > 0 ? (dedo.x0 - x) / Math.max(60, dedo.x0 - (doble ? -W : 0)) : (x - dedo.x0) / Math.max(60, W - dedo.x0);
    const borde = v.sentido > 0 ? W + (lejos - W) * u : lejos + (W - lejos) * u;
    v.meta = Math.max(.02, Math.min(Math.PI - .02, Hojeo.vueltaPara(v.g, borde, v.curva)));
    dedo.rastro.push([e.timeStamp, e.clientX]); if (dedo.rastro.length > 6) dedo.rastro.shift();
  });
  const levantar = e => {
    const d = dedo; if (!d || e.pointerId !== d.id) return;
    dedo = null; document.documentElement.style.cursor = hojas.style.cursor = '';
    const dx = e.clientX - d.x;
    if (d.gira) {
      if (!vuelos.includes(d.gira) || d.gira.plan) return;
      const s = d.gira.sentido, [t0, x0] = d.rastro[0] || [d.cuando, d.x], ritmo = -(e.clientX - x0) * s / Math.max(16, e.timeStamp - t0);
      soltar(d.gira, e.type === 'pointerup' && (ritmo > .3 || (ritmo > -.3 && -dx * s > W * .3)));   // cuenta hacia dónde iba al soltarla
      return;
    }
    if (e.type !== 'pointerup' || Math.abs(dx) > 8 || Math.abs(e.clientY - d.y) > 8 || String(getSelection())) return;
    if (asomo && vuelos.includes(asomo)) { const v = asomo; asomo = null; soltar(v, true, doble ? 900 : 760); return; }
    const caja = hojas.getBoundingClientRect(), x = (e.clientX - caja.left) / caja.width;    // tocar el borde también da vuelta la hoja
    if (x > .8) girar(1); else if (x < .2) girar(-1);
  };
  window.addEventListener('pointerup', levantar); window.addEventListener('pointercancel', levantar);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { ajustar(false); indice(false); return; }
    if (!abierto || !$('panel').hidden || e.target.closest('input,select')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') girar(1);
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') girar(-1);
  });
  window.addEventListener('hashchange', () => {
    const i = canciones.findIndex(c => c.codigo === decodeURIComponent(location.hash.slice(1)));
    if (i >= 0 && i !== pos.c) { limpiar(); pos = {c: i, p: 0}; abierto ? pintar() : abrir(true); }
  });

  function recomponer() { if (abierto) { medir(); pintar(); } }
  let ancho = 0, alto = 0;
  const vigia = new ResizeObserver(() => {
    const m = $('mesa');
    // El teclado del celular achica la ventana: no rehacer el libro mientras se escribe en el buscador.
    if (document.activeElement === $('buscar') && m.clientWidth === ancho) return;
    if (m.clientWidth === ancho && m.clientHeight === alto) return;
    ancho = m.clientWidth; alto = m.clientHeight; recomponer();
  });

  ponerPapel(papel); ponerModo(corrido); vigia.observe($('mesa'));
  $('buscar').addEventListener('blur', () => setTimeout(() => { const m = $('mesa'); if (abierto && m.clientHeight !== alto) { alto = m.clientHeight; recomponer(); } }, 300));
  document.fonts.ready.then(recomponer);
  Promise.all(['400 19px Alegreya', '800 19px Alegreya', 'italic 19px Alegreya', '400 16px "Alegreya Sans"', '500 16px "Alegreya Sans"', '700 16px "Alegreya Sans"'].map(f => document.fonts.load(f))).then(recomponer, () => {});
  cargar();
  if ('serviceWorker' in navigator && !window.HIMNARIO_COPIA) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
