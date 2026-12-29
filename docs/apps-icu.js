// Menú «Apps ICU»: salta entre las apps de la iglesia.
// Para sumar una app nueva, agrega una línea a APPS.
(function () {
  'use strict';
  const BASE = 'https://gamalielplagges.github.io';
  const APPS = [
    {id: 'tonos', nombre: 'Tonos Himnario', detalle: 'Buscar cantos por número, tono o letra', url: BASE + '/tonos-himnario/'},
    {id: 'papel', nombre: 'Himnario Digital ICU', detalle: 'Leer los cantos como un libro', url: BASE + '/tonos-himnario/papel/'},
    {id: 'alabanzas', nombre: 'Libreta de alabanzas', detalle: 'Las alabanzas de la ICU Mendoza, Argentina', url: BASE + '/tonos-himnario/alabanzas/'},
    {id: 'revista', nombre: 'Revista Unidos', detalle: 'La revista de la Iglesia Cristiana Unida', url: BASE + '/revista-unidos/'},
    {id: 'escuela-dominical', nombre: 'Escuela Dominical ICU', detalle: 'El expositor y la guía de estudio bíblico', url: BASE + '/tonos-himnario/escuela-dominical/'},
    {id: 'ninos', nombre: 'Niños ICU', detalle: 'La guía del maestro y las actividades', url: BASE + '/tonos-himnario/ninos/'},
    {id: 'mujeres-de-fe', nombre: 'Mujeres de Fe ICU', detalle: 'El expositor de cada lunes', url: BASE + '/tonos-himnario/mujeres-de-fe/'},
    {id: 'avisos', nombre: 'Avisos ICU', detalle: 'Los avisos de la semana', url: BASE + '/tonos-himnario/avisos/'}
  ];
  const actual = document.currentScript && document.currentScript.dataset.app || '';
  const css = '.apps-icu-btn{width:auto;white-space:nowrap;letter-spacing:0;text-transform:none;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:8px 14px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;font:600 14px/1 system-ui,sans-serif;cursor:pointer}' +
    '.apps-icu-btn svg{width:18px;height:18px}' +
    '.apps-icu{overflow:hidden;border:0;border-radius:18px;padding:0;width:min(92vw,380px);box-shadow:0 20px 60px rgba(16,36,61,.35);font:16px/1.4 system-ui,sans-serif;color:#10243d;background:#fff}' +
    '.apps-icu::backdrop{background:rgba(16,36,61,.55)}.apps-icu h2{margin:0;padding:18px 20px 8px;font-size:18px}' +
    '.apps-icu ul{list-style:none;margin:0;padding:4px 8px;max-height:calc(100vh - 190px);max-height:calc(100dvh - 190px);overflow-y:auto}.apps-icu a{display:block;padding:12px;border-radius:12px;color:inherit;text-decoration:none}' +
    '.apps-icu a:hover,.apps-icu a:focus-visible{background:#eef2f8;outline:none}.apps-icu a[aria-current]{background:#eef2f8}' +
    '.apps-icu strong{display:block}.apps-icu span{font-size:14px;opacity:.75}.apps-icu .cerrar{width:auto;letter-spacing:0;text-transform:none;display:block;margin:8px 16px 16px auto;min-height:40px;padding:8px 16px;border-radius:999px;border:1px solid #10243d;background:transparent;color:inherit;font:600 14px system-ui,sans-serif}';
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const dialog = document.createElement('dialog');
  dialog.className = 'apps-icu';
  dialog.setAttribute('aria-label', 'Apps de la Iglesia Cristiana Unida');
  const title = document.createElement('h2');
  title.textContent = 'Apps ICU';
  const list = document.createElement('ul');
  APPS.forEach(function (app) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = app.url;
    if (app.id === actual) a.setAttribute('aria-current', 'page');
    const name = document.createElement('strong');
    name.textContent = app.nombre + (app.id === actual ? ' (aquí estás)' : '');
    const detail = document.createElement('span');
    detail.textContent = app.detalle;
    a.append(name, detail);
    li.appendChild(a);
    list.appendChild(li);
  });
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'cerrar';
  close.textContent = 'Cerrar';
  close.addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (event) { if (event.target === dialog) dialog.close(); });
  dialog.append(title, list, close);
  document.body.appendChild(dialog);

  function boton() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'apps-icu-btn';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>';
    b.append('Apps ICU');
    b.addEventListener('click', function () { dialog.showModal(); });
    return b;
  }
  document.querySelectorAll('[data-apps-icu]').forEach(function (slot) { slot.appendChild(boton()); });
  window.AppsICU = {APPS: APPS, abrir: function () { dialog.showModal(); }, boton: boton};
})();
