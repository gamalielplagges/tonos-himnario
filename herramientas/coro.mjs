// Cifra y descifra el contenido de la app del coro (docs/coro/c/). La contraseña va en CORO_CLAVE, nunca en el repositorio.
//   CORO_CLAVE=… node herramientas/coro.mjs abrir DESTINO            deja en DESTINO/carpeta y DESTINO/futuros los archivos sin cifrar
//   CORO_CLAVE=… node herramientas/coro.mjs armar ORIGEN             cifra ORIGEN/carpeta y ORIGEN/futuros; solo rehace lo que cambió
//   CORO_CLAVE=… node herramientas/coro.mjs armar ORIGEN --clave-nueva   cambia la contraseña y vuelve a cifrar todo
// Cada sección lleva cantos.json, textos.json, letra.json, sincronia.json, paginas/, audio/ y partituras/.
// DESTINO y ORIGEN deben estar fuera del repositorio, que es público.
import {readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync} from 'node:fs';
import {join, dirname, resolve, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv, createHash} from 'node:crypto';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..'), APP = process.env.CORO_APP || join(RAIZ, 'docs/coro'), C = join(APP, 'c');
const VUELTAS = 1500000, SECCIONES = ['carpeta', 'futuros'];
const [orden, lugar, ...extra] = process.argv.slice(2), clave = (process.env.CORO_CLAVE || '').trim().normalize('NFC');
const fin = t => { console.error(t); process.exit(1); };
if (!['abrir', 'armar'].includes(orden) || !lugar) fin('Uso: node herramientas/coro.mjs abrir|armar CARPETA');
if (!clave) fin('Falta la contraseña en CORO_CLAVE.');
if (!relative(RAIZ, resolve(lugar)).startsWith('..')) fin('Usa una carpeta fuera del repositorio.');

// Formato: 12 bytes al azar + AES-256-GCM (el sello va al final, como lo espera el navegador).
const cifrar = (b, k, nombre) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', k, iv); c.setAAD(Buffer.from(nombre)); return Buffer.concat([iv, c.update(b), c.final(), c.getAuthTag()]); };
const descifrar = (b, k, nombre) => { const d = createDecipheriv('aes-256-gcm', k, b.subarray(0, 12)); d.setAAD(Buffer.from(nombre)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]); };
const derivar = (sal, vueltas) => pbkdf2Sync(clave, sal, vueltas, 32, 'sha256');

function llavePublicada() {
  const l = JSON.parse(readFileSync(join(C, 'llave.json')));
  try { return descifrar(Buffer.from(l.llave, 'base64'), derivar(Buffer.from(l.sal, 'hex'), l.vueltas), 'llave'); } catch { return null; }
}
const hay = existsSync(join(C, 'llave.json'));
let llave = hay ? llavePublicada() : null;

if (orden === 'abrir') {
  if (!llave) fin(hay ? 'Esa contraseña no es.' : 'Todavía no hay contenido cifrado.');
  const indice = JSON.parse(descifrar(readFileSync(join(C, 'indice')), llave, 'indice'));
  for (const [f, n] of Object.entries(indice)) { const d = join(lugar, f); mkdirSync(dirname(d), {recursive: true}); writeFileSync(d, descifrar(readFileSync(join(C, n)), llave, f)); }
  console.log(`${Object.keys(indice).length} archivos en ${lugar}`);
} else {
  const nueva = extra.includes('--clave-nueva');
  if (hay && !llave && !nueva) fin('Esa contraseña no es la publicada. Para cambiarla agrega --clave-nueva.');
  const archivos = SECCIONES.flatMap(s => readdirSync(join(lugar, s), {recursive: true, withFileTypes: true}).filter(x => x.isFile())
    .map(x => relative(lugar, join(x.parentPath, x.name))).filter(f => /^\w+\/((cantos|textos|letra|sincronia)\.json|(paginas|audio|partituras)\/[\w-]+\.(webp|mp3|pdf))$/.test(f))).sort();
  for (const s of SECCIONES) if (!archivos.includes(`${s}/cantos.json`)) fin(`Falta ${s}/cantos.json`);
  let antes = {};
  if (llave && !nueva) antes = JSON.parse(descifrar(readFileSync(join(C, 'indice')), llave, 'indice'));
  else llave = randomBytes(32);
  mkdirSync(C, {recursive: true});
  const indice = {}; let rehechos = 0;
  for (const f of archivos) {
    const b = readFileSync(join(lugar, f)), previo = antes[f] && join(C, antes[f]);
    if (previo && existsSync(previo) && descifrar(readFileSync(previo), llave, f).equals(b)) { indice[f] = antes[f]; continue; }
    const x = cifrar(b, llave, f), n = createHash('sha256').update(x).digest('hex').slice(0, 32);   // el nombre cambia cuando cambia el archivo
    writeFileSync(join(C, n), x); indice[f] = n; rehechos++;
  }
  if (!Object.keys(antes).length) {
    const sal = randomBytes(16);
    writeFileSync(join(C, 'llave.json'), JSON.stringify({sal: sal.toString('hex'), vueltas: VUELTAS, llave: cifrar(llave, derivar(sal, VUELTAS), 'llave').toString('base64')}));
  }
  if (rehechos || JSON.stringify(indice) !== JSON.stringify(antes)) writeFileSync(join(C, 'indice'), cifrar(Buffer.from(JSON.stringify(indice)), llave, 'indice'));
  const quedan = new Set([...Object.values(indice), 'indice', 'llave.json']);
  for (const n of readdirSync(C)) if (!quedan.has(n)) rmSync(join(C, n));
  console.log(`${archivos.length} archivos, ${rehechos} cifrados de nuevo`);
}
