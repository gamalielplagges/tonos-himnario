const assert = require('assert');
const { hoyEnChile, elegirSemana, nombreDia, nombrePeriodo } = require('../docs/avisos/avisos.js');
const datos = require('../docs/avisos/avisos.json');

const a = { desde: '2026-12-28', hasta: '2027-01-03' }, b = { desde: '2027-01-04', hasta: '2027-01-10' };
assert.strictEqual(elegirSemana([b, a], '2026-12-28'), a);
assert.strictEqual(elegirSemana([b, a], '2027-01-03'), a, 'el último día sigue vigente');
assert.strictEqual(elegirSemana([b, a], '2027-01-04'), b, 'cambia sola a la semana siguiente');
assert.strictEqual(elegirSemana([a, b], '2027-01-11'), null, 'lo vencido no se muestra');
// La fecha es la de Chile (UTC-3 en verano, UTC-4 en invierno), no la del teléfono.
assert.strictEqual(hoyEnChile(new Date('2027-01-04T02:59:00Z')), '2027-01-03');
assert.strictEqual(hoyEnChile(new Date('2027-01-04T03:00:00Z')), '2027-01-04');
assert.strictEqual(hoyEnChile(new Date('2026-07-01T03:30:00Z')), '2026-06-30');
assert.strictEqual(nombreDia('2026-12-13'), 'Domingo 13 de diciembre');
assert.strictEqual(nombrePeriodo('2026-12-07', '2026-12-13'), 'Semana del 7 al 13 de diciembre de 2026');
assert.strictEqual(nombrePeriodo('2026-12-28', '2027-01-03'), 'Semana del 28 de diciembre de 2026 al 3 de enero de 2027');
// Lo escrito en avisos.json está completo y cada día cae dentro de su semana.
for (const s of datos.semanas) {
  assert(s.desde <= s.hasta);
  for (const d of s.dias) {
    assert(d.fecha >= s.desde && d.fecha <= s.hasta, d.fecha);
    for (const l of d.lugares) { assert(l.lugar); for (const x of l.actividades) assert(x.hora && x.texto); }
  }
}
console.log('avisos: ok');
