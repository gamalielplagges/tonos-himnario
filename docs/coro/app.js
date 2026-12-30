// Carpeta del coro. El libro de papel es el mismo de la revista Unidos.
{
const $ = id => document.getElementById(id);
const dos = n => String(n).padStart(2, '0');
const quieto = matchMedia('(prefers-reduced-motion:reduce)');
const guardar = (k, v) => { try { localStorage.setItem('coro-' + k, v); } catch {} };
const leer = k => { try { return localStorage.getItem('coro-' + k); } catch { return null; } };
const el = (tag, texto, clase) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (clase) e.className = clase; if (tag === 'button') e.type = 'button'; return e; };
const PROPORCION = 11 / 8.5;
let PAGINAS = 4;           // portada, lista, partituras y contraportada: se calcula al cargar cantos.json
const VOCES = ['General', 'Soprano', 'Contralto', 'Tenor', 'Bajo'];
const TOCAR = 'M8 5l11 7-11 7z', PAUSA = 'M7 5h3v14H7zM14 5h3v14h-3z';

/* ---------- Contraseña ----------
   Todo el contenido está cifrado en c/ (AES-GCM) con una llave al azar. Esa llave viene en c/llave.json,
   cerrada con la contraseña (PBKDF2). c/indice dice qué archivo es cada nombre. Se arma con herramientas/coro.mjs.
   La llave se recuerda mientras la app esté abierta. Quien pidió antes recordarla en su teléfono la conserva hasta que toque Salir. */
let llave = null, indice = {};
const texto = b => new TextDecoder().decode(b);
const importar = b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']);
const descifrar = (b, nombre, k = llave) => crypto.subtle.decrypt({name: 'AES-GCM', iv: b.slice(0, 12), additionalData: new TextEncoder().encode(nombre)}, k, b.slice(12));
const traer = f => fetch(f).then(r => { if (!r.ok) throw r; return r.arrayBuffer(); });
const enC = f => { const n = indice[f]; if (!n) throw Error(`falta ${f}`); return `c/${n}`; };
const abrirArchivo = (b, f) => descifrar(b, f);
const leerArchivo = async f => abrirArchivo(await traer(enC(f)), f);
const urls = new Map();       // archivo -> promesa de su URL local
const urlDe = f => { if (!urls.has(f)) urls.set(f, leerArchivo(f).then(b => URL.createObjectURL(new Blob([b], {type: 'image/webp'}))).catch(e => { urls.delete(f); throw e; })); return urls.get(f); };
const chicas = [];            // página -> URL local de la hoja normal, cuando ya está
const chica = p => urlDe(`paginas/p${dos(p)}.webp`).then(u => chicas[p] = u);
const grande = p => urlDe(`paginas/g${dos(p)}.webp`);

/* ---------- Registro de ingresos ----------
   Cada vez que alguien abre la app se anota su nombre y la hora en una planilla privada (apps-script/Registro.gs).
   Si no hay internet, el ingreso espera en el teléfono y se envía la próxima vez. Nunca impide entrar. */
const REGISTRO = 'https://script.google.com/macros/s/AKfycbyLKVa773B9pq0j-EKCuyx6pp9gIOLxvjGifBtVh6O3vZz_QAynFCCK-gQAxyITg0V4/exec';
const pendientes = () => { try { const p = JSON.parse(leer('ingresos')); return Array.isArray(p) ? p : []; } catch { return []; } };
let enviando = false;
const enviarIngresos = async () => {
  if (enviando || !REGISTRO) return;
  enviando = true;
  try {
    for (let p; (p = pendientes()[0]);) {
      const d = await (await fetch(REGISTRO, {method: 'POST', body: JSON.stringify(p), keepalive: true})).json();   // sin cabeceras: así el navegador no pide permiso previo
      if (!d.success) break;
      guardar('ingresos', JSON.stringify(pendientes().filter(x => x.id !== p.id)));
    }
  } catch {} finally { enviando = false; }
};
const registrar = nombre => {
  try { if (sessionStorage.getItem('coro-registrado') === nombre) return enviarIngresos(); sessionStorage.setItem('coro-registrado', nombre); } catch {}
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  guardar('ingresos', JSON.stringify([...pendientes(), {id, nombre, cuando: Date.now()}].slice(-50)));
  enviarIngresos();
};
addEventListener('online', enviarIngresos);

const desbloqueada = new Promise(lista => {
  const cajas = () => ['sessionStorage', 'localStorage'].flatMap(c => { try { return [window[c]]; } catch { return []; } });
  const probar = async bytes => {
    const cifrado = await traer('c/indice'), k = await importar(bytes);
    try { indice = JSON.parse(texto(await descifrar(cifrado, 'indice', k))); } catch { return false; }
    llave = k;
    return true;
  };
  const limpio = t => t.replace(/\s+/g, ' ').trim();
  $('k-nombre').value = leer('nombre') || '';
  const entrar = () => {
    const nombre = limpio($('k-nombre').value);
    guardar('nombre', nombre); registrar(nombre);
    $('candado').hidden = true; $('inicio').hidden = false; lista();
  };
  const boton = $('k-form').querySelector('button');
  $('k-form').onsubmit = async e => {
    e.preventDefault();
    if (!/\p{L}.*\p{L}/u.test($('k-nombre').value)) { $('k-mal').textContent = 'Escribe tu nombre para entrar.'; $('k-nombre').focus(); return; }
    if (llave) { entrar(); return; }              // ya tenía la contraseña recordada: solo faltaba el nombre
    boton.disabled = true; boton.textContent = 'Abriendo…'; $('k-mal').textContent = '';
    try {
      const l = JSON.parse(texto(await traer('c/llave.json')));
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode($('k-clave').value.trim().normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
      const k = await crypto.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(l.sal.match(/../g), x => parseInt(x, 16)), iterations: l.vueltas}, base, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
      let bytes = null;
      try { bytes = await descifrar(Uint8Array.from(atob(l.llave), x => x.charCodeAt(0)), 'llave', k); } catch {}
      if (bytes && await probar(bytes)) {
        const g = JSON.stringify([...new Uint8Array(bytes)]);
        try { sessionStorage.setItem('coro-llave', g); } catch {}
        entrar(); return;
      }
      $('k-mal').textContent = 'Esa contraseña no es. Prueba otra vez.';
    } catch { $('k-mal').textContent = 'No se pudo abrir. Revisa tu conexión y prueba otra vez.'; }
    boton.disabled = false; boton.textContent = 'Entrar'; $('k-clave').select();
  };
  $('salir').onclick = async () => {
    cajas().forEach(c => { c.removeItem('coro-llave'); c.removeItem('coro-nombre'); c.removeItem('coro-registrado'); });
    location.replace(location.pathname);
  };
  const guardada = cajas().map(c => c.getItem('coro-llave')).find(Boolean);
  if (guardada) {
    $('candado').classList.add('abriendo');      // sin mostrar el formulario un instante
    (async () => probar(new Uint8Array(JSON.parse(guardada))))().then(si => {
      if (si && limpio($('k-nombre').value)) entrar();
      else if (si) { $('k-clave').hidden = $('k-clave-t').hidden = true; $('k-clave').required = false; }
      else cajas().forEach(c => c.removeItem('coro-llave'));
    })
      .catch(() => { $('k-mal').textContent = 'No se pudo abrir. Revisa tu conexión y prueba otra vez.'; })
      .finally(() => $('candado').classList.remove('abriendo'));
  }
});

const NOMBRE = 'Coro Iglesia Cristiana Unida';
const titulo = c => `${c.n}. ${c.titulo}`;

let cantos = [], minis = '';
let abierto = false;
let pag = 1;               // página actual
let doble = false;         // dos páginas a la vista
let W = 0, H = 0, cima = 0; // espacio libre entre las barras de vidrio y dónde empieza; la mesa sigue por debajo
let ancho = 0, alto = 0;   // tamaño de una página sin zoom
let z = 1, px = 0, py = 0; // zoom y desplazamiento
let giro = null;           // hoja doblándose: {a, b, base, x, y, destino}
let cuadro = 0;
const marcas = new Set((leer('marcas') || '').split(',').filter(Boolean).map(Number));

const cantoDe = p => cantos.find(c => p >= c.pagina && p < c.pagina + c.paginas);
const aLaVista = () => [...new Set([izquierda(pag), derecha(pag)].map(cantoDe).filter(Boolean))];
const minutos = s => `${Math.floor(s / 60)}:${dos(Math.floor(s % 60))}`;

/* ---------- Inicio ---------- */

function listaCantos(ol, lista) {
  ol.replaceChildren(...lista.map(c => {
    const li = el('li'), b = el('button', '', 'ir'), d = el('span'), o = el('button', '', 'oir');
    d.append(el('strong', c.titulo), el('small', `Página ${c.pagina} · ${minutos(c.segundos)}`));
    b.append(el('b', String(c.n)));
    b.append(d);
    b.onclick = () => { panel(false); ir(c.pagina); };
    o.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"/></svg>';
    o.setAttribute('aria-label', `Escuchar ${c.titulo}`);
    o.onclick = () => { panel(false); verAudio(true); elegirAudio(c, voz, true); ir(c.pagina); };
    li.append(b, o);
    return li;
  }));
}

function pintarInicio() {
  const p = +leer('ultima'), c = cantoDe(p) || cantoDe(p + 1);
  $('u-seguir').hidden = !(p > 1 && p <= PAGINAS);
  $('u-seguir').textContent = c ? `Seguir en ${c.titulo}` : `Seguir en la página ${p}`;
  $('u-seguir').onclick = () => ir(p);
}
$('u-leer').onclick = $('u-ejemplar').onclick = () => ir(1);

/* ---------- Direcciones: #p6 ---------- */

function ir(p) { if (location.hash === `#p${p}`) segunDireccion(); else location.hash = `p${p}`; }

function segunDireccion() {
  const m = location.hash.match(/^#p(\d+)$/);
  if (!m) { cerrar(); return; }
  const p = Math.min(PAGINAS, Math.max(1, +m[1]));
  if (!abierto) abrir(p); else if (inicioDe(p) !== pag) mostrar(p);
}

function abrir(p) {
  abierto = true;
  scrollTo(0, 0);           // antes de ocultar el inicio: si no, el iPhone puede quedar mirando más abajo del final
  document.documentElement.classList.add('leyendo');
  $('inicio').hidden = true; $('lector').hidden = false;
  document.documentElement.style.overflow = 'hidden';
  if (!$('p-minis').children.length) $('p-minis').append(...Array.from({length: PAGINAS}, (_, i) => {
    const b = el('button'), im = el('i');
    im.style.backgroundPosition = `${i % 10 / 9 * 100}% ${Math.floor(i / 10) / Math.max(1, Math.ceil(PAGINAS / 10) - 1) * 100}%`; im.style.backgroundImage = `url(${minis})`; im.style.backgroundSize = `1000% ${Math.ceil(PAGINAS / 10) * 100}%`; b.setAttribute('aria-label', `Página ${i + 1}`);
    b.append(im, String(i + 1)); b.onclick = () => { panel(false); ir(i + 1); };
    return b;
  }));
  pintarMarcas();
  pag = p;
  medir();
  asentar();
  $('mesa').focus({preventScroll: true});
}

function cerrar() {
  if (abierto) { cancelAnimationFrame(cuadro); giro = null; abierto = false; pausar(); panel(false); }
  $('lector').hidden = true; $('inicio').hidden = false;
  document.documentElement.classList.remove('leyendo');
  document.documentElement.style.overflow = '';
  pintarInicio();
}

/* ---------- El libro ---------- */

// En doble página: 1 sola, 2-3, 4-5… y la contraportada sola.
const inicioDe = p => doble ? (p < 2 ? 1 : p - p % 2) : p;
const siguiente = p => doble ? (p === 1 ? 2 : p + 2) : p + 1;
const anterior = p => doble ? (p === 2 ? 1 : p - 2) : p - 1;
const izquierda = p => doble && p > 1 ? p : 0;
const derecha = p => doble ? (p === 1 ? 1 : p + 1) : p;
const existe = p => p >= 1 && p <= PAGINAS;
const avance = () => giro ? Math.max(0, Math.min(1, (1 - giro.x) / 2)) : 0;

function poner(hoja, p) {
  const im = hoja.firstElementChild, hay = existe(p);
  hoja.style.visibility = hay ? '' : 'hidden';
  if (!hay) { im.removeAttribute('src'); im.dataset.p = ''; return; }
  const clave = `${p}-${z > 1.15 ? 'g' : 'p'}`;
  if (im.dataset.p === clave) return;
  im.dataset.p = clave;
  if (chicas[p]) { if (im.getAttribute('src') !== chicas[p]) im.src = chicas[p]; }
  else {                                // todavía no se descifra: la hoja queda en blanco hasta que llegue
    im.removeAttribute('src');
    chica(p).then(u => { if (im.dataset.p === clave && !im.getAttribute('src')) im.src = u; })
      .catch(() => { if (im.dataset.p === clave) { im.dataset.p = ''; avisar('No se pudo cargar la página. Revisa tu conexión.'); } });
  }
  if (z > 1.15) {                       // al acercar: primero la liviana, luego la nítida
    const g = new Image();
    g.onload = () => { if (im.dataset.p === clave) im.src = g.getAttribute('src'); };
    grande(p).then(u => { g.src = u; }).catch(() => {});
  }
}

function medir() {
  if (!abierto) return;
  W = $('hueco').clientWidth; H = $('hueco').clientHeight; cima = $('hueco').offsetTop;
  if (!W || !H) return;
  doble = W > 760 && W / H > 1.05;
  ancho = Math.min((W - (doble ? 64 : 24)) / (doble ? 2 : 1), (H - 24) / PROPORCION);
  alto = ancho * PROPORCION;
  $('libro').classList.toggle('una', !doble);
  z = 1; px = py = 0;
  pag = inicioDe(pag);
  cancelAnimationFrame(cuadro); giro = null;
  pintar();
}

function pintar() {
  const w = ancho * z, h = alto * z, total = doble ? 2 * w : w, lomo = doble ? w : 0;
  const {a, b} = giro || {a: pag, b: pag}, t = avance();
  // la portada y la contraportada, solas, van al centro de la mesa
  const corr = p => !doble ? 0 : p === 1 ? -w / 2 : derecha(p) > PAGINAS ? w / 2 : 0;
  const c = corr(a) + (corr(b) - corr(a)) * t;
  const mx = Math.max(0, ((doble && !c ? 2 * w : w) - W) / 2 + (z > 1 ? 12 : 0)), my = Math.max(0, (h - H) / 2 + (z > 1 ? 12 : 0));
  px = Math.max(-mx, Math.min(mx, px)); py = Math.max(-my, Math.min(my, py));
  const L = $('libro').style;
  L.width = total + 'px'; L.height = h + 'px';
  L.transform = `translate(${(W - total) / 2 + c + px}px,${cima + (H - h) / 2 + py}px)`;
  const [i, d, f, dorso, borde] = ['fija-i', 'fija-d', 'frente', 'dorso', 'borde'].map($);
  for (const x of [i, d, f, dorso, borde]) x.style.width = w + 'px';
  i.style.left = 0; d.style.left = f.style.left = lomo + 'px';
  poner(i, izquierda(a)); poner(d, derecha(b));

  // canto: las hojas que quedan a cada lado
  const q = (a + (b - a) * t) / PAGINAS, grueso = Math.min(9, 2 + PAGINAS / 4) * Math.min(z, 1.6);
  const gi = doble && !(b === 1 || (a === 1 && t < .5)) ? 1 + grueso * q : 0, gd = derecha(b) > PAGINAS && (a === b || t > .5) ? 0 : 1 + grueso * (1 - q);
  $('canto-i').style.cssText = `left:${-gi}px;width:${gi ? w : 0}px`;
  $('canto-d').style.cssText = `left:${lomo + gd}px;width:${gd ? w : 0}px`;

  f.hidden = dorso.hidden = borde.hidden = !giro;
  d.lastElementChild.style.opacity = giro ? 1 : 0;
  if (giro) doblar(w, h, lomo, f, dorso, borde, d.lastElementChild);

  const marcada = !giro && [izquierda(pag), derecha(pag)].find(p => marcas.has(p));
  $('cinta').hidden = !marcada;
  if (marcada) $('cinta').style.left = (marcada === derecha(pag) ? lomo + w * .86 : w * .08) + 'px';
  $('b-zoom').setAttribute('aria-pressed', z > 1.02);
  $('b-zoom').setAttribute('aria-label', z > 1.02 ? 'Ver la página completa' : 'Acercar la página');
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
  poner(frente, derecha(giro.a));
  poner(dorso, doble ? izquierda(giro.b) : giro.a);
  frente.style.clipPath = poligono(cortar(-1));
  dorso.style.clipPath = borde.style.clipPath = poligono(cortar(1).map(p => [w - p[0], p[1]]));
  // reflejo a través del doblez, con el dorso puesto del derecho
  const A = 1 - 2 * nx * nx, B = -2 * nx * ny, D = 1 - 2 * ny * ny;
  const matriz = corrido => `matrix(${-A},${-B},${B},${D},${lomo + A * w + 2 * k * nx - corrido},${B * w + 2 * k * ny + corrido * .6})`;
  dorso.style.transform = matriz(0); borde.style.transform = matriz(5);
  const curva = Math.sin(Math.PI * avance()), largo = 3 * h;
  const franja = (e, x0, y0, ang, tam) => { e.style.height = largo + 'px'; e.style.transform = `translate(${x0}px,${y0}px) rotate(${ang}rad) translateY(${-largo / 2}px) scaleX(${Math.max(1, tam) / 100})`; };
  franja(sombra, mx, my, Math.atan2(ny, nx), Math.min(l * .6, w * .4));
  sombra.style.opacity = curva;
  franja(dorso.lastElementChild, w - mx, my, Math.atan2(ny, -nx), Math.min(l * .5, w * .45));
  dorso.lastElementChild.style.opacity = .25 + .75 * curva;
}

function controles() {
  const f = doble && pag > 1 && existe(pag + 1) ? `Páginas ${pag} y ${pag + 1}` : `Página ${pag}`;
  $('l-pag').textContent = `${f} de ${PAGINAS}`;
  $('l-titulo').textContent = aLaVista().map(titulo).join(' · ') || NOMBRE;
  $('b-enviar').disabled = !aLaVista().length;
  $('ant').disabled = pag <= 1;
  $('sig').disabled = !existe(siguiente(pag));
  const m = [izquierda(pag), derecha(pag)].some(p => marcas.has(p));
  $('b-marca').setAttribute('aria-pressed', m);
  $('b-marca').lastElementChild.textContent = m ? 'Marcada' : 'Marcar';
}

function asentar() {
  guardar('ultima', pag);
  const h = `#p${pag}`;
  if (location.hash !== h) { try { history.replaceState(null, '', h); } catch {} }
  for (const p of [siguiente(pag), siguiente(pag) + 1, anterior(pag), anterior(pag) + 1])
    if (existe(p)) chica(p).catch(() => {});
  [...$('p-minis').children].forEach((b, i) => inicioDe(i + 1) === pag ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  audioSegunPagina();
}

function mostrar(p) { cancelAnimationFrame(cuadro); giro = null; pag = inicioDe(p); px = 0; py = 1e6; pintar(); asentar(); }

// Lleva la hoja hasta un lado: fin = 1 (sin girar) o -1 (dada vuelta).
function soltar(fin) {
  const g = giro, x0 = g.x, y0 = g.y, t0 = performance.now(), dur = quieto.matches ? 0 : 200 + 300 * Math.abs(fin - x0);
  const paso = ahora => {
    const u = dur ? Math.min(1, Math.max(0, (ahora - t0) / dur)) : 1, s = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
    if (u >= 1) { giro = null; pag = fin < 0 ? g.b : g.a; pintar(); asentar(); return; }
    g.x = x0 + (fin - x0) * s;
    g.y = y0 * (1 - s) - g.vuelo * Math.sin(Math.PI * s) * (g.base ? 1 : -1);
    pintar(); cuadro = requestAnimationFrame(paso);
  };
  cancelAnimationFrame(cuadro); cuadro = requestAnimationFrame(paso);
}

function terminar() {           // cierra de inmediato un giro pendiente
  if (!giro) return;
  cancelAnimationFrame(cuadro);
  pag = giro.destino; giro = null;
}

function pasar(dir) {
  terminar();
  const p = dir > 0 ? siguiente(pag) : anterior(pag);
  if (!existe(p) || (dir < 0 && pag === 1)) { pintar(); return; }
  if (z > 1) { px = dir > 0 ? 1e6 : -1e6; py = 1e6; }
  giro = {a: dir > 0 ? pag : p, b: dir > 0 ? p : pag, x: dir, y: 0, base: 1, vuelo: .14, destino: p};
  soltar(-dir);
}

/* ---------- Zoom ---------- */

function acercar(nz, x, y) {    // x, y: punto de la mesa que no debe moverse
  terminar();
  nz = Math.max(1, Math.min(5, nz));
  const cx = x - W / 2, cy = y - H / 2, k = nz / z;
  px = cx - (cx - px) * k; py = cy - (cy - py) * k; z = nz;
  if (z === 1) px = py = 0;
  pintar();
}
const nivel = () => Math.max(1.6, Math.min(3, (doble ? 760 : 720) / ancho));
function alternar(x, y) { acercar(z > 1.02 ? 1 : nivel(), x, y); }

/* ---------- Dedos y ratón ---------- */

const dedos = new Map(), mesa = $('mesa');
let gesto = null, toque = 0;
const punto = e => { const r = mesa.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top - cima}; };

mesa.addEventListener('pointerdown', e => {
  if (e.button) return;
  mesa.setPointerCapture(e.pointerId);
  dedos.set(e.pointerId, punto(e));
  const p = [...dedos.values()];
  if (p.length === 1) { terminar(); pintar(); gesto = {tipo: '', x: p[0].x, y: p[0].y, px, py, hora: e.timeStamp}; }
  else if (p.length === 2) {
    giro = null;
    gesto = {tipo: 'pinza', d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2, z};
    pintar();
  }
});

mesa.addEventListener('pointermove', e => {
  if (!dedos.has(e.pointerId) || !gesto) return;
  dedos.set(e.pointerId, punto(e));
  const p = [...dedos.values()];
  if (gesto.tipo === 'pinza') {
    if (p.length < 2) return;
    const mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
    px += mx - gesto.mx; py += my - gesto.my; gesto.mx = mx; gesto.my = my;
    acercar(gesto.z * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / gesto.d, mx, my);
    return;
  }
  const dx = p[0].x - gesto.x, dy = p[0].y - gesto.y;
  if (!gesto.tipo) {
    if (Math.hypot(dx, dy) < 8) return;
    if (z > 1.02) gesto.tipo = 'mover';
    else {
      const dir = dx < 0 ? 1 : -1, q = dir > 0 ? siguiente(pag) : anterior(pag);
      if (Math.abs(dy) > Math.abs(dx) || !existe(q) || (dir < 0 && pag === 1)) { gesto.tipo = 'nada'; return; }
      gesto.tipo = 'hoja'; gesto.dir = dir;
      giro = {a: dir > 0 ? pag : q, b: dir > 0 ? q : pag, x: dir, y: 0, base: gesto.y > H / 2 ? 1 : 0, vuelo: 0, destino: pag};
    }
  }
  if (gesto.tipo === 'mover') { px = gesto.px + dx; py = gesto.py + dy; pintar(); }
  if (gesto.tipo === 'hoja' && giro) {
    gesto.f = Math.max(0, Math.min(1, -dx * gesto.dir / (ancho * (doble ? 1.7 : 1))));
    giro.x = gesto.dir * (1 - 2 * gesto.f);
    giro.y = Math.max(-.45, Math.min(.45, dy / alto)) - .05 * Math.sin(Math.PI * gesto.f) * (giro.base ? 1 : -1);
    pintar();
  }
});

const levantar = e => {
  if (!dedos.delete(e.pointerId) || !gesto) return;
  const g = gesto;
  if (g.tipo === 'pinza') {
    if (dedos.size === 0) { gesto = null; if (z < 1.1) acercar(1, 0, 0); }
    else { const p = [...dedos.values()][0]; gesto = {tipo: 'mover', x: p.x, y: p.y, px, py}; }
    return;
  }
  gesto = null;
  if (g.tipo === 'hoja' && giro) {
    const rapido = e.timeStamp - g.hora < 300 && g.f > .06;
    const pasa = e.type !== 'pointercancel' && (g.f > .3 || rapido);
    const fin = pasa ? -g.dir : g.dir;
    giro.destino = fin < 0 ? giro.b : giro.a;
    soltar(fin);
  } else if (!g.tipo && e.type === 'pointerup') {
    if (e.timeStamp - toque < 320) { toque = 0; clearTimeout(levantar.espera); alternar(g.x, g.y); return; }
    toque = e.timeStamp;
    const dir = g.x > W * .75 ? 1 : g.x < W * .25 ? -1 : 0;    // un toque en el borde pasa la hoja
    if (z <= 1.02 && dir) levantar.espera = setTimeout(() => abierto && pasar(dir), 330);
  }
};
mesa.addEventListener('pointerup', levantar);
mesa.addEventListener('pointercancel', levantar);
mesa.addEventListener('wheel', e => {
  e.preventDefault();
  const p = punto(e);
  if (e.ctrlKey || e.metaKey) acercar(z * Math.exp(-e.deltaY / 200), p.x, p.y);
  else if (z > 1.02) { px -= e.deltaX; py -= e.deltaY; pintar(); }
}, {passive: false});

$('ant').onclick = () => pasar(-1);
$('sig').onclick = () => pasar(1);
$('b-zoom').onclick = () => { alternar(0, 0); };
$('cerrar').onclick = () => { location.hash = ''; scrollTo(0, 0); };

addEventListener('keydown', e => {
  if (!abierto) return;
  if (e.key === 'Escape') {
    if (!$('panel').hidden) panel(false); else if (z > 1) acercar(1, 0, 0); else $('cerrar').click();
    return;
  }
  if (e.target.matches('input,select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const y = {ArrowDown: -80, ArrowUp: 80}[e.key];
  if (e.key === 'ArrowRight' || e.key === 'PageDown') pasar(1);
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') pasar(-1);
  else if (e.key === 'Home') mostrar(1);
  else if (e.key === 'End') mostrar(PAGINAS);
  else if (e.key === '+') acercar(z * 1.25, W / 2, H / 2);
  else if (e.key === '-') acercar(z / 1.25, W / 2, H / 2);
  else if (y && z > 1) { py += y; pintar(); }
  else return;
  e.preventDefault();
});

/* ---------- Audio ----------
   Un MP3 por canto y voz. Se baja entero antes de sonar, para poder saltar a
   cualquier punto en todos los teléfonos. Al cambiar de voz sigue en el mismo punto. */

const son = new Audio(), SILENCIO = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
const bajados = new Map();   // archivo -> URL local; se guardan los últimos
let voz = VOCES.includes(leer('voz')) ? leer('voz') : 'General';
let canto = null;            // canto elegido en el reproductor
let puesto = '';             // archivo que tiene el reproductor
let quiere = false;          // la persona pidió que suene
let turno = 0;               // descarta las descargas que ya no hacen falta
let desde = 0;               // punto en que debe partir, en segundos
let velocidad = 1, arrastra = false;
const archivo = () => `audio/${dos(canto.n)}-${voz.toLowerCase()}.mp3`;

async function bajar(f, avance) {
  if (bajados.has(f)) return bajados.get(f);
  const r = await fetch(enC(f));
  if (!r.ok) throw r;
  const total = +r.headers.get('content-length') || 0, partes = [], lector = r.body.getReader();
  for (let van = 0;;) {
    const {done, value} = await lector.read();
    if (done) break;
    partes.push(value); van += value.length;
    avance(total ? `${Math.min(99, Math.round(van / total * 100))} %` : `${(van / 1048576).toFixed(1).replace('.', ',')} MB`);
  }
  const url = URL.createObjectURL(new Blob([await abrirArchivo(await new Blob(partes).arrayBuffer(), f)], {type: 'audio/mpeg'}));
  bajados.set(f, url);
  if (bajados.size > 8) { const [k, u] = [...bajados].find(([k]) => k !== puesto); bajados.delete(k); URL.revokeObjectURL(u); }
  return url;
}

function elegirAudio(c, v, tocar) {
  const mismo = canto === c, sonaba = quiere;
  if (!mismo) desde = 0; else if (puesto) desde = son.currentTime;
  if (!mismo || v !== voz) { quiere = false; turno++; son.pause(); puesto = ''; }
  canto = c;
  if (v !== voz) { voz = v; guardar('voz', v); }
  if (tocar || sonaba && mismo) sonar(); else pintarAudio();
}

async function sonar() {
  if (!canto) return;
  const f = archivo(), yo = ++turno;
  quiere = true;
  if (puesto !== f) {
    // iPhone solo deja sonar lo que parte con el toque: se abre con un silencio y luego se cambia el audio
    puesto = ''; son.src = SILENCIO; son.play().catch(() => {});
    pintarAudio();
    let url;
    try { url = await bajar(f, t => { if (yo === turno) $('a-tiempo').textContent = t; }); }
    catch { if (yo === turno) { quiere = false; pintarAudio(); avisar('No se pudo cargar el audio. Revisa tu conexión y toca otra vez.'); } return; }
    if (yo !== turno) return;
    son.src = url;
    await new Promise(r => { son.onloadedmetadata = r; son.onerror = r; });
    if (yo !== turno) return;
    son.currentTime = Math.min(desde, Math.max(0, (son.duration || 0) - .1));
    puesto = f;
  }
  son.playbackRate = velocidad;
  if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({title: titulo(canto), artist: voz, album: NOMBRE}); } catch {}
  try { await son.play(); } catch { if (yo === turno) { quiere = false; avisar('Toca el botón otra vez para que suene.'); } }
  pintarAudio();
}
function pausar() {
  if (puesto) desde = son.currentTime;
  quiere = false; turno++; son.pause(); pintarAudio(); audioSegunPagina();
}

function pintarAudio() {
  const listo = !!canto && puesto === archivo(), dur = listo && son.duration || (canto ? canto.segundos : 0), t = listo ? son.currentTime : desde;
  $('a-tocar').querySelector('path').setAttribute('d', quiere ? PAUSA : TOCAR);
  $('a-tocar').setAttribute('aria-label', quiere ? 'Pausar' : 'Escuchar');
  $('a-tocar').classList.toggle('carga', quiere && !listo);
  $('b-audio').classList.toggle('suena', quiere);
  if (!arrastra) {
    $('a-punto').value = dur ? t / dur * 1000 : 0;
    if (listo || !quiere) $('a-tiempo').textContent = `${minutos(t)} / ${minutos(dur)}`;
  }
  if (canto) $('a-canto').value = canto.n;
  moverLinea();
  document.querySelectorAll('.voces button').forEach(b => b.setAttribute('aria-pressed', b.dataset.voz === voz));
}

// Lo que suena se mantiene aunque se hojee. Al detenerse, el reproductor toma el canto de la página abierta.
function audioSegunPagina() {
  if (quiere || !abierto || !cantos.length) return;
  const l = aLaVista();
  if (!l.length || l.includes(canto)) return;
  elegirAudio(l.find(c => c.pagina >= pag) || l[0], voz, false);
}

function verAudio(ver) {
  $('audio').hidden = !ver; $('b-audio').setAttribute('aria-expanded', ver);
  if (ver) moverLinea(); else pausar();
}
$('b-audio').onclick = () => { panel(false); verAudio($('audio').hidden); };
$('a-cerrar').onclick = () => { verAudio(false); $('b-audio').focus(); };
$('a-tocar').onclick = () => quiere ? pausar() : sonar();
$('a-canto').onchange = e => { const c = cantos.find(x => x.n === +e.target.value); elegirAudio(c, voz, quiere); ir(c.pagina); };
$('a-punto').oninput = () => { arrastra = true; $('a-tiempo').textContent = `${minutos($('a-punto').value / 1000 * canto.segundos)} / ${minutos(canto.segundos)}`; };
$('a-punto').onchange = () => {
  arrastra = false;
  const listo = puesto === archivo();
  desde = $('a-punto').value / 1000 * (listo && son.duration || canto.segundos);
  if (listo) son.currentTime = desde;
  pintarAudio();
};
$('a-veloz').onclick = () => {
  velocidad = {1: .85, .85: .7, .7: 1}[velocidad];
  son.playbackRate = velocidad;
  $('a-veloz').textContent = `${String(velocidad).replace('.', ',')}×`;
  $('a-veloz').setAttribute('aria-label', velocidad === 1 ? 'Velocidad normal' : `Velocidad ${Math.round(velocidad * 100)} %`);
};
son.addEventListener('timeupdate', () => { if (puesto) pintarAudio(); });
son.addEventListener('ended', () => { if (!puesto) return; quiere = false; son.currentTime = 0; desde = 0; otraEstrofa(); pintarAudio(); audioSegunPagina(); });
son.addEventListener('pause', () => { if (puesto && quiere && son.paused && !son.ended) { quiere = false; desde = son.currentTime; pintarAudio(); audioSegunPagina(); } });   // llamada, audífonos
son.addEventListener('play', () => { if (puesto && !quiere && !son.paused) { quiere = true; pintarAudio(); } });
document.querySelectorAll('.voces').forEach(d => d.append(...VOCES.map(v => {
  const b = el('button', v); b.dataset.voz = v;
  b.onclick = () => { if (canto) elegirAudio(canto, v, false); };
  return b;
})));

/* ---------- Línea roja ----------
   sincronia.json: por canto, puntos [segundo, página, x, arriba, abajo] en el orden en que
   suenan, con las repeticiones ya desplegadas. x, arriba y abajo van de 0 a 1 en la hoja. */

let puntos = {}, donde = -1;
const linea = el('i', '', 'linea-roja');
const enLaMesa = p => p === izquierda(pag) || p === derecha(pag);

function lugar(t) {            // en qué punto va el audio: [índice, página, x, arriba, abajo]
  const l = canto && puntos[canto.n];
  if (!l) return null;
  let a = 0, b = l.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (l[m][0] <= t) a = m; else b = m - 1; }
  const [t0, p, x, y0, y1] = l[a], s = l[a + 1];
  // hasta el punto siguiente si está más adelante en el mismo sistema; si no, hasta el final del sistema
  const sigue = s && s[1] === p && s[3] === y0 && s[2] > x, hasta = sigue ? s[2] : Math.max(x, .925);
  const f = s && t > t0 ? Math.min(1, (t - t0) / (s[0] - t0)) : 0;
  return [a, p, x + (hasta - x) * f, y0, y1];
}

function seguirLinea() {
  const listo = canto && puesto && puesto === archivo();
  const v = !$('audio').hidden && listo && (quiere || son.currentTime > 0) ? lugar(son.currentTime) : null;
  const antes = donde; donde = v ? v[0] : -1;
  if (!v || giro || !enLaMesa(v[1])) {
    linea.hidden = true;
    // si se estaba viendo la hoja que terminó de sonar, da vuelta a la siguiente
    const l = v && puntos[canto.n], previa = l && antes >= 0 && antes !== v[0] ? l[antes][1] : 0;
    if (quiere && !giro && !gesto && previa && previa !== v[1] && enLaMesa(previa)) {
      if (inicioDe(v[1]) === siguiente(pag)) pasar(1); else mostrar(v[1]);
    }
  } else {
    const hoja = v[1] === izquierda(pag) ? $('fija-i') : $('fija-d');
    if (linea.parentNode !== hoja) hoja.firstElementChild.after(linea);
    linea.hidden = false;
    linea.style.cssText = `left:${v[2] * 100}%;top:${v[3] * 100}%;height:${(v[4] - v[3]) * 100}%`;
    if (z > 1.02 && quiere && !gesto) acompañar(v);
  }
}
// Con la página acercada, la mueve para que la línea no se salga de la vista.
function acompañar([, p, x, y0, y1]) {
  const w = ancho * z, h = alto * z, r = $('libro').getBoundingClientRect(), m = $('hueco').getBoundingClientRect();
  const lx = r.left - m.left + (doble && p === derecha(pag) ? w : 0) + x * w, a = r.top - m.top + y0 * h, b = r.top - m.top + y1 * h;
  let dx = 0, dy = 0;
  if (lx > W * .8 || lx < W * .05) dx = W * .25 - lx;
  if (a < 0 || b > H) dy = b - a > H ? 8 - a : (H - a - b) / 2;
  if (!dx && !dy) return;     // pintar() cuida que la página no se salga de la mesa
  px += dx; py += dy; pintar();
}
let vuelta = 0;
function reloj() { seguirLinea(); seguirLetra(); vuelta = quiere && abierto ? requestAnimationFrame(reloj) : 0; }
const moverLinea = () => { if (!vuelta) vuelta = requestAnimationFrame(reloj); };

/* ---------- Letra que avanza ----------
   letra.json: por canto, letras de sílabas [segundo, texto, une con la anterior, canta otra voz].
   v[grupo de estrofas][voz] dice qué letra va. El audio trae una sola pasada: la estrofa se elige. */

let letras = {}, conLetra = leer('letra') !== 'no', puestaLetra = '', renglones = [], renglon = -1;
const estrofa = {};           // canto -> grupo de estrofas elegido

function armarRenglones(l) {
  const largo = r => r.reduce((s, e) => s + e[1].length + !e[2], 0), fin = r => r[r.length - 1], CABE = 31;
  let fr = [];                // frases: se cortan en la puntuación y en los silencios
  l.forEach(e => {
    const r = fr[fr.length - 1], u = r && fin(r);
    if (!r || !e[2] && (/[.!?;:,]\)?$/.test(u[1]) || e[0] - u[0] > 2.4 || e[3] !== u[3])) fr.push([e]); else r.push(e);
  });
  fr = fr.flatMap(function partir(r) {      // las largas, por la mitad y entre palabras
    if (largo(r) <= CABE) return [r];
    const total = largo(r); let k = 0, mejor = 1e9, van = 0;
    r.forEach((e, i) => { if (i && !e[2] && Math.abs(van - total / 2) < mejor) { mejor = Math.abs(van - total / 2); k = i; } van += e[1].length + !e[2]; });
    return k ? [...partir(r.slice(0, k)), ...partir(r.slice(k))] : [r];
  });
  return fr.reduce((s, r) => {               // las muy cortas se juntan
    const a = s[s.length - 1];
    if (a && largo(a) + largo(r) <= CABE && (largo(a) < 13 || largo(r) < 13) && !/[.;:!?]$/.test(fin(a)[1]) && r[0][0] - fin(a)[0] < 2.4 && r[0][3] === fin(a)[3]) a.push(...r); else s.push([...r]);
    return s;
  }, []);
}
function ponerLetra() {
  const c = canto && letras[canto.n], ver = !!c && !$('audio').hidden;
  $('k-ver').hidden = !ver; $('k-ver').setAttribute('aria-pressed', conLetra);
  $('letra').hidden = !ver || !conLetra;
  if ($('letra').hidden) { puestaLetra = ''; return false; }
  const g = estrofa[canto.n] || 0, clave = `${canto.n}/${voz}/${g}`;
  if (clave === puestaLetra) return true;
  puestaLetra = clave; renglon = -1;
  $('k-estrofa').hidden = c.v.length < 2;
  const e = c.seguidas > 1 ? `${g * c.seguidas + 1} y ${(g + 1) * c.seguidas}` : `${g + 1}`;
  $('k-estrofa').lastElementChild.textContent = `${e} de ${c.estrofas}`;
  renglones = armarRenglones(c.letras[c.v[g][VOCES.indexOf(voz)]]).map(r => {
    const p = el('p', '', r[0][3] ? 'otra' : '');
    r.forEach((x, i) => { if (i && !x[2]) p.append(' '); p.append(el('span', x[1])); });
    p.onclick = ev => { if (!$('letra').classList.contains('grande')) return; ev.stopPropagation(); irASegundo(r[0][0] - .4); };
    return {p, r, silabas: [...p.children], van: -1};
  });
  $('k-lineas').replaceChildren(...renglones.map(x => x.p));
  return true;
}
function irASegundo(t) {
  desde = Math.max(0, t);
  if (puesto && puesto === archivo()) son.currentTime = desde;
  pintarAudio();
}
function seguirLetra() {
  if (!ponerLetra() || !renglones.length) return;
  const t = (puesto && puesto === archivo() ? son.currentTime : desde) + .06;
  let k = 0;                  // el renglón siguiente entra un poco antes de cantarse
  while (k + 1 < renglones.length) {
    const a = renglones[k].r, b = renglones[k + 1].r[0][0];
    if (t < Math.min(b - .1, Math.max(a[a.length - 1][0] + .7, b - 1.2))) break;
    k++;
  }
  renglones.forEach((x, i) => {
    const van = i < k ? x.r.length : i > k ? 0 : x.r.filter(e => e[0] <= t).length;
    if (van !== x.van) { x.van = van; x.silabas.forEach((s, j) => s.classList.toggle('ya', j < van)); }
  });
  if (k !== renglon) {
    const salto = renglon < 0 || Math.abs(k - renglon) > 1;
    renglones[renglon]?.p.classList.remove('va'); renglones[k].p.classList.add('va'); renglon = k;
    centrarLetra(salto);
  }
}
function centrarLetra(salto) {
  const c = $('k-lineas'), p = renglones[renglon]?.p;
  if (!p) return;
  const y = $('letra').classList.contains('grande') ? p.offsetTop - c.clientHeight * .38 + p.offsetHeight / 2 : p.offsetTop;
  c.scrollTo({top: y, behavior: salto || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
}
function agrandarLetra(si) {
  $('letra').classList.toggle('grande', si);
  $('k-grande').setAttribute('aria-pressed', si);
  $('k-grande').setAttribute('aria-label', si ? 'Volver a la partitura' : 'Ver la letra en grande');
  $('k-grande').querySelector('path').setAttribute('d', si ? 'M10 4v6H4M14 4v6h6M10 20v-6H4M14 20v-6h6' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
  centrarLetra(true);
}
function otraEstrofa() {      // al terminar el audio queda lista la estrofa que sigue
  const c = canto && letras[canto.n];
  if (c && c.v.length > 1) estrofa[canto.n] = ((estrofa[canto.n] || 0) + 1) % c.v.length;
}
$('k-ver').onclick = () => { conLetra = !conLetra; guardar('letra', conLetra ? 'si' : 'no'); seguirLetra(); };
$('k-estrofa').onclick = () => { otraEstrofa(); seguirLetra(); };
$('k-grande').onclick = () => agrandarLetra(!$('letra').classList.contains('grande'));
$('k-lineas').onclick = () => { if (!$('letra').classList.contains('grande')) agrandarLetra(true); };
new ResizeObserver(() => centrarLetra(true)).observe($('k-lineas'));
addEventListener('keydown', e => { if (e.key === 'Escape' && $('letra').classList.contains('grande') && !$('letra').hidden && $('panel').hidden && !$('enviar').open) { e.stopPropagation(); agrandarLetra(false); } }, true);

/* ---------- Marcas y papel ---------- */

$('b-marca').onclick = () => {
  const ps = [izquierda(pag), derecha(pag)].filter(existe), puesta = ps.filter(p => marcas.has(p));
  if (puesta.length) puesta.forEach(p => marcas.delete(p));
  else { marcas.add(ps[0]); avisar('Página marcada. La encuentras en Cantos.'); }
  guardar('marcas', [...marcas].join(','));
  pintarMarcas(); pintar();
};
function pintarMarcas() {
  const d = el('div');
  [...marcas].sort((a, b) => a - b).forEach(p => {
    const c = cantoDe(p), b = el('button', c ? `${c.titulo}${p > c.pagina ? `, hoja ${p - c.pagina + 1}` : ''}` : `Página ${p}`);
    b.onclick = () => { panel(false); ir(p); }; d.append(b);
  });
  $('p-marcas').replaceChildren(...(marcas.size ? [el('h2', 'Tus marcas'), d] : []));
}
function ponerPapel(p) {
  document.documentElement.dataset.papel = p; guardar('hoja', p);
  document.querySelectorAll('button[data-papel]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.papel === p); b.onclick = () => ponerPapel(b.dataset.papel); });
  document.querySelector('meta[name=theme-color]').content = p === 'noche' ? '#0b1226' : '#17243f';
}
ponerPapel(['crema', 'noche'].includes(leer('hoja')) ? leer('hoja') : 'blanco');

/* ---------- Cantos y búsqueda ---------- */

function panel(ver) {
  $('panel').hidden = !ver;
  $('b-indice').setAttribute('aria-expanded', ver);
}
$('b-indice').onclick = () => panel($('panel').hidden);
$('p-cerrar').onclick = () => { panel(false); $('b-indice').focus(); };

// Solo letras y números, sin tildes ni espacios: en la partitura las palabras van cortadas en sílabas.
const llano = s => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
function buscar() {
  const q = llano($('buscar').value), num = /^\d+$/.test(q);
  const l = !q ? cantos : num ? cantos.filter(c => String(c.n).startsWith(q))
    : cantos.map(c => [c, llano(c.titulo).includes(q) ? 0 : q.length > 3 && c.letra.includes(q) ? 1 : 2]).filter(x => x[1] < 2).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  listaCantos($('p-contenido'), l);
  $('p-nada').hidden = !!l.length;
  $('p-marcas').hidden = $('t-minis').hidden = $('p-minis').hidden = !!q;
}
$('buscar').oninput = buscar;

function avisar(t) {
  $('aviso').textContent = t; $('aviso').classList.add('ver');
  clearTimeout(avisar.t); avisar.t = setTimeout(() => $('aviso').classList.remove('ver'), 3200);
}

/* ---------- Enviar o imprimir ----------
   Un PDF por canto en partituras/. Dentro de Claude la página no puede imprimir ni compartir por
   su cuenta: se entrega el PDF con "downloads", que en el iPhone abre el menú de compartir.
   Publicada en la web, usa el menú de compartir y la impresión del navegador. */

const enClaude = !!window.claude?.use;
const descargas = enClaude ? claude.use('downloads').catch(() => null) : Promise.resolve(null);
const hojas = new Map();     // n -> promesa del PDF
const pdfDe = c => {
  if (!hojas.has(c.n)) hojas.set(c.n, leerArchivo(`partituras/${dos(c.n)}.pdf`)
    .then(b => new File([b], `${dos(c.n)} - ${c.titulo.replace(/[¿?¡!]/g, '')}.pdf`, {type: 'application/pdf'})).catch(e => { hojas.delete(c.n); throw e; }));
  return hojas.get(c.n);
};
const puedeCompartir = f => { try { return !!navigator.canShare?.({files: [f]}); } catch { return false; } };

function bajarArchivo(f) {
  const a = el('a'), u = URL.createObjectURL(f);
  a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
async function enviar(f, d) {
  try {
    if (d) { await d.save({filename: f.name, data: f}); $('enviar').close(); }
    else if (puedeCompartir(f)) { await navigator.share({files: [f], title: f.name.slice(0, -4)}); $('enviar').close(); }
    else { bajarArchivo(f); avisar('Partitura guardada en tus descargas.'); }
  } catch (e) {
    if (e?.name === 'AbortError' || e?.code === 'declined') return;
    $('e-nota').textContent = e?.code === 'host_unavailable' ? 'Esta app no puede guardar archivos. Ábrela en el navegador para enviar o imprimir.'
      : e?.code === 'rate_limited' ? 'Ya hay un aviso abierto. Ciérralo y toca otra vez.' : 'No se pudo entregar la partitura. Toca otra vez.';
  }
}
async function imprimir(c) {     // imprime las hojas grandes del canto; ver @media print en app.css
  document.querySelector('.impresora')?.remove();
  const d = el('div', '', 'impresora');
  for (let p = c.pagina; p < c.pagina + c.paginas; p++) { const i = el('img'); i.alt = ''; d.append(i); try { i.src = await grande(p); } catch {} }
  document.body.append(d);
  try { await Promise.all([...d.children].map(i => i.decode())); print(); }
  catch { $('e-nota').textContent = 'No se pudo preparar la impresión. Guarda el PDF e imprímelo desde ahí.'; }
}

async function abrirEnviar() {
  const l = aLaVista();
  if (!l.length) return;
  // en teléfonos y tabletas se imprime desde el mismo menú de compartir
  const tactil = matchMedia('(pointer:coarse)').matches, conImpresora = !enClaude && !tactil;
  $('e-nota').textContent = tactil ? 'En el menú que se abre, elige WhatsApp, Correo, Imprimir u otra app.'
    : enClaude ? 'Se guarda el PDF en tu computador. Ábrelo para imprimirlo o adjúntalo donde quieras.' : '';
  $('e-cantos').replaceChildren(...l.map(c => {
    const s = el('section'), fila = el('div', '', 'acciones'), b = [el('button', 'Preparando…', 'lleno')];
    if (conImpresora) b.push(el('button', 'Imprimir', 'linea'));
    b.forEach(x => x.disabled = true);
    fila.append(...b);
    s.append(el('strong', titulo(c)), el('small', `PDF, ${c.paginas} ${c.paginas === 1 ? 'hoja' : 'hojas'}`), fila);
    const preparar = () => Promise.all([pdfDe(c), descargas]).then(([f, d]) => {
      if (enClaude && !d) { b[0].textContent = 'No disponible aquí'; $('e-nota').textContent = 'Para enviar o imprimir, abre la app con tu cuenta de Claude.'; return; }
      b[0].textContent = tactil ? 'Enviar o imprimir' : enClaude ? 'Guardar PDF' : puedeCompartir(f) ? 'Enviar' : 'Guardar PDF';
      b.forEach(x => x.disabled = false);
      b[0].onclick = () => enviar(f, d);
      if (b[1]) b[1].onclick = () => imprimir(c);
    }).catch(() => {
      b[0].textContent = 'Reintentar'; b[0].disabled = false;
      b[0].onclick = () => { b[0].textContent = 'Preparando…'; b[0].disabled = true; preparar(); };
      $('e-nota').textContent = 'No se pudo cargar la partitura. Revisa tu conexión.';
    });
    preparar();
    return s;
  }));
  $('enviar').showModal();
}
$('b-enviar').onclick = abrirEnviar;
$('e-cerrar').onclick = () => $('enviar').close();
$('enviar').onclick = e => { if (e.target === $('enviar')) $('enviar').close(); };
$('enviar').onkeydown = e => e.stopPropagation();   // las flechas y Escape no mueven la carpeta

/* ---------- Sin internet ----------
   Deja guardadas las hojas y la letra, siempre cifradas, y borra lo que ya no se usa.
   Los audios y PDF se guardan al abrirlos (ver sw.js). */
async function guardarHojas() {
  if (!window.caches || !('serviceWorker' in navigator)) return;
  await navigator.serviceWorker.ready;
  const caja = await caches.open('coro-contenido'), url = n => new URL(`c/${n}`, location.href).href;
  const sirven = new Set(Object.values(indice).map(url)), hay = new Set();
  for (const r of await caja.keys()) if (sirven.has(r.url)) hay.add(r.url); else await caja.delete(r);
  const faltan = Object.entries(indice).filter(([f]) => /\.json$|paginas\/(p\d+|minis)\./.test(f)).map(([, n]) => url(n)).filter(u => !hay.has(u));
  await Promise.all([1, 2, 3].map(async () => { for (let u; u = faltan.shift();) await caja.add(u).catch(() => {}); }));
}

/* ---------- Partida ---------- */

new ResizeObserver(() => { if (abierto && ($('hueco').clientWidth !== W || $('hueco').clientHeight !== H)) medir(); }).observe($('hueco'));
addEventListener('hashchange', () => { if (cantos.length) segunDireccion(); });
// al volver desde otra app, Safari puede no repintar: se rehace la vista y se vuelve arriba
const repintar = () => { if (document.hidden || !abierto) return; const l = $('lector'); scrollTo(0, 0); l.style.transform = 'translateZ(0)'; requestAnimationFrame(() => { l.style.transform = ''; if ($('hueco').clientWidth !== W || $('hueco').clientHeight !== H) medir(); }); };
addEventListener('pageshow', repintar); document.addEventListener('visibilitychange', repintar);
const json = f => leerArchivo(f).then(b => JSON.parse(texto(b)));
desbloqueada.then(() => Promise.all([json('cantos.json'), json('textos.json').catch(() => []), urlDe('paginas/minis.webp').catch(() => '')])).then(async ([lista, textos, m]) => {
  minis = m;
  cantos = lista.map(c => ({...c, letra: llano(textos.slice(c.pagina - 1, c.pagina - 1 + c.paginas).join(' '))}));
  const libre = Math.max(...cantos.map(c => c.pagina + c.paginas));
  PAGINAS = libre + libre % 2;      // la contraportada queda siempre sola, en página par
  $('u-cuantos').textContent = `${cantos.length} cantos en partitura y audio`;
  chica(1).then(u => { $('u-tapa').src = u; }).catch(() => {});
  $('a-canto').append(...cantos.map(c => { const o = el('option', titulo(c)); o.value = c.n; return o; }));
  canto = cantos[0];
  listaCantos($('u-contenido'), cantos); buscar();
  pintarAudio(); segunDireccion();
  json('letra.json').then(l => { letras = Object.fromEntries(l.map(c => [c.n, c])); moverLinea(); }).catch(() => {});
  json('sincronia.json').then(l => { puntos = Object.fromEntries(l.map(c => [c.n, c.puntos])); moverLinea(); }).catch(() => {});
}).catch(() => { $('u-contenido').textContent = 'No se pudo cargar la lista. Revisa tu conexión y vuelve a abrir la app.'; });

desbloqueada.then(guardarHojas).catch(() => {});
}
