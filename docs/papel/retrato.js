/* Retrato de una página: la dibuja en un lienzo tal como se ve, para poder curvarla.
   Cubre solo lo que usa este himnario: fondos, bordes, textos, el índice con sus controles y la cinta. */
(function () {
  // Si el navegador no deja usar la imagen en un lienzo (una página aislada), el papel va sin grano.
  const grano = new Image(); let conGrano = false;
  grano.onload = () => { try { const x = document.createElement('canvas').getContext('2d'); x.drawImage(grano, 0, 0); x.getImageData(0, 0, 1, 1); conGrano = true; } catch (_) {} };
  grano.src = 'grano.png';
  const visible = c => c && c !== 'transparent' && !/, 0\)$/.test(c);

  function texto(x, nodo, e, ox, oy) {
    const t = nodo.data; if (!t.trim()) return;
    const r = document.createRange(), c = getComputedStyle(e);
    x.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; x.fillStyle = c.color;
    if ('letterSpacing' in x) x.letterSpacing = c.letterSpacing === 'normal' ? '0px' : c.letterSpacing;
    const m = x.measureText('x'), sube = m.fontBoundingBoxAscent, baja = m.fontBoundingBoxDescent;
    const pinta = (s, b) => x.fillText(s, b.left - ox, (b.top + b.bottom) / 2 - oy + (sube - baja) / 2);
    r.selectNodeContents(nodo);
    if (r.getClientRects().length === 1) { const s = t.replace(/\s+/g, ' '); pinta(nodo.previousSibling ? s : s.trimStart(), r.getBoundingClientRect()); return; }
    let linea = '', caja = null;                                 // el texto se cortó en varias líneas: juntar palabras de la misma altura
    for (const p of t.matchAll(/\S+/g)) {
      r.setStart(nodo, p.index); r.setEnd(nodo, p.index + p[0].length);
      const rs = r.getClientRects(), b = rs[0]; if (!b) continue;
      if (caja && Math.abs(b.top - caja.top) < 3) { linea += ' ' + p[0]; continue; }
      if (caja) pinta(linea, caja);
      linea = p[0]; caja = b;
    }
    if (caja) pinta(linea, caja);
  }

  function caja(x, e, c, b) {
    const radio = parseFloat(c.borderTopLeftRadius) || 0, lados = ['Top', 'Right', 'Bottom', 'Left'].map(l => c[`border${l}Style`] === 'none' ? 0 : parseFloat(c[`border${l}Width`]));
    const forma = m => { x.beginPath(); x.roundRect(b.x + m, b.y + m, b.w - 2 * m, b.h - 2 * m, Math.min(radio, b.h / 2)); };
    if (visible(c.backgroundColor)) { x.fillStyle = c.backgroundColor; forma(0); x.fill(); }
    if (lados.every(l => l)) { x.strokeStyle = c.borderTopColor; x.lineWidth = lados[0]; forma(lados[0] / 2); x.stroke(); }
    else if (lados[2]) { x.fillStyle = c.borderBottomColor; x.fillRect(b.x, b.y + b.h - lados[2], b.w, lados[2]); }
    if (e.classList.contains('encabezado')) x.fillRect(b.x + 2, b.y + b.h + 1, b.w - 4, 1);        // la segunda línea, bajo el borde
  }

  function control(x, e, c, b) {
    x.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; x.textBaseline = 'middle';
    const t = e.tagName === 'SELECT' ? e.selectedOptions[0]?.text : e.value || e.placeholder;
    x.fillStyle = e.tagName === 'INPUT' && !e.value ? getComputedStyle(e, '::placeholder').color : c.color;
    x.fillText(t || '', b.x + (parseFloat(c.paddingLeft) || 0) + (e.tagName === 'SELECT' ? 4 : 0), b.y + b.h / 2 + 1);
    if (e.tagName === 'SELECT') { x.strokeStyle = c.color; x.lineWidth = 1.8; x.beginPath(); const a = b.x + b.w - 12, m = b.y + b.h / 2; x.moveTo(a - 4, m - 2); x.lineTo(a, m + 2); x.lineTo(a + 4, m - 2); x.stroke(); }
    x.textBaseline = 'alphabetic';
  }

  function recorrer(x, e, ox, oy, zona) {
    const c = getComputedStyle(e); if (c.display === 'none' || (c.position === 'absolute' && e.classList.contains('oculto'))) return;
    const r = e.getBoundingClientRect(), b = {x: r.left - ox, y: r.top - oy, w: r.width, h: r.height};
    if (b.y > zona.y + zona.h || b.y + b.h < zona.y || b.x > zona.x + zona.w || b.x + b.w < zona.x) return;
    if (e.classList.contains('cinta')) {
      const g = x.createLinearGradient(b.x, 0, b.x + b.w, 0); g.addColorStop(0, '#8d1f2a'); g.addColorStop(.45, '#b93543'); g.addColorStop(1, '#8d1f2a');
      x.fillStyle = g; x.beginPath(); [[0, 0], [b.w, 0], [b.w, b.h], [b.w / 2, b.h - 8], [0, b.h]].forEach(p => x.lineTo(b.x + p[0], b.y + p[1])); x.fill(); return;
    }
    if (e.tagName === 'svg') { x.fillStyle = c.color; const k = b.w / 24; e.querySelectorAll('rect').forEach(q => { const n = a => +q.getAttribute(a) * k; x.beginPath(); x.roundRect(b.x + n('x'), b.y + n('y'), n('width'), n('height'), n('rx')); x.fill(); }); return; }
    caja(x, e, c, b);
    if (/^(SELECT|INPUT)$/.test(e.tagName)) { control(x, e, c, b); return; }
    const corta = c.overflowX !== 'visible' || c.overflowY !== 'visible';
    if (corta) { x.save(); x.beginPath(); x.rect(b.x, b.y, b.w, b.h); x.clip(); zona = {x: Math.max(zona.x, b.x), y: Math.max(zona.y, b.y), w: Math.min(zona.w, b.w), h: Math.min(zona.h, b.h)}; }
    for (const n of e.childNodes) if (n.nodeType === 3) texto(x, n, e, ox, oy); else if (n.nodeType === 1) recorrer(x, n, ox, oy, zona);
    if (e.classList.contains('t') && e.firstElementChild) {      // los puntos que guían hacia el tono
      const s = e.firstElementChild.getBoundingClientRect().right - ox + 7, m = b.y + b.h - 6;
      x.fillStyle = getComputedStyle(e, '::after').borderBottomColor;
      for (let i = s; i < b.x + b.w - 1; i += 4) { x.beginPath(); x.arc(i, m, 1, 0, 7); x.fill(); }
    }
    if (corta) x.restore();
  }

  function lienzo(w, h, k) {
    const l = document.createElement('canvas'); l.width = Math.round(w * k); l.height = Math.round(h * k);
    const x = l.getContext('2d'); x.scale(l.width / w, l.height / h);
    return [l, x];
  }
  function papel(x, w, h, color) {
    x.fillStyle = color; x.fillRect(0, 0, w, h);
    if (conGrano) { x.fillStyle = x.createPattern(grano, 'repeat'); x.fillRect(0, 0, w, h); }
  }
  // La penumbra junto al lomo, la misma de .hoja::after
  function lomo(x, w, h, izquierda, doble) {
    const g = x.createLinearGradient(izquierda ? w : 0, 0, izquierda ? 0 : w, 0);
    (doble ? [[0, '#141c2e55'], [.02, '#141c2e22'], [.07, '#141c2e0c'], [.15, '#141c2e00'], [.7, '#141c2e00'], [1, '#141c2e12']] : [[0, '#141c2e40'], [.025, '#141c2e14'], [.09, '#141c2e00'], [.7, '#141c2e00'], [1, '#141c2e10']]).forEach(p => g.addColorStop(...p));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }

  window.Retrato = {
    pagina(nodo, {w, h, k, izquierda, doble}) {
      const [l, x] = lienzo(w, h, k), r = nodo.getBoundingClientRect();
      papel(x, w, h, getComputedStyle(nodo).backgroundColor);
      for (const n of nodo.children) recorrer(x, n, r.left, r.top, {x: 0, y: 0, w, h});
      lomo(x, w, h, izquierda, doble);
      return l;
    },
    // El revés de la hoja en el celular: papel liso, con la letra del otro lado apenas al trasluz.
    reves(frente, {w, h, k, color}) {
      const [l, x] = lienzo(w, h, k);
      papel(x, w, h, color); x.globalAlpha = .1; x.translate(w, 0); x.scale(-1, 1); x.drawImage(frente, 0, 0, w, h);
      return l;
    }
  };
})();
