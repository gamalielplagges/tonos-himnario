/* Convierte la letra de la planilla en estrofas y coros. Solo cambia cómo se muestra, nunca el texto guardado. */
(function (raiz) {
  const NUMERO = /^\s*(\d{1,2}|[IVX]{1,5})\s*(?:[.)ºª°]\s*[-–]?|[-–])\s*(?!\d)/i;
  const ROTULO = /^\s*(pre-?coro|coro|estribillo|puente|final)(?:\s+(\d{1,2}))?\s*(?::|\.-?|-|$)\s*:?\s*/i;

  function estrofas(texto) {
    const salida = [];
    let actual = null, vacias = 0;
    const abrir = datos => { actual = Object.assign({tipo: 'suelta', marca: '', versos: []}, datos); salida.push(actual); vacias = 0; };
    String(texto || '').replace(/\r\n?/g, '\n').split('\n').forEach(linea => {
      let verso = linea.replace(/\s+/g, ' ').trim();
      if (!verso) { vacias++; return; }
      const n = verso.match(NUMERO), r = verso.match(ROTULO);
      if (n) {
        abrir({tipo: /\d/.test(n[1]) ? 'numero' : 'romano', marca: n[1].toUpperCase()});
        verso = verso.slice(n[0].length);
      } else if (r) {
        const nombre = r[1].charAt(0).toUpperCase() + r[1].slice(1).toLowerCase();
        abrir({tipo: 'coro', marca: nombre + (r[2] ? ' ' + r[2] : '')});
        verso = verso.slice(r[0].length);
      } else if (!actual) abrir({});
      if (verso) actual.versos.push({texto: verso, aire: vacias > 0 && actual.versos.length > 0});
      vacias = 0;
    });
    // Muchas letras traen una línea en blanco después de cada verso (venían de diapositivas): ahí el espacio no separa nada.
    salida.forEach(e => {
      const aires = e.versos.filter(v => v.aire).length;
      if (aires >= (e.versos.length - 1) * 0.75) e.versos.forEach(v => { v.aire = false; });
    });
    return salida;
  }

  function normalizar(valor) {
    return String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  // Sin tildes y con el mismo largo, para marcar la coincidencia en el texto original.
  const llano = s => [...s].map(c => (c.normalize('NFD')[0].toLowerCase()[0] || c)).join('');
  // Parte una línea en [antes, coincidencia, después]; la coincidencia empieza en el comienzo de una palabra.
  function hallar(texto, busca) {
    if (!busca) return null;
    const m = llano(texto).match(new RegExp('(^|[^a-z0-9])(' + busca.split(' ').join('[^a-z0-9]+') + ')'));
    if (!m) return null;
    const letras = [...texto], i = m.index + m[1].length, f = i + m[2].length;
    return [letras.slice(0, i).join(''), letras.slice(i, f).join(''), letras.slice(f).join('')];
  }

  const api = {estrofas, normalizar, hallar};
  if (typeof module !== 'undefined') module.exports = api; else raiz.Letra = api;
})(this);
