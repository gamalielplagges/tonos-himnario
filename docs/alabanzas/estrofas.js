/* Prepara la letra de la libreta para leerla en el teléfono. Solo cambia cómo se muestra, nunca el texto guardado.
   En alabanzas.json cada línea es un párrafo de la libreta impresa, una línea vacía separa estrofas y «---» separa los coros de un medley. */
(function (raiz) {
  const L = typeof module !== 'undefined' ? require('../papel/letra.js') : raiz.Letra;

  // Un párrafo largo se parte donde termina una frase, sin dejar trozos muy cortos.
  function versos(parrafo) {
    const frases = parrafo.split(/(?<=[.;!?…]["»)]?\/*[.,]?) (?=\S)/), salida = [];
    for (const f of frases) {
      const previo = salida[salida.length - 1];
      if (previo !== undefined && (previo.length < 26 || f.length < 16)) salida[salida.length - 1] = previo + ' ' + f; else salida.push(f);
    }
    return salida;
  }

  function leer(letra) {
    return letra.split(/\n---\n/).flatMap((parte, i) => parte.split(/\n{2,}/).flatMap(L.estrofas).map((e, k) =>
      ({...e, parte: i > 0 && k === 0, versos: e.versos.flatMap(v => versos(v.texto).map(texto => ({texto, aire: false})))})));
  }

  const api = {leer, versos};
  if (typeof module !== 'undefined') module.exports = api; else raiz.Estrofas = api;
})(this);
