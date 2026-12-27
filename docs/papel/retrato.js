/* Retrato de una página: la dibuja en un lienzo tal como se ve, para poder curvarla.
   Cubre solo lo que usa una hoja del himnario: fondos, rayas, textos y la cinta. */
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
    const aire = 'letterSpacing' in x ? 0 : parseFloat(c.letterSpacing) || 0;     // Safari antiguo: separar letra por letra
    const pinta = (s, b) => {
      let a = b.left - ox; const y = (b.top + b.bottom) / 2 - oy + (sube - baja) / 2;
      if (!aire) { x.fillText(s, a, y); return; }
      for (const l of s) { x.fillText(l, a, y); a += x.measureText(l).width + aire; }
    };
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
    const arriba = c.borderTopStyle === 'none' ? 0 : parseFloat(c.borderTopWidth), abajo = c.borderBottomStyle === 'none' ? 0 : parseFloat(c.borderBottomWidth);
    if (visible(c.backgroundColor)) { x.fillStyle = c.backgroundColor; x.fillRect(b.x, b.y, b.w, b.h); }
    if (arriba) { x.fillStyle = c.borderTopColor; x.fillRect(b.x, b.y, b.w, arriba); }
    if (abajo) { x.fillStyle = c.borderBottomColor; x.fillRect(b.x, b.y + b.h - abajo, b.w, abajo); }
  }

  function recorrer(x, e, ox, oy, zona) {
    const c = getComputedStyle(e); if (c.display === 'none') return;
    const r = e.getBoundingClientRect(), b = {x: r.left - ox, y: r.top - oy, w: r.width, h: r.height};
    if (b.y > zona.y + zona.h || b.y + b.h < zona.y || b.x > zona.x + zona.w || b.x + b.w < zona.x) return;
    if (e.classList.contains('cinta')) {
      const g = x.createLinearGradient(b.x, 0, b.x + b.w, 0); g.addColorStop(0, '#8d1f2a'); g.addColorStop(.45, '#b93543'); g.addColorStop(1, '#8d1f2a');
      x.fillStyle = g; x.beginPath(); [[0, 0], [b.w, 0], [b.w, b.h], [b.w / 2, b.h - 8], [0, b.h]].forEach(p => x.lineTo(b.x + p[0], b.y + p[1])); x.fill(); return;
    }
    caja(x, e, c, b);
    const corta = c.overflowX !== 'visible' || c.overflowY !== 'visible';
    if (corta) { x.save(); x.beginPath(); x.rect(b.x, b.y, b.w, b.h); x.clip(); zona = {x: Math.max(zona.x, b.x), y: Math.max(zona.y, b.y), w: Math.min(zona.w, b.w), h: Math.min(zona.h, b.h)}; }
    for (const n of e.childNodes) if (n.nodeType === 3) texto(x, n, e, ox, oy); else if (n.nodeType === 1) recorrer(x, n, ox, oy, zona);
    if (corta) x.restore();
  }

  function lienzo(w, h, k) {
    const l = document.createElement('canvas'); l.width = Math.round(w * k); l.height = Math.round(h * k);
    const x = l.getContext('2d'); x.scale(l.width / w, l.height / h);
    return [l, x];
  }
  function papel(x, w, h, color) {
    x.fillStyle = color; x.fillRect(0, 0, w, h);
    if (conGrano && getComputedStyle(document.documentElement).getPropertyValue('--grano').trim() !== 'none') { x.fillStyle = x.createPattern(grano, 'repeat'); x.fillRect(0, 0, w, h); }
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
