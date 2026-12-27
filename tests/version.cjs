// El servicio avisa si la planilla cambió sin mandar las canciones, y olvida el aviso guardado al editar.
const fs = require('fs'), vm = require('vm'), assert = require('node:assert/strict');
const cache = {}, props = {EDIT_KEY: 'clave'};
let filas = [['H001', 'H', 'Uno', 2, 'Re', 'Mayor', '', 'letra', 'H001', '', 'H001']];
const ctx = {
  SpreadsheetApp: {openById: () => ({getSheetByName: () => ({getLastRow: () => filas.length + 1, getMaxColumns: () => 11, getRange: () => ({getValues: () => filas.map(f => f.slice())})})})},
  Utilities: {DigestAlgorithm: {}, computeDigest: (_, s) => s, base64EncodeWebSafe: s => 'r' + require('crypto').createHash('sha256').update(s).digest('hex')},
  CacheService: {getScriptCache: () => ({get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; }})},
  PropertiesService: {getScriptProperties: () => ({getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, getProperties: () => ({...props}), deleteProperty: k => { delete props[k]; }})},
  LockService: {getScriptLock: () => ({waitLock() {}, releaseLock() {}})},
  ContentService: {MimeType: {}, createTextOutput: t => ({t, setMimeType() { return this; }})}
};
vm.createContext(ctx); vm.runInContext(fs.readFileSync('apps-script/Code.gs', 'utf8'), ctx);
const pedir = p => JSON.parse(ctx.doGet({parameter: p}).t);
const lista = pedir({action: 'list'}), v1 = pedir({action: 'version'});
assert.equal(v1.revision, lista.revision);
assert.equal(v1.rows, undefined);
filas[0][3] = 4;
assert.equal(pedir({action: 'version'}).revision, v1.revision);      // aún en la memoria de 5 segundos
ctx.mutate_ = () => ({success: true});
pedir({action: 'mutate', key: 'clave', operationId: 'operacion-de-prueba-1', payload: '{}'});
assert.notEqual(pedir({action: 'version'}).revision, v1.revision);   // tras editar, avisa enseguida
console.log('version ok');
