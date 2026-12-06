(function () {
  'use strict';

  const labels = {
    H: 'H — Himnario', L: 'L — Letras Proyector', C: 'C — Alabanzas',
    Coro: 'Coro', Cuarteto: 'Cuarteto', Otras: 'Otras', S: 'Sin código original / por revisar'
  };
  const primary = ['H', 'L', 'C'];
  const support = ['Coro', 'Cuarteto', 'Otras'];
  let hooks;
  let ready = false;
  let mergeReady = false;
  let revision = '';
  let action = '';
  let selected = null;
  let busy = false;
  let pending = null;
  let mergeKeep = null;
  let mergeAbsorbed = null;
  let combineState = null;

  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  function groups(all) {
    const old = all.filter((folder) => !primary.includes(folder) && !support.includes(folder));
    return [['Principales', primary], ['De apoyo', support], ['Por depurar', old]]
      .filter((group) => group[1].length)
      .map(([name, folders]) => `<optgroup label="${name}">${folders.map((folder) =>
        `<option value="${esc(folder)}">${esc(labels[folder] || folder)}</option>`).join('')}</optgroup>`)
      .join('');
  }

  function normalize(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es').replace(/\b(coro|estrofa|bis|repetir)\b/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function trigramScore(first, second) {
    if (first === second) return 1;
    if (first.length < 6 || second.length < 6) return 0;
    const trigrams = (value) => {
      const set = new Set();
      for (let index = 0; index < value.length - 2; index += 1) set.add(value.slice(index, index + 3));
      return set;
    };
    const a = trigrams(first);
    const b = trigrams(second);
    let shared = 0;
    a.forEach((part) => { if (b.has(part)) shared += 1; });
    return (2 * shared) / (a.size + b.size);
  }

  function potentialDuplicates(songs) {
    const prepared = songs.map((song) => {
      const lyrics = normalize(song.lyrics);
      return {song, title: normalize(song.title), lyrics, lyricsStart: lyrics.slice(0, 180)};
    });
    const matches = [];
    for (let first = 0; first < prepared.length; first += 1) {
      for (let second = first + 1; second < prepared.length; second += 1) {
        const a = prepared[first];
        const b = prepared[second];
        let score = 0;
        let reason = '';
        if (a.lyrics.length >= 60 && a.lyrics === b.lyrics) {
          score = 100;
          reason = 'Letra idéntica';
        } else if (a.title.length >= 5 && a.title === b.title) {
          score = 98;
          reason = 'Título idéntico';
        } else if (a.lyricsStart.length >= 100 && a.lyricsStart === b.lyricsStart) {
          score = 95;
          reason = 'La letra comienza igual';
        } else {
          const titleScore = trigramScore(a.title, b.title);
          const firstNumbers = (a.title.match(/\d+/g) || []).join(',');
          const secondNumbers = (b.title.match(/\d+/g) || []).join(',');
          if (titleScore >= 0.86 && firstNumbers === secondNumbers) {
            score = Math.round(titleScore * 100);
            reason = 'Títulos muy parecidos';
          }
        }
        if (score) matches.push({first: a.song, second: b.song, score, reason});
      }
    }
    return matches.sort((a, b) => b.score - a.score ||
      a.first.number.localeCompare(b.first.number, 'es', {numeric: true}) ||
      a.second.number.localeCompare(b.second.number, 'es', {numeric: true}));
  }

  const modal = document.createElement('dialog');
  modal.className = 'catalog-dialog';
  modal.innerHTML = '<div id="catalog-dialog-body"></div>';
  document.body.appendChild(modal);

  function close() { if (!busy && !pending) modal.close(); }
  modal.addEventListener('cancel', (event) => { if (busy || pending) event.preventDefault(); });

  function setup() {
    return '<p>Para guardar cambios de carpetas y fusionar canciones, actualiza la conexión con Google Sheets.</p>' +
      '<ol><li>Abre tu proyecto de Apps Script y reemplaza el código por <a href="actualizar-conexion.gs" download>este archivo actualizado</a>.</li>' +
      '<li>Ve a Implementar → Gestionar implementaciones → Editar → Nueva versión → Implementar. Conserva la misma dirección de conexión.</li>' +
      '<li>Vuelve aquí y pulsa «Comprobar conexión».</li></ol>' +
      '<p>Las canciones actuales se conservan. Hasta completar este paso, las fusiones no se guardarán.</p>';
  }

  function showSetup() {
    modal.querySelector('#catalog-dialog-body').innerHTML = '<h2>Actualizar la conexión</h2>' + setup() +
      '<div class="editor-actions"><button type="button" data-recheck>Comprobar conexión</button>' +
      '<button type="button" data-close>Cerrar</button></div><p id="manage-error" role="status"></p>';
    if (!modal.open) modal.showModal();
  }

  function nextCode(folder) {
    const numbers = hooks.songs().filter((song) => song.folder === folder)
      .map((song) => Number(song.number.match(/\d+/)?.[0] || 0));
    return folder.toUpperCase() + String(Math.max(0, ...numbers) + 1).padStart(3, '0');
  }

  function findSong(value) {
    const raw = String(value || '').toUpperCase().replace(/\s+/g, '').replace(/[.-]/g, ',');
    const exact = hooks.songs().find((song) => song.number.toUpperCase() === raw);
    if (exact) return exact;
    const wanted = raw.match(/^([A-Z]+)(\d+)(?:,(\d+))?$/);
    if (!wanted) return null;
    return hooks.songs().find((song) => {
      const candidate = song.number.toUpperCase().match(/^([A-Z]+)(\d+)(?:,(\d+))?$/);
      return candidate && candidate[1] === wanted[1] && Number(candidate[2]) === Number(wanted[2]) &&
        (candidate[3] === undefined ? '' : Number(candidate[3])) === (wanted[3] === undefined ? '' : Number(wanted[3]));
    }) || null;
  }

  function edit(mode, code) {
    action = mode;
    selected = hooks.songs().find((song) => song.number === code) || null;
    if (!ready) { showSetup(); return; }
    const song = selected || {folder: 'Otras', number: nextCode('Otras'), title: '', lyrics: '', tone: null, harmony: 'Mayor'};
    const destination = ['copy', 'move'].includes(mode) ? 'Otras' : song.folder;
    const body = modal.querySelector('#catalog-dialog-body');
    if (mode === 'delete') {
      const numeric = /^[A-Z]+\d+$/.test(song.number);
      const hasSubnumbers = hooks.songs().some((item) => item.folder === song.folder && item.number.includes(','));
      body.innerHTML = `<h2>Eliminar ${esc(song.number)}</h2><p>${esc(song.title)}</p>` +
        '<p>Se guardará un registro en el historial de la hoja.</p>' +
        `<label class="check-row"><input id="shift-codes" type="checkbox" ${!numeric || hasSubnumbers ? 'disabled' : ''}> ` +
        'Correr hacia arriba los números posteriores de esta carpeta</label>' +
        `${!numeric || hasSubnumbers ? '<p class="help">La renumeración está desactivada para códigos con subnúmeros.</p>' : ''}` +
        '<div id="renumber-preview"></div><p id="manage-error" role="alert"></p>' +
        '<div class="editor-actions"><button type="button" data-delete>Eliminar canción</button>' +
        '<button type="button" data-close>Cancelar</button></div>';
    } else {
      const headings = {edit: 'Editar canción', move: 'Mover canción', copy: 'Copiar canción', create: 'Nueva canción'};
      body.innerHTML = `<h2>${headings[mode]}</h2>${selected ? `<p>Origen: ${esc(song.number)} · ${esc(song.title)}</p>` : ''}` +
        `<form id="catalog-editor"><label>Carpeta<select name="folder">${groups(hooks.folders())}</select></label>` +
        `<label>Código<input name="code" required maxlength="50" value="${esc(['copy', 'move'].includes(mode) ? nextCode(destination) : song.number)}"></label>` +
        '<p class="help">El código debe comenzar con la carpeta. Si ya existe, elige otro número.</p>' +
        `<label>Título<input name="title" required maxlength="500" value="${esc(song.title)}"></label>` +
        `<div class="editor-fields"><label>Tono<select name="tone"><option value="">Sin tono registrado</option>${Object.entries(hooks.toneNames).map(([tone, name]) =>
          `<option value="${tone}" ${String(song.tone) === tone ? 'selected' : ''}>${Number(tone) > 0 ? '+' : ''}${tone} — ${esc(name)}</option>`).join('')}</select></label>` +
        `<label>Armonía<select name="harmony"><option>Mayor</option><option ${song.harmony === 'Menor' ? 'selected' : ''}>Menor</option></select></label></div>` +
        `<label>Letra<textarea name="lyrics" rows="10">${esc(song.lyrics || '')}</textarea></label>` +
        `${(song.lyricVariants || []).length ? `<p class="help">Se conservan ${(song.lyricVariants || []).length} letras alternativas del código original.</p>` : ''}` +
        `<p id="manage-error" role="alert"></p><div class="editor-actions"><button type="submit">${mode === 'copy' ? 'Crear copia' : mode === 'move' ? 'Mover y guardar' : 'Guardar cambios'}</button>` +
        '<button type="button" data-close>Cancelar</button></div></form>';
      body.querySelector('[name=folder]').value = destination;
    }
    if (!modal.open) modal.showModal();
  }

  function previewRenumbering() {
    const shift = modal.querySelector('#shift-codes').checked;
    const later = hooks.songs().filter((song) => song.folder === selected.folder &&
      Number(song.number.match(/\d+/)?.[0]) > Number(selected.number.match(/\d+/)?.[0]));
    const changes = later.map((song) => [song.number,
      song.number.replace(/\d+$/, (number) => String(Number(number) - 1).padStart(number.length, '0')), song.title]);
    modal.querySelector('#renumber-preview').innerHTML = shift
      ? `<p>Se cambiarán ${changes.length} códigos; las letras y tonos se conservarán.</p><div class="renumber-list">${changes.map((change) =>
        `<p>${esc(change[0])} → ${esc(change[1])} · ${esc(change[2])}</p>`).join('')}</div>`
      : '<p>Las demás canciones conservarán sus códigos.</p>';
  }

  function songOptions(selectedCode) {
    return hooks.songs().slice().sort((a, b) => a.number.localeCompare(b.number, 'es', {numeric: true}))
      .map((song) => `<option value="${esc(song.number)}">${esc(song.title)}</option>`)
      .join('');
  }

  function mergeSummary(song, label) {
    if (!song) return `<div class="merge-summary"><strong>${label}</strong><p>Selecciona una canción.</p></div>`;
    const tone = song.tone === null || song.tone === '' || song.tone === undefined ? 'Sin tono' : `${Number(song.tone) > 0 ? '+' : ''}${song.tone}`;
    return `<div class="merge-summary"><strong>${label}: ${esc(song.number)}</strong><h3>${esc(song.title)}</h3>` +
      `<p>${esc(tone)} · ${esc(song.harmony || 'Mayor')}</p><p>${song.lyrics ? 'Letra incluida' : 'Sin letra'}</p></div>`;
  }

  function updateMergeComparison() {
    const form = modal.querySelector('#merge-editor');
    if (!form) return;
    const first = hooks.songs().find((song) => song.number === form.elements.first.value);
    const second = hooks.songs().find((song) => song.number === form.elements.second.value);
    form.querySelector('#merge-comparison').innerHTML = mergeSummary(first, 'Canción 1') + mergeSummary(second, 'Canción 2');
    form.querySelector('[data-keep-first]').textContent = first ? `Conservar ${first.number}` : 'Conservar canción 1';
    form.querySelector('[data-keep-second]').textContent = second ? `Conservar ${second.number}` : 'Conservar canción 2';
  }

  function showMerge(firstCode, secondCode) {
    const songs = hooks.songs();
    const first = findSong(firstCode) || songs[0];
    const second = findSong(secondCode) || songs.find((song) => song.number !== first?.number);
    modal.querySelector('#catalog-dialog-body').innerHTML = '<h2>Fusionar canciones</h2>' +
      '<p>Elige dos canciones y luego cuál debe permanecer. La otra será absorbida y eliminada de la lista.</p>' +
      `<form id="merge-editor"><datalist id="merge-song-options">${songOptions()}</datalist>` +
      `<label>Canción 1<input name="first" list="merge-song-options" required autocomplete="off" value="${esc(first?.number || '')}" placeholder="Escribe el código"></label>` +
      `<label>Canción 2<input name="second" list="merge-song-options" required autocomplete="off" value="${esc(second?.number || '')}" placeholder="Escribe el código"></label>` +
      '<div id="merge-comparison" class="merge-comparison"></div><fieldset><legend>¿Cuál canción permanece?</legend>' +
      '<label class="check-row"><input type="radio" name="keep" value="first" checked> <span data-keep-first>Conservar canción 1</span></label>' +
      '<label class="check-row"><input type="radio" name="keep" value="second"> <span data-keep-second>Conservar canción 2</span></label></fieldset>' +
      '<p class="merge-note">La canción conservada mantiene su código, carpeta, título, tono y armonía. La otra letra se guardará como letra alternativa y la canción absorbida quedará registrada en el historial.</p>' +
      '<p id="manage-error" role="alert"></p><div class="editor-actions"><button type="submit">Revisar fusión</button>' +
      '<button type="button" data-close>Cancelar</button></div></form>';
    updateMergeComparison();
    if (!modal.open) modal.showModal();
  }

  function showMergeConfirmation(keep, absorbed) {
    mergeKeep = keep;
    mergeAbsorbed = absorbed;
    modal.querySelector('#catalog-dialog-body').innerHTML = '<h2>Confirmar fusión</h2>' +
      '<div class="merge-comparison merge-confirm">' + mergeSummary(keep, 'PERMANECE') + mergeSummary(absorbed, 'SE ABSORBE Y ELIMINA') + '</div>' +
      `<p>Después de fusionar, <strong>${esc(keep.number)}</strong> conservará sus datos. Si las letras son distintas, la letra de <strong>${esc(absorbed.number)}</strong> quedará disponible como alternativa.</p>` +
      '<p class="merge-warning">Esta acción elimina una canción de la lista, pero guarda ambos registros en «Historial de canciones».</p>' +
      '<p id="manage-error" role="alert"></p><div class="editor-actions"><button type="button" data-confirm-merge>Fusionar ahora</button>' +
      '<button type="button" data-back-merge>Volver</button></div>';
  }

  function toneOptions(selectedTone) {
    return '<option value="">Sin tono registrado</option>' + Object.entries(hooks.toneNames).map(([tone, name]) =>
      `<option value="${tone}" ${String(selectedTone) === tone ? 'selected' : ''}>${Number(tone) > 0 ? '+' : ''}${tone} — ${esc(name)}</option>`).join('');
  }

  function copyResultFromKeeper() {
    const keeper = hooks.songs().find((song) => (song.id || song.number) === combineState.keepId);
    if (!keeper) return;
    combineState.folder = keeper.folder;
    combineState.code = keeper.number;
    combineState.tone = keeper.tone;
    combineState.harmony = keeper.harmony || 'Mayor';
    if (!combineState.title) combineState.title = keeper.title;
  }

  function captureCombineState() {
    const form = modal.querySelector('#combine-editor');
    if (!form) return;
    combineState.mode = form.elements.mode.value;
    combineState.keepId = form.elements.keep?.value || combineState.keepId;
    combineState.folder = form.elements.folder.value;
    combineState.code = form.elements.code.value.trim().toUpperCase();
    combineState.title = form.elements.title.value;
    combineState.tone = form.elements.tone.value === '' ? null : Number(form.elements.tone.value);
    combineState.harmony = form.elements.harmony.value;
    combineState.includeHeadings = form.elements.includeHeadings.checked;
  }

  function renderCombine() {
    const selectedSongs = combineState.codes.map((code) => hooks.songs().find((song) => song.number === code)).filter(Boolean);
    if (!selectedSongs.some((song) => (song.id || song.number) === combineState.keepId)) {
      combineState.keepId = selectedSongs[0] ? selectedSongs[0].id || selectedSongs[0].number : '';
    }
    const keeperOptions = selectedSongs.map((song) =>
      `<option value="${esc(song.id || song.number)}" ${(song.id || song.number) === combineState.keepId ? 'selected' : ''}>${esc(song.number)} — ${esc(song.title)}</option>`).join('');
    const list = selectedSongs.length ? selectedSongs.map((song, index) =>
      `<li><div><strong>${index + 1}. ${esc(song.number)}</strong><span>${esc(song.title)}</span><small>${song.lyrics ? 'Letra incluida' : 'Sin letra registrada'}</small></div>` +
      `<div class="combine-order-actions"><button type="button" data-combine-up="${index}" ${index === 0 ? 'disabled' : ''} aria-label="Subir ${esc(song.number)}">↑</button>` +
      `<button type="button" data-combine-down="${index}" ${index === selectedSongs.length - 1 ? 'disabled' : ''} aria-label="Bajar ${esc(song.number)}">↓</button>` +
      `<button type="button" data-combine-remove="${index}" aria-label="Quitar ${esc(song.number)}">Quitar</button></div></li>`).join('')
      : '<li class="empty-duplicates">Aún no has seleccionado canciones.</li>';
    modal.querySelector('#catalog-dialog-body').innerHTML = '<h2>Unir letras de varias canciones</h2>' +
      '<p>Selecciona entre 2 y 20 canciones. Sus letras se sumarán siguiendo exactamente el orden de esta lista.</p>' +
      `<form id="combine-editor"><datalist id="combine-song-options">${songOptions()}</datalist>` +
      '<label>Añadir canción<div class="combine-add"><input name="addSong" list="combine-song-options" autocomplete="off" placeholder="Escribe el código, por ejemplo L023">' +
      '<button type="button" data-combine-add>Añadir</button></div></label>' +
      `<ol class="combine-list">${list}</ol>` +
      '<fieldset><legend>Resultado</legend><label class="check-row"><input type="radio" name="mode" value="new" ' +
      `${combineState.mode === 'new' ? 'checked' : ''}> Crear una canción nueva y conservar las originales</label>` +
      '<label class="check-row"><input type="radio" name="mode" value="absorb" ' +
      `${combineState.mode === 'absorb' ? 'checked' : ''}> Usar una canción como resultado y absorber las demás</label></fieldset>` +
      `<label class="combine-keeper" ${combineState.mode === 'absorb' ? '' : 'hidden'}>Canción que permanece<select name="keep">${keeperOptions}</select></label>` +
      `<label>Carpeta<select name="folder">${groups(hooks.folders())}</select></label>` +
      `<label>Código del resultado<input name="code" required maxlength="50" value="${esc(combineState.code)}"></label>` +
      `<label>Título del resultado<input name="title" required maxlength="500" value="${esc(combineState.title)}" placeholder="Escribe el título que llevará la canción"></label>` +
      `<div class="editor-fields"><label>Tono<select name="tone">${toneOptions(combineState.tone)}</select></label>` +
      `<label>Armonía<select name="harmony"><option ${combineState.harmony === 'Mayor' ? 'selected' : ''}>Mayor</option><option ${combineState.harmony === 'Menor' ? 'selected' : ''}>Menor</option></select></label></div>` +
      `<label class="check-row"><input type="checkbox" name="includeHeadings" ${combineState.includeHeadings ? 'checked' : ''}> Escribir el título de cada canción antes de su letra</label>` +
      '<p class="merge-note">Puedes cambiar el orden con las flechas. La letra del número 1 quedará primero, seguida por las demás.</p>' +
      `<p id="manage-error" role="alert"></p><div class="editor-actions"><button type="submit" ${selectedSongs.length < 2 ? 'disabled' : ''}>Revisar canción unida</button>` +
      '<button type="button" data-close>Cancelar</button></div></form>';
    modal.querySelector('[name=folder]').value = combineState.folder;
  }

  function showCombine(initialCode) {
    const initial = hooks.songs().find((song) => song.number === initialCode);
    combineState = {
      codes: initial ? [initial.number] : [], mode: 'new', keepId: initial ? initial.id || initial.number : '',
      folder: 'Otras', code: nextCode('Otras'), title: '', tone: initial?.tone ?? null,
      harmony: initial?.harmony || 'Mayor', includeHeadings: false
    };
    renderCombine();
    if (!modal.open) modal.showModal();
  }

  function showCombineConfirmation() {
    const selectedSongs = combineState.codes.map((code) => hooks.songs().find((song) => song.number === code));
    const actionText = combineState.mode === 'new'
      ? 'Las canciones originales se conservarán.'
      : `Permanecerá ${esc(selectedSongs.find((song) => (song.id || song.number) === combineState.keepId)?.number || '')} y se eliminarán las demás de la lista.`;
    modal.querySelector('#catalog-dialog-body').innerHTML = '<h2>Confirmar unión de letras</h2>' +
      `<div class="combine-result"><span class="duplicate-reason">${esc(combineState.code)} · ${esc(combineState.folder)}</span>` +
      `<h3>${esc(combineState.title)}</h3><p>${combineState.tone === null ? 'Sin tono' : `${Number(combineState.tone) > 0 ? '+' : ''}${combineState.tone}`} · ${esc(combineState.harmony)}</p></div>` +
      `<p>Las letras se unirán en este orden:</p><ol class="combine-preview">${selectedSongs.map((song) => `<li><strong>${esc(song.number)}</strong> — ${esc(song.title)}</li>`).join('')}</ol>` +
      `<p class="merge-warning">${actionText} La operación quedará registrada en el historial.</p>` +
      '<p id="manage-error" role="alert"></p><div class="editor-actions"><button type="button" data-confirm-combine>Unir letras ahora</button>' +
      '<button type="button" data-back-combine>Volver</button></div>';
  }

  function showDuplicates() {
    const matches = potentialDuplicates(hooks.songs());
    const visible = matches.slice(0, 150);
    modal.querySelector('#catalog-dialog-body').innerHTML = '<h2>Posibles canciones repetidas</h2>' +
      `<p>Encontramos ${matches.length} ${matches.length === 1 ? 'posible coincidencia' : 'posibles coincidencias'} comparando títulos y letras. Revísalas una a una antes de fusionar.</p>` +
      '<div class="duplicate-actions"><button type="button" data-manual-merge>Elegir cualquier par</button>' +
      '<button type="button" data-close>Cerrar</button></div>' +
      (visible.length ? `<ol class="duplicate-list">${visible.map((match) => `<li><div><span class="duplicate-reason">${esc(match.reason)} · ${match.score}%</span>` +
        `<strong>${esc(match.first.number)} — ${esc(match.first.title)}</strong><span>${esc(match.second.number)} — ${esc(match.second.title)}</span></div>` +
        `<button type="button" data-review-merge data-first="${esc(match.first.number)}" data-second="${esc(match.second.number)}">Revisar</button></li>`).join('')}</ol>`
        : '<div class="empty-duplicates">No encontramos coincidencias suficientemente parecidas.</div>') +
      (matches.length > visible.length ? `<p class="help">Se muestran las primeras ${visible.length}, ordenadas desde la coincidencia más fuerte.</p>` : '');
    if (!modal.open) modal.showModal();
  }

  function error(message) {
    const output = modal.querySelector('#manage-error');
    if (output) output.textContent = message;
  }

  async function save(payload) {
    if (busy) return;
    busy = true;
    modal.querySelectorAll('button').forEach((button) => { button.disabled = true; });
    error('Guardando en Google Sheets…');
    try {
      if (!pending) pending = {...payload, revision, operationId: crypto.randomUUID()};
      let receipt;
      if (['merge', 'combine'].includes(pending.action)) {
        receipt = await hooks.jsonp({action: 'mutate', operationId: pending.operationId,
          revision: pending.revision, payload: JSON.stringify(pending)});
      } else {
        try {
          await fetch(window.SHEET_SYNC_URL, {method: 'POST', mode: 'no-cors',
            headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({...pending, key: window.HimnarioAuth ? window.HimnarioAuth.key() : ''})});
        } catch (_) {}
        for (let attempt = 0; attempt < 8; attempt += 1) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          receipt = await hooks.jsonp({action: 'status', id: pending.operationId});
          if (!receipt.pending) break;
        }
      }
      if (receipt && !receipt.pending && receipt.operationId !== pending.operationId) throw Error('La conexión no confirmó esta operación');
      if (!receipt || receipt.pending) throw Error('No pudimos confirmar el guardado. Pulsa Guardar nuevamente para comprobar la misma operación.');
      if (receipt.success === false) throw Error(receipt.error || 'No se pudo guardar la operación');
      pending = null;
      await hooks.refresh();
      modal.close();
    } catch (saveError) {
      if (!/confirmar|conectar|tardó/.test(saveError.message)) pending = null;
      if (saveError.message.includes('La base cambió')) await hooks.refresh();
      error(saveError.message + ' Tus datos siguen en el formulario.');
    } finally {
      busy = false;
      modal.querySelectorAll('button').forEach((button) => { button.disabled = false; });
      modal.querySelectorAll('input,select,textarea,[data-close]').forEach((field) => { field.disabled = Boolean(pending); });
    }
  }

  modal.addEventListener('change', (event) => {
    if (event.target.name === 'folder') modal.querySelector('[name=code]').value = nextCode(event.target.value);
    if (event.target.id === 'shift-codes') previewRenumbering();
    if (event.target.name === 'first' || event.target.name === 'second') updateMergeComparison();
    if (event.target.name === 'mode' && modal.querySelector('#combine-editor')) {
      const previousMode = combineState.mode;
      captureCombineState();
      if (combineState.mode !== previousMode) {
        if (combineState.mode === 'absorb') copyResultFromKeeper();
        else { combineState.folder = 'Otras'; combineState.code = nextCode('Otras'); }
      }
      renderCombine();
    }
    if (event.target.name === 'keep' && modal.querySelector('#combine-editor')) {
      captureCombineState(); copyResultFromKeeper(); renderCombine();
    }
  });

  modal.addEventListener('input', (event) => {
    if (event.target.name === 'first' || event.target.name === 'second') updateMergeComparison();
  });

  modal.addEventListener('click', async (event) => {
    if (event.target.closest('[data-close]')) close();
    if (event.target.closest('[data-delete]')) save({action: 'delete', id: selected.id || selected.number, shift: modal.querySelector('#shift-codes').checked});
    if (event.target.closest('[data-manual-merge]')) showMerge();
    if (event.target.closest('[data-combine-add]')) {
      captureCombineState();
      const input = modal.querySelector('[name=addSong]');
      const song = findSong(input.value);
      if (!song) { error('No encontramos ese código. Selecciónalo desde la lista.'); return; }
      if (combineState.codes.includes(song.number)) { error('Esa canción ya está en la lista.'); return; }
      if (combineState.codes.length >= 20) { error('Puedes unir un máximo de 20 canciones a la vez.'); return; }
      combineState.codes.push(song.number); renderCombine();
    }
    const up = event.target.closest('[data-combine-up]');
    const down = event.target.closest('[data-combine-down]');
    const remove = event.target.closest('[data-combine-remove]');
    if (up || down || remove) {
      captureCombineState();
      const index = Number((up || down || remove).dataset.combineUp ?? (up || down || remove).dataset.combineDown ?? (up || down || remove).dataset.combineRemove);
      if (remove) combineState.codes.splice(index, 1);
      else {
        const target = up ? index - 1 : index + 1;
        [combineState.codes[index], combineState.codes[target]] = [combineState.codes[target], combineState.codes[index]];
      }
      renderCombine();
    }
    const review = event.target.closest('[data-review-merge]');
    if (review) showMerge(review.dataset.first, review.dataset.second);
    if (event.target.closest('[data-back-merge]')) showMerge(mergeKeep?.number, mergeAbsorbed?.number);
    if (event.target.closest('[data-confirm-merge]')) {
      if (!mergeReady) showSetup();
      else save({action: 'merge', id: mergeKeep.id || mergeKeep.number, absorbedId: mergeAbsorbed.id || mergeAbsorbed.number});
    }
    if (event.target.closest('[data-back-combine]')) renderCombine();
    if (event.target.closest('[data-confirm-combine]')) {
      if (!mergeReady) showSetup();
      else save({action: 'combine', ids: combineState.codes.map((code) => {
        const song = hooks.songs().find((item) => item.number === code); return song.id || song.number;
      }), mode: combineState.mode, keepId: combineState.keepId, includeHeadings: combineState.includeHeadings,
      output: {folder: combineState.folder, code: combineState.code, title: combineState.title,
        tone: combineState.tone, harmony: combineState.harmony}});
    }
    if (event.target.closest('[data-recheck]')) {
      await hooks.refresh();
      if (mergeReady) close();
      else error('La conexión todavía no admite fusiones. Revisa que hayas publicado la versión más reciente.');
    }
  });

  modal.addEventListener('submit', (event) => {
    event.preventDefault();
    if (event.target.id === 'merge-editor') {
      const form = event.target.elements;
      const first = findSong(form.first.value);
      const second = findSong(form.second.value);
      if (!first || !second || first.number === second.number) { error('Selecciona dos canciones distintas.'); return; }
      showMergeConfirmation(form.keep.value === 'second' ? second : first, form.keep.value === 'second' ? first : second);
      return;
    }
    if (event.target.id === 'combine-editor') {
      captureCombineState();
      if (combineState.codes.length < 2) { error('Selecciona al menos dos canciones.'); return; }
      if (!combineState.title.trim()) { error('Escribe el título de la canción unida.'); return; }
      if (combineState.mode === 'absorb' && !combineState.keepId) { error('Elige cuál canción debe permanecer.'); return; }
      showCombineConfirmation();
      return;
    }
    if (event.target.id !== 'catalog-editor') return;
    const form = event.target.elements;
    const song = {folder: form.folder.value, code: form.code.value.trim().toUpperCase(),
      title: form.title.value.trim(), tone: form.tone.value === '' ? null : Number(form.tone.value),
      harmony: form.harmony.value, lyrics: form.lyrics.value, lyricVariants: selected?.lyricVariants || []};
    const conflict = hooks.songs().some((item) => item.number === song.code &&
      (action === 'copy' || action === 'create' || item.id !== selected?.id));
    if (conflict) { error('Ese código ya existe. Elige otro número.'); return; }
    save({action, id: selected?.id || selected?.number, song});
  });

  window.CatalogManager = {
    groups,
    init(catalogHooks) {
      hooks = catalogHooks;
      document.getElementById('new-song').addEventListener('click', () => edit('create'));
      document.getElementById('catalog-connection').addEventListener('click', showSetup);
      document.getElementById('duplicate-review').addEventListener('click', showDuplicates);
      document.getElementById('merge-song').addEventListener('click', () => showMerge());
      document.getElementById('combine-song').addEventListener('click', () => showCombine());
    },
    setRemote(payload) {
      ready = Number(payload.catalogVersion) >= 2;
      mergeReady = Number(payload.catalogVersion) >= 4;
      revision = payload.revision || '';
      document.getElementById('catalog-connection').textContent = mergeReady ? 'Conexión de carpetas activa' : 'Actualizar conexión de carpetas';
    },
    edit,
    showMerge,
    showCombine,
    potentialDuplicates,
    isReady: () => ready
  };
})();
