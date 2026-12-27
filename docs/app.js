(function () {
  'use strict';

  const toneNames = {
    '-7': 'Fa',
    '-6': 'Sol♭ / Fa♯',
    '-5': 'Sol',
    '-4': 'La♭ / Sol♯',
    '-3': 'La',
    '-2': 'Si♭ / La♯',
    '-1': 'Si',
    '0': 'Do',
    '1': 'Re♭ / Do♯',
    '2': 'Re',
    '3': 'Mi♭ / Re♯',
    '4': 'Mi',
    '5': 'Fa',
    '6': 'Sol♭ / Fa♯',
    '7': 'Sol'
  };

  const form = document.getElementById('search-form');
  const input = document.getElementById('hymn-number');
  const folderSelect = document.getElementById('folder-select');
  const folderSort = document.getElementById('folder-sort');
  const viewFolderButton = document.getElementById('view-folder');
  const toneForm = document.getElementById('tone-search-form');
  const toneFolderSelect = document.getElementById('tone-folder-select');
  const toneSelect = document.getElementById('tone-select');
  const numberTab = document.getElementById('number-tab');
  const toneTab = document.getElementById('tone-tab');
  const textTab = document.getElementById('text-tab');
  const textForm = document.getElementById('text-search-form');
  const textInput = document.getElementById('song-text');
  const textFolderSelect = document.getElementById('text-folder-select');
  const result = document.getElementById('result');
  const viewNavigation = document.getElementById('view-navigation');
  const backButton = document.getElementById('back-button');
  const count = document.getElementById('catalog-count');
  const syncStatus = document.getElementById('sync-status');
  const favoritesTab = document.getElementById('favorites-tab');
  const favoritesHeading = document.getElementById('favorites-heading');
  const folderChips = document.getElementById('folder-chips');
  const toneChips = document.getElementById('tone-chips');
  const hymns = Array.isArray(window.HYMNS) ? window.HYMNS : [];
  const syncUrl = String(window.SHEET_SYNC_URL || '').trim();
  const storageKey = 'tonos-himnario-correcciones-v1';
  const harmonyStorageKey = 'tonos-himnario-armonias-v1';
  const pendingStorageKey = 'tonos-himnario-pendientes-v1';
  const favoritesStorageKey = 'tonos-himnario-favoritos-v1';
  const lyricsSizeStorageKey = 'tonos-himnario-tamano-letra-v1';
  const lyricsSizes = ['normal', 'grande', 'muy-grande'];
  let favorites = loadFavorites();
  let lyricsSize = 'normal';
  try { lyricsSize = localStorage.getItem(lyricsSizeStorageKey) || 'normal'; } catch (_) {}
  applyLyricsSize();
  let corrections = loadCorrections();
  let harmonies = loadHarmonies();
  let pendingUpdates = loadPendingUpdates();
  let searchMode = 'number';
  let syncing = false;
  const writes = new Map();
  const navigationHistory = [];
  const navigationLimit = 24;
  let currentView = null;
  let migrationDone = false;
  try { migrationDone = localStorage.getItem('tonos-himnario-migrado-v1') === 'true'; } catch (_) {}

  let catalogV2 = false;
  const folderLabels = {H: 'H — Himnario', L: 'L — Letras Proyector', S: 'Sin código original / por revisar'};
  const folderSortLabels = {
    'code-asc': 'Número: menor a mayor',
    'code-desc': 'Número: mayor a menor',
    'tone-asc': 'Tono: -7 a +7',
    'title-asc': 'Título: A–Z'
  };
  let folders = [];
  function refreshFolders() {
    const previous = folderSelect.value, tonePrevious = toneFolderSelect.value, textPrevious = textFolderSelect.value;
    folders = [...new Set(['H','L','C','Coro','Cuarteto','Otras', ...hymns.map(h => h.folder)])];
    const options = window.CatalogManager.groups(folders);
    folderSelect.innerHTML = options;
    toneFolderSelect.innerHTML = '<option value="ALL">Todas las carpetas</option>' + options;
    textFolderSelect.innerHTML = '<option value="ALL">Todas las carpetas</option>' + options;
    textFolderSelect.value = textPrevious === 'ALL' || folders.includes(textPrevious) ? textPrevious : 'ALL';
    folderSelect.value = folders.includes(previous) ? previous : 'H';
    toneFolderSelect.value = tonePrevious === 'ALL' || folders.includes(tonePrevious) ? tonePrevious : 'ALL';
    renderFolderChips();
  }

  function shortFolderName(folder) {
    const option = folderSelect.options && Array.from(folderSelect.options).find(item => item.value === folder);
    const text = option ? option.textContent : folder;
    const parts = text.split(' — ');
    return parts.length > 1 ? parts.slice(1).join(' — ') : (text === folder ? '' : text);
  }

  function renderFolderChips() {
    if (!folderChips || !folderSelect.options) return;
    const withSongs = folders.filter(folder => folder === folderSelect.value || hymns.some(h => h.folder === folder));
    folderChips.innerHTML = withSongs.map(folder => {
      const total = hymns.filter(h => h.folder === folder).length;
      const name = shortFolderName(folder);
      const active = folder === folderSelect.value;
      return `<button type="button" role="listitem" class="folder-chip${active ? ' active' : ''}" data-folder="${escapeHTML(folder)}" aria-pressed="${active}">
        <b>${escapeHTML(folder)}</b><span>${escapeHTML(name ? `${name} · ${total}` : String(total))}</span></button>`;
    }).join('');
  }

  function renderToneChips() {
    if (!toneChips) return;
    toneChips.innerHTML = Object.keys(toneNames).sort((a, b) => Number(a) - Number(b)).map(tone => {
      const active = String(toneSelect.value) === tone && searchMode === 'tone';
      return `<button type="button" role="listitem" class="tone-chip${active ? ' active' : ''}" data-tone="${tone}" aria-pressed="${active}"><b>${formatNumericTone(tone)}</b><span>${escapeHTML(shortNote(tone))}</span></button>`;
    }).join('');
  }

  function shortNote(tone) {
    return String(toneNames[String(tone)] || '').split(' / ')[0];
  }

  function loadFavorites() {
    try {
      const saved = JSON.parse(localStorage.getItem(favoritesStorageKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch (_) {
      return [];
    }
  }

  function saveFavorites() {
    try { localStorage.setItem(favoritesStorageKey, JSON.stringify(favorites)); } catch (_) {}
  }

  function isFavorite(code) {
    return favorites.includes(code);
  }

  function toggleFavorite(code) {
    favorites = isFavorite(code) ? favorites.filter(item => item !== code) : [...favorites, code];
    saveFavorites();
    return isFavorite(code);
  }

  function applyLyricsSize() {
    if (!lyricsSizes.includes(lyricsSize)) lyricsSize = 'normal';
    if (document.documentElement) document.documentElement.dataset.lyricsSize = lyricsSize;
  }
  refreshFolders();
  window.CatalogManager.init({songs: () => hymns.map(h => ({...h, tone:correctionFor(h), harmony:harmonyFor(h)})), folders:()=>folders, toneNames, jsonp, refresh:syncFromSheet});
  updateCatalogCount();
  syncFromSheet();
  window.addEventListener('online', syncFromSheet);

  function loadCorrections() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch (_) {
      return {};
    }
  }

  function saveCorrections() {
    localStorage.setItem(storageKey, JSON.stringify(corrections));
  }

  function loadHarmonies() {
    try {
      const saved = JSON.parse(localStorage.getItem(harmonyStorageKey) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch (_) {
      return {};
    }
  }

  function saveHarmonies() {
    localStorage.setItem(harmonyStorageKey, JSON.stringify(harmonies));
  }

  function loadPendingUpdates() {
    try {
      const saved = JSON.parse(localStorage.getItem(pendingStorageKey) || '{}');
      return saved && typeof saved === 'object' ? saved : {};
    } catch (_) {
      return {};
    }
  }

  function savePendingUpdates() {
    localStorage.setItem(pendingStorageKey, JSON.stringify(pendingUpdates));
  }

  function setSyncStatus(message, isError) {
    if (!syncUrl) {
      syncStatus.hidden = true;
      return;
    }
    syncStatus.hidden = false;
    syncStatus.textContent = message;
    syncStatus.classList.toggle('error', Boolean(isError));
  }

  function jsonp(params) {
    return new Promise(function (resolve, reject) {
      if (!syncUrl) return reject(new Error('Sin conexión a Google Sheets'));
      const callback = `sheetCallback${Date.now()}${Math.floor(Math.random() * 10000)}`;
      const url = new URL(syncUrl);
      Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
      const editKey = window.HimnarioAuth && window.HimnarioAuth.key();
      if (editKey && ['mutate', 'update', 'checkKey'].includes(params.action)) url.searchParams.set('key', editKey);
      url.searchParams.set('callback', callback);
      url.searchParams.set('_', Date.now());

      const script = document.createElement('script');
      const timeout = window.setTimeout(function () {
        cleanup();
        reject(new Error('La sincronización tardó demasiado'));
      }, 15000);

      function cleanup() {
        window.clearTimeout(timeout);
        delete window[callback];
        script.remove();
      }

      window[callback] = function (payload) {
        cleanup();
        if (payload && payload.success) resolve(payload);
        else reject(new Error(payload && payload.error ? payload.error : 'No se pudo sincronizar'));
      };
      script.onerror = function () {
        cleanup();
        reject(new Error('No se pudo conectar con Google Sheets'));
      };
      script.src = url.toString();
      document.head.appendChild(script);
    });
  }

  function hasLocalTone(hymn) {
    if (Object.prototype.hasOwnProperty.call(corrections, hymn.number)) return true;
    if (hymn.folder !== 'H') return false;
    const legacy = hymn.number.slice(1).replace(/^0+(?=\d)/, '');
    return Object.prototype.hasOwnProperty.call(corrections, legacy);
  }

  async function syncOneToSheet(hymn, quiet) {
    if (!syncUrl) return;
    if (writes.has(hymn.number)) await writes.get(hymn.number);
    const task = sendToSheet(hymn, quiet);
    writes.set(hymn.number, task);
    await task;
    if (writes.get(hymn.number) === task) writes.delete(hymn.number);
  }

  async function sendToSheet(hymn, quiet) {
    const tone = correctionFor(hymn);
    const harmony = harmonyFor(hymn);
    if (tone === null || tone === '') return;
    if (!quiet) setSyncStatus('Guardando en Google Sheets…');
    try {
      await jsonp({
        action: 'update',
        code: hymn.number,
        tone: tone,
        harmony: harmony
      });
      if (String(correctionFor(hymn)) === String(tone) && harmonyFor(hymn) === harmony) delete pendingUpdates[hymn.number];
      savePendingUpdates();
      if (!quiet) showSyncSummary();
    } catch (_) {
      pendingUpdates[hymn.number] = true;
      savePendingUpdates();
      if (!quiet) setSyncStatus('Guardado en este dispositivo; pendiente de sincronización', true);
    }
  }

  function showSyncSummary() {
    const pending = Object.keys(pendingUpdates).length;
    setSyncStatus(pending ? `${pending} correcciones pendientes de sincronización` : 'Guardado en “Tonos revisados”', pending > 0);
  }

  async function syncFromSheet() {
    if (!syncUrl || syncing) return;
    syncing = true;
    setSyncStatus('Sincronizando con Google Sheets…');
    try {
      const payload = await jsonp({ action: 'list' });
      if (!Array.isArray(payload.rows)) throw new Error('Respuesta de catálogo inválida');
      const remoteRows = payload.rows;
      catalogV2 = Number(payload.catalogVersion) >= 2;
      window.CatalogManager.setRemote(payload);
      if (catalogV2) {
        const catalog = remoteRows.map(row => ({number:row.code, folder:row.folder, title:row.title, tone:row.tone, id:row.id, lyrics:row.lyrics, lyricVariants:row.lyricVariants || [], originalCode:row.originalCode}));
        hymns.splice(0,hymns.length,...catalog);
        refreshFolders();
        updateCatalogCount();
      }
      const migrations = [];

      remoteRows.forEach(function (row) {
        const hymn = hymns.find((item) => item.number === row.code);
        if (!hymn || pendingUpdates[hymn.number]) return;
        const locallyEdited = hasLocalTone(hymn) || Object.prototype.hasOwnProperty.call(harmonies, hymn.number);
        if (!migrationDone && !row.updatedAt && locallyEdited) {
          pendingUpdates[hymn.number] = true;
          migrations.push(hymn);
          return;
        }
        corrections[hymn.number] = row.tone === null || row.tone === '' ? null : String(row.tone);
        harmonies[hymn.number] = row.harmony === 'Menor' ? 'Menor' : 'Mayor';
      });

      saveCorrections();
      saveHarmonies();
      savePendingUpdates();
      localStorage.setItem('tonos-himnario-migrado-v1', 'true');
      migrationDone = true;

      const pendingHymns = hymns.filter((hymn) => pendingUpdates[hymn.number]);
      for (const hymn of pendingHymns) await syncOneToSheet(hymn, true);

      showSyncSummary();
      if (searchMode === 'number') search();
      if (searchMode === 'tone') searchByTone();
      if (searchMode === 'text') searchByText();
      if (searchMode === 'favorites') showFavorites();
    } catch (_) {
      setSyncStatus('Trabajando sin conexión; se sincronizará más adelante', true);
    } finally {
      syncing = false;
    }
  }

  function normalizeNumber(value) {
    const clean = String(value).trim().toUpperCase().replace(/^[A-Z]+/, '').replace(/\s+/g, '').replace(/[.\-]/g, ',');
    const match = clean.match(/^(\d+)(?:,(\d+))?$/);
    if (!match) return clean;
    const base = String(Number(match[1]));
    return match[2] === undefined ? base : `${base},${match[2].padStart(2, '0')}`;
  }

  function updateCatalogCount() {
    renderFolderChips();
    const folder = searchMode === 'text' ? textFolderSelect.value : searchMode === 'tone' ? toneFolderSelect.value : folderSelect.value;
    if (searchMode === 'favorites') {
      count.textContent = `${favorites.length} ${favorites.length === 1 ? 'favorito' : 'favoritos'}`;
      return;
    }
    if (folder === 'ALL') {
      count.textContent = `${hymns.length} registros en todas las carpetas`;
      return;
    }
    const total = hymns.filter((hymn) => hymn.folder === folder).length;
    count.textContent = `${total} registros en la carpeta ${folder}`;
  }

  function viewSnapshot() {
    return {
      searchMode,
      folder: folderSelect.value,
      folderSort: folderSort.value,
      numberQuery: input.value,
      toneFolder: toneFolderSelect.value,
      tone: toneSelect.value,
      textFolder: textFolderSelect.value,
      textQuery: textInput.value,
      html: result.innerHTML
    };
  }

  function sameView(first, second) {
    if (!first || !second) return false;
    return first.searchMode === second.searchMode &&
      first.folder === second.folder &&
      first.folderSort === second.folderSort &&
      first.numberQuery === second.numberQuery &&
      first.toneFolder === second.toneFolder &&
      first.tone === second.tone &&
      first.textFolder === second.textFolder &&
      first.textQuery === second.textQuery &&
      first.html === second.html;
  }

  function updateBackButton() {
    const canGoBack = navigationHistory.length > 0;
    viewNavigation.hidden = !canGoBack;
    backButton.disabled = !canGoBack;
  }

  function updateSongViewClass() {
    if (document.body) document.body.classList.toggle('song-view', result.innerHTML.includes('class="result-card"'));
  }

  function renderResult(html) {
    result.innerHTML = html;
    updateSongViewClass();
    currentView = viewSnapshot();
    updateBackButton();
  }

  function pushCurrentView() {
    const snapshot = currentView || viewSnapshot();
    const previous = navigationHistory[navigationHistory.length - 1];
    if (!sameView(previous, snapshot)) navigationHistory.push(snapshot);
    if (navigationHistory.length > navigationLimit) navigationHistory.shift();
    updateBackButton();
  }

  function navigate(render) {
    pushCurrentView();
    render();
  }

  function applySearchMode(mode) {
    searchMode = mode;
    const modes = [ ['number', form, numberTab], ['tone', toneForm, toneTab], ['text', textForm, textTab], ['favorites', favoritesHeading, favoritesTab] ];
    modes.forEach(([name, panel, tab]) => {
      panel.hidden = name !== mode;
      tab.classList.toggle('active', name === mode);
      tab.setAttribute('aria-selected', String(name === mode));
    });
    if (document.body) document.body.dataset.mode = mode;
    renderToneChips();
  }

  function restorePreviousView() {
    const previous = navigationHistory.pop();
    if (!previous) return;

    folderSelect.value = previous.folder;
    folderSort.value = previous.folderSort;
    input.value = previous.numberQuery;
    toneFolderSelect.value = previous.toneFolder;
    toneSelect.value = previous.tone;
    textFolderSelect.value = previous.textFolder;
    textInput.value = previous.textQuery;
    applySearchMode(previous.searchMode);
    result.innerHTML = previous.html;
    updateSongViewClass();
    currentView = previous;
    updateCatalogCount();
    updateBackButton();
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function correctionFor(hymn) {
    if (Object.prototype.hasOwnProperty.call(corrections, hymn.number)) return corrections[hymn.number];
    if (hymn.folder === 'H') {
      const legacy = hymn.number.slice(1).replace(/^0+(?=\d)/, '');
      if (Object.prototype.hasOwnProperty.call(corrections, legacy)) return corrections[legacy];
    }
    return hymn.tone;
  }

  function harmonyFor(hymn) {
    return harmonies[hymn.number] === 'Menor' ? 'Menor' : 'Mayor';
  }

  function formatNumericTone(tone) {
    const numeric = Number(tone);
    return Number.isFinite(numeric) && numeric > 0 ? `+${tone}` : String(tone);
  }

  function compareCodes(first, second) {
    return first.number.localeCompare(second.number, 'es', {numeric: true, sensitivity: 'base'});
  }

  function sortFolderSongs(songs, order) {
    const sorted = songs.slice();
    if (order === 'code-desc') return sorted.sort((first, second) => compareCodes(second, first));
    if (order === 'tone-asc') {
      return sorted.sort((first, second) => {
        const firstTone = correctionFor(first);
        const secondTone = correctionFor(second);
        const firstMissing = firstTone === null || firstTone === '' || firstTone === undefined;
        const secondMissing = secondTone === null || secondTone === '' || secondTone === undefined;
        if (firstMissing !== secondMissing) return firstMissing ? 1 : -1;
        if (!firstMissing && Number(firstTone) !== Number(secondTone)) return Number(firstTone) - Number(secondTone);
        return compareCodes(first, second);
      });
    }
    if (order === 'title-asc') {
      return sorted.sort((first, second) => first.title.localeCompare(second.title, 'es', {numeric: true, sensitivity: 'base'}) || compareCodes(first, second));
    }
    return sorted.sort(compareCodes);
  }

  function hasToneValue(tone) {
    return tone !== null && tone !== '' && tone !== undefined;
  }

  function folderSongTone(hymn) {
    const tone = correctionFor(hymn);
    if (!hasToneValue(tone)) return `Sin tono · ${harmonyFor(hymn)}`;
    return `${formatNumericTone(tone)} · ${toneNames[String(tone)] || ''} · ${harmonyFor(hymn)}`;
  }

  function tonePill(hymn) {
    const tone = correctionFor(hymn);
    const harmony = harmonyFor(hymn);
    if (!hasToneValue(tone)) {
      return `<span class="tone-pill missing" aria-label="${escapeHTML(folderSongTone(hymn))}"><b>—</b><span>Sin tono</span></span>`;
    }
    return `<span class="tone-pill${harmony === 'Menor' ? ' minor' : ''}" aria-label="${escapeHTML(folderSongTone(hymn))}"><b>${escapeHTML(formatNumericTone(tone))}</b><span>${escapeHTML(shortNote(tone))} ${escapeHTML(harmony)}</span></span>`;
  }

  function songRow(hymn, extra) {
    return `
      <li class="song-row">
        <button class="song-row-link" type="button" data-open="${escapeHTML(hymn.number)}">
          <span class="row-text">
            <span class="row-code">${escapeHTML(hymn.number)}${isFavorite(hymn.number) ? ' <span class="row-star" aria-label="Favorito">★</span>' : ''}</span>
            <span class="row-title">${escapeHTML(hymn.title)}</span>
            ${extra || ''}
          </span>
          ${tonePill(hymn)}
        </button>
      </li>`;
  }

  function listView(kicker, heading, total, unit, rows) {
    return `
      <div class="tone-results">
        <div class="tone-results-heading">
          <div>
            <span class="tone-results-kicker">${escapeHTML(kicker)}</span>
            <h3>${escapeHTML(heading)}</h3>
          </div>
          <strong>${total} ${escapeHTML(unit)}</strong>
        </div>
        <ol class="tone-results-list">${rows}</ol>
      </div>`;
  }

  function folderResultsList(songs, folder, order) {
    const name = shortFolderName(folder);
    return listView(`${name ? name.toUpperCase() : 'CARPETA'} · ${folder}`, folderSortLabels[order] || folderSortLabels['code-asc'],
      songs.length, songs.length === 1 ? 'canción' : 'canciones', songs.map(hymn => songRow(hymn)).join(''));
  }

  function escapeHTML(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function card(hymn) {
    const legacyKey = hymn.folder === 'H' ? hymn.number.slice(1).replace(/^0+(?=\d)/, '') : '';
    const correctedTone = Object.prototype.hasOwnProperty.call(corrections, hymn.number) || (legacyKey && Object.prototype.hasOwnProperty.call(corrections, legacyKey));
    const correctedHarmony = Object.prototype.hasOwnProperty.call(harmonies, hymn.number);
    const currentTone = correctionFor(hymn);
    const currentHarmony = harmonyFor(hymn);
    const hasTone = currentTone !== null && currentTone !== '';
    const musicalTone = hasTone ? (toneNames[String(currentTone)] || 'Sin equivalencia') : 'Sin tono registrado';
    const options = `<option value="" ${!hasTone ? 'selected' : ''}>Sin tono registrado</option>` + ['-7','-6','-5','-4','-3','-2','-1','0','1','2','3','4','5','6','7']
      .map((tone) => `<option value="${tone}" ${String(currentTone) === tone ? 'selected' : ''}>${formatNumericTone(tone)} — ${toneNames[tone]}</option>`)
      .join('');
    const folderName = shortFolderName(hymn.folder);
    const favorite = isFavorite(hymn.number);
    const actionLabels = {edit:'Editar canción',move:'Mover',copy:'Copiar',combine:'Unir letras',merge:'Fusionar',delete:'Eliminar'};
    return `
      <article class="result-card">
        <header class="song-hero">
          <div class="song-hero-top">
            <span class="song-code"><span class="sr-only">Código </span>${escapeHTML(hymn.number)}${folderName ? `<span class="song-folder"> · ${escapeHTML(folderName)}</span>` : ''}</span>
            <span class="song-tools">
              <button class="icon-button fav-toggle${favorite ? ' active' : ''}" type="button" data-fav="${escapeHTML(hymn.number)}" aria-pressed="${favorite}" aria-label="${favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}">★</button>
              <button class="icon-button" type="button" data-font-size aria-label="Cambiar tamaño de la letra">Aa</button>
            </span>
          </div>
          <h3 class="song-title">${escapeHTML(hymn.title)}</h3>
          ${hymn.assignedCode ? '<p class="help lyrics-note">Código asignado para consulta; el archivo no incluye un código original.</p>' : ''}
          <div class="key-card">
            <div class="key-disc ${hasTone ? '' : 'missing-tone'}" aria-hidden="true">${hasTone ? escapeHTML(formatNumericTone(currentTone)) : '—'}</div>
            <div class="key-copy">
              <strong>${hasTone ? `${escapeHTML(musicalTone)} ${escapeHTML(currentHarmony)}` : 'Sin tono registrado'}</strong>
              <span class="key-detail"><span class="tone-label">TONO NUMÉRICO</span> ${hasTone ? escapeHTML(formatNumericTone(currentTone)) : '—'}</span>
              <span class="key-detail"><span class="tone-label">ARMONÍA</span> ${escapeHTML(currentHarmony)}</span>
            </div>
          </div>
        </header>
        <div class="song-actions">${['edit','move','copy','combine','merge','delete'].map(action => `<button class="edit-button" type="button" data-manage="${action}" data-code="${escapeHTML(hymn.number)}">${actionLabels[action]}</button>`).join('')}</div>
        <section class="lyrics-section">
          <h4 class="sr-only">Letra</h4>
          <div class="lyrics-text">${formatLyrics(hymn.lyrics || 'Letra no incluida para este código en el archivo recibido.')}</div>
          ${(hymn.lyricVariants || []).map(v => `<details><summary>Código repetido en el archivo: ${escapeHTML(v.title)}</summary><div class="lyrics-text">${formatLyrics(v.lyrics)}</div></details>`).join('')}
        </section>
        <div class="edit-bar">
          <span class="saved-label">${correctedTone || correctedHarmony ? 'DATOS CORREGIDOS' : ''}</span>
          <button class="edit-button" type="button" data-edit="${escapeHTML(hymn.number)}">EDITAR TONO</button>
        </div>
        <form class="tone-editor" data-editor="${escapeHTML(hymn.number)}" hidden>
          <div class="editor-fields">
            <div class="editor-field">
              <label for="tone-${escapeHTML(hymn.number.replace(',', '-'))}">Tono numérico</label>
              <select id="tone-${escapeHTML(hymn.number.replace(',', '-'))}" name="tone" required>${options}</select>
            </div>
            <div class="editor-field">
              <label for="harmony-${escapeHTML(hymn.number.replace(',', '-'))}">Armonía</label>
              <select id="harmony-${escapeHTML(hymn.number.replace(',', '-'))}" name="harmony">
                <option value="Mayor" ${currentHarmony === 'Mayor' ? 'selected' : ''}>Armonía Mayor</option>
                <option value="Menor" ${currentHarmony === 'Menor' ? 'selected' : ''}>Armonía Menor</option>
              </select>
            </div>
          </div>
          <div class="editor-actions">
            <button type="submit">GUARDAR</button>
            <button class="cancel-button" type="button" data-cancel="${escapeHTML(hymn.number)}">CANCELAR</button>
          </div>
        </form>
      </article>`;
  }

  function formatLyrics(text) {
    return String(text || '').replace(/\r\n?/g, '\n').trim().split(/\n[ \t]*\n+/).map(stanza => {
      const match = stanza.match(/^\s*(\d{1,2})\s*[.\-)]+\s*-?\s*/);
      const body = match ? stanza.slice(match[0].length) : stanza;
      const lines = body.split('\n').map(line => line.trim()).join('\n');
      return `<p class="stanza">${match ? `<span class="stanza-number">${escapeHTML(match[1])}</span>` : ''}${escapeHTML(lines)}</p>`;
    }).join('');
  }

  function search() {
    const raw = input.value;
    const query = normalizeNumber(raw);

    const explicitCode = raw.trim().toUpperCase().match(/^([A-Z]+)\d/);
    const explicitFolder = explicitCode && folders.find(f => f.toUpperCase() === explicitCode[1]);
    if (explicitFolder) {
      folderSelect.value = explicitFolder;
      updateCatalogCount();
    }
    if (!query) {
      const order = folderSortLabels[folderSort.value] ? folderSort.value : 'code-asc';
      const list = sortFolderSongs(hymns.filter(h => h.folder === folderSelect.value), order);
      renderResult(folderResultsList(list, folderSelect.value, order));
      return;
    }

    const inFolder = hymns.filter((hymn) => hymn.folder === folderSelect.value);
    const literal = inFolder.filter(h => h.number === (explicitCode ? raw.trim().toUpperCase() : folderSelect.value.toUpperCase() + raw.trim()));
    const exact = literal.length ? literal : inFolder.filter((hymn) => normalizeNumber(hymn.number) === query);
    const subnumbers = query.includes(',') ? [] : inFolder.filter((hymn) => normalizeNumber(hymn.number).startsWith(`${query},`));
    const matches = [...exact, ...subnumbers];

    if (!matches.length) {
      renderResult(`<div class="not-found"><strong>${escapeHTML(folderSelect.value)}${escapeHTML(query)}</strong><p>No encontramos ese número en la carpeta seleccionada.</p></div>`);
      return;
    }

    const label = matches.length > 1 ? `<p class="matches-label">${matches.length} registros encontrados</p>` : '';
    renderResult(`<div class="results-stack">${label}${matches.map(card).join('')}</div>`);
    if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  }

  function toneResultsList(matches, tone) {
    return listView(`TONO ${formatNumericTone(tone)}`, toneNames[String(tone)] || '', matches.length,
      matches.length === 1 ? 'alabanza' : 'alabanzas', matches.map(hymn => songRow(hymn)).join(''));
  }

  function showFavorites() {
    const songs = favorites.map(code => hymns.find(h => h.number === code)).filter(Boolean);
    if (!songs.length) {
      renderResult('<div class="empty-state"><span class="empty-number" aria-hidden="true">★</span><p>Aún no tienes favoritos. Abre una canción y toca la estrella para guardarla aquí.</p></div>');
      return;
    }
    renderResult(listView('GUARDADOS EN ESTE TELÉFONO', 'Favoritos', songs.length, songs.length === 1 ? 'canción' : 'canciones', songs.map(hymn => songRow(hymn)).join('')));
  }

  function searchByTone() {
    renderToneChips();
    const selectedTone = toneSelect.value;
    const selectedFolder = toneFolderSelect.value;
    const matches = hymns.filter((hymn) => {
      const inFolder = selectedFolder === 'ALL' || hymn.folder === selectedFolder;
      return inFolder && String(correctionFor(hymn)) === selectedTone;
    });

    if (!matches.length) {
      renderResult(`<div class="not-found"><strong>Tono ${escapeHTML(formatNumericTone(selectedTone))} — ${escapeHTML(toneNames[selectedTone])}</strong><p>No hay alabanzas con ese tono en la carpeta seleccionada.</p></div>`);
      return;
    }

    renderResult(toneResultsList(matches, selectedTone));
    result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function normalizeText(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').replace(/\s+/g, ' ').trim();
  }

  function textExcerpt(value, query) {
    const clean = String(value || '').replace(/\s+/g, ' ').trim();
    const at = normalizeText(clean).indexOf(query);
    const start = Math.max(0, at - 65);
    const end = Math.min(clean.length, Math.max(start + 200, at + query.length + 65));
    return (start ? '…' : '') + clean.slice(start, end) + (end < clean.length ? '…' : '');
  }

  function searchByText() {
    const query = normalizeText(textInput.value);
    if (!query) {
      renderResult('<div class="empty-state"><p>Escribe una palabra o frase del título o de la letra.</p></div>');
      return;
    }
    const matches = hymns.flatMap(hymn => {
      if (textFolderSelect.value !== 'ALL' && hymn.folder !== textFolderSelect.value) return [];
      const titleMatches = [hymn.title, hymn.sourceTitle, ...(hymn.lyricVariants || []).map(v => v.title)].some(title => normalizeText(title).includes(query));
      const lyric = [hymn.lyrics, ...(hymn.lyricVariants || []).map(v => v.lyrics)].find(value => normalizeText(value).includes(query));
      if (!titleMatches && !lyric) return [];
      return [{hymn, titleMatches, lyric}];
    }).sort((a, b) => Number(b.titleMatches) - Number(a.titleMatches) || a.hymn.number.localeCompare(b.hymn.number, 'es', {numeric:true}));
    if (!matches.length) {
      renderResult(`<div class="not-found"><strong>${escapeHTML(textInput.value.trim())}</strong><p>No encontramos coincidencias en los títulos ni en las letras de las carpetas seleccionadas.</p></div>`);
      return;
    }
    const rows = matches.map(({hymn, titleMatches, lyric}) => {
      const tone = correctionFor(hymn);
      const where = titleMatches && lyric ? 'Título y letra' : titleMatches ? 'Título' : 'Letra';
      const missing = hasToneValue(tone) ? '' : '<span class="sr-only">Sin tono registrado</span>';
      return songRow(hymn, `<span class="row-where">Coincidencia en: ${where}</span>${lyric ? `<span class="row-excerpt">${escapeHTML(textExcerpt(lyric, query))}</span>` : ''}${missing}`);
    }).join('');
    renderResult(listView('BÚSQUEDA POR TEXTO', textInput.value.trim(), matches.length, matches.length === 1 ? 'resultado' : 'resultados', rows));
  }

  function setSearchMode(mode, shouldRender) {
    applySearchMode(mode);
    if (shouldRender !== false) {
      if (mode === 'text') searchByText();
      else if (mode === 'number') search();
      else if (mode === 'favorites') showFavorites();
      else renderResult('<div class="empty-state"><span class="empty-number" aria-hidden="true">♪</span><p>Elige un tono para ver todas sus alabanzas.</p></div>');
    }
    updateCatalogCount();
    if (shouldRender !== false && mode === 'text') textInput.focus();
  }

  textForm.addEventListener('submit', function (event) {
    event.preventDefault();
    navigate(searchByText);
  });
  textTab.addEventListener('click', function () { navigate(function () { setSearchMode('text'); }); });
  textFolderSelect.addEventListener('change', function () {
    updateCatalogCount();
    navigate(searchByText);
  });
  textInput.addEventListener('input', function () { if (!textInput.value.trim()) searchByText(); });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    navigate(search);
  });

  toneForm.addEventListener('submit', function (event) {
    event.preventDefault();
    navigate(searchByTone);
  });

  numberTab.addEventListener('click', function () {
    navigate(function () { setSearchMode('number'); });
  });

  toneTab.addEventListener('click', function () {
    navigate(function () { setSearchMode('tone'); });
  });

  input.addEventListener('input', function () {
    input.setAttribute('aria-invalid', 'false');
  });

  folderSelect.addEventListener('change', function () {
    input.value = '';
    updateCatalogCount();
    navigate(search);
  });

  folderSort.addEventListener('change', function () {
    input.value = '';
    navigate(search);
  });

  viewFolderButton.addEventListener('click', function () {
    input.value = '';
    navigate(search);
  });

  toneFolderSelect.addEventListener('change', function () {
    updateCatalogCount();
    navigate(searchByTone);
  });

  toneSelect.addEventListener('change', function () { navigate(function () { searchByTone(); renderToneChips(); }); });
  backButton.addEventListener('click', restorePreviousView);

  favoritesTab.addEventListener('click', function () {
    navigate(function () { setSearchMode('favorites'); });
  });

  folderChips.addEventListener('click', function (event) {
    const chip = event.target.closest('[data-folder]');
    if (!chip) return;
    folderSelect.value = chip.dataset.folder;
    input.value = '';
    updateCatalogCount();
    navigate(search);
  });

  toneChips.addEventListener('click', function (event) {
    const chip = event.target.closest('[data-tone]');
    if (!chip) return;
    toneSelect.value = chip.dataset.tone;
    navigate(function () { searchByTone(); renderToneChips(); });
  });

  result.addEventListener('click', function (event) {
    const favButton = event.target.closest('[data-fav]');
    if (favButton) {
      const on = toggleFavorite(favButton.dataset.fav);
      favButton.classList.toggle('active', on);
      favButton.setAttribute('aria-pressed', String(on));
      favButton.setAttribute('aria-label', on ? 'Quitar de favoritos' : 'Agregar a favoritos');
      currentView = viewSnapshot();
      return;
    }
    if (event.target.closest('[data-font-size]')) {
      lyricsSize = lyricsSizes[(lyricsSizes.indexOf(lyricsSize) + 1) % lyricsSizes.length];
      try { localStorage.setItem(lyricsSizeStorageKey, lyricsSize); } catch (_) {}
      applyLyricsSize();
      return;
    }
    const manage = event.target.closest('[data-manage]');
    if (manage) {
      if (manage.dataset.manage === 'merge') window.CatalogManager.showMerge(manage.dataset.code);
      else if (manage.dataset.manage === 'combine') window.CatalogManager.showCombine(manage.dataset.code);
      else window.CatalogManager.edit(manage.dataset.manage, manage.dataset.code);
      return;
    }
    const openButton = event.target.closest('[data-open]');
    if (openButton) {
      const hymn = hymns.find(h => h.number === openButton.dataset.open);
      if (hymn) {
        navigate(function () {
          setSearchMode('number', false);
          folderSelect.value = hymn.folder;
          input.value = hymn.number;
          updateCatalogCount();
          search();
        });
      }
      return;
    }
    const editButton = event.target.closest('[data-edit]');
    const cancelButton = event.target.closest('[data-cancel]');
    if (editButton && catalogV2) { window.CatalogManager.edit('edit', editButton.dataset.edit); return; }
    if (editButton) {
      const editor = result.querySelector(`[data-editor="${CSS.escape(editButton.dataset.edit)}"]`);
      if (editor) {
        editor.hidden = false;
        editor.querySelector('select').focus();
      }
    }
    if (cancelButton) {
      const editor = result.querySelector(`[data-editor="${CSS.escape(cancelButton.dataset.cancel)}"]`);
      if (editor) editor.hidden = true;
    }
  });

  result.addEventListener('submit', function (event) {
    const editor = event.target.closest('.tone-editor');
    if (!editor) return;
    event.preventDefault();
    if (!editor.reportValidity()) return;
    const number = editor.dataset.editor;
    corrections[number] = editor.elements.tone.value;
    harmonies[number] = editor.elements.harmony.value;
    pendingUpdates[number] = true;
    saveCorrections();
    saveHarmonies();
    savePendingUpdates();
    search();
    const hymn = hymns.find((item) => item.number === number);
    if (hymn) syncOneToSheet(hymn, false);
  });

  if (hymns.length) search();
  currentView = viewSnapshot();
  updateBackButton();
})();
