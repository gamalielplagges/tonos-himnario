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
  // El filtro va por localidad. Brisamar y el Templo Central son de Michaihue y van siempre juntos.
  const LOCALIDADES = ['Michaihue', 'Paine', 'San Carlos', 'Tomé', 'Lirquén', 'Cipolletti'];
  const DE_MICHAIHUE = ['brisamar', 'brisadelmar', 'lacentral', 'templocentral'];
  function localidadDe(lugar) { return DE_MICHAIHUE.includes(lugar.toLowerCase().replace(/\s/g, '')) ? 'Michaihue' : lugar; }
  // Los lugares con «general» (los hogares, Google Meet) son para todas las localidades.
  function localidadesDe(semana) {
    const orden = l => (LOCALIDADES.indexOf(l) + 100) % 100;
    return [...new Set(semana.dias.flatMap(d => d.lugares.filter(l => !l.general).map(l => localidadDe(l.lugar))))]
      .sort((a, b) => orden(a) - orden(b) || a.localeCompare(b, 'es'));
  }
  function filtrar(dias, localidad) {
    if (!localidad) return dias;
    return dias.map(d => ({ ...d, nota: d.notaDe && localidadDe(d.notaDe) !== localidad ? '' : d.nota,
      lugares: d.lugares.filter(l => l.general || localidadDe(l.lugar) === localidad) })).filter(d => d.lugares.length);
  }
  function diasEntre(desde, hasta) {
    const r = [];
    for (let t = Date.parse(desde); t <= Date.parse(hasta); t += 864e5) r.push(new Date(t).toISOString().slice(0, 10));
    return r;
  }
  function nombreDia(f) { const p = partes(f); return DIAS[p.s] + ' ' + p.d + ' de ' + MESES[p.m - 1]; }
  function nombrePeriodo(desde, hasta) {
    const a = partes(desde), b = partes(hasta);
    const inicio = a.d + (a.m === b.m && a.a === b.a ? '' : ' de ' + MESES[a.m - 1] + (a.a === b.a ? '' : ' de ' + a.a));
    return 'Semana del ' + inicio + ' al ' + b.d + ' de ' + MESES[b.m - 1] + ' de ' + b.a;
  }

  if (typeof module !== 'undefined') { module.exports = { hoyEnChile, elegirSemana, localidadDe, localidadesDe, filtrar, diasEntre, nombreDia, nombrePeriodo }; return; }

  const caja = document.getElementById('contenido');
  const periodo = document.getElementById('periodo');
  const barra = document.getElementById('barra');
  const filtro = document.getElementById('filtro');
  const botones = document.getElementById('localidades');
  const CLAVE = 'avisos-icu-localidad';
  const leer = () => { try { return localStorage.getItem(CLAVE) || ''; } catch (_) { return ''; } };
  const el = (tipo, clase, texto) => { const n = document.createElement(tipo); if (clase) n.className = clase; if (texto) n.textContent = texto; return n; };

  function mensaje(titulo, detalle) {
    const p = el('p', 'vidrio vacio');
    p.append(el('strong', '', titulo), detalle);
    periodo.textContent = '';
    barra.hidden = filtro.hidden = true;
    caja.replaceChildren(p);
  }
  function dibujar(semana, hoy) {
    periodo.textContent = nombrePeriodo(semana.desde, semana.hasta);
    const localidades = localidadesDe(semana), guardada = leer();
    const elegir = localidad => {
      botones.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.value === localidad)));
      mostrar(semana, hoy, localidad);
    };
    botones.replaceChildren(...['', ...localidades].map(l => {
      const b = el('button', '', l || 'Todas');
      b.type = 'button'; b.value = l;
      b.addEventListener('click', () => { try { localStorage.setItem(CLAVE, l); } catch (_) {} elegir(l); });
      return b;
    }));
    barra.hidden = filtro.hidden = false;
    elegir(localidades.includes(guardada) ? guardada : '');
  }
  function mostrar(semana, hoy, localidad) {
    const dias = filtrar(semana.dias, localidad);
    document.getElementById('dias').replaceChildren(...diasEntre(semana.desde, semana.hasta).map(f => {
      const hay = dias.some(d => d.fecha === f), n = el(hay ? 'a' : 'span', f === hoy ? 'hoy' : '', DIAS[partes(f).s].slice(0, 3));
      n.append(el('b', '', String(partes(f).d)));
      if (hay) n.href = '#d' + f;
      n.setAttribute('aria-label', nombreDia(f) + (hay ? '' : ', sin actividades'));
      return n;
    }));
    const nodos = dias.map(dia => {
      const s = el('section', 'vidrio dia' + (dia.fecha === hoy ? ' hoy' : dia.fecha < hoy ? ' pasado' : ''));
      s.id = 'd' + dia.fecha;
      const h = el('h2', '', nombreDia(dia.fecha));
      if (dia.fecha === hoy) h.append(' ', el('span', '', '(hoy)'));
      s.append(h);
      if (dia.nota) s.append(el('p', 'nota', dia.nota));
      dia.lugares.forEach(l => {
        const localidad = localidadDe(l.lugar), t = el('h3', 'lugar', localidad);
        if (localidad !== l.lugar) t.append(' ', el('small', '', l.lugar));
        if (l.mapa) {
          const a = el('a', '', l.direccion || 'Ver mapa');
          a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l.mapa);
          a.target = '_blank'; a.rel = 'noopener';
          t.append(' ', a);
        } else if (l.direccion) t.append(' ', el('small', '', l.direccion));
        const ul = el('ul');
        l.actividades.forEach(a => { const li = el('li', a.hora ? '' : 'sin-hora'); if (a.hora) li.append(el('span', 'hora', a.hora)); li.append(el('span', '', a.texto)); ul.append(li); });
        const tarjeta = el('div', 'tarjeta');
        tarjeta.append(t, ul);
        s.append(tarjeta);
      });
      return s;
    });
    if (semana.peticiones && semana.peticiones.length) {
      const s = el('section', 'vidrio peticiones'), ul = el('ul');
      semana.peticiones.forEach(p => ul.append(el('li', '', p)));
      s.append(el('h2', '', 'Peticiones de oración'), ul);
      nodos.push(s);
    }
    if (semana.saludo) nodos.push(el('p', 'vidrio saludo', semana.saludo));
    caja.replaceChildren(...nodos);
  }

  document.getElementById('compartir').addEventListener('click', () => {
    const texto = 'Avisos de la Iglesia Cristiana Unida. ' + periodo.textContent, url = location.origin + location.pathname;
    if (navigator.share) navigator.share({ title: 'Avisos ICU', text: texto, url }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(texto + '\n' + url), '_blank', 'noopener');
  });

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
