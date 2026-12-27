'use strict';
/* Pintar, completar el versículo, ordenar la historia, buscar palabras y memorizar. */
const COLORES = ['#e23b3b', '#f58a2c', '#ffd23e', '#6cc04a', '#2e8b57', '#6cc6f2', '#2d6fd2', '#8a5cc9', '#f490b5', '#f6cfae', '#c98a5b', '#7a4a2b', '#9aa3ad', '#ffffff'];
let color = 0;
function azar(s) { return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function mezclar(a, s) { const r = azar(s), b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

const paletaHtml = () => COLORES.map((c, i) => `<button data-a="color" data-v="${i}" style="--c:${c}" aria-pressed="${i === color}" aria-label="${c === '#ffffff' ? t().borrador : 'Color ' + (i + 1)}"></button>`).join('') + `<button class="util" data-a="undo" aria-label="${t().deshacer}">${ico('undo')}</button><button class="util" data-a="limpiar" aria-label="${t().borrarTodo}">${ico('borrar')}</button>`;
const pinturaHtml = l => `<div><canvas data-pinta="${l.n}" width="900" height="920" role="img" aria-label="${t().dibujo}: ${esc(l.ninos.ha[0])}"></canvas><div class="paleta" role="group" aria-label="${t().color}">${paletaHtml()}</div></div>`;

const estados = {};
function juegoDe(l) { const id = G.lang + l.n; return estados[id] ||= { huecos: [], orden: [], sopa: l.ninos.w ? hacerSopa(l.ninos.w, l.n * 7 + (G.lang === 'pt' ? 3 : 0)) : null, halladas: [], ini: null }; }
const JUEGOS = { huecos: jHuecos, orden: jOrden, sopa: jSopa };
const juegosHtml = l => ['huecos', 'orden', ...(juegoDe(l).sopa ? ['sopa'] : [])].map(j => `<div class="juego" data-juego="${j}">${JUEGOS[j](l)}</div>`);
const fin = (listo, bien, q) => `<p class="fin ${bien ? 'bien' : 'casi'}" role="status">${listo ? `${bien ? ico('check') + t().bien : t().casi} <button data-a="otra" data-v="${q}">${t().reiniciar}</button>` : ''}</p>`;
const palabrasDe = k => [...k.ver.matchAll(/_(.+?)_/g)].map(m => m[1]);
function jHuecos(l) {
  const x = t(), k = l.ninos, J = juegoDe(l), ok = palabrasDe(k), n = J.huecos.length, listo = n === ok.length, bien = listo && ok.every((w, i) => llano(w) === llano(J.huecos[i]));
  let i = 0; const usadas = [...J.huecos];
  const banco = mezclar(ok, l.n + 11).map(w => { const u = usadas.indexOf(w); if (u >= 0) usadas.splice(u, 1); return `<button data-a="hueco" data-v="${esc(w)}" ${u >= 0 ? 'disabled' : ''}>${esc(w)}</button>`; }).join('');
  const texto = esc(k.ver).replace(/_(.+?)_/g, () => { const w = J.huecos[i], ya = i < n; i++; return `<span class="hueco ${ya ? 'ya' : ''}">${ya ? esc(w) : '&nbsp;'}</span>`; });
  return `<h3>${x.completa}</h3><p class="nota">${x.completaAyuda}</p><p class="vh">“${texto}” <b>${esc(k.vref)}</b></p><div class="banco">${banco}</div>${fin(listo, bien, 'huecos')}`;
}
function jOrden(l) {
  const x = t(), J = juegoDe(l), o = l.ninos.ord, listo = J.orden.length === 5, bien = listo && J.orden.every((v, i) => v === i);
  return `<h3>${x.ordena}</h3><p class="nota">${x.ordenaAyuda}</p><div class="orden">${mezclar([0, 1, 2, 3, 4], l.n * 3 + 1).map(i => { const p = J.orden.indexOf(i); return `<button data-a="orden" data-v="${i}" class="${p >= 0 ? 'ya' : ''}"><b>${p >= 0 ? p + 1 : ''}</b><span>${esc(o[i])}</span></button>`; }).join('')}</div>${fin(listo, bien, 'orden')}`;
}
function hacerSopa(ws, s) {
  const N = 10, dirs = [[0, 1], [1, 0], [1, 1]];
  for (let k = 0; k < 400; k++) {
    const r = azar(s * 97 + k * 131 + 5), g = Array.from({ length: N }, () => Array(N).fill('')), pos = {}; let ok = true;
    for (const w of [...ws].sort((a, b) => b.length - a.length)) {
      let puesto = false;
      for (let q = 0; q < 120 && !puesto; q++) {
        const [df, dc] = dirs[Math.floor(r() * 3)], f = Math.floor(r() * (N - df * (w.length - 1))), c = Math.floor(r() * (N - dc * (w.length - 1)));
        if (f < 0 || c < 0 || f + df * (w.length - 1) >= N || c + dc * (w.length - 1) >= N) continue;
        if ([...w].every((ch, i) => !g[f + df * i][c + dc * i] || g[f + df * i][c + dc * i] === ch)) { [...w].forEach((ch, i) => { g[f + df * i][c + dc * i] = ch; }); pos[w] = [...w].map((_, i) => (f + df * i) * N + c + dc * i); puesto = true; }
      }
      if (!puesto) { ok = false; break; }
    }
    if (ok) return { g: g.flat().map(c => c || 'ABCDEFGILMNOPRSTUV'[Math.floor(r() * 18)]), pos };
  }
  return null;
}
function jSopa(l) {
  const x = t(), J = juegoDe(l), S = J.sopa, en = new Set(J.halladas.flatMap(w => S.pos[w]));
  return `<h3>${x.busca}</h3><p class="nota">${x.buscaAyuda}</p><div class="sopa">${S.g.map((c, i) => `<button data-a="sopa" data-v="${i}" class="${en.has(i) ? 'ya' : ''} ${J.ini === i ? 'ini' : ''}" aria-label="${c}, ${x.fila} ${Math.floor(i / 10) + 1}, ${x.col} ${i % 10 + 1}">${c}</button>`).join('')}</div>
  <p class="palabras">${l.ninos.w.map(w => `<span class="${J.halladas.includes(w) ? 'ya' : ''}">${w}</span>`).join(' ')}</p>${fin(J.halladas.length === l.ninos.w.length, true, 'sopa')}`;
}
const JA = { // toques de los juegos; devuelven qué juego hay que volver a dibujar
  hueco(J, v) { J.huecos.push(v); return 'huecos'; },
  orden(J, v) { const p = J.orden.indexOf(+v); if (p >= 0) J.orden.length = p; else J.orden.push(+v); return 'orden'; },
  sopa(J, v) {
    v = +v; if (J.ini === null) J.ini = v; else {
      const w = Object.keys(J.sopa.pos).find(k => { const p = J.sopa.pos[k]; return (p[0] === J.ini && p.at(-1) === v) || (p[0] === v && p.at(-1) === J.ini); });
      if (w && !J.halladas.includes(w)) J.halladas.push(w); J.ini = null;
    } return 'sopa';
  },
  otra(J, v) { if (v === 'huecos') J.huecos = []; else if (v === 'orden') J.orden = []; else J.halladas = []; return v; }
};

/* Pintar: se rellena la zona blanca que rodea al punto tocado, sin cruzar las líneas negras. */
const PZ = {}, copias = {};
async function lineasDe(n) {
  if (PZ[n]) return PZ[n];
  const b = await (await fetch(`laminas/${n}.png`)).blob(), u = URL.createObjectURL(b), im = new Image(); im.src = u; await im.decode(); URL.revokeObjectURL(u);
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const k = c.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height); k.drawImage(im, 0, 0);
  const d = k.getImageData(0, 0, c.width, c.height).data, luz = new Uint8Array(c.width * c.height); for (let i = 0; i < luz.length; i++) luz[i] = d[i * 4];
  return PZ[n] = { w: c.width, h: c.height, luz };
}
async function pintura(n) { // lienzo ya pintado, listo para copiar
  if (copias[n]) return copias[n];
  const { w, h, luz } = await lineasDe(n), capa = new Uint32Array(w * h).fill(0xffffff);
  for (const [x, y, c] of G.pint[n] || []) rellenar(capa, luz, w, h, x, y, parseInt(COLORES[c].slice(1), 16));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), im = cx.createImageData(w, h), d = im.data;
  for (let i = 0; i < capa.length; i++) { const v = luz[i] / 255, c = capa[i]; d[i * 4] = (c >> 16) * v; d[i * 4 + 1] = (c >> 8 & 255) * v; d[i * 4 + 2] = (c & 255) * v; d[i * 4 + 3] = 255; }
  cx.putImageData(im, 0, 0); return copias[n] = cv;
}
async function ponerPintura(cv) { const n = cv.dataset.pinta; try { const o = await pintura(n); if (cv.width !== o.width) { cv.width = o.width; cv.height = o.height; } cv.getContext('2d').drawImage(o, 0, 0); } catch { /* sin conexión: queda el marco vacío */ } }
function rellenar(capa, luz, w, h, x, y, c) {
  const U = 105; let i = y * w + x; if (i < 0 || i >= luz.length) return;
  if (luz[i] < U) { // tocó una línea: busca el blanco más cercano
    let mejor = -1; for (let r = 1; r < 14 && mejor < 0; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h && luz[Y * w + X] >= U) { mejor = Y * w + X; break; } }
    if (mejor < 0) return; i = mejor;
  }
  const vis = new Uint8Array(w * h), pila = [i]; vis[i] = 1;
  while (pila.length) {
    const p = pila.pop(), px = p % w; capa[p] = c;
    if (px > 0 && !vis[p - 1] && luz[p - 1] >= U) { vis[p - 1] = 1; pila.push(p - 1); } if (px < w - 1 && !vis[p + 1] && luz[p + 1] >= U) { vis[p + 1] = 1; pila.push(p + 1); }
    if (p >= w && !vis[p - w] && luz[p - w] >= U) { vis[p - w] = 1; pila.push(p - w); } if (p < w * (h - 1) && !vis[p + w] && luz[p + w] >= U) { vis[p + w] = 1; pila.push(p + w); }
  }
}
function cambiarPintura(n) { delete copias[n]; guardar(); document.querySelectorAll(`canvas[data-pinta="${n}"]`).forEach(ponerPintura); }

/* Memorizar: cada toque tapa más palabras. */
function practicar(caja, l, nivel, vistas) {
  const x = t(), ws = l.ver.split(' '), idx = mezclar(ws.map((_, i) => i), l.n + 5), n = Math.min(ws.length, Math.ceil(ws.length * nivel / 4)), tap = new Set(idx.slice(0, n));
  caja.dataset.verso = nivel; caja.vistas = vistas || new Set();
  caja.querySelector('blockquote').innerHTML = nivel ? ws.map((w, i) => tap.has(i) && !caja.vistas.has(i) ? `<button class="tapada" data-a="ver-pal" data-v="${i}" aria-label="…">${esc(w)}</button>` : esc(w)).join(' ') : esc(l.ver);
  caja.querySelector('[data-a=practicar]').textContent = !nivel ? x.practicar : nivel < 4 ? x.tapar : x.destapar;
}
