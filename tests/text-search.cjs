const fs = require('fs'), vm = require('vm'), assert = require('node:assert/strict');
const elements = {};
function element(id) {
  return elements[id] ||= {value: '', innerHTML: '', classList: {toggle() {}}, setAttribute() {}, focus() {}, scrollIntoView() {}, addEventListener(type, handler) {this[type] = handler;}};
}
const songs = [
  {number:'H001',folder:'H',title:'Jesús es mi canción',tone:2,lyrics:'En Ti confiaré\n\n cada día.'},
  {number:'L002',folder:'L',title:'Mi refugio',tone:null,lyrics:'Jesús es mi canción\ny mi esperanza.'},
  {number:'C003',folder:'C',title:'Gozo',tone:0,lyrics:'Gloria',lyricVariants:[{title:'Otra versión',lyrics:'Alabanza escondida'}]},
  {number:'H004',folder:'H',title:'<img src=x onerror=alert(1)>',tone:-5,lyrics:'Texto seguro'}
];
const context = {window:{HYMNS:songs, SHEET_SYNC_URL:'', CatalogManager:{groups:()=>'', init(){}, setRemote(){}}, addEventListener(){}}, document:{getElementById:element}, localStorage:{getItem(){return null},setItem(){}}, URL, Map};
vm.createContext(context);
vm.runInContext(fs.readFileSync('docs/app.js','utf8'), context);
function search(query, folder='ALL') {
  element('song-text').value=query;
  element('text-folder-select').value=folder;
  element('text-tab').click();
  element('text-search-form').submit({preventDefault(){}});
  return element('result').innerHTML;
}
let html=search('JESUS ES MI CANCION');
assert(html.includes('2 resultados'));
assert(html.indexOf('data-open="H001"') < html.indexOf('data-open="L002"'));
assert(html.includes('Coincidencia en: Título'));
assert(html.includes('Coincidencia en: Letra'));
assert(html.includes('Sin tono registrado'));
assert(search('confiaré cada dia').includes('data-open="H001"'));
assert(search('alabanza escondida').includes('data-open="C003"'));
assert(search('otra version').includes('data-open="C003"'));
html=search('jesus','L');
assert(html.includes('data-open="L002"') && !html.includes('data-open="H001"'));
assert(search('no-existe-123').includes('No encontramos coincidencias'));
assert(search('   ').includes('Escribe una palabra o frase'));
html=search('<img');assert(html.includes('&lt;img') && !html.includes('<img'));
// A result opens the corresponding code; returning to the text tab keeps the query.
search('mi refugio');
element('result').click({target:{closest(selector){return selector==='[data-open]'?{dataset:{open:'L002'}}:null;}}});
assert.equal(element('hymn-number').value,'L002');
assert(element('result').innerHTML.includes('lyrics-text'));
element('text-tab').click();assert(element('result').innerHTML.includes('data-open="L002"'));
console.log('PASS: title and lyric search, accents, case, line breaks, variants, folder filter, missing tones, empty/no matches, escaping, and opening results.');
