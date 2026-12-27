// Libros de la Biblia: nombre completo y abreviaturas en cada idioma, y el nombre que entiende Bible Gateway.
const LIBROS = [
  ['Genesis', 'Génesis|Gn', 'Gênesis|Gn'], ['Exodus', 'Éxodo|Ex|Éx', 'Êxodo|Ex|Êx'], ['Leviticus', 'Levítico|Lv', 'Levítico|Lv'],
  ['Numbers', 'Números|Nm', 'Números|Nm'], ['Deuteronomy', 'Deuteronomio|Dt', 'Deuteronômio|Dt'], ['Joshua', 'Josué|Jos', 'Josué|Js'],
  ['Judges', 'Jueces|Jue', 'Juízes|Jz'], ['Ruth', 'Rut|Rt', 'Rute|Rt'], ['1 Samuel', '1 Samuel|1 S', '1 Samuel|1 Sm'],
  ['2 Samuel', '2 Samuel|2 S', '2 Samuel|2 Sm'], ['1 Kings', '1 Reyes|1 R', '1 Reis|1 Rs'], ['2 Kings', '2 Reyes|2 R', '2 Reis|2 Rs'],
  ['1 Chronicles', '1 Crónicas|1 Cr', '1 Crônicas|1 Cr'], ['2 Chronicles', '2 Crónicas|2 Cr', '2 Crônicas|2 Cr'],
  ['Ezra', 'Esdras|Esd', 'Esdras|Ed'], ['Nehemiah', 'Nehemías|Neh', 'Neemias|Ne'], ['Esther', 'Ester|Est', 'Ester|Et'],
  ['Job', 'Job', 'Jó'], ['Psalm', 'Salmos|Salmo|Sal', 'Salmos|Salmo|Sl'], ['Proverbs', 'Proverbios|Pr', 'Provérbios|Pv'],
  ['Ecclesiastes', 'Eclesiastés|Ec', 'Eclesiastes|Ec'], ['Isaiah', 'Isaías|Is', 'Isaías|Is'], ['Jeremiah', 'Jeremías|Jer', 'Jeremias|Jr'],
  ['Lamentations', 'Lamentaciones|Lm', 'Lamentações|Lm'], ['Ezekiel', 'Ezequiel|Ez', 'Ezequiel|Ez'], ['Daniel', 'Daniel|Dn', 'Daniel|Dn'],
  ['Hosea', 'Oseas|Os', 'Oseias|Os'], ['Joel', 'Joel|Jl', 'Joel|Jl'], ['Amos', 'Amós|Am', 'Amós|Am'], ['Jonah', 'Jonás|Jon', 'Jonas|Jn'],
  ['Micah', 'Miqueas|Mi', 'Miqueias|Mq'], ['Habakkuk', 'Habacuc|Hab', 'Habacuque|Hc'], ['Zechariah', 'Zacarías|Zac', 'Zacarias|Zc'],
  ['Malachi', 'Malaquías|Mal', 'Malaquias|Ml'], ['Matthew', 'Mateo|Mt', 'Mateus|Mt'], ['Mark', 'Marcos|Mr', 'Marcos|Mc'],
  ['Luke', 'Lucas|Lc', 'Lucas|Lc'], ['John', 'Juan|Jn', 'João|Jo'], ['Acts', 'Hechos|Hch', 'Atos|At'], ['Romans', 'Romanos|Ro', 'Romanos|Rm'],
  ['1 Corinthians', '1 Corintios|1 Co', '1 Coríntios|1 Co'], ['2 Corinthians', '2 Corintios|2 Co', '2 Coríntios|2 Co'],
  ['Galatians', 'Gálatas|Gá', 'Gálatas|Gl'], ['Ephesians', 'Efesios|Ef', 'Efésios|Ef'], ['Philippians', 'Filipenses|Fil', 'Filipenses|Fp'],
  ['Colossians', 'Colosenses|Col', 'Colossenses|Cl'], ['1 Thessalonians', '1 Tesalonicenses|1 Ts', '1 Tessalonicenses|1 Ts'],
  ['2 Thessalonians', '2 Tesalonicenses|2 Ts', '2 Tessalonicenses|2 Ts'], ['1 Timothy', '1 Timoteo|1 Ti', '1 Timóteo|1 Tm'],
  ['2 Timothy', '2 Timoteo|2 Ti', '2 Timóteo|2 Tm'], ['Titus', 'Tito|Tit', 'Tito|Tt'], ['Hebrews', 'Hebreos|Heb', 'Hebreus|Hb'],
  ['James', 'Santiago|Stg', 'Tiago|Tg'], ['1 Peter', '1 Pedro|1 P', '1 Pedro|1 Pe'], ['2 Peter', '2 Pedro|2 P', '2 Pedro|2 Pe'],
  ['1 John', '1 Juan|1 Jn', '1 João|1 Jo'], ['Jude', 'Judas|Jud', 'Judas|Jd'], ['Revelation', 'Apocalipsis|Ap', 'Apocalipse|Ap']
];
const ABREV = { es: {}, pt: {} };
for (const [en, es, pt] of LIBROS)
  for (const [lg, lista] of [['es', es], ['pt', pt]]) {
    const nombres = lista.split('|');
    for (const a of nombres) ABREV[lg][a] = { en, nombre: nombres[0] === 'Salmos' ? 'Salmo' : nombres[0] };
  }
const RE_CITA = {};
for (const lg of ['es', 'pt']) {
  const alt = Object.keys(ABREV[lg]).sort((a, b) => b.length - a.length).join('|');
  RE_CITA[lg] = new RegExp('(?<![\\p{L}\\d])(' + alt + ') (\\d+(?::\\d+)?(?:[–-]\\d+(?::\\d+)?)?(?:, ?\\d+(?:[–-]\\d+)?(?![:\\d]))*)', 'gu');
}
const enlaceBiblia = (en, cita, lg) => 'https://www.biblegateway.com/passage/?search=' +
  encodeURIComponent(en + ' ' + cita.replace(/–/g, '-').replace(/, /g, ',')) + '&version=' + (lg === 'pt' ? 'ARC' : 'RVR1960');
// Convierte las citas de un texto ya escapado en enlaces. Con `completo` escribe el nombre entero del libro.
function citas(html, lg, completo) {
  return html.replace(RE_CITA[lg], (todo, libro, num) => {
    if (!completo && !num.includes(':')) return todo;
    const b = ABREV[lg][libro];
    return '<a class="cita" target="_blank" rel="noopener" href="' + enlaceBiblia(b.en, num, lg).replace(/&/g, '&amp;') + '">' + (completo ? b.nombre : libro) + ' ' + num + '</a>';
  });
}
