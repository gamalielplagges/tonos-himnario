(function () {
  'use strict';
  // La clave solo se guarda en este dispositivo y el servicio la valida en cada edición.
  const storageKey = 'tonos-himnario-clave-edicion';
  let current = '';
  try { current = localStorage.getItem(storageKey) || ''; } catch (_) {}
  const button = document.getElementById('editor-login');

  function apply(on) {
    document.body.classList.toggle('editor', on);
    const label = button.querySelector('.nav-label') || button;
    label.textContent = on ? 'Salir' : 'Editar';
    button.setAttribute('aria-label', on ? 'Salir del modo edición' : 'Entrar al modo edición');
    button.classList.toggle('active', on);
  }

  function check(key) {
    return new Promise(function (resolve) {
      const callback = 'authCallback' + Date.now() + Math.floor(Math.random() * 10000);
      const url = new URL(window.SHEET_SYNC_URL);
      url.searchParams.set('action', 'checkKey');
      url.searchParams.set('key', key);
      url.searchParams.set('callback', callback);
      url.searchParams.set('_', Date.now());
      const script = document.createElement('script');
      const timer = setTimeout(function () { done({success: false, error: 'El servicio no respondió. Revisa tu conexión.'}); }, 15000);
      function done(payload) { clearTimeout(timer); delete window[callback]; script.remove(); resolve(payload || {}); }
      window[callback] = done;
      script.onerror = function () { done({success: false, error: 'No se pudo conectar con el servicio.'}); };
      script.src = url.toString();
      document.head.appendChild(script);
    });
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'auth-dialog';
  dialog.innerHTML = '<form method="dialog" id="auth-form"><h2>Modo edición</h2>' +
    '<p>Escribe la clave de edición para poder agregar, editar o mover canciones.</p>' +
    '<label for="auth-key">Clave</label><input id="auth-key" type="password" autocomplete="current-password" required>' +
    '<p class="auth-error" id="auth-error" role="alert"></p>' +
    '<div class="auth-actions"><button type="button" id="auth-cancel">Cancelar</button><button type="submit">Entrar</button></div></form>';
  document.body.appendChild(dialog);
  const form = dialog.querySelector('#auth-form');
  const input = dialog.querySelector('#auth-key');
  const errorBox = dialog.querySelector('#auth-error');
  dialog.querySelector('#auth-cancel').addEventListener('click', function () { dialog.close(); });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    const key = input.value.trim();
    if (!key) return;
    errorBox.textContent = 'Comprobando…';
    const result = await check(key);
    if (result.success) {
      current = key;
      try { localStorage.setItem(storageKey, key); } catch (_) {}
      apply(true);
      input.value = '';
      errorBox.textContent = '';
      dialog.close();
    } else {
      errorBox.textContent = result.error || 'Clave incorrecta.';
    }
  });

  button.addEventListener('click', function () {
    if (document.body.classList.contains('editor')) {
      current = '';
      try { localStorage.removeItem(storageKey); } catch (_) {}
      apply(false);
      return;
    }
    errorBox.textContent = '';
    dialog.showModal();
    input.focus();
  });

  window.HimnarioAuth = { key: function () { return current; } };
  apply(false);
  if (current) check(current).then(function (result) {
    if (result.success) apply(true);
    else { current = ''; try { localStorage.removeItem(storageKey); } catch (_) {} }
  });
})();
