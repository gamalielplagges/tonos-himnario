const assert = require('assert');
const { hoyEnChile, elegirSemana, localidadesDe, filtrar, diasEntre, nombreDia, nombrePeriodo } = require('../docs/avisos/avisos.js');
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
const dias = [{ fecha: '2026-12-29', lugares: [{ lugar: 'Tomé' }, { lugar: 'Paine' }] }, { fecha: '2026-12-30', lugares: [{ lugar: 'Google Meet', general: true }] }, { fecha: '2026-12-31', lugares: [{ lugar: 'Paine' }] }];
assert.deepStrictEqual(localidadesDe({ dias }), ['Paine', 'Tomé']);
// Brisamar y Templo Central van siempre juntos en Michaihue.
const m = [{ fecha: '2026-12-29', nota: 'Feriado', notaDe: 'Michaihue', lugares: ['Cipolletti', 'Brisamar', 'Brisa del Mar', 'La Central', 'Templo Central', 'Michaihue'].map(lugar => ({ lugar })) }];
assert.deepStrictEqual(localidadesDe({ dias: m }), ['Michaihue', 'Cipolletti']);
assert.strictEqual(filtrar(m, 'Michaihue')[0].lugares.length, 5);
assert.strictEqual(filtrar(m, 'Michaihue')[0].nota, 'Feriado');
assert.strictEqual(filtrar(m, 'Cipolletti')[0].nota, '');
assert.deepStrictEqual(filtrar(dias, 'Tomé').map(d => d.fecha + d.lugares.length), ['2026-12-291', '2026-12-301'], 'lo general se ve siempre');
assert.strictEqual(filtrar(dias, ''), dias);
assert.deepStrictEqual(diasEntre('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
// Lo escrito en avisos.json está completo y cada día cae dentro de su semana.
for (const s of datos.semanas) {
  assert(s.desde <= s.hasta);
  for (const d of s.dias) {
    assert(d.fecha >= s.desde && d.fecha <= s.hasta, d.fecha);
    for (const l of d.lugares) { assert(l.lugar); for (const x of l.actividades) assert(x.texto && x.hora !== ''); }
  }
}
console.log('avisos: ok');
