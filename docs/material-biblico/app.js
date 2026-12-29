'use strict';
/* El lector: portadas en el inicio y hojas que se doblan con el dedo. Mismo libro que la revista Unidos. */
{
const $ = id => document.getElementById(id), Q = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion:reduce)');
let rev = null, pag = 1, W = 0, H = 0, ancho = 0, alto = 0, z = 1, px = 0, py = 0, giro = null, cuadro = 0, enTexto = null, chico = false, foco = 0, zCerca = 1, medida = 1, pedida = 1, viaje = null, listo = false, busca = '', vista = document.documentElement.dataset.app || ''; // vista: '' el menú, 'c' estudio bíblico, 'k' niños
const alturas = {}, mesa = $('mesa'), inicio = $('inicio');

/* ---------- Inicio ---------- */
// Los mismos archivos sirven a tres apps (data-app en su index.html: 'c' Escuela Dominical, 'k' Niños, 'm' Mujeres de Fe) y a la entrada con las tres.
const APP = document.documentElement.dataset.app || '', CARPETA = { c: 'escuela-dominical', k: 'ninos', m: 'mujeres-de-fe' };
const itemsHtml = (r, a) => r.contenido.map(s => `<li><button data-a="${a}" data-v="${s.pagina}"><b>${s.num || s.pagina}</b><span><strong>${esc(s.tit)}</strong><small>${s.sub}</small></span></button></li>`).join('');
const RUTA = { c: 'estudio', k: 'ninos', m: 'mujeres', e: 'estudio' }, LIBRO = { c: 'clase', k: 'ninos', m: 'mujeres', e: 'expositor' }; // direcciones de cada parte y de sus libros
const idiomasHtml = () => `<span class="idiomas" role="group" aria-label="${t().idioma}">${['es', 'pt'].map(g => `<button data-a="lang" data-v="${g}" lang="${g}" aria-pressed="${G.lang === g}">${g === 'es' ? 'Español' : 'Português'}</button>`).join('')}</span>`;
const pieHtml = () => { const x = t(); return `<footer><img src="img/logo.svg" alt="${x.iglesia}" width="2907" height="2094"><div><p class="lema">${x.lemaT}</p><p>${x.lemaR}</p><p>${x.instalar}</p></div></footer>`; };
const suelta = matchMedia('(display-mode:standalone)').matches || navigator.standalone, iPhone = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
let instalador = null; // el aviso del navegador para instalar la app
const instalarHtml = () => !APP || suelta || !(instalador || iPhone) ? '' : `<section class="instala"><div><h2>${t().instalarT}</h2><p>${instalador ? t().instalarA : t().instalarI}</p></div>${instalador ? `<button class="linea" data-a="instalar">${ico('bajar')}${t().instalarB}</button>` : ''}</section>`;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalador = e; if (listo && !rev && !busca) pintarInicio(); });
function pintarInicio() {
  fondo(vista);
  if (vista === 'm') pintarMujeres(); else if (vista) pintarParte(); else pintarMenu();
  if (window.AppsICU) Q('[data-apps-icu]:empty', inicio).forEach(e => e.append(AppsICU.boton())); // menú compartido por las apps de la iglesia; solo en la dirección pública
}
function pintarMenu() { // primero se elige qué ver
  const x = t(), l = L(proxima(D[G.lang].l)), o = M(proxima(D[G.lang].m.l)), h = hoyISO();
  const puerta = (a, v, tapa, nombre, sub, fecha, que) => `<button class="puerta" data-a="${a}" data-v="${v}"><span class="ejemplar">${tapa}</span><span class="p-dicho"><strong>${nombre}</strong><span>${sub}</span><small>${fecha}: ${que}</small></span></button>`;
  const dom = l.fecha === h ? x.hoy : `${x.domingo} ${fechaL(l.fecha)}`;
  inicio.innerHTML = `${cabeza(x.app)}
  <main class="menu"><div class="m-tit"><h1>${x.queVer}</h1><button class="linea" data-a="fecha">${ico('fecha')}${x.porFecha}</button></div><div class="puertas">
    ${puerta('puerta', 'c', tapaE(), x.apps.c, x.estudioSub, dom, esc(l.tema))}
    ${puerta('puerta', 'k', tapaK(), x.apps.k, x.ninosSub, dom, esc(l.tema))}
    ${puerta('puerta', 'm', tapaM(), x.apps.m, x.cadaLunes, o.fecha === h ? x.hoy : `${x.lunesD} ${fechaL(o.fecha)}`, o.libre ? x.reunion : esc(o.t))}
  </div></main>${pieHtml()}`;
}
const bajoHtml = () => `<div class="bajo"><span>${G.lang === 'pt' ? 'Igreja Cristã Unida' : 'Iglesia Cristiana Unida'} · 2027</span>${idiomasHtml()}</div>`;
const cabeza = marca => `<header class="cabeza"><span class="marca">${marca}</span><span class="apps" data-apps-icu></span></header>${bajoHtml()}`;
const cabezaParte = tit => APP ? cabeza(t().apps[APP]) : `<header class="cabeza parte"><span class="marca">${tit}</span><button class="volver" data-a="ir" data-v=""><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>${t().inicioB}</button></header>${bajoHtml()}`;
const fondo = v => { document.documentElement.dataset.fondo = { k: 'k', m: 'm' }[v] || 'c'; }; // la portada desenfocada que va detrás del vidrio
function pintarMujeres() {
  const x = t(), n = proxima(D[G.lang].m.l), o = M(n);
  inicio.innerHTML = `${cabezaParte(x.mujeres)}
  <section class="ultimo"><button class="ejemplar" data-a="ir" data-v="mujeres-p1" aria-label="${x.abrirExp}">${tapaM()}</button>
    <div class="dicho"><p>${o.fecha === hoyISO() ? x.hoy : `${x.lunesD} ${fechaL(o.fecha)}`}</p><h1>${o.libre ? x.libre : esc(o.t)}</h1><p>${o.libre ? x.reunion : esc(o.lec)}</p>
    <div class="botones"><button class="lleno" data-a="ir" data-v="mujeres-p1">${x.abrirExp}</button><button class="linea" data-a="ir" data-v="mujeres-p${paginaLunes(n) + 2}">${x.esteLunes}</button><button class="texto" data-a="fecha">${ico('fecha')}${x.porFecha}</button></div></div></section>
  <main>${seccionPdf('m', n)}<section class="pliego"><h2>${x.enLibro}</h2><ol class="contenido dos">${itemsHtml(numero('m', 0), 'pag-n')}</ol></section>${instalarHtml()}</main>${pieHtml()}`;
}
function pintarParte() { // la próxima clase y los 52 domingos de la parte elegida
  const x = t(), n = proxima(D[G.lang].l), l = L(n), h = hoyISO(), u = (G.ultimas ||= {})[vista];
  inicio.innerHTML = `${cabezaParte(parteDe(vista))}
  <section class="ultimo">${vista === 'c' ? `<button class="ejemplar" data-a="ir" data-v="expositor-p1" aria-label="${x.abrirExp}">${tapaE()}</button>` : `<button class="ejemplar" data-a="clase-n" data-v="${n}" aria-label="${x.leerC}: ${esc(l.tema)}">${tapa(n, 'k')}</button>`}
    <div class="dicho"><p>${l.fecha === h ? x.hoy : x.proxima} · ${x.domingo} ${fechaL(l.fecha)}</p><h1>${esc(l.tema)}</h1><p>${esc(l.per)} · ${esc(l.lec)}</p>
    <div class="botones">${vista === 'c' ? `<button class="lleno" data-a="ir" data-v="expositor-p1">${x.abrirExp}</button><button class="linea" data-a="clase-n" data-v="${n}">${x.guiaDom}</button>` : `<button class="lleno" data-a="clase-n" data-v="${n}">${x.leerC}</button>`}${u && u[1] > 1 ? `<button class="linea" data-a="ir" data-v="${LIBRO[vista]}-${u[0]}-p${u[1]}">${x.seguirEn(u[0], u[1])}</button>` : ''}<button class="texto" data-a="fecha">${ico('fecha')}${x.porFecha}</button></div></div></section>
  <main><section class="pliego"><h2>${x.enClase}</h2><ol class="contenido dos">${itemsHtml(numero(vista, n), 'pag-n')}</ol></section>
    ${seccionPdf(vista, n)}
    <section id="sec-todos"><h2>${x.todos}</h2><label class="buscador">${ico('lupa')}<input type="search" id="busca-todo" value="${esc(busca)}" placeholder="${x.buscarTodo}" aria-label="${x.buscarTodo}" autocomplete="off" enterkeyhint="search"></label><div id="estante"></div></section>${instalarHtml()}</main>${pieHtml()}`;
  pintarEstante();
}
const planos = new WeakMap();
const textosDe = o => { if (!planos.has(o)) { const r = []; (function f(v, k) { if (k === 'yt' || k === 'fecha' || k === 'ninos') return; if (typeof v === 'string') r.push(v.replace(/[*_]/g, '')); else if (v && typeof v === 'object') for (const q in v) f(v[q], q); })(o); planos.set(o, r.map(s => [s, llano(s)])); } return planos.get(o); };
const agujaDe = q => new RegExp('(^|[^a-z0-9ñ])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const trozo = (s, k, n) => { const d = Math.max(0, k - 50); return (d ? '…' : '') + esc(s.slice(d, k)) + '<mark>' + esc(s.slice(k, k + n)) + '</mark>' + esc(s.slice(k + n, k + n + 80)) + (s.length > k + n + 80 ? '…' : ''); };
function pintarEstante() {
  const x = t(), q = llano(conFecha(busca)), todas = D[G.lang].l;
  const sem = proxima(todas), libro = (l, extra = '') => `<button ${l.n === sem ? 'class="sem"' : ''} data-a="clase-n" data-v="${l.n}" aria-label="${esc(l.tema)}, ${fechaL(l.fecha)}"><span class="ejemplar">${tapa(l.n, vista)}${G.estud[claveEstud(vista, l.n)] ? `<i class="visto">${ico('check')}</i>` : ''}</span>${l.n === sem ? `<b>${l.fecha === hoyISO() ? x.hoy : x.proxima}</b>` : ''}<strong>${fechaL(l.fecha)}</strong><span>${esc(l.per)}</span>${extra}</button>`;
  if (q.length > 1 || /^\d+$/.test(q)) {
    const re = agujaDe(q), r = todas.map(l => {
      if (String(l.n) === q) return [0, l]; if (re.test(llano(l.tema + ' ' + l.per + ' ' + l.lec + ' ' + fechaL(l.fecha)))) return [1, l];
      const h = textosDe(vista === 'k' ? l.ninos : l).find(s => re.test(s[1])); return h ? [2, l, `<em>${trozo(h[0], h[1].indexOf(q, h[1].search(re)), q.length)}</em>`] : null;
    }).filter(Boolean).sort((a, b) => a[0] - b[0] || a[1].n - b[1].n);
    $('estante').innerHTML = `<p role="status" class="cuenta">${r.length ? x.resultados(r.length) : x.nadaTodo}</p><div class="estante">${r.map(e => libro(e[1], e[2])).join('')}</div>`; return;
  }
  const aqui = trimDe(sem);
  $('estante').innerHTML = x.trimestres.map((s, i) => `<details ${i === aqui ? 'open' : ''}><summary><h3>${s}</h3><small>${fechaL(todas[i * 13].fecha)} – ${fechaL(todas[i * 13 + 12].fecha)}</small></summary><div class="estante">${todas.slice(i * 13, i * 13 + 13).map(l => libro(l)).join('')}</div></details>`).join('');
}

/* ---------- Direcciones: #estudio, #ninos, #clase-5-p3, #ninos-5-p3, #expositor-p7, #mujeres-p7 ---------- */
const ir = h => { if (location.hash === '#' + h) segunDireccion(); else location.hash = h; };
const dirDe = (r, p) => r.real ? `${LIBRO[r.tipo]}-p${p}` : `${LIBRO[r.tipo]}-${r.n}-p${p}`;
function segunDireccion() {
  if (!listo) return;
  const h = location.hash.slice(1), a = /^(?:clase|ninos)-(\d+)(?:-p(\d+))?$/.exec(h), v = /^leccion-(\d+)(?:-(\w+))?$/.exec(h), m = /^(mujeres|expositor)-p?(\d+)$/.exec(h);
  cerrarCapas(); panel(false);
  const nc = +((a || v || [])[1] || 0);
  if (nc >= 1 && nc <= 52) { const de = v && ({ actividades: 'pintar' }[v[2]] || v[2]), tipo = h.startsWith('ninos') || PARTES.k.includes(de) ? 'k' : 'c', r = numero(tipo, nc), s = v && v[2] && r.secs.find(y => y.id === de); abrirEn(r, a ? +(a[2] || 1) : s ? s.pagina : 1); }
  else if (m) { abrirEn(numero(m[1] === 'mujeres' ? 'm' : 'e', 0), +m[2]); }
  else cerrar(APP || (h === RUTA.c ? 'c' : h === RUTA.k ? 'k' : h === RUTA.m ? 'm' : ''));
}
function abrirEn(r, p) {
  p = Math.min(r.paginas, Math.max(1, p));
  if (rev !== r) return abrir(r, p);
  lectura(null);
  terminar(); pedida = p;
  if (foco ? foco !== p : inicioDe(p) !== pag) { const d = Math.sign(p - (foco || pag)); if (foco ? Math.abs(p - foco) === 1 : Math.abs(inicioDe(p) - pag) <= 2) pasar(d); else mostrar(p); }
}
function abrir(r, p) {
  if (!rev) alturas[vista] = scrollY;
  rev = r; fondo(r.tipo); inicio.hidden = true; $('lector').hidden = false; document.documentElement.style.overflow = 'hidden';
  $('l-titulo').textContent = r.titulo; $('buscar').value = ''; buscar(); lectura(null); terminar(); foco = 0; pag = pedida = p; medir(); asentar(); mesa.focus({ preventScroll: true });
}
function cerrar(v) {
  const igual = !rev && v === vista && inicio.querySelector('main'); if (!rev) alturas[vista] = scrollY; if (v !== vista) { busca = ''; if (!rev) alturas[v] = 0; } vista = v; if (igual) return;
  cancelAnimationFrame(cuadro); giro = viaje = null; foco = 0; rev = null; $('lector').hidden = true; inicio.hidden = false; ajustes(false);
  document.documentElement.style.overflow = ''; pintarInicio(); scrollTo(0, alturas[vista] || 0);
}

/* ---------- El libro ---------- */
// El libro está siempre abierto en dos páginas: 1 sola, 2-3, 4-5… y la contraportada sola.
// En pantallas chicas (chico) se ve el librito entero y un toque acerca una página (foco) hasta poder leerla.
const inicioDe = p => p < 2 ? 1 : p - p % 2;
const siguiente = p => p === 1 ? 2 : p + 2;
const anterior = p => p === 2 ? 1 : p - 2;
const izquierda = p => p > 1 ? p : 0;
const derecha = p => p === 1 ? 1 : p + 1;
const sola = p => inicioDe(p) === 1 || inicioDe(p) + 1 > rev.paginas; // la tapa y la contratapa
const cercaYa = () => foco && z === zCerca;
const existe = p => p >= 1 && p <= rev.paginas;
const avance = () => giro ? Math.max(0, Math.min(1, (1 - giro.x) / 2)) : 0;

function hidratar(r) { // pone lo que cambia: respuestas, juegos, pinturas
  Q('[data-txt]', r).forEach(e => { e.value = G.txt[e.dataset.txt] || ''; });
  Q('[data-juego]', r).forEach(e => { e.innerHTML = JUEGOS[e.dataset.juego](L(rev.n)); });
  Q('[data-pinta]', r).forEach(ponerPintura); Q('.paleta', r).forEach(e => { e.innerHTML = paletaHtml(); });
  Q('.estud', r).forEach(e => { e.innerHTML = estudHtml(claveEstud(rev.tipo, rev.n)); }); mostrarBajar();
}
function poner(hoja, p) {
  const c = hoja.firstElementChild, hay = existe(p), k = ancho * z * medida / PW;
  hoja.style.visibility = hay ? '' : 'hidden';
  c.style.transform = `scale(${k})`;
  const clave = hay ? `${rev.id}-${p}` : '';
  if (c.dataset.p === clave) return;
  c.dataset.p = clave; c.innerHTML = hay ? rev.html[p - 1] : ''; if (hay) hidratar(c);
}
const cerca = new Map(); // deja listas las páginas vecinas de los expositores, para que la hoja no aparezca en blanco
function preparar() {
  if (!rev.real) return;
  for (let p = pag - 3; p <= pag + 5; p++) { const f = /src="([^"]+)"/.exec(rev.html[p - 1] || '')?.[1]; if (f && !cerca.has(f)) { const i = new Image(); i.src = f; i.decode().catch(() => {}); cerca.set(f, i); } }
  while (cerca.size > 24) cerca.delete(cerca.keys().next().value);
}
const refrescar = () => Q('#libro .cara').forEach(c => { c.dataset.p = ''; });

function medir() {
  if (!rev) return;
  W = mesa.clientWidth; H = mesa.clientHeight; if (!W || !H) return;
  ancho = Math.min((W - (W > 760 ? 60 : 20)) / 2, (H - 20) / rev.proporcion); alto = ancho * rev.proporcion;
  chico = ancho < 270; zCerca = Math.min(W - 28, Math.max(344, (H - 16) / rev.proporcion)) / ancho; if (!chico) foco = 0;
  cancelAnimationFrame(cuadro); giro = viaje = null; z = foco ? zCerca : 1; px = py = 0; pag = inicioDe(foco || pag); pintar();
}
// Cerrado, el librito cabe más grande que abierto.
const grande = p => chico && sola(p) ? Math.min(1.5, (H - 90) / alto) : 1;
// Corrimiento que deja una página al centro, con el lomo y un borde de la vecina a la vista.
const corrido = p => { const w = ancho * zCerca, o = Math.max(0, Math.min(7, (W - w) / 2 - 4)); return sola(p) ? 0 : (p % 2 ? -1 : 1) * (w / 2 - o); };
function pintar() {
  const { a, b } = giro || { a: pag, b: pag }, s = avance();
  medida = foco ? 1 : Math.max(1, grande(a) + (grande(b) - grande(a)) * s);
  const w = ancho * z * medida, h = alto * z * medida, total = 2 * w, lomo = w;
  // la portada y la contraportada, solas, van al centro de la mesa
  const corr = p => p === 1 ? -w / 2 : derecha(p) > rev.paginas ? w / 2 : 0;
  const c = corr(a) + (corr(b) - corr(a)) * s;
  const mx = Math.max(0, ((c ? w : 2 * w) - W) / 2 + (z > 1 ? 12 : 0)), my = Math.max(0, (h - H) / 2 + (z > 1 ? 12 : 0));
  if (cercaYa() && !viaje) { if (giro) px = corrido(derecha(a)) + (corrido(b) - corrido(derecha(a))) * s; else if (gesto?.tipo !== 'lado') px = corrido(foco); }
  else if (!viaje) px = Math.max(-mx, Math.min(mx, px));
  py = Math.max(-my, Math.min(my, py));
  const S = $('libro').style; S.width = total + 'px'; S.height = h + 'px'; S.transform = `translate(${(W - total) / 2 + c + px}px,${(H - h) / 2 + py}px)`;
  const [i, d, f, dorso, borde] = ['fija-i', 'fija-d', 'frente', 'dorso', 'borde'].map($);
  for (const x of [i, d, f, dorso, borde]) x.style.width = w + 'px';
  i.style.left = 0; d.style.left = f.style.left = lomo + 'px';
  poner(i, izquierda(a)); poner(d, derecha(b));
  // canto: las hojas que quedan a cada lado
  const q = (a + (b - a) * s) / rev.paginas, grueso = Math.min(9, 2 + rev.paginas / 4) * Math.min(z, 1.6);
  const gi = !(b === 1 || (a === 1 && s < .5)) ? 1 + grueso * q : 0, gd = derecha(b) > rev.paginas && (a === b || s > .5) ? 0 : 1 + grueso * (1 - q);
  $('canto-i').style.cssText = `left:${-gi}px;width:${gi ? w + gi : 0}px`; $('canto-d').style.cssText = `left:${lomo}px;width:${gd ? w + gd : 0}px`;
  f.hidden = dorso.hidden = borde.hidden = !giro; d.lastElementChild.style.opacity = giro ? 1 : 0;
  if (giro) doblar(w, h, lomo, f, dorso, borde, d.lastElementChild);
  const marcada = !giro && [izquierda(pag), derecha(pag)].find(p => G.marcas[`${rev.clave}-${p}`]);
  $('cinta').hidden = !marcada; if (marcada) $('cinta').style.left = (marcada === derecha(pag) ? lomo + w * .86 : w * .08) + 'px';
  const lejos = chico && !foco && z <= 1.02, hueco = (H - h) / 2, pista = $('pista'); $('libro').classList.toggle('lejos', lejos);
  pista.hidden = !lejos || !!giro || hueco < 44; if (!pista.hidden) { pista.style.top = H - hueco + 16 + 'px'; pista.textContent = pag === 1 ? t().pistaTapa : t().pistaLibro; }
  $('b-zoom').setAttribute('aria-pressed', z > 1.02); $('b-zoom').setAttribute('aria-label', z > 1.02 ? t().alejar : t().acercar);
  if (!giro) controles();
}

/* La hoja se dobla como papel: la esquina tomada va a (x, y) y el doblez es la
   mediatriz entre la esquina y ese punto. Lo que queda más allá del doblez se
   refleja y muestra el dorso. x va de 1 (sin girar) a -1 (ya dada vuelta). */
function doblar(w, h, lomo, frente, dorso, borde, sombra) {
  const cy = giro.base * h, oy = h - cy;
  let x = Math.min(giro.x * w, w - .5), y = cy + giro.y * h;
  const ceñir = (ax, ay, r) => { const l = Math.hypot(x - ax, y - ay); if (l > r) { x = ax + (x - ax) * r / l; y = ay + (y - ay) * r / l; } };
  ceñir(0, cy, w - .25); ceñir(0, oy, Math.hypot(w, h) - .25);   // el papel no se estira ni se suelta del lomo
  const l = Math.hypot(w - x, cy - y), nx = (w - x) / l, ny = (cy - y) / l;
  const mx = (w + x) / 2, my = (cy + y) / 2, k = mx * nx + my * ny;
  const pagina = [[0, 0], [w, 0], [w, h], [0, h]];
  const cortar = lado => {
    const r = [];
    pagina.forEach((p, i) => {
      const s = pagina[(i + 1) % 4], dp = (p[0] * nx + p[1] * ny - k) * lado, ds = (s[0] * nx + s[1] * ny - k) * lado;
      if (dp >= 0) r.push(p);
      if (dp * ds < 0) { const u = dp / (dp - ds); r.push([p[0] + (s[0] - p[0]) * u, p[1] + (s[1] - p[1]) * u]); }
    });
    return r;
  };
  const poligono = ps => ps.length ? `polygon(${ps.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})` : 'inset(100%)';
  poner(frente, derecha(giro.a)); poner(dorso, izquierda(giro.b));
  frente.style.clipPath = poligono(cortar(-1));
  dorso.style.clipPath = borde.style.clipPath = poligono(cortar(1).map(p => [w - p[0], p[1]]));
  // reflejo a través del doblez, con el dorso puesto del derecho
  const A = 1 - 2 * nx * nx, B = -2 * nx * ny, C = 1 - 2 * ny * ny;
  const matriz = corrido => `matrix(${-A},${-B},${B},${C},${lomo + A * w + 2 * k * nx - corrido},${B * w + 2 * k * ny + corrido * .6})`;
  dorso.style.transform = matriz(0); borde.style.transform = matriz(5);
  const curva = Math.sin(Math.PI * avance()), largo = 3 * h;
  const franja = (e, x0, y0, ang, tam) => { e.style.height = largo + 'px'; e.style.transform = `translate(${x0}px,${y0}px) rotate(${ang}rad) translateY(${-largo / 2}px) scaleX(${Math.max(1, tam) / 100})`; };
  franja(sombra, mx, my, Math.atan2(ny, nx), Math.min(l * .35, w * .2)); sombra.style.opacity = curva;
  franja(dorso.lastElementChild, w - mx, my, Math.atan2(ny, -nx), Math.min(l * .5, w * .45)); dorso.lastElementChild.style.opacity = .25 + .75 * curva;
}
function impresa(p, par) { // el número que lleva la página de papel
  const x = t(), a = Math.max(1, p - 2), b = Math.min(64, p - 1);
  if (p < 3 && !(par && p === 2 && b > 0)) return x.tapa; if (p > 66 && !par) return x.contratapa;
  return `${par && p > 2 && p < 66 ? x.paginas(a, b) : `${x.pagina} ${p === 2 ? 1 : Math.min(64, a)}`} ${x.de} 64`;
}
const aLaVista = () => foco ? [foco] : [izquierda(pag), derecha(pag)].filter(existe);
function controles() {
  const x = t(), n = foco || pag, par = !foco && pag > 1 && existe(pag + 1), f = rev.real ? impresa(n, par) : `${par ? x.paginas(pag, pag + 1) : `${x.pagina} ${n}`} ${x.de} ${rev.paginas}`;
  $('l-pag').textContent = enTexto ? enTexto.rot.replace(/<[^>]+>/g, '') : f;
  $('ant').disabled = enTexto ? !vecino(-1) : pag <= 1; $('sig').disabled = enTexto ? !vecino(1) : !existe(foco ? foco + 1 : siguiente(pag));
  $('b-marca').setAttribute('aria-pressed', aLaVista().some(p => G.marcas[`${rev.clave}-${p}`]));
}
function asentar() {
  (G.ultimas ||= {})[rev.tipo] = [rev.n, foco || pag];
  preparar(); guardar(); const h = '#' + dirDe(rev, foco || pag); if (location.hash !== h) history.replaceState(null, '', location.pathname + location.search + h);
}
function mostrar(p) { cancelAnimationFrame(cuadro); giro = viaje = null; pag = inicioDe(p); if (foco) { foco = p; z = zCerca; } px = 0; py = 1e6; pintar(); asentar(); }
// Lleva la hoja hasta un lado: fin = 1 (sin girar) o -1 (dada vuelta).
function soltar(fin) {
  const g = giro, x0 = g.x, y0 = g.y, t0 = performance.now(), dur = quieto.matches ? 0 : 240 + 330 * Math.abs(fin - x0);
  const paso = ahora => {
    const u = dur ? Math.min(1, Math.max(0, (ahora - t0) / dur)) : 1, s = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
    if (u >= 1) { giro = null; quedar(fin < 0 ? g.b : g.a, g); pintar(); asentar(); return; }
    g.x = x0 + (fin - x0) * s; g.y = y0 * (1 - s) - g.vuelo * Math.sin(Math.PI * s) * (g.base ? 1 : -1);
    pintar(); cuadro = requestAnimationFrame(paso);
  };
  cancelAnimationFrame(cuadro); cuadro = requestAnimationFrame(paso);
}
function quedar(p, g) { if (foco && p !== pag) foco = p === g.b ? p : Math.min(derecha(p), rev.paginas); if (p !== pag) pedida = p; pag = p; }
function terminar() {
  if (viaje) { cancelAnimationFrame(cuadro); const v = viaje; viaje = null; v.fin(); }
  if (giro) { cancelAnimationFrame(cuadro); const g = giro; giro = null; quedar(g.destino, g); }
}
// Lleva la mirada de un punto a otro del libro abierto: acercarse, alejarse o pasar a la página de al lado.
function viajar(nz, nx, ny, fin) {
  const z0 = z, x0 = px, y0 = py, t0 = performance.now(), dur = quieto.matches ? 0 : 300;
  viaje = { fin: () => { z = nz; px = nx; py = ny; fin?.(); } };
  const paso = ahora => {
    const u = dur ? Math.min(1, Math.max(0, (ahora - t0) / dur)) : 1, s = 1 - (1 - u) ** 3;
    if (u >= 1) { const v = viaje; viaje = null; v.fin(); pintar(); asentar(); return; }
    z = z0 + (nz - z0) * s; px = x0 + (nx - x0) * s; py = y0 + (ny - y0) * s; pintar(); cuadro = requestAnimationFrame(paso);
  };
  cancelAnimationFrame(cuadro); cuadro = requestAnimationFrame(paso);
}
function acercarse(p) { terminar(); z *= medida; medida = 1; foco = pedida = p; viajar(zCerca, corrido(p), 1e6); }
function alejarse() { terminar(); if (foco) viajar(grande(pag), 0, 0, () => { foco = 0; z = 1; }); else acercar(1, 0, 0); }
function pasar(dir) {
  if (enTexto) { const v = vecino(dir); if (v) lectura(v); return; }
  terminar(); document.activeElement?.closest?.('#libro') && mesa.focus({ preventScroll: true });
  if (foco) {
    z = zCerca; py = 1e6; const v = foco + dir;
    if (!existe(v)) { pintar(); return; }
    if (inicioDe(v) === pag) { px = corrido(foco); foco = pedida = v; viajar(zCerca, corrido(v), 1e6); return; }
  }
  const p = dir > 0 ? siguiente(pag) : anterior(pag);
  if (!existe(p) || (dir < 0 && pag === 1)) { pintar(); return; }
  if (z > 1 && !foco) { px = dir > 0 ? 1e6 : -1e6; py = 1e6; }
  giro = { a: dir > 0 ? pag : p, b: dir > 0 ? p : pag, x: dir, y: 0, base: 1, vuelo: .14, destino: p }; soltar(-dir);
}

/* ---------- Acercar ---------- */
function acercar(nz, x, y) { // x, y: punto de la mesa que no debe moverse
  terminar(); nz = Math.max(1, Math.min(4, nz));
  const cx = x - W / 2, cy = y - H / 2, k = nz / z; px = cx - (cx - px) * k; py = cy - (cy - py) * k; z = nz;
  if (z === 1) px = py = 0; pintar();
}
const paginaEn = x => sola(pag) ? pag : x < W / 2 ? pag : pag + 1;
const alternar = (x, y) => { if (foco || z > 1.02) alejarse(); else if (chico) acercarse(paginaEn(x)); else acercar(1.7, x, y); };

/* ---------- Dedos y ratón ---------- */
const dedos = new Map(); let gesto = null, toque = 0, espera;
const punto = e => { const r = mesa.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
mesa.addEventListener('pointerdown', e => {
  if (e.button) return; ajustes(false); if (e.target.closest('textarea')) return;
  dedos.set(e.pointerId, punto(e)); const p = [...dedos.values()];
  if (p.length === 1) { if (giro || viaje) { terminar(); pintar(); } gesto = { tipo: '', x: p[0].x, y: p[0].y, px, py, hora: e.timeStamp, activo: !!e.target.closest('a,button,canvas'), id: e.pointerId }; }
  else if (p.length === 2) { terminar(); gesto = { tipo: 'pinza', d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, z }; pintar(); }
});
mesa.addEventListener('pointermove', e => {
  if (!dedos.has(e.pointerId) || !gesto) return; dedos.set(e.pointerId, punto(e)); const p = [...dedos.values()];
  if (gesto.tipo === 'pinza') {
    if (p.length < 2) return; const mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
    px += mx - gesto.mx; py += my - gesto.my; gesto.mx = mx; gesto.my = my; acercar(gesto.z * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / gesto.d, mx, my); return;
  }
  const dx = p[0].x - gesto.x, dy = p[0].y - gesto.y;
  if (!gesto.tipo) {
    if (Math.hypot(dx, dy) < 8) return;
    try { mesa.setPointerCapture(e.pointerId); } catch { /* el dedo ya se levantó */ } // desde aquí es un arrastre y no un toque
    const v = foco + (dx < 0 ? 1 : -1);
    if (z > 1.02 && !(cercaYa() && Math.abs(dx) > Math.abs(dy))) gesto.tipo = 'mover';
    else if (foco && existe(v) && inicioDe(v) === pag) { document.activeElement?.closest?.('#libro') && mesa.focus({ preventScroll: true }); gesto.tipo = 'lado'; gesto.va = v; }
    else {
      const dir = dx < 0 ? 1 : -1, q = dir > 0 ? siguiente(pag) : anterior(pag);
      if (Math.abs(dy) > Math.abs(dx) || !existe(q) || (dir < 0 && pag === 1)) { gesto.tipo = 'nada'; return; }
      document.activeElement?.closest?.('#libro') && mesa.focus({ preventScroll: true });
      gesto.tipo = 'hoja'; gesto.dir = dir; giro = { a: dir > 0 ? pag : q, b: dir > 0 ? q : pag, x: dir, y: 0, base: gesto.y > H / 2 ? 1 : 0, vuelo: 0, destino: pag };
    }
  }
  if (gesto.tipo === 'lado') { const [m, n] = [corrido(foco), corrido(gesto.va)]; px = Math.max(Math.min(m, n), Math.min(Math.max(m, n), m + dx)); pintar(); }
  if (gesto.tipo === 'mover') { px = gesto.px + dx; py = gesto.py + dy; pintar(); }
  if (gesto.tipo === 'hoja' && giro) {
    gesto.f = Math.max(0, Math.min(1, -dx * gesto.dir / (foco ? W * .8 : ancho * 1.7))); giro.x = gesto.dir * (1 - 2 * gesto.f);
    giro.y = Math.max(-.45, Math.min(.45, dy / (alto * z))) - .05 * Math.sin(Math.PI * gesto.f) * (giro.base ? 1 : -1); pintar();
  }
});
const levantar = e => {
  if (!dedos.delete(e.pointerId) || !gesto) return; const g = gesto;
  if (g.tipo === 'pinza') { if (dedos.size === 0) { gesto = null; if (foco && z < zCerca * .85) alejarse(); else if (foco && z < zCerca * 1.12) viajar(zCerca, corrido(foco), py); else if (z < 1.1) acercar(1, 0, 0); } else { const p = [...dedos.values()][0]; gesto = { tipo: 'mover', x: p.x, y: p.y, px, py }; } return; }
  gesto = null;
  if (g.tipo === 'lado') { const dx = px - corrido(foco); if (e.type !== 'pointercancel' && (Math.abs(dx) > W * .22 || (e.timeStamp - g.hora < 300 && Math.abs(dx) > 14))) foco = pedida = g.va; viajar(zCerca, corrido(foco), py); }
  else if (g.tipo === 'hoja' && giro) {
    const rapido = e.timeStamp - g.hora < 300 && g.f > .06, pasa = e.type !== 'pointercancel' && (g.f > .3 || rapido), fin = pasa ? -g.dir : g.dir;
    giro.destino = fin < 0 ? giro.b : giro.a; soltar(fin);
  } else if (!g.tipo && !g.activo && e.type === 'pointerup') {
    if (chico && !foco && z <= 1.02) { if (pag === 1) pasar(1); else acercarse(paginaEn(g.x)); return; }
    if (e.timeStamp - toque < 320) { toque = 0; clearTimeout(espera); alternar(g.x, g.y); return; }
    toque = e.timeStamp; const dir = g.x > W * .8 ? 1 : g.x < W * .2 ? -1 : 0; // un toque en el borde pasa la hoja
    if ((z <= 1.02 || cercaYa()) && dir) espera = setTimeout(() => rev && pasar(dir), 330);
  }
};
mesa.addEventListener('pointerup', levantar); mesa.addEventListener('pointercancel', levantar);
mesa.addEventListener('dragstart', e => e.preventDefault());
mesa.addEventListener('wheel', e => { if (e.target.closest('textarea:focus')) return; e.preventDefault(); const p = punto(e); if (e.ctrlKey || e.metaKey) acercar(z * Math.exp(-e.deltaY / 200), p.x, p.y); else if (z > 1.02) { px -= e.deltaX; py -= e.deltaY; pintar(); } }, { passive: false });
mesa.addEventListener('scroll', () => { mesa.scrollTop = mesa.scrollLeft = 0; });

/* ---------- Letra grande ---------- */
const vecino = dir => rev.secs[rev.secs.indexOf(enTexto) + dir];
function lectura(s) {
  const antes = enTexto; enTexto = s; $('lectura').hidden = !s; mesa.hidden = !!s; $('b-zoom').hidden = !!s;
  if (!s) { $('lectura').replaceChildren(); if (antes && rev) { refrescar(); medir(); } return; }
  const v = vecino(1); $('lectura').innerHTML = s.b.join('') + `<div class="botones">${v ? `<button class="lleno" data-a="lec-sig">${t().siguienteSec(esc(v.tit))}</button>` : ''}<button class="linea" data-a="lec-no">${t().paginaImpresa}</button></div>`;
  hidratar($('lectura')); $('lectura').scrollTop = 0; pag = inicioDe(s.pagina); asentar(); controles();
}
const seccionAqui = () => [...rev.secs].reverse().find(s => s.pagina <= derecha(pag)) || rev.secs[0];
function ajustes(ver) {
  const a = $('ajustes'); a.hidden = !ver; $('b-pdf').setAttribute('aria-expanded', false); $('b-letra').setAttribute('aria-expanded', ver); if (!ver) return; const x = t();
  a.innerHTML = `<button class="lleno" data-a="lectura">${enTexto ? x.paginaImpresa : x.letraGrande}</button>
  ${enTexto ? `<div class="fila"><span>${x.tamano}</span><button data-a="letra" data-v="-2" aria-label="${x.achicar}">A−</button><button data-a="letra" data-v="2" aria-label="${x.agrandar}">A+</button></div>` : ''}
  <div class="fila" role="group" aria-label="${x.papel}"><span>${x.papel}</span>${Object.entries(x.papeles).map(([k, n]) => `<button data-a="papel" data-v="${k}" aria-pressed="${G.papel === k}">${n}</button>`).join('')}</div>
  <div class="fila" role="group" aria-label="${x.idioma}"><span>${x.idioma}</span>${[['es', 'Español'], ['pt', 'Português']].map(([k, n]) => `<button data-a="lang" data-v="${k}" aria-pressed="${G.lang === k}">${n}</button>`).join('')}</div>`;
}

/* ---------- Contenido y búsqueda ---------- */
const nombrePag = p => rev.real ? impresa(p).replace(/ \S+ 64$/, '') : `${t().pagina} ${p}`;
function panel(ver) { $('panel').hidden = !ver; $('b-indice').setAttribute('aria-expanded', ver); if (ver) pintarPanel(); }
function pintarPanel() {
  const x = t(), ms = Object.keys(G.marcas).filter(m => m.startsWith(rev.clave + '-')).map(m => +m.split('-')[1]).filter(existe).sort((a, b) => a - b);
  $('p-cuerpo').innerHTML = (ms.length ? `<h2>${x.tusMarcas}</h2><div class="p-marcas">${ms.map(p => `<button data-a="pag" data-v="${p}">${nombrePag(p)}</button>`).join('')}</div>` : '') + `<ol class="contenido">${itemsHtml(rev, 'pag')}</ol>` +
    (!rev.real ? `<h2>${x.paginasT}</h2><div class="p-minis">${rev.html.map((h, i) => `<div class="mp" ${inicioDe(i + 1) === pag ? 'data-aqui' : ''}><div class="mini" inert><div>${h.replace(/data-(a|txt|juego)=/g, 'data-x=')}</div></div><button data-a="pag" data-v="${i + 1}" aria-label="${x.pagina} ${i + 1}">${i + 1}</button></div>`).join('')}</div>` : '');
  Q('.mini textarea,.mini canvas', $('p-cuerpo')).forEach(e => e.tagName === 'CANVAS' && ponerPintura(e));
}
function buscar() {
  const q = llano(conFecha($('buscar').value)), res = $('p-res'); $('p-cuerpo').hidden = q.length > 1; res.hidden = q.length < 2; if (q.length < 2) return;
  rev.planas ||= rev.html.map((h, i) => { if (rev.real) h = rev.secs.find(s => s.pagina === i + 1)?.b.join(' ') || ''; const e = document.createElement('div'); e.innerHTML = h.replace(/<\/(p|h\d|li|div|small|span|button)>/g, '$& ').replace(/^<div class="pag[^>]*><p class="p-cab-i">.*?<\/p>/, '').replace(/<p class="p-pie">.*?<\/p>/, '').replace(/<img [^>]*>/g, ''); return e.textContent.replace(/\s+/g, ' ').trim(); });
  const re = agujaDe(q), r = rev.planas.map((s, i) => { const l = llano(s), k = l.search(re); return k < 0 ? '' : `<button data-a="pag" data-v="${i + 1}"><b>${nombrePag(i + 1)}</b><span>${trozo(s, l.indexOf(q, k), q.length)}</span></button>`; }).join('');
  res.innerHTML = r || `<p>${t().nadaAqui}</p>`;
}

/* ---------- Buscar por fecha ---------- */
const cal = $('calendario'); let dia = '', mes = 0;
function calendario(d, m) { // d: día elegido; m: mes a la vista. Se muestra lo del domingo y del lunes que caen ese día o después
  const x = t(), tipo = rev ? rev.tipo : vista, dos = n => String(n).padStart(2, '0'); dia = d; mes = m;
  const largo = new Date(2027, m + 1, 0).getDate(), hueco = (new Date(2027, m, 1).getDay() + 6) % 7;
  const casilla = i => { const f = `2027-${dos(m + 1)}-${dos(i)}`, s = (hueco + i - 1) % 7, hay = (s === 6 && tipo !== 'm') || (s === 0 && (tipo === 'm' || !tipo)); return `<button data-a="dia" data-v="${f}" class="${hay ? 'hay' : ''}" aria-pressed="${f === d}" aria-label="${x.diasL[s]} ${fechaL(f)}">${i}</button>`; };
  const l = D[G.lang].l.find(o => o.fecha >= d), k = D[G.lang].m.l.findIndex(o => o.fecha >= d) + 1, o = k && M(k);
  const fila = (v, tit, sub) => `<li><button data-a="a-fecha" data-v="${v}"><strong>${tit}</strong><small>${sub}</small></button></li>`;
  const dom = l && !(tipo === 'm') ? `<h3>${x.domingo} ${fechaL(l.fecha)}</h3><p>${esc(l.tema)}</p><ol>${tipo !== 'k' ? fila(`expositor-p${l.n + 14}`, x.enExp(l.n + 12), x.estudio) + fila(`clase-${l.n}`, x.guiaDe, x.estudio) : ''}${tipo === 'k' || !tipo ? fila(`ninos-${l.n}`, x.ninosSub, x.ninosC) : ''}</ol>` : '';
  const lun = o && (tipo === 'm' || !tipo) ? `<h3>${x.lunesD} ${fechaL(o.fecha)}</h3><p>${o.libre ? x.reunion : esc(o.t)}</p><ol>${fila(`mujeres-p${paginaLunes(k) + 2}`, x.enExp(paginaLunes(k)), x.mujeres)}</ol>` : '';
  cal.setAttribute('aria-label', x.porFecha);
  cal.innerHTML = `<div class="cal-cab"><h2>${x.porFecha}</h2><button class="ico" data-a="cal-cerrar" aria-label="${x.cerrar}">${ico('x')}</button></div>
  <div class="cal-mes"><button class="ico" data-a="mes" data-v="-1" aria-label="${x.mesAntes}" ${m ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><strong role="status">${x.meses[m]} 2027</strong><button class="ico" data-a="mes" data-v="1" aria-label="${x.mesDespues}" ${m < 11 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
  <div class="cal-dias">${x.dias.map(s => `<i aria-hidden="true">${s}</i>`).join('')}${'<span></span>'.repeat(hueco)}${Array.from({ length: largo }, (_, i) => casilla(i + 1)).join('')}</div>
  <div class="cal-res" aria-live="polite">${(l && o && o.fecha < l.fecha ? lun + dom : dom + lun) || `<p>${x.sinFecha}</p>`}</div>`;
}
cal.addEventListener('click', e => { if (e.target === cal) cal.close(); });

/* ---------- Dar la clase: pasos grandes con reloj ---------- */
let C = null, tic = null, volverA = null; const clase = $('clase'), lamina = $('lamina');
function abrirClase(tipo) {
  const l = L(rev.n), x = t(); let pasos; const u = a => a.join('');
  if (tipo === 'ninos') { const k = l.ninos; pasos = [[x.bienvenida, 3, P_(k.bie) + `<p class="dig">“${esc(k.dig)}”</p>`], [x.canto, 3, cantoHtml(k)], [x.historia, 10, h3(esc(l.t1)) + u(parr(k.h1)) + h3(esc(l.t2)) + u(parr(k.h2)) + caja(P_(k.nota))], [x.versiculo, 4, u(versoNinos(k))], [x.actividad, 7, P_(k.act)], [x.cierre, 3, u(repaso(k)) + `<p class="dig">“${esc(k.fin)}”</p>`]]; }
  else {
    const d = profDe(l); if (!d) return; const { p, lg } = d, y = T[lg];
    const pt = k => P_(p[k + '_frase'], lg, 'idea') + u(parr(p[k + '_contenido'], lg)) + h3(y.leer) + `<p class="refs">${p[k + '_textos'].map(s => citas(esc(s), lg, true)).join(' · ')}</p>` + h3(y.ejemplo) + P_(p[k + '_ejemplo'], lg) + h3(y.refuerzo) + P_(p[k + '_refuerzo'], lg) + h3(y.aplicacion) + P_(p[k + '_aplicacion'], lg);
    pasos = [[y.inicio, 5, P_(p.pregunta, lg, 'abre') + (p.puente ? P_(p.puente, lg) : '') + u(parr(p.explicacion, lg))], [d.l.t1, 15, pt('t1')], [d.l.t2, 15, pt('t2')], [y.cierre, 10, h3(y.preguntas) + u(respuestas(d)) + h3(y.actividad) + P_(p.actividad, lg) + h3(y.reflexion) + P_(p.reflexion, lg) + `<blockquote>${esc(d.l.ver)} <cite>${esc(d.l.vref)}</cite></blockquote>`]];
  }
  C = { pasos, i: 0, resto: pasos.map(p => p[1] * 60), corre: false }; volverA = document.activeElement; clase.hidden = false; $('lector').inert = true; pintarClase();
}
const mmss = s => (s < 0 ? '+' : '') + Math.floor(Math.abs(s) / 60) + ':' + String(Math.abs(s) % 60).padStart(2, '0');
function pintarClase() {
  const x = t(), [tit, , html] = C.pasos[C.i], ult = C.i === C.pasos.length - 1; clase.setAttribute('aria-label', x.darClase);
  clase.innerHTML = `<div class="c-cab"><button class="ico" data-a="c-salir" aria-label="${x.salir}">${ico('x')}</button><p>${x.paso(C.i + 1, C.pasos.length)}</p><button class="reloj" data-a="c-reloj"></button></div><div class="avance" aria-hidden="true">${C.pasos.map((p, i) => `<i style="flex:${p[1]}" class="${i < C.i ? 'ya' : i === C.i ? 'es' : ''}"></i>`).join('')}</div>
  <div class="c-hoja" tabindex="-1"><h1>${esc(tit)}</h1>${html}</div><div class="c-pie"><button class="linea" data-a="c-mover" data-v="-1" ${C.i ? '' : 'disabled'}>${x.atras}</button><button class="lleno" data-a="${ult ? 'c-salir' : 'c-mover'}" data-v="1">${ult ? x.terminar : `${x.seguir}: ${esc(C.pasos[C.i + 1][0])}`}</button></div>`;
  pintarReloj(); clase.querySelector('.c-hoja').focus({ preventScroll: true });
}
function pintarReloj() { const b = clase.querySelector('.reloj'); if (!b) return; const s = C.resto[C.i]; b.innerHTML = `<b>${mmss(s)}</b><small>${C.corre ? t().pausar : t().empezar}</small>`; b.classList.toggle('pasado', s < 0); }
function correr(si) { C.corre = si; clearInterval(tic); C.t = Date.now(); if (si) tic = setInterval(() => { const d = Math.floor((Date.now() - C.t) / 1000); if (!d) return; C.t += d * 1000; const a = C.resto[C.i]; C.resto[C.i] -= d; if (a > 0 && a - d <= 0) avisar(t().tiempo); pintarReloj(); }, 250); pintarReloj(); }
function cerrarClase() { clearInterval(tic); C = null; clase.hidden = true; clase.innerHTML = ''; $('lector').inert = false; volverA?.focus?.({ preventScroll: true }); }
function cerrarCapas() { if (cal.open) cal.close(); if (C) cerrarClase(); lamina.hidden = true; ajustes(false); }

/* ---------- Descargas, avisos y copiar ---------- */
let bajar = null;
const mostrarBajar = () => Q('[data-descarga]').forEach(b => { b.hidden = !bajar; });
// Fuera de Claude el archivo se entrega directo: en el teléfono con el menú de compartir (imprimir, guardar, WhatsApp) y en el computador como descarga.
const directo = { save: async ({ filename, data }) => {
  const f = new File([data], filename, { type: data.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') throw e; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
} };
(async () => { try { bajar = window.claude ? await window.claude.use?.('downloads') || null : directo; } catch { bajar = null; } mostrarBajar(); })();
async function salvar(nombre, blob, listo = t().guardada) { try { await bajar.save({ filename: nombre, data: blob }); avisar(listo); } catch (e) { if (e?.name !== 'AbortError') avisar(t().noGuarda); } }
/* PDF para imprimir. Cada archivo de pdf/ trae varias semanas seguidas, una tras otra;
   indice.json dice cuánto mide cada una, y de ahí se saca solo la que se pide. */
const PDFS = { c: ['guia', 'expositor'], e: ['expositor', 'guia'], k: ['maestro', 'hojas'], m: ['mujeres'] }, trozos = {};
const traer = (ruta, como) => (trozos[ruta] ||= fetch(ruta).then(r => { if (!r.ok) throw new Error(ruta); return r[como](); }).catch(e => { delete trozos[ruta]; throw e; }));
async function pdfDe(tipo, n) {
  const clave = `${tipo}-${G.lang}`, partes = (await traer('pdf/indice.json', 'json'))[clave];
  let i = n - 1, j = 0; while (i >= partes[j].length) i -= partes[j++].length;
  const desde = partes[j].slice(0, i).reduce((a, b) => a + b, 0), todo = await traer(`pdf/${clave}-${j + 1}.bin`, 'arrayBuffer');
  return new Blob([todo.slice(desde, desde + partes[j][i])], { type: 'application/pdf' });
}
const semanaDe = (tipo, n) => tipo === 'm' ? `${t().lunesD} ${fechaL(M(n).fecha)}` : `${t().leccion} ${n} · ${fechaL(L(n).fecha)}`;
const botonesPdf = (tipo, n) => PDFS[tipo].map(k => `<button class="linea" data-a="pdf" data-v="${k}-${n}">${ico('imprimir')}${t().pdfs[k]}</button>`).join('');
const seccionPdf = (tipo, n) => `<section class="pliego menor" data-descarga ${bajar ? '' : 'hidden'}><h2>${t().pdfT}</h2><p class="pdf-de">${semanaDe(tipo, n)}</p><div class="botones">${botonesPdf(tipo, n)}</div></section>`;
function menuPdf() {
  const n = rev.n || (enTexto || seccionAqui()).n || proxima(rev.tipo === 'm' ? D[G.lang].m.l : D[G.lang].l);
  ajustes(true); $('b-letra').setAttribute('aria-expanded', false); $('b-pdf').setAttribute('aria-expanded', true);
  $('ajustes').innerHTML = `<div class="m-pdf">${bajar ? `<strong>${t().pdfT}</strong><p>${semanaDe(rev.tipo, n)}</p>${botonesPdf(rev.tipo, n)}` : ''}<button class="m-texto" data-a="resumen">${t().copiarR}</button></div>`;
  if (bajar) PDFS[rev.tipo].forEach(k => pdfDe(k, n).catch(() => {})); // se van trayendo, para entregarlos apenas los pidan
}
function avisar(s) { const a = $('aviso'); a.textContent = s; a.classList.add('ver'); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove('ver'), 2600); }
async function copiar(s) {
  let ok = false; try { await navigator.clipboard.writeText(s); ok = true; } catch { const a = Object.assign(document.createElement('textarea'), { value: s, readOnly: true }); a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { /* nada */ } a.remove(); }
  avisar(ok ? t().copiado : t().noCopio);
}
function resumen() {
  const x = t(), s = enTexto || seccionAqui();
  if (rev.real && !s.n) return `*${rev.titulo}*\n${rev.tipo === 'e' ? x.indiceC : x.cadaLunes}`;
  if (rev.tipo === 'm') { const m = M(s.n), c = `*${x.mujeres} 2027*\n${x.lunesD} ${fechaL(m.fecha)}\n\n`; return m.libre ? `${c}${x.reunion}\n${x.libre}` : `${c}*${m.t}*\n${x.lectura}: ${m.lec}\n\n${m.l.map((p, j) => `${j + 1}. ${p.t} (${p.a})`).join('\n')}\n\n${x.cristo}: ${m.cristo}`; }
  const l = L(rev.n || s.n), k = l.ninos; if (rev.tipo === 'k') return `*${x.ninosC} 2027, ${x.leccion.toLowerCase()} ${l.n}*\n${x.domingo} ${fechaL(l.fecha)}\n\n*${l.tema}*\n${l.per}\n${x.lectura}: ${l.lec}\n\n${x.verdad}: ${k.verdad}\n\n1. ${l.t1}\n2. ${l.t2}\n\n${x.materiales}: ${k.mat}`;
  return `*${x.estudio} 2027, ${x.leccion.toLowerCase()} ${l.n}*\n${x.domingo} ${fechaL(l.fecha)}\n\n*${l.tema}*\n${l.per}\n${x.lectura}: ${l.lec}\n\n1. ${l.t1}\n2. ${l.t2}\n\n${x.preguntas}:\n${l.q.map(q => '• ' + q).join('\n')}\n\n_“${l.ver}”_ ${l.vref}`;
}

/* ---------- Toques ---------- */
const saltar = p => { panel(false); if (enTexto) lectura(null); const h = dirDe(rev, p); if (location.hash === '#' + h) return; ir(h); };
function cambiarIdioma(lg) {
  const id = () => { ponerTextos(); const x = rev, s = x && (enTexto || seccionAqui()), leia = !!enTexto, p1 = pag === 1, aqui = pag; if (!x) { pintarInicio(); return; }
    const r = numero(x.tipo, x.n), q = r.secs.find(y => y.id === s.id); lectura(null); abrir(r, x.real ? aqui : p1 ? 1 : q.pagina); if (leia) lectura(q); };
  G.lang = lg; guardar(); ajustes(false); if (D[lg]) id(); else cargar(lg).then(id, fallo);
}
const A = {
  'clase-n': v => ir(`${LIBRO[rev ? rev.tipo : vista]}-${v}`), ir: v => ir(v), pag: v => saltar(+v),
  'pag-n': v => ir(vista === 'm' ? `mujeres-p${v}` : `${LIBRO[vista]}-${proxima(D[G.lang].l)}-p${v}`),
  lang: v => cambiarIdioma(v), papel: v => { ponerPapel(v); ajustes(true); }, letra: v => { G.letra = Math.max(17, Math.min(37, G.letra + +v)); guardar(); ponerLetra(); },
  lectura: () => { ajustes(false); lectura(enTexto ? null : seccionAqui()); }, 'lec-no': () => lectura(null), 'lec-sig': () => lectura(vecino(1)),
  'prof-es': (v, b) => { b.disabled = true; cargar('es').then(() => { const n = rev.n, leia = !!enTexto; profVe[n] = 1; const r = numero('c', n), s = r.secs.find(y => y.id === 'profesor'); lectura(null); abrir(r, s.pagina); if (leia) lectura(s); }, () => { b.disabled = false; avisar(t().error); }); },
  clase: v => abrirClase(v), 'c-salir': () => cerrarClase(), 'c-reloj': () => correr(!C.corre), 'c-mover': v => { C.i += +v; C.t = Date.now(); pintarClase(); },
  estud: () => { const n = claveEstud(rev.tipo, rev.n); if (G.estud[n]) delete G.estud[n]; else G.estud[n] = 1; guardar(); Q('.estud').forEach(e => { e.innerHTML = estudHtml(n); }); },
  practicar: (v, b) => { const c = b.closest('.verso'); practicar(c, L(rev.n || enTexto.n), (+c.dataset.verso + 1) % 5); }, 'ver-pal': (v, b) => { const c = b.closest('.verso'); c.vistas.add(+v); practicar(c, L(rev.n || enTexto.n), +c.dataset.verso, c.vistas); },
  color: v => { color = +v; Q('.paleta [data-a=color]').forEach(e => e.setAttribute('aria-pressed', +e.dataset.v === color)); },
  undo: () => { G.pint[rev.n]?.pop(); cambiarPintura(rev.n); }, limpiar: () => { delete G.pint[rev.n]; cambiarPintura(rev.n); },
  'g-dibujo': async () => (await pintura(rev.n)).toBlob(b => salvar(`${G.lang === 'pt' ? 'desenho' : 'dibujo'}-${rev.n}.png`, b)),
  lamina: (v, b) => {
    const x = t(), src = `hojas/${G.lang}-${rev.n}-${v}.png`, nom = v === 'a' ? x.hojaAn : x.hojaBn; foco = b; lamina.hidden = false; lamina.setAttribute('aria-label', nom);
    lamina.innerHTML = `<div class="c-cab"><button class="ico" data-a="l-cerrar" aria-label="${x.cerrar}">${ico('x')}</button><p>${nom}</p><button class="linea" data-a="pdf" data-descarga data-v="hojas-${rev.n}" ${bajar ? '' : 'hidden'}>${ico('imprimir')}PDF</button></div><div class="l-cuerpo"><img src="${src}" alt="${esc(L(rev.n).tema)}"></div>`; lamina.querySelector('button').focus();
  },
  // desde la entrada común cada puerta abre su app; si ya la tienes instalada, o sin internet, se abre aquí mismo, donde están tus notas
  puerta: v => { if (window.AppsICU && !suelta && navigator.onLine) location.href = `../${CARPETA[v]}/`; else ir(RUTA[v]); },
  instalar: async () => { instalador.prompt(); await instalador.userChoice; instalador = null; pintarInicio(); },
  fecha: () => {
    const s = rev && (enTexto || seccionAqui()), m = rev ? rev.tipo === 'm' : vista === 'm', a = m ? D[G.lang].m.l : D[G.lang].l, f = a[(rev?.n || s?.n || proxima(a)) - 1].fecha;
    calendario(f, +f.slice(5, 7) - 1); cal.showModal(); cal.querySelector('[aria-pressed=true]')?.focus();
  },
  dia: v => { calendario(v, mes); cal.querySelector(`[data-v="${v}"]`).focus(); },
  mes: v => { calendario(dia, mes + +v); (cal.querySelector(`[data-a=mes][data-v="${v}"]:enabled`) || cal.querySelector('[data-a=mes]:enabled')).focus(); },
  'cal-cerrar': () => cal.close(), 'a-fecha': v => { cal.close(); panel(false); if (enTexto) lectura(null); ir(v); },
  resumen: () => { copiar(resumen()); ajustes(false); },
  pdf: async (v, b) => {
    const [k, n] = v.split('-'), x = t(); b.disabled = true; avisar(x.pdfYa);
    try { const f = await pdfDe(k, +n); await salvar(`${x.pdfs[k]} - ${semanaDe(k === 'mujeres' ? 'm' : 'c', +n).replace(' ·', ',')} 2027.pdf`, f, x.pdfListo); } catch { avisar(x.pdfNo); }
    b.disabled = false;
  },
  'l-cerrar': () => { lamina.hidden = true; volverA?.focus?.({ preventScroll: true }); },
  recargar: () => partir()
};
for (const k in JA) A[k] = (v, b) => { const l = L(rev.n), j = JA[k](juegoDe(l), v); Q(`[data-juego="${j}"]`).forEach(e => { if (!e.closest('.mini')) e.innerHTML = JUEGOS[j](l); }); if (k === 'sopa') document.querySelector(`#libro [data-a=sopa][data-v="${v}"]`)?.focus({ preventScroll: true }); };
document.addEventListener('click', e => {
  const cv = e.target.closest('canvas[data-pinta]');
  if (cv && !e.target.closest('.mini')) { const r = cv.getBoundingClientRect(), n = cv.dataset.pinta, P = PZ[n]; if (P) { (G.pint[n] ||= []).push([Math.floor((e.clientX - r.left) / r.width * P.w), Math.floor((e.clientY - r.top) / r.height * P.h), color]); cambiarPintura(n); } return; }
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b);
});
document.addEventListener('input', e => {
  const k = e.target.dataset.txt; if (k) { if (e.target.value) G.txt[k] = e.target.value; else delete G.txt[k]; guardar(); }
  else if (e.target.id === 'busca-todo') { busca = e.target.value; pintarEstante(); } else if (e.target.id === 'buscar') buscar();
});
$('ant').onclick = () => pasar(-1); $('sig').onclick = () => pasar(1); $('b-zoom').onclick = () => { if (chico && !foco && z <= 1.02) acercarse(inicioDe(pedida) === pag ? pedida : pag); else alternar(W / 2, 0); };
$('cerrar').onclick = () => ir(RUTA[rev?.tipo] || ''); $('b-pdf').onclick = () => { panel(false); if ($('b-pdf').getAttribute('aria-expanded') === 'true') ajustes(false); else menuPdf(); };
$('b-indice').onclick = () => { ajustes(false); panel($('panel').hidden); }; $('p-cerrar').onclick = () => { panel(false); $('b-indice').focus(); };
$('b-letra').onclick = () => { panel(false); ajustes($('ajustes').hidden); };
$('b-marca').onclick = () => {
  const ps = aLaVista().map(p => `${rev.clave}-${p}`), si = ps.filter(k => G.marcas[k]);
  if (si.length) si.forEach(k => delete G.marcas[k]); else { G.marcas[enTexto ? `${rev.clave}-${enTexto.pagina}` : ps[0]] = 1; avisar(t().marcadaA); }
  guardar(); if (enTexto) controles(); else pintar();
};
addEventListener('keydown', e => {
  if (cal.open) return;
  if (e.key === 'Escape') { if (!lamina.hidden) A['l-cerrar'](); else if (C) cerrarClase(); else if (!rev) return; else if (!$('panel').hidden) panel(false); else if (!$('ajustes').hidden) ajustes(false); else if (enTexto) lectura(null); else if (z > 1) alejarse(); else $('cerrar').click(); return; }
  if (!rev || !lamina.hidden || e.target.matches('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (C) { const n = C.i + (d || 0); if (d && e.key.startsWith('Arrow') && C.pasos[n]) { C.i = n; C.t = Date.now(); pintarClase(); } return; }
  if (!d || (enTexto && e.key.startsWith('Page'))) return; pasar(d); e.preventDefault();
});

/* ---------- Partida ---------- */
const ponerLetra = () => document.documentElement.style.setProperty('--letra', G.letra + 'px');
function ponerPapel(p) { G.papel = p; guardar(); document.documentElement.dataset.papel = p; document.querySelector('meta[name=theme-color]').content = p === 'noche' ? '#0b1226' : '#17243f'; }
function ponerTextos() {
  if (APP) document.title = t().apps[APP];
  const x = t(), s = (id, v) => { $(id).querySelector('span').textContent = v; }; document.documentElement.lang = G.lang === 'pt' ? 'pt-BR' : 'es';
  s('b-indice', x.contenido); s('ant', x.nav.antes); s('sig', x.nav.despues); s('b-marca', x.marcar); s('b-letra', x.letraB);
  $('cerrar').setAttribute('aria-label', x.volver); $('b-pdf').setAttribute('aria-label', x.imprimeC); $('p-fecha').setAttribute('aria-label', x.porFecha); mesa.setAttribute('aria-label', x.ayudaLibro); $('p-cerrar').setAttribute('aria-label', x.cerrar); $('buscar').placeholder = x.buscarEn; $('buscar').setAttribute('aria-label', x.buscarEn); $('panel').setAttribute('aria-label', x.contenido);
}
const fallo = () => { $('lector').hidden = true; inicio.hidden = false; inicio.innerHTML = `<div class="espera"><p>${t().error}</p><button class="lleno" data-a="recargar">${t().reintentar}</button></div>`; };
function partir() {
  ponerTextos(); inicio.innerHTML = `<div class="espera"><p>${t().cargandoR}</p></div>`;
  const letras = ['400 16px Alegreya', 'italic 400 16px Alegreya', '500 16px Alegreya', '800 16px Alegreya', '500 16px "Alegreya Sans"', '700 16px "Alegreya Sans"', '800 16px "Alegreya Sans"'].map(f => document.fonts.load(f).catch(() => {}));
  Promise.all([cargar(G.lang), ...letras]).then(() => { listo = true; segunDireccion(); }, fallo);
}
ponerLetra(); ponerPapel(['crema', 'noche'].includes(G.papel) ? G.papel : 'blanco');
new ResizeObserver(() => { if (rev && !enTexto && (mesa.clientWidth !== W || mesa.clientHeight !== H) && !document.activeElement?.matches('#libro textarea')) medir(); }).observe(mesa);
mesa.addEventListener('focusout', e => { if (e.target.matches('textarea')) setTimeout(() => { if (rev && !enTexto && (mesa.clientWidth !== W || mesa.clientHeight !== H)) medir(); }, 300); });
addEventListener('hashchange', segunDireccion);
partir();
window.__prueba = { numero, ir, pdfDe }; // usado por las pruebas
}
