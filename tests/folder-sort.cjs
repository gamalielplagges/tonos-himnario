const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

const elements = {};
function element(id) {
  if (elements[id]) return elements[id];
  let value = '';
  if (id === 'folder-select') value = 'H';
  if (id === 'tone-folder-select' || id === 'text-folder-select') value = 'ALL';
  if (id === 'folder-sort') value = 'code-asc';
  return elements[id] = {
    value,
    innerHTML: '',
    hidden: false,
    classList: {toggle() {}},
    setAttribute() {},
    focus() {},
    scrollIntoView() {},
    addEventListener(type, callback) { this[type] = callback; }
  };
}

const songs = [
  {number: 'H010', folder: 'H', title: 'Zeta', tone: 2, lyrics: 'Letra Zeta'},
  {number: 'H002', folder: 'H', title: 'Álabanza', tone: null, lyrics: 'Letra Alfa'},
  {number: 'H001', folder: 'H', title: 'Beta', tone: -5, lyrics: 'Letra Beta'}
];
const manager = {groups: () => '', init() {}, setRemote() {}};
const context = {
  window: {HYMNS: songs, CatalogManager: manager, SHEET_SYNC_URL: '', addEventListener() {}},
  document: {getElementById: element},
  localStorage: {getItem() { return null; }, setItem() {}},
  CSS: {escape: (value) => value},
  URL,
  Map
};

vm.createContext(context);
vm.runInContext(fs.readFileSync('docs/app.js', 'utf8'), context);

function positions(html) {
  return ['H001', 'H002', 'H010'].map((code) => html.indexOf(`data-open="${code}"`));
}

function showFolder(order) {
  element('folder-sort').value = order;
  element('hymn-number').value = '';
  element('search-form').submit({preventDefault() {}});
  return element('result').innerHTML;
}

let html = showFolder('code-asc');
let at = positions(html);
assert(at[0] < at[1] && at[1] < at[2]);

html = showFolder('code-desc');
at = positions(html);
assert(at[2] < at[1] && at[1] < at[0]);

html = showFolder('tone-asc');
at = positions(html);
assert(at[0] < at[2] && at[2] < at[1]);
assert(html.includes('-5 · Sol · Mayor'));
assert(html.includes('<b>-5</b><span>Sol Mayor</span>'));
assert(html.includes('Sin tono · Mayor'));

html = showFolder('title-asc');
at = positions(html);
assert(at[1] < at[0] && at[0] < at[2]);

element('folder-sort').value = 'code-desc';
element('folder-select').change();
assert(element('hymn-number').value === '');
assert(element('result').innerHTML.includes('Número: mayor a menor'));

console.log('PASS: folder lists sort by code ascending, code descending, tone and title, with missing tones last.');
