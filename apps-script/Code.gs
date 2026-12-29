const SPREADSHEET_ID = '1dG4bulfQfVvt-gUriGAqQCwmRLnfamdeUYKO8km1khw';
const SHEET_NAME = 'Tonos revisados';
const TONE_NAMES = {'-7':'Fa','-6':'Sol♭ / Fa♯','-5':'Sol','-4':'La♭ / Sol♯','-3':'La','-2':'Si♭ / La♯','-1':'Si','0':'Do','1':'Re♭ / Do♯','2':'Re','3':'Mi♭ / Re♯','4':'Mi','5':'Fa','6':'Sol♭ / Fa♯','7':'Sol'};
function getSheet_(){const s=SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);if(!s)throw Error('No se encontró Tonos revisados');return s;}
function read_(){const s=getSheet_();return s.getLastRow()<2?[]:s.getRange(2,1,s.getLastRow()-1,Math.min(s.getMaxColumns(),11)).getValues().filter(r=>r[0]);}
function revision_(rows){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(rows)));}
function listTones_(){const values=read_();return {success:true,catalogVersion:4,revision:revision_(values),rows:values.map(r=>({code:String(r[0]),folder:String(r[1]),title:String(r[2]),tone:r[3]===''?null:Number(r[3]),note:String(r[4]||''),harmony:r[5]==='Menor'?'Menor':'Mayor',updatedAt:r[6] instanceof Date?r[6].toISOString():String(r[6]||''),lyrics:String(r[7]||''),id:String(r[8]||r[0]),lyricVariants:parseVariants_(r[9]),originalCode:String(r[10]||r[0])}))};}
// Respuesta mínima para que el Himnario Digital ICU pregunte seguido si algo cambió, sin bajar todas las canciones.
function version_(){const cache=CacheService.getScriptCache();let r=cache.get('version');if(!r){r=revision_(read_());cache.put('version',r,5);}return {success:true,revision:r};}
// Si la memoria temporal falla, la edición ya guardada no se pierde: el aviso solo tarda 5 segundos más.
function olvidarVersion_(){try{CacheService.getScriptCache().remove('version');}catch(_){}}
function parseVariants_(s){try{return JSON.parse(s||'[]');}catch(_){return [];}}
// --- Protección de edición ---
// La clave se guarda en Propiedades del script (EDIT_KEY), nunca en el código ni en la app.
// Sin EDIT_KEY configurada, toda edición queda bloqueada.
function requireKey_(key){
 const expected=PropertiesService.getScriptProperties().getProperty('EDIT_KEY');
 if(!expected)throw Error('La edición está desactivada: falta configurar la clave en el servicio.');
 const cache=CacheService.getScriptCache(),fails=Number(cache.get('key_fails')||0);
 if(fails>=10)throw Error('Demasiados intentos con clave incorrecta. Espera 15 minutos.');
 const given=String(key||'');let diff=given.length^expected.length;
 for(let i=0;i<Math.max(given.length,expected.length);i++)diff|=(given.charCodeAt(i)||0)^(expected.charCodeAt(i)||0);
 if(diff){cache.put('key_fails',String(fails+1),900);throw Error('Clave de edición incorrecta.');}
}
function doGet(e){
 try{
  const p=e&&e.parameter||{};let result;
  if(p.action==='status'){
   const raw=PropertiesService.getScriptProperties().getProperty('op_'+p.id);
   result=raw?JSON.parse(raw):{success:true,pending:true};
  }else if(p.action==='version'){
   result=version_();
  }else if(p.action==='checkKey'){
   requireKey_(p.key);result={success:true};
  }else if(p.action==='mutate'){
   requireKey_(p.key);
   const command=JSON.parse(p.payload||'{}');
   command.operationId=p.operationId;command.revision=p.revision;delete command.key;
   result=runOperation_(command);
  }else if(p.action==='update'){requireKey_(p.key);result=legacyUpdate_(p);olvidarVersion_();}
  else result=listTones_();
  return respond_(result,p.callback);
 }catch(error){return respond_({success:false,error:error.message},e&&e.parameter&&e.parameter.callback);}
}
function doPost(e){
 try{const p=JSON.parse(e.postData.contents);requireKey_(p.key);delete p.key;return respond_(runOperation_(p));}
 catch(error){return respond_({success:false,error:error.message});}
}
function runOperation_(p){
 if(!/^[a-zA-Z0-9-]{16,80}$/.test(p.operationId||''))throw Error('Operación inválida');
 const lock=LockService.getScriptLock();lock.waitLock(20000);
 try{
  const props=PropertiesService.getScriptProperties(),key='op_'+p.operationId;
  const prior=props.getProperty(key);if(prior)return JSON.parse(prior);
  let result;try{result=mutate_(p);}catch(error){result={success:false,error:error.message};}
  olvidarVersion_();
  result.operationId=p.operationId;result.receivedAt=Date.now();props.setProperty(key,JSON.stringify(result));
  const all=props.getProperties();const keys=Object.keys(all).filter(k=>k.indexOf('op_')===0)
   .sort((a,b)=>JSON.parse(all[a]).receivedAt-JSON.parse(all[b]).receivedAt);
  keys.slice(0,Math.max(0,keys.length-80)).forEach(k=>props.deleteProperty(k));return result;
 }finally{lock.releaseLock();}
}
function mutate_(p){
 const before=read_();if(p.revision!==revision_(before))throw Error('La base cambió en otro dispositivo o en Sheets. Actualiza la lista y vuelve a intentarlo.');
 const rows=before.map(r=>{const v=r.slice();while(v.length<11)v.push('');if(!v[8])v[8]=String(v[0]);if(!v[10])v[10]=String(v[0]);return v;});
 const index=rows.findIndex(r=>r[8]===p.id);let changed=[];const now=new Date();
 if(p.action==='delete'){
  if(index<0)throw Error('No se encontró la canción');const old=rows[index];rows.splice(index,1);changed.push({before:old,after:null});
  if(p.shift){const match=String(old[0]).match(/^([A-Za-z]+)(\d+)$/);if(!match)throw Error('Solo se pueden correr códigos numéricos sin subnúmeros');const base=Number(match[2]);
   if(rows.some(r=>r[1]===old[1]&&String(r[0]).includes(',')))throw Error('Esta carpeta contiene subnúmeros; elimina conservando los códigos.');
   rows.forEach(r=>{const m=String(r[0]).match(/^([A-Za-z]+)(\d+)$/);if(r[1]===old[1]&&m&&Number(m[2])>base){const prev=r.slice();r[0]=m[1]+String(Number(m[2])-1).padStart(m[2].length,'0');r[6]=now;changed.push({before:prev,after:r});}});
  }
 }else if(p.action==='merge'){
  if(index<0)throw Error('No se encontró la canción que debe permanecer');
  const absorbedIndex=rows.findIndex(r=>r[8]===p.absorbedId);
  if(absorbedIndex<0)throw Error('No se encontró la canción que será absorbida');
  if(index===absorbedIndex)throw Error('Selecciona dos canciones distintas');
  const keep=rows[index],absorbed=rows[absorbedIndex],beforeKeep=keep.slice(),beforeAbsorbed=absorbed.slice();
  const variants=parseVariants_(keep[9]);
  function addVariant_(variant){
   const title=String(variant.title||''),lyrics=String(variant.lyrics||'');
   if(!title&&!lyrics)return;
   const exists=(title===String(keep[2])&&lyrics===String(keep[7]))||variants.some(v=>String(v.title||'')===title&&String(v.lyrics||'')===lyrics);
   if(!exists)variants.push({title:title,lyrics:lyrics,absorbedCode:String(variant.absorbedCode||absorbed[0])});
  }
  addVariant_({title:String(absorbed[0])+' — '+String(absorbed[2]),lyrics:String(absorbed[7]),absorbedCode:String(absorbed[0])});
  parseVariants_(absorbed[9]).forEach(function(v){addVariant_({title:v.title,lyrics:v.lyrics,absorbedCode:v.absorbedCode||absorbed[0]});});
  const variantsJson=JSON.stringify(variants);if(variantsJson.length>49000)throw Error('Las letras combinadas superan el tamaño admitido por Sheets');
 keep[9]=variantsJson;keep[6]=now;
  rows.splice(absorbedIndex,1);
  changed.push({before:beforeKeep,after:keep.slice()},{before:beforeAbsorbed,after:null});
 }else if(p.action==='combine'){
  const ids=Array.isArray(p.ids)?p.ids.map(String):[];
  if(ids.length<2||ids.length>20||new Set(ids).size!==ids.length)throw Error('Selecciona entre 2 y 20 canciones distintas');
  const sources=ids.map(id=>rows.find(r=>r[8]===id));if(sources.some(r=>!r))throw Error('No se encontró una de las canciones seleccionadas');
  const output=p.output||{},folder=String(output.folder||''),code=String(output.code||'').trim().toUpperCase(),title=String(output.title||'').trim();
  if(!/^[A-Za-z]{1,20}$/.test(folder))throw Error('Carpeta inválida');
  if(!new RegExp('^'+folder.toUpperCase()+'\\d+(?:,\\d{2})?$').test(code))throw Error('El código debe comenzar con la carpeta y terminar en un número');
  if(!title)throw Error('Escribe el título de la canción unida');
  const tone=output.tone===null||output.tone===''?null:Number(output.tone);if(tone!==null&&(!Number.isInteger(tone)||tone < -7||tone > 7))throw Error('Tono inválido');
  const sections=sources.map(function(r){const lyric=String(r[7]||'').trim();return p.includeHeadings&&lyric?String(r[2])+'\n\n'+lyric:lyric;}).filter(Boolean);
  const lyrics=sections.join('\n\n').trim();if(lyrics.length>49000)throw Error('La suma de las letras supera el tamaño admitido por Sheets');
  if(p.mode==='absorb'){
   const keepIndex=rows.findIndex(r=>r[8]===String(p.keepId));if(keepIndex<0||!ids.includes(String(p.keepId)))throw Error('Elige cuál canción conservar');
   const duplicate=rows.find(r=>String(r[0]).toUpperCase()===code&&r[8]!==String(p.keepId));if(duplicate)throw Error('Ese código ya existe. Elige otro número.');
   const keep=rows[keepIndex],beforeKeep=keep.slice();
   keep[0]=code;keep[1]=folder;keep[2]=title;keep[3]=tone===null?'':tone;keep[4]=tone===null?'':TONE_NAMES[tone];keep[5]=output.harmony==='Menor'?'Menor':'Mayor';keep[6]=now;keep[7]=lyrics;
   changed.push({before:beforeKeep,after:keep.slice()});
   sources.filter(r=>r[8]!==String(p.keepId)).forEach(function(r){changed.push({before:r.slice(),after:null});});
   for(let i=rows.length-1;i>=0;i--)if(ids.includes(String(rows[i][8]))&&rows[i][8]!==String(p.keepId))rows.splice(i,1);
  }else if(p.mode==='new'){
   if(rows.some(r=>String(r[0]).toUpperCase()===code))throw Error('Ese código ya existe. Elige otro número.');
   const next=[code,folder,title,tone===null?'':tone,tone===null?'':TONE_NAMES[tone],output.harmony==='Menor'?'Menor':'Mayor',now,lyrics,Utilities.getUuid(),'[]',code];
   rows.push(next);changed.push({before:null,after:next});
  }else throw Error('Elige qué hacer con las canciones originales');
 }else if(['edit','move','copy','create'].includes(p.action)){
  if(p.action!=='create'&&index<0)throw Error('No se encontró la canción');
  const s=p.song||{},folder=String(s.folder||'');if(!/^[A-Za-z]{1,20}$/.test(folder))throw Error('Carpeta inválida');
  const code=String(s.code||'').trim().toUpperCase();if(!new RegExp('^'+folder.toUpperCase()+'\\d+(?:,\\d{2})?$').test(code))throw Error('El código debe comenzar con la carpeta y terminar en un número');
  const title=String(s.title||'').trim();if(!title)throw Error('Escribe un título');
  const tone=s.tone===null||s.tone===''?null:Number(s.tone);if(tone!==null&&(!Number.isInteger(tone)||tone < -7||tone > 7))throw Error('Tono inválido');
  const copying=p.action==='copy'||p.action==='create',old=copying?null:rows[index];
  const prior=index>=0?rows[index]:null;
  const next=[code,folder,title,tone===null?'':tone,tone===null?'':TONE_NAMES[tone],s.harmony==='Menor'?'Menor':'Mayor',now,String(s.lyrics||''),copying?Utilities.getUuid():rows[index][8],JSON.stringify(s.lyricVariants||parseVariants_(prior&&prior[9])),prior?prior[10]:code];
  if(next[7].length>49000||next[9].length>49000)throw Error('La letra supera el tamaño admitido por Sheets');
  if(copying)rows.push(next);else rows[index]=next;changed.push({before:old,after:next});
 }else throw Error('Acción inválida');
 const codes=rows.map(r=>String(r[0]).toUpperCase());if(new Set(codes).size!==codes.length)throw Error('Ese código ya existe. Elige otro número.');
 const book=SpreadsheetApp.openById(SPREADSHEET_ID);let history=book.getSheetByName('Historial de canciones');if(!history){history=book.insertSheet('Historial de canciones');history.appendRow(['Fecha','Operación','ID operación','Antes','Después']);}
 const log=changed.map(c=>[now,p.action,p.operationId,JSON.stringify(c.before),JSON.stringify(c.after)]);if(log.some(r=>r[3].length>49000||r[4].length>49000))throw Error('El registro es demasiado largo para guardar su historial');
 history.getRange(history.getLastRow()+1,1,log.length,5).setValues(log);
 const sheet=getSheet_();if(sheet.getMaxColumns()<11)sheet.insertColumnsAfter(sheet.getMaxColumns(),11-sheet.getMaxColumns());if(sheet.getMaxRows()<rows.length+1)sheet.insertRowsAfter(sheet.getMaxRows(),rows.length+1-sheet.getMaxRows());
 sheet.getRange(1,8,1,4).setValues([['Letra','ID permanente','Variantes de letra','Código original']]);

 // Plain text prevents titles/lyrics starting with '=' from being evaluated.
 const safe=rows.map(r=>r.map(v=>typeof v==='string'&&v.startsWith('=')?"'"+v:v));
 if(rows.length)sheet.getRange(2,1,rows.length,11).setValues(safe);
 if(before.length>rows.length)sheet.getRange(rows.length+2,1,before.length-rows.length,11).clearContent();
 SpreadsheetApp.flush();return {success:true,operationId:p.operationId,revision:revision_(read_())};
}
function legacyUpdate_(p){const lock=LockService.getScriptLock();lock.waitLock(20000);try{if(p.tone==null||String(p.tone).trim()==='')throw Error('Selecciona un tono');const tone=Number(p.tone);if(!Number.isInteger(tone)||tone < -7||tone > 7)throw Error('Tono inválido');const sheet=getSheet_(),match=sheet.getRange(2,1,sheet.getLastRow()-1,1).createTextFinder(String(p.code).toUpperCase()).matchEntireCell(true).findNext();if(!match)throw Error('No se encontró la canción');sheet.getRange(match.getRow(),4,1,4).setValues([[tone,TONE_NAMES[tone],p.harmony==='Menor'?'Menor':'Mayor',new Date()]]);SpreadsheetApp.flush();return {success:true};}finally{lock.releaseLock();}}
function respond_(payload,callback){const json=JSON.stringify(payload);return ContentService.createTextOutput(/^[A-Za-z_$][\w$]*$/.test(String(callback||''))?callback+'('+json+');':json).setMimeType(callback?ContentService.MimeType.JAVASCRIPT:ContentService.MimeType.JSON);}
// --- Menú en la planilla para definir la clave sin escribirla en el código ---
function onOpen(){SpreadsheetApp.getUi().createMenu('Himnario').addItem('Cambiar clave de edición','configurarClave').addToUi();}
function configurarClave(){
 const ui=SpreadsheetApp.getUi();
 const r=ui.prompt('Clave de edición','Escribe la nueva clave (mínimo 6 caracteres). Reemplaza la anterior.',ui.ButtonSet.OK_CANCEL);
 if(r.getSelectedButton()!==ui.Button.OK)return;
 const k=r.getResponseText().trim();
 if(k.length<6){ui.alert('La clave debe tener al menos 6 caracteres.');return;}
 PropertiesService.getScriptProperties().setProperty('EDIT_KEY',k);
 CacheService.getScriptCache().remove('key_fails');
 ui.alert('Clave guardada. Úsala en «Modo edición» de la app.');
}
