// Todo el contenido está cifrado en c/ (AES-GCM). La llave sale de la contraseña con PBKDF2 y solo se recuerda mientras la app esté abierta.
{
const SAL='2fcb1647e8a726058711859bd8fb6b70',VUELTAS=1500000,$=i=>document.getElementById(i);let llave=null;const urls=new Map();
const aBytes=h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16)),nom=f=>f.replaceAll('/','-');
const traer=async f=>{const r=await fetch(`c/${nom(f)}.bin`);if(!r.ok)throw Error(f);return r.arrayBuffer()};
const abrir=(b,f,k=llave)=>crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:new TextEncoder().encode(nom(f))},k,b.slice(12));
const leer=async f=>abrir(await traer(f),f);
const url=f=>{if(!urls.has(f))urls.set(f,leer(f).then(b=>URL.createObjectURL(new Blob([b],{type:'image/webp'}))).catch(e=>{urls.delete(f);throw e}));return urls.get(f)};
const lista=new Promise(ya=>{
 const probar=async bytes=>{const c=await traer('cantos.json'),k=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);try{await abrir(c,'cantos.json',k)}catch{return false}
  llave=k;try{sessionStorage.setItem('editor-llave',JSON.stringify([SAL,[...new Uint8Array(bytes)]]))}catch{}return true};
 const entrar=()=>{$('candado').hidden=true;$('lista').hidden=false;navigator.storage?.persist?.().catch(()=>{});ya()},boton=$('k-form').querySelector('button');
 $('k-form').onsubmit=async e=>{e.preventDefault();boton.disabled=true;boton.textContent='Abriendo…';$('k-mal').textContent='';
  try{const base=await crypto.subtle.importKey('raw',new TextEncoder().encode($('k-clave').value.trim()),'PBKDF2',false,['deriveBits']);
   if(await probar(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:aBytes(SAL),iterations:VUELTAS},base,256)))return entrar();
   $('k-mal').textContent='Esa contraseña no es. Prueba otra vez.';$('k-clave').value=''}catch{$('k-mal').textContent='No se pudo abrir. Revisa tu conexión y prueba otra vez.'}
  boton.disabled=false;boton.textContent='Entrar';$('k-clave').focus()};
 try{const [s,b]=JSON.parse(sessionStorage.getItem('editor-llave'))||[];if(s===SAL)probar(new Uint8Array(b)).then(si=>si&&entrar()).catch(()=>{})}catch{}
});
window.WEB={lista,leer,url};
}
