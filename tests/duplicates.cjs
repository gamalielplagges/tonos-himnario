const fs = require('fs');
const vm = require('vm');
const assert = require('node:assert/strict');

const modal = {className:'', innerHTML:'', addEventListener(){}, querySelector(){}, open:false};
const context = {
  window: {},
  document: {createElement(){return modal;}, body:{appendChild(){}}},
  Set
};
vm.createContext(context);
vm.runInContext(fs.readFileSync('docs/catalog-manager.js', 'utf8'), context);

const songs = [
  {number:'H001', title:'Santo, Santo', lyrics:'Una letra suficientemente larga para probar que dos canciones son exactamente la misma letra completa.'},
  {number:'L001', title:'Otro título', lyrics:'Una letra suficientemente larga para probar que dos canciones son exactamente la misma letra completa.'},
  {number:'C001', title:'Jesús es mi gran amigo', lyrics:'Una letra distinta'},
  {number:'A001', title:'Jesus es mi gran amigo!', lyrics:'Otra letra'},
  {number:'B001', title:'Completamente diferente', lyrics:'Nada igual'}
  ,{number:'S001', title:'EDM - Clase 1', lyrics:'Documento uno'}
  ,{number:'S002', title:'EDM - Clase 2', lyrics:'Documento dos'}
];
const matches = context.window.CatalogManager.potentialDuplicates(songs);
assert.equal(matches[0].reason, 'Letra idéntica');
assert.equal(matches[0].score, 100);
assert(matches.some((match) => match.first.number === 'C001' && match.second.number === 'A001'));
assert(!matches.some((match) => match.first.number === 'B001' || match.second.number === 'B001'));
assert(!matches.some((match) => match.first.number === 'S001' && match.second.number === 'S002'));

const dataContext = {window:{}};
vm.createContext(dataContext);
vm.runInContext(fs.readFileSync('tests/fixtures/data.js', 'utf8'), dataContext);
const started = Date.now();
const actual = context.window.CatalogManager.potentialDuplicates(dataContext.window.HYMNS);
assert(Date.now() - started < 5000);
assert(actual.length > 0);
assert(actual.every((match, index) => index === 0 || actual[index - 1].score >= match.score));
console.log(`PASS: duplicate detection found ${actual.length} potential pairs in the current catalog, sorted by confidence.`);
