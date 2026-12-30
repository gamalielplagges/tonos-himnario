// La hoja que se dobla: nada se pierde al doblarla, el papel no se suelta del lomo y al final queda plana del otro lado.
const assert = require('node:assert');
const {doblez} = require('../docs/papel/doblez.js');
const area = ps => Math.abs(ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
for (const [w, h] of [[370, 680], [560, 720]]) for (const base of [0, 1]) for (const gy of [-.45, -.14, 0, .14, .45]) {
  for (let gx = 1; gx >= -1; gx -= .05) {
    const d = doblez(w, h, gx, gy, base), [a, b, c, e, tx, ty] = d.reflejo;
    assert([...d.queda.flat(), ...d.dobla.flat(), ...d.reflejo].every(Number.isFinite), 'números válidos');
    assert(Math.abs(area(d.queda) + area(d.dobla) - w * h) < 1, 'la hoja se reparte entera');
    // la esquina tomada (en el dorso, x = 0) cae donde está el dedo; el lomo no se dobla más allá de su lugar
    assert(Math.hypot(c * base * h + tx - d.x, e * base * h + ty - d.y) < 1e-6, 'la esquina sigue al dedo');
    for (const [x, y] of d.dobla) assert(a * (w - x) + c * y + tx >= -w - 1, 'el papel no se estira');
  }
  const f = doblez(w, h, -1, 0, base);
  assert(area(f.dobla) / (w * h) > .99 && Math.abs(f.reflejo[4] + w) < 1 && Math.abs(f.reflejo[5]) < 1, 'termina plana a la izquierda');
}
console.log('papel-doblez: bien');
