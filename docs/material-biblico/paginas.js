'use strict';
/* Arma las páginas de cada clase: escribe el contenido por bloques y lo reparte en hojas de 420 × 650. */
const PW = 420, PH = 650;
const CLAVE = 'escuela-2027';
const G = Object.assign({ lang: /^pt/i.test(navigator.language || '') ? 'pt' : 'es', papel: 'blanco', letra: 21, marcas: {}, estud: {}, txt: {}, pint: {}, ultima: '', ultimaM: 0 }, (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } })());
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch { /* sin almacenamiento la app sigue igual */ } }

// Las tres apps y la entrada común guardan en el mismo lugar: si otra escribió algo, se toma antes de seguir.
const ponerAlDia = v => { try { Object.assign(G, JSON.parse(v ?? localStorage.getItem(CLAVE)) || {}, { lang: G.lang }); } catch { /* nada guardado */ } };
addEventListener('storage', e => { if (e.key === CLAVE && e.newValue) ponerAlDia(e.newValue); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) ponerAlDia(); });

const D = {}, cargas = {};
const t = () => T[G.lang];
function cargar(lg) {
  return cargas[lg] ||= Promise.all([lg, 'mujeres_' + lg, 'presentacion'].map(f => fetch(f + '.json').then(r => { if (!r.ok) throw Error(f); return r.json(); })))
    .then(([l, m, p]) => { D[lg] = { l, m, p: p[lg] }; }).catch(e => { delete cargas[lg]; throw e; });
}
const L = n => D[G.lang].l[n - 1], M = n => D[G.lang].m.l[n - 1];

/* ---------- Textos ---------- */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rico = (s, lg = G.lang) => citas(esc(s), lg).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const llano = s => [...String(s)].map(c => c.normalize('NFD')[0].toLowerCase()[0] || c).join('');
const P_ = (s, lg, cls) => `<p${cls ? ` class="${cls}"` : ''}>${rico(s, lg)}</p>`;
const parr = (a, lg) => (a || []).map(x => P_(x, lg));
const refsL = a => `<p class="refs">${a.map(x => citas(esc(x), G.lang, true)).join(' · ')}</p>`;
function lecturaHtml(s) { // también "Ester cap. 1 y 2"
  const m = /^(\S+) cap\. (\d+)(?: ?[a-zy-]+ ?(\d+))?/.exec(s);
  if (m) return `<a class="cita" target="_blank" rel="noopener" href="${esc(enlaceBiblia('Esther', m[2] + (m[3] ? '-' + m[3] : ''), G.lang))}">${esc(s)}</a>`;
  return citas(esc(s), G.lang);
}
const fechaL = f => { const [, m, d] = f.split('-').map(Number); return t().fecha(d, t().meses[m - 1]); };
// «15/8» o «15-08-2027» se busca igual que «15 de agosto»
const conFecha = q => { const m = /^(\d{1,2})\s*[\/.-]\s*(\d{1,2})(\s*[\/.-]\s*(20)?27)?$/.exec(q.trim()); return m && +m[2] > 0 && +m[2] < 13 && +m[1] ? fechaL(`2027-${m[2]}-${m[1]}`) : q.trim(); };
const hoyISO = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const proxima = a => { const h = hoyISO(), i = a.findIndex(x => x.fecha >= h); return (i < 0 ? a.length - 1 : i) + 1; };
const ICO = { check: 'M4 12.5l5 5L20 6.5', x: 'M6 6l12 12M18 6L6 18', play: 'M7 4.5v15l12-7.5z', bajar: 'M12 4v11M7 11l5 5 5-5M5 20h14', fecha: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8', imprimir: 'M7 8V3.5h10V8M7 17H4V8.5h16V17h-3M7 13.5h10v7H7z', undo: 'M9 6L4 11l5 5M4 11h10a6 6 0 0 1 0 9h-2', borrar: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', reloj: 'M12 4a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM12 8v5l3 2', lupa: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5L21 21' };
const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[n]}"/></svg>`;

/* ---------- Portadas ---------- */
const trimDe = n => Math.min(3, Math.floor((n - 1) / 13));
const cabezal = (a, b) => `<div class="t-cab"><img src="img/logo-claro.png" alt="" width="390" height="413"><div><b class="${b.length > 8 ? 'largo' : ''}">${a}<br>${b}</b><i>${t().lemaT}</i></div></div>`;
const cubierta = (nombre, tema, b, s, parte = '') => { const [a, ...r] = nombre.toUpperCase().split(' '); return `<div class="tapa">${cabezal(a, r.join(' '))}${parte && `<p class="t-parte">${parte}</p>`}<p class="t-tema ${tema.length > 34 || /\S{13}/.test(tema) ? 'largo' : ''}">${esc(tema)}</p><p class="t-pie"><b>${b}</b><span>${s}</span></p><p class="t-igl">${t().iglesia}</p></div>`; };
// Cada domingo son dos libros: 'c' es el estudio bíblico y 'k' es la clase de niños.
const parteDe = tipo => tipo === 'k' ? t().ninosC : t().estudio;
const etiqueta = tipo => tipo === 'k' ? t().tabs.ninos : t().adultos;
const tapa = (n, tipo) => { const l = L(n); return tipo === 'k' ? tapaK(l) : cubierta(t().titulo, l.tema, `${t().nClase(n)} · ${fechaL(l.fecha)} 2027`, `${esc(l.per)} · ${esc(l.lec)}`, etiqueta(tipo)); };
const foto = (f, w, alt) => `<div class="tapa foto" style="aspect-ratio:${w}/910"><img src="img/tapa-${f}-${G.lang}.jpg" alt="${alt}" width="${w}" height="910"></div>`; // tapas de imprenta de los dos libros
const tapaE = () => foto('e', 646, `Expositor ${t().titulo} 2027`);
const tapaK = l => `<div class="tapa foto tk"><img src="img/tapa-k.jpg" alt="" width="800" height="1173"><p class="tk-t">${t().titulo}<br>${t().tabs.ninos} 2027</p>${l ? `<p class="tk-c ${l.tema.length > 34 ? 'largo' : ''}"><strong>${esc(l.tema)}</strong><span>${t().nClase(l.n)} · ${fechaL(l.fecha)} 2027</span></p>` : ''}</div>`; // l: la tapa de esa clase
const tapaM = () => foto('m', 646, `${t().mujeres} 2027. ${t().mujeresSub}`);

/* ---------- Contenido de una clase, por secciones ---------- */
const rot = s => `<p class="rot">${s}</p>`, h1 = s => `<h1>${esc(s)}</h1>`, h2 = s => `<h2>${esc(s)}</h2>`, h3 = s => `<h3>${s}</h3>`;
const caja = h => `<div class="caja">${h}</div>`;
const campo = (id, ph, alto) => `<textarea data-txt="${id}" style="height:${alto}px" placeholder="${esc(ph)}" aria-label="${esc(ph)}">${esc(G.txt[id] || '')}</textarea>`;
const min = n => ` <small>${n} min</small>`;
const sinHuecos = s => s.replace(/_/g, '');
const profVe = {}; // clases en portugués donde se pidió ver la guía en español
function profDe(l) { return l.prof ? { p: l.prof, lg: G.lang, l } : profVe[l.n] && D.es ? { p: D.es.l[l.n - 1].prof, lg: 'es', l: D.es.l[l.n - 1] } : null; }

const PARTES = { c: ['leccion', 'profesor', 'apuntes'], k: ['ninos', 'pintar', 'pensar', 'hojas'] };
function secciones(n, tipo) {
  const l = L(n), x = t(), k = l.ninos, S = [];
  S.push({ id: 'leccion', rot: x.leccion, tit: l.tema, sub: `${esc(l.per)} · ${esc(l.lec)}`, b: [
    rot(`${x.leccion} ${n} · ${x.domingo} ${fechaL(l.fecha)}`), h1(l.tema),
    caja(`<p><b>${x.lectura}</b> ${lecturaHtml(l.lec)}</p><p><b>${x.objetivo}</b> ${esc(l.obj)}</p>`),
    ...[[l.t1, l.r1], [l.t2, l.r2]].map(([a, r], i) => `<div class="titulo"><b>${i + 1}</b><div><h2>${esc(a)}</h2>${refsL(r)}</div></div>`),
    h3(x.comentario), P_(l.com), h3(x.preguntas),
    ...l.q.map((q, i) => `<div class="preg"><p><b>${i + 1}</b> ${esc(q)}</p>${campo(`r${n}-${i}`, x.respuesta, 62)}</div>`), versoHtml(l)] });

  const d = profDe(l), pr = { id: 'profesor', rot: x.tabs.profesor, tit: x.profTitulo, sub: `45 ${x.minutos}` };
  if (!d) pr.b = [rot(x.tabs.profesor), h1(x.profTitulo), caja(`<p>${x.sinTraducir}</p><button class="lleno" data-a="prof-es">${x.verEs}</button>`)];
  else {
    const { p, lg } = d, y = T[lg], r = s => rico(s, lg);
    const punto = (q, i, tit) => [`<p class="rot pt">${i}</p>`, h2(tit), P_(p[q + '_frase'], lg, 'idea'), ...parr(p[q + '_contenido'], lg), h3(y.ejemplo), P_(p[q + '_ejemplo'], lg), `<p class="refs"><b>${y.leer}</b> ${p[q + '_textos'].map(r).join(' · ')}</p>`, h3(y.refuerzo), P_(p[q + '_refuerzo'], lg), h3(y.aplicacion), P_(p[q + '_aplicacion'], lg)];
    pr.b = [rot(y.tabs.profesor), h1(y.profTitulo), `<button class="lleno" data-a="clase" data-v="prof">${ico('reloj')}${x.darClase} · 45 ${x.minutos}</button>`,
      h3(y.inicio), P_(p.pregunta, lg, 'abre'), ...(p.puente ? [h3(y.puente), P_(p.puente, lg)] : []), h3(y.explicacion), ...parr(p.explicacion, lg),
      ...punto('t1', y.primerT, d.l.t1), ...punto('t2', y.segundoT, d.l.t2), h2(y.respuestas), ...respuestas(d), h3(y.reflexion), P_(p.reflexion, lg), h3(y.actividad), P_(p.actividad, lg)];
  }
  S.push(pr);
  S.push({ id: 'ninos', rot: x.tabs.ninos, tit: x.ninosTitulo, sub: `30 ${x.minutos}`, b: [rot(x.tabs.ninos), h1(x.ninosTitulo), `<button class="lleno" data-a="clase" data-v="ninos">${ico('reloj')}${x.darClase} · 30 ${x.minutos}</button>`,
    caja(`<h3>${x.verdad}</h3><p class="abre">${esc(k.verdad)}</p>`), h3(x.objetivos), `<ul>${k.obj.map(o => `<li>${esc(o)}</li>`).join('')}</ul>`, h3(x.materiales), P_(k.mat),
    `<h2>${x.bienvenida}${min(3)}</h2>`, P_(k.bie), `<p class="dig">“${esc(k.dig)}”</p>`, `<h2>${x.canto}${min(3)}</h2>`, cantoHtml(k),
    `<h2>${x.historia}${min(10)}</h2>`, h3(esc(l.t1)), ...parr(k.h1), h3(esc(l.t2)), ...parr(k.h2), caja(`<p><b>${x.nota}</b> ${rico(k.nota)}</p>`),
    `<h2>${x.versiculo}${min(4)}</h2>`, ...versoNinos(k), `<h2>${x.actividad}${min(7)}</h2>`, P_(k.act), `<h2>${x.cierre}${min(3)}</h2>`, ...repaso(k), `<p class="dig">“${esc(k.fin)}”</p>`] });
  S.push({ id: 'pintar', rot: x.hojaA, tit: k.ha[0], sub: `${x.hojaA} · ${x.edadA}`, clase: 'pintar', b: [rot(`${x.hojaA} · ${x.edadA}`), h1(k.ha[0]), P_(k.ha[1]), pinturaHtml(l)] });
  S.push({ id: 'pensar', rot: x.hojaB, tit: k.hb, sub: `${x.hojaB} · ${x.edadB}`, b: [rot(`${x.hojaB} · ${x.edadB}`), h1(k.hb), ...juegosHtml(l), `<div class="preg"><h3>${esc(k.sem)}…</h3>${campo('s' + n, x.respuesta, 62)}</div>`] });
  S.push({ id: 'hojas', rot: x.imprimir, tit: x.imprimir, sub: `${x.hojaAn} · ${x.hojaBn}`, b: [rot(x.tabs.actividades), h1(x.imprimir), P_(x.masHojas), `<div class="hojitas">${['a', 'b'].map(h => `<button data-a="lamina" data-v="${h}"><img src="hojas/${G.lang}-${n}-${h}.png" alt="" width="1105" height="1430"><span>${h === 'a' ? x.hojaAn : x.hojaBn}</span></button>`).join('')}</div>`, `<button class="lleno" data-a="pdf" data-v="hojas-${n}" data-descarga hidden>${ico('imprimir')}${x.pdfHojas}</button>`, `<button class="linea" data-a="g-dibujo" data-descarga hidden>${ico('bajar')}${x.guardarDibujo}</button>`] });
  S.push({ id: 'apuntes', rot: x.tabs.apuntes, tit: x.apuntes, sub: x.soloAqui, b: [rot(x.tabs.apuntes), h1(x.apuntes), `<div class="renglones">${campo('a' + n, x.apuntesAyuda, 400)}</div>`, `<p class="nota">${x.soloAqui}</p>`] });
  return S.filter(s => PARTES[tipo].includes(s.id));
}
const versoHtml = l => `<div class="caja verso" data-verso="0"><h3>${t().versiculo}</h3><blockquote>${esc(l.ver)}</blockquote><p class="refs">${citas(esc(l.vref), G.lang)}</p><button class="linea" data-a="practicar">${t().practicar}</button></div>`;
const respuestas = ({ p, lg, l }) => [['r1e', 'r1s'], ['r2e', 'r2s']].flatMap(([a, b], i) => [`<p class="sub"><strong>${i + 1}. ${esc(l.q[i])}</strong></p>`, P_(p[a], lg), `<p class="nota"><b>${T[lg].breve}:</b> ${rico(p[b], lg)}</p>`]);
const cantoHtml = k => `<div class="canto-n"><p><strong>${esc(k.canto)}</strong>${k.cantoT && k.cantoT !== k.canto ? ` (${esc(k.cantoT)})` : ''}<br>${esc(k.por)} · ${esc(k.dur)} min</p><a class="linea" target="_blank" rel="noopener" href="https://youtu.be/${esc(k.yt)}">${ico('play')}${t().verVideo}</a></div>`;
const versoNinos = k => [`<blockquote>${esc(sinHuecos(k.ver))} <cite>${citas(esc(k.vref), G.lang)}</cite></blockquote>`, `<p><strong>${t().corto}:</strong> “${esc(k.verc)}”</p>`, `<p><strong>${t().juego}, ${esc(k.jue[0])}:</strong> ${rico(k.jue[1])}</p>`];
const repaso = k => k.q.map((q, i) => `<p class="rep"><b>${i + 1}</b> ${esc(q[0])} <strong>${esc(q[1])}</strong></p>`);

/* ---------- Repartir en páginas ---------- */
const regla = document.getElementById('regla');
const nodoDe = h => { const e = document.createElement('template'); e.innerHTML = h; return e.content.firstElementChild; };
function repartir(sec) { // si apretando un poco la letra se ahorra una hoja casi vacía, se aprieta
  const a = enHojas(sec, ''), ult = regla.querySelector('.cuerpo'); if (a.length < 3 || !ult.lastElementChild || ult.lastElementChild.getBoundingClientRect().bottom - ult.getBoundingClientRect().top > 230) return a;
  for (const c of ['justa', 'justa mas']) { const b = enHojas(sec, c); if (b.length < a.length) { sec.clase = (sec.clase || '') + ' ' + c; return b; } } return a;
}
function enHojas(sec, extra) { // una lista de textos html, uno por página
  regla.innerHTML = `<div class="pag ${sec.clase || ''} ${extra}"><div class="cuerpo"></div></div>`;
  const c = regla.querySelector('.cuerpo'), alto = c.clientHeight, out = [], lleno = () => c.scrollHeight > alto + 1;
  const cerrar = () => { // un subtítulo no se queda solo al pie de la página
    const pasa = []; while (c.children.length > 1 && /^(H2|H3)$|rot|sub/.test(c.lastElementChild.tagName + (c.lastElementChild.className || ''))) { pasa.unshift(c.lastElementChild); c.lastElementChild.remove(); }
    out.push(c.innerHTML); c.replaceChildren(...pasa);
  };
  for (const h of sec.b) {
    let e = nodoDe(h); c.append(e); if (!lleno()) continue;
    if (e.tagName === 'P' && !/idea|abre|refs|dig|sub/.test(e.className)) { // parte el párrafo entre frases
      const frases = e.innerHTML.split(/(?<=[.!?…]["”»)]*(?:<\/strong>)?) (?=[¿¡“"«A-ZÁÉÍÓÚÂÊÔÀ<(])/); let k = frases.length;
      const bien = s => (s.match(/<strong/g) || []).length === (s.match(/<\/strong/g) || []).length && (s.match(/<a /g) || []).length === (s.match(/<\/a/g) || []).length;
      while (--k > 0) { const a = frases.slice(0, k).join(' '); if (!bien(a)) continue; e.innerHTML = a; if (!lleno()) break; }
      if (k > 0) { const sigue = e.cloneNode(); sigue.classList.add('sigue'); sigue.innerHTML = frases.slice(k).join(' '); cerrar(); c.append(sigue); continue; }
      e.innerHTML = frases.join(' ');
    }
    e.remove(); cerrar(); c.append(e);
    if (lleno()) c.dataset.largo = 1;
  }
  out.push(c.innerHTML); return out;
}
const marcoPag = (cuerpo, p, izqda, drcha, cls = '', lg = '') => `<div class="pag ${cls}"><p class="p-cab-i"><b>${izqda}</b><span>${drcha}</span></p><div class="cuerpo"${lg ? ` lang="${lg}"` : ''}>${cuerpo}</div><p class="p-pie"><span>${t().iglesia}</span><b>${p}</b></p></div>`;

/* En Mujeres de Fe cada imagen trae dos páginas seguidas (1-2, 3-4…), porque la app admite 512 archivos.
   Los expositores impresos: tapa, revés de la tapa, las 64 páginas, revés de la contratapa y contratapa.
   La página impresa p está en la posición p + 2, para que las impares queden a la derecha. */
const REALES = { e: { vacias: [2, 5, 12] }, m: { vacias: [4, 18, 28, 42, 56, 61] } };
function real(tipo, id) {
  const x = t(), R = { id, tipo, n: 0, clave: tipo + '0', real: true, contenido: [], secs: [], paginas: 68, proporcion: 910 / 646 };
  R.titulo = tipo === 'e' ? `Expositor ${x.titulo} 2027` : `${x.mujeres} 2027`;
  R.html = [tipo === 'e' ? tapaE() : tapaM()];
  for (let p = 0; p <= 65; p++) R.html.push(p < 1 || p > 64 || REALES[tipo].vacias.includes(p) ? '<div class="real"></div>' : `<div class="real${tipo === 'm' ? (p % 2 ? ' mitad-1' : ' mitad-2') : ''}"><img src="libros/${tipo === 'm' ? `mujeres-${G.lang}-${Math.ceil(p / 2)}` : `e-${G.lang}-${p}`}.webp" alt="${x.pagina} ${p}" decoding="sync"></div>`);
  R.html.push(`<div class="real"><img src="img/contra-${tipo}.jpg" alt="${x.contratapa}" width="646" height="910" decoding="sync"></div>`);
  // las secciones llevan el texto, para el contenido, la búsqueda y la letra grande
  const mete = (p, s) => { s.pagina = p + 2; s.num = p; R.secs.push(s); R.contenido.push(s); };
  if (tipo === 'e') {
    mete(3, { id: 'pres', rot: x.presentacion, tit: x.presentacion, sub: x.titulo, b: [h1(x.presentacion), ...parr(D[G.lang].p)] });
    mete(6, { id: 'indice', rot: x.indiceC, tit: x.indiceC, sub: '52', b: [h1(x.indiceC), ...D[G.lang].l.map(l => `<p>${l.n}. <strong>${esc(l.tema)}</strong>. ${esc(l.per)}, ${esc(l.lec)}</p>`)] });
    D[G.lang].l.forEach(l => { const s = secciones(l.n, 'c')[0]; mete(l.n + 12, { id: 'l' + l.n, n: l.n, rot: x.leccion, tit: l.tema, sub: `${fechaL(l.fecha)} · ${esc(l.per)}`, b: s.b }); });
  } else {
    const m = D[G.lang].m; mete(2, { id: 'pres', rot: x.presentacion, tit: x.presentacion, sub: x.mujeresSub, b: [h1(x.presentacion), `<blockquote>${x.juan} <cite>${x.juanRef}</cite></blockquote>`, ...parr(m.pres)] });
    m.l.forEach((o, i) => {
      const n = i + 1, f = `${x.lunesD} ${fechaL(o.fecha)}`, tit = o.libre ? x.libre : o.t, notas = `<h3>${x.notas}</h3><div class="renglones">${campo('m' + n, x.apuntesAyuda, 330)}</div>`;
      const b = o.libre ? [rot(f), h1(tit), P_(x.reunion, 0, 'idea')] : [rot(f), h1(tit), `<p class="lec"><b>${x.lectura}</b> ${lecturaHtml(o.lec)}</p>`, ...o.l.map((p, j) => `<div class="titulo"><b>${j + 1}</b><div><h2>${esc(p.t)}${p.v ? ` <small>v. ${esc(p.v)}</small>` : ''}</h2><p><strong>${x.muestra}:</strong> ${esc(p.x)}</p><p class="refs"><b>${x.apoyo}</b> ${citas(esc(p.a), G.lang)}</p></div></div>`), caja(`<h3>${x.cristo}</h3><p class="abre">${esc(o.cristo)}</p>`)];
      mete(paginaLunes(n), { id: 'l' + n, n, rot: x.lunesD, tit, sub: `${fechaL(o.fecha)} · ${o.libre ? x.reunion : esc(o.lec)}`, b: [...b, notas] });
    });
    mete(62, { id: 'final', rot: x.final, tit: x.final, sub: x.mujeres, b: [h1(x.final), ...parr(m.fin)] });
  }
  return R;
}
const paginaLunes = n => n + 4 + (n > 13) + (n > 22) + (n > 35) + (n > 48); // el impreso deja una hoja en blanco entre trimestres

const hechas = {};
function numero(tipo, n) { // {id, titulo, html:[páginas], contenido, secs}
  const id = `${G.lang}-${tipo}${n}-${profVe[n] ? 'e' : ''}`; if (hechas[id]) return hechas[id];
  if (REALES[tipo]) return hechas[id] = real(tipo, id);
  const x = t(), R = { id, tipo, n, clave: tipo + n, html: [], contenido: [], secs: [] }; let enc;
  const mete = s => { const ps = repartir(s); s.pagina = R.html.length + 1; s.hasta = s.pagina + ps.length - 1; for (const h of ps) R.html.push(marcoPag(h, R.html.length + 1, enc, s.rot, s.clase)); R.secs.push(s); if (!s.mudo) R.contenido.push(s); };
  {
    const l = L(n); enc = `${x.titulo} · ${n}`; R.titulo = `${tipo === 'k' ? `${x.tabs.ninos} ${n}` : x.nClase(n)} · ${l.tema}`;
    R.html.push(tapa(n, tipo)); secciones(n, tipo).forEach(mete);
    const c = n < 52 ? `<div class="contra"><p class="rot">${x.siguienteClase}</p><h2>${x.domingo} ${fechaL(L(n + 1).fecha)}</h2><div class="ejemplar">${tapa(n + 1, tipo)}</div><button class="lleno" data-a="clase-n" data-v="${n + 1}">${x.abrirSig}</button></div>` : `<div class="contra"><blockquote>${x.lemaT}</blockquote><p>${x.lemaR}</p></div>`;
    if (R.html.length % 2 === 0) R.html.push(marcoPag(`<div class="renglones">${campo((tipo === 'k' ? 'kb' : 'b') + n, x.apuntes, 480)}</div>`, R.html.length + 1, enc, x.tabs.apuntes));
    R.html.push(marcoPag(c + `<button class="estud" data-a="estud">${estudHtml(claveEstud(tipo, n))}</button>`, R.html.length + 1, enc, x.siguienteClase));
  }
  R.paginas = R.html.length; R.proporcion = PH / PW; regla.innerHTML = '';
  return hechas[id] = R;
}
const claveEstud = (tipo, n) => (tipo === 'k' ? 'k' : '') + n;
const estudHtml = n => (G.estud[n] ? ico('check') : '') + (G.estud[n] ? t().estudiada : t().estudiar);
