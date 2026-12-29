/* Apariencia de la app: oscuro (el atril, por defecto), blanco o crema. Cada persona elige y queda guardado en su equipo.
   Se carga en <head> para que la página no cambie de color al abrirse. */
(() => {
  'use strict';
  const clave = 'tonos-himnario-apariencia';
  const barra = { blanco: '#10243d', crema: '#10243d', oscuro: '#0e1319' };
  const poner = (tema) => {
    document.documentElement.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]').content = barra[tema];
  };

  let tema = null;
  try { tema = localStorage.getItem(clave); } catch (_) {}
  if (!Object.hasOwn(barra, tema || '')) tema = 'oscuro';
  poner(tema);

  document.addEventListener('DOMContentLoaded', () => {
    const selector = document.getElementById('theme-select');
    selector.value = tema;
    selector.addEventListener('change', () => {
      poner(selector.value);
      try { localStorage.setItem(clave, selector.value); } catch (_) {}
    });
  });
})();
