// La hoja que se da vuelta: empieza y termina plana, no se rompe entre tiras, no atraviesa la mesa y sigue al dedo.
const assert = require('node:assert');
const H = require('../docs/papel/hojeo.js');
const cerca = (a, b, tol, m) => a.forEach((v, i) => assert(Math.abs(v - b[i]) < tol, `${m}: ${a} ≠ ${b}`));

for (const [w, h] of [[370, 680], [560, 720]]) for (const agarre of [-1, -.4, 0, .6, 1]) {
  const g = H.geometria(w, h, agarre, 24);
  const plana = H.posturas(g, 0, 1), vuelta = H.posturas(g, Math.PI, 1);
  g.tiras.forEach((t, i) => t.poli.forEach(([x, y]) => {
    cerca(H.punto(g, plana[i], x, y), [x, y, 0], 1e-6, 'plana');
    cerca(H.punto(g, vuelta[i], x, y), [-x, y, 0], 1e-6, 'dada vuelta');
  }));
  for (const curva of [-1.5, -.4, .3, 1.25, 1.5]) {
    let previa = Infinity;
    for (let k = 1; k < 24; k++) {
      const v = Math.PI * k / 24, R = H.posturas(g, v, curva);
      for (let i = 1; i < R.length; i++) {
        const [a, b] = g.tiras[i].eje;                           // dos puntos de la recta que comparten las tiras
        for (const l of [h, 2 * h]) cerca(H.punto(g, R[i], a * l, g.ya + b * l), H.punto(g, R[i - 1], a * l, g.ya + b * l), 1e-6, 'unión');
      }
      g.tiras.forEach((t, i) => t.poli.forEach(p => assert(H.punto(g, R[i], ...p)[2] > -w * .02, 'no atraviesa la mesa')));
      const x = H.puntaEn(g, v, curva)[0];
      assert(x < previa, 'la punta avanza siempre hacia la izquierda'); previa = x;
      assert(Math.abs(H.vueltaPara(g, x, curva) - v) < .001, 'la hoja sigue al dedo');
    }
  }
}
console.log('papel-hojeo: bien');
