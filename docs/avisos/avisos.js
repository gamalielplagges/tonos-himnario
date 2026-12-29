// Avisos ICU: muestra solo la semana vigente (o la próxima, si ya está escrita) según la fecha de Chile.
// Los avisos se escriben en avisos.json. Una semana que ya terminó deja de mostrarse sola.
(function () {
  'use strict';
  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const partes = f => { const [a, m, d] = f.split('-').map(Number); return { a, m, d, s: new Date(Date.UTC(a, m - 1, d)).getUTCDay() }; };

  // Las fechas son texto AAAA-MM-DD, así se comparan sin líos de zona horaria.
  function hoyEnChile(ahora) {
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(ahora || new Date()).forEach(x => { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }
  function elegirSemana(semanas, hoy) {
    return semanas.filter(s => s.hasta >= hoy).sort((a, b) => a.desde < b.desde ? -1 : 1)[0] || null;
  }
  function nombreDia(f) { const p = partes(f); return DIAS[p.s] + ' ' + p.d + ' de ' + MESES[p.m - 1]; }
  function nombrePeriodo(desde, hasta) {
    const a = partes(desde), b = partes(hasta);
    const inicio = a.d + (a.m === b.m && a.a === b.a ? '' : ' de ' + MESES[a.m - 1] + (a.a === b.a ? '' : ' de ' + a.a));
    return 'Semana del ' + inicio + ' al ' + b.d + ' de ' + MESES[b.m - 1] + ' de ' + b.a;
  }

  if (typeof module !== 'undefined') { module.exports = { hoyEnChile, elegirSemana, nombreDia, nombrePeriodo }; return; }

  const caja = document.getElementById('contenido');
  const periodo = document.getElementById('periodo');
  const el = (tipo, clase, texto) => { const n = document.createElement(tipo); if (clase) n.className = clase; if (texto) n.textContent = texto; return n; };

  function mensaje(titulo, detalle) {
    const p = el('p', 'vacio');
    p.append(el('strong', '', titulo), detalle);
    periodo.textContent = 'Iglesia Cristiana Unida';
    caja.replaceChildren(p);
  }
  function dibujar(semana, hoy) {
    periodo.textContent = nombrePeriodo(semana.desde, semana.hasta);
    const nodos = semana.dias.map(dia => {
      const s = el('section', 'dia' + (dia.fecha === hoy ? ' hoy' : dia.fecha < hoy ? ' pasado' : ''));
      const h = el('h2', '', nombreDia(dia.fecha));
      if (dia.fecha === hoy) h.append(' ', el('span', '', '(hoy)'));
      s.append(h);
      if (dia.nota) s.append(el('p', 'nota', dia.nota));
      dia.lugares.forEach(l => {
        const t = el('h3', 'lugar', l.lugar);
        if (l.direccion) t.append(' ', el('small', '', l.direccion));
        const ul = el('ul');
        l.actividades.forEach(a => { const li = el('li'); li.append(el('span', 'hora', a.hora), el('span', '', a.texto)); ul.append(li); });
        s.append(t, ul);
      });
      return s;
    });
    if (semana.peticiones && semana.peticiones.length) {
      const s = el('section', 'peticiones'), ul = el('ul');
      semana.peticiones.forEach(p => ul.append(el('li', '', p)));
      s.append(el('h2', '', 'Peticiones de oración'), ul);
      nodos.push(s);
    }
    caja.replaceChildren(...nodos);
  }

  let ultimo = '';
  function cargar() {
    fetch('avisos.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(datos => {
      const hoy = hoyEnChile(), huella = hoy + JSON.stringify(datos);
      if (huella === ultimo) return;
      ultimo = huella;
      const semana = elegirSemana(datos.semanas, hoy);
      if (semana) dibujar(semana, hoy);
      else mensaje('Los avisos de esta semana todavía no están publicados.', 'Vuelve a abrir este mismo enlace más adelante.');
    }).catch(() => { if (!ultimo) mensaje('No se pudieron cargar los avisos.', 'Revisa tu conexión y vuelve a abrir la página.'); });
  }
  cargar();
  // Quien deja la app abierta de un día para otro ve los avisos al día al volver a ella.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cargar(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
