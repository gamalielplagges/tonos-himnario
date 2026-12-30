/**
 * Registro de ingresos a la carpeta del coro. Va dentro de su propia planilla (Extensiones > Apps Script).
 * Solo agrega filas: desde fuera nadie puede leer la lista. Se publica como aplicación web, ejecutada por el dueño y con acceso para cualquiera.
 * @OnlyCurrentDoc
 */
const HOJA = 'Ingresos', ZONA = 'America/Santiago', TOPE_POR_HORA = 300;
function doPost(e) {
  let r;
  try { r = anotar_(JSON.parse(e.postData.contents)); } catch (error) { r = {success: false, error: error.message}; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('{"success":true}').setMimeType(ContentService.MimeType.JSON); }
function anotar_(p) {
  // parte siempre con letra: algo como "=IMPORTDATA(…)" sería una fórmula para la planilla
  const nombre = String(p.nombre || '').replace(/[\u0000-\u001f\s]+/g, ' ').replace(/^[^\p{L}]+/u, '').trim().slice(0, 60), id = String(p.id || '');
  if (nombre.length < 2 || !/^[0-9a-f]{24}$/.test(id)) throw Error('Ingreso inválido');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cache = CacheService.getScriptCache();
    if (cache.get('i' + id)) return {success: true};                    // reenvío del mismo ingreso
    const van = Number(cache.get('van') || 0);
    if (van >= TOPE_POR_HORA) throw Error('Demasiados ingresos');       // la dirección es pública: evita que alguien llene la planilla
    const hoja = hoja_(), ahora = Date.now(), c = Number(p.cuando);
    const cuando = new Date(c > ahora - 90 * 864e5 && c < ahora ? c : ahora);   // pudo entrar sin internet y enviarse después
    const fila = hoja.getLastRow() + 1;
    hoja.getRange(fila, 1, 1, 3).setNumberFormat('@')
      .setValues([[Utilities.formatDate(cuando, ZONA, 'yyyy-MM-dd'), Utilities.formatDate(cuando, ZONA, 'HH:mm'), nombre]]);
    cache.put('i' + id, '1', 21600); cache.put('van', String(van + 1), 3600);
    return {success: true};
  } finally { lock.releaseLock(); }
}
function hoja_() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let h = libro.getSheetByName(HOJA);
  if (!h) { h = libro.insertSheet(HOJA, 0); h.getRange(1, 1, 1, 3).setValues([['Fecha', 'Hora', 'Nombre']]).setFontWeight('bold'); h.setFrozenRows(1); h.setColumnWidth(3, 260); }
  return h;
}
