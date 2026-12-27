// La libreta de Mendoza: están todas, en orden, y al mostrarlas no se pierde ni cambia una palabra.
const assert = require('node:assert/strict');
const {leer, versos} = require('../docs/alabanzas/estrofas.js');
const A = require('../docs/alabanzas/alabanzas.json');
assert.deepEqual(A.map(a => a.codigo), [...Array.from({length: 177}, (_, i) => String(i + 1)), 'M1', 'M2', 'M3']);
const pelado = t => t.replace(/[\s.:-]/g, '').toLowerCase();
for (const a of A) {
  const es = leer(a.letra);
  assert(a.titulo && es.length, a.codigo);
  assert.equal(pelado(es.map(e => e.marca + e.versos.map(v => v.texto).join('')).join('')), pelado(a.letra), 'texto de la ' + a.codigo);
  es.forEach(e => assert(e.versos.length, 'estrofa vacía en la ' + a.codigo));
}
assert.deepEqual(versos('Vivo feliz y canto a mi Señor. ¡Aleluya! Cada mañana te alabaré.'), ['Vivo feliz y canto a mi Señor. ¡Aleluya!', 'Cada mañana te alabaré.']);
console.log('alabanzas ok');
