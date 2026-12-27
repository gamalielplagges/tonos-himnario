const assert = require('node:assert/strict');
const {estrofas, normalizar} = require('../docs/papel/letra.js');

let e = estrofas('1.-Alma mía no delires\n //Que posees//.\n\n2.- Jesucristo\n\nCORO: \n¡Nunca me falte!\n\nII.- Quisiera verle\n\nCoro 2: //Gloria//');
assert.deepEqual(e.map(x => [x.tipo, x.marca]), [['numero', '1'], ['numero', '2'], ['coro', 'Coro'], ['romano', 'II'], ['coro', 'Coro 2']]);
assert.deepEqual(e[0].versos.map(v => v.texto), ['Alma mía no delires', '//Que posees//.']);
assert.equal(e[2].versos[0].texto, '¡Nunca me falte!');
assert.equal(e[4].versos[0].texto, '//Gloria//');
// El espacio entre medias estrofas se conserva; el de una línea en blanco tras cada verso, no.
assert.deepEqual(estrofas('1.- a\nb\n\nc\nd')[0].versos.map(v => v.aire), [false, false, true, false]);
assert.deepEqual(estrofas('1.- a\n\nb\n\nc')[0].versos.map(v => v.aire), [false, false, false]);
// Palabras comunes no se confunden con marcas.
assert.deepEqual(estrofas('Vi. la luz\nCoronadle a Él\nMi final feliz\n5.000 comieron').map(x => x.tipo).includes('coro'), false);
assert.equal(estrofas('5.000 comieron')[0].versos[0].texto, '5.000 comieron');
assert.deepEqual(estrofas(''), []);
assert.equal(normalizar('¡Oh, Jesús!'), 'oh jesus');
const {hallar} = require('../docs/papel/letra.js');
assert.deepEqual(hallar('Todo a Dios en ORACIÓN, sí', 'oracion'), ['Todo a Dios en ', 'ORACIÓN', ', sí']);
assert.deepEqual(hallar('¡Oh, Jesús, mi bien!', 'jesus mi'), ['¡Oh, ', 'Jesús, mi', ' bien!']);
assert.equal(hallar('Himno de adoración', 'oracion'), null);          // solo desde el comienzo de una palabra
assert.equal(hallar('texto', ''), null);
console.log('papel-letra ok');
