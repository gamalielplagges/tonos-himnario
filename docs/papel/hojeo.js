/* La hoja que se da vuelta, curvada como papel.
   El papel no se estira: solo se curva alrededor de rectas. Aquí esas rectas salen de un punto del lomo (el ápice),
   arriba o abajo de la página según la esquina que se toma, y por eso la esquina tomada se adelanta y el resto la sigue.
   La página se corta en tiras por esas rectas y cada tira gira sobre la suya, así que las tiras siempre calzan.
   Coordenadas: x hacia afuera desde el lomo, y hacia abajo, z hacia quien lee. */
(function (raiz) {
  const LUZ = [-.33, -.3, .895];

  // agarre: de -1 (esquina de arriba) a 1 (esquina de abajo); cerca de 0 la hoja se curva pareja.
  function geometria(w, h, agarre, n) {
    const k = Math.abs(agarre), d = k < .1 ? h * 40 : h / k, abajo = agarre > 0;
    const ya = abajo ? h + d : -d, total = Math.atan(w / d), tiras = [];
    const dentro = (ps, ang, lado) => {                          // parte del polígono a un lado de la recta que sale del ápice
      const f = p => (p[0] * Math.cos(ang) - Math.abs(p[1] - ya) * Math.sin(ang)) * lado, r = [];
      ps.forEach((p, i) => {
        const s = ps[(i + 1) % ps.length], a = f(p), b = f(s);
        if (a >= 0) r.push(p);
        if (a * b < 0) { const u = a / (a - b); r.push([p[0] + (s[0] - p[0]) * u, p[1] + (s[1] - p[1]) * u]); }
      });
      return r;
    };
    for (let i = 0; i < n; i++) {
      const a = total * i / n, b = total * (i + 1) / n;
      let poli = dentro([[0, 0], [w, 0], [w, h], [0, h]], a, 1);
      if (i < n - 1) poli = dentro(poli, b, -1);
      const lugar = poli.map(p => (Math.atan(p[0] / Math.abs(p[1] - ya)) - a) / (b - a));      // 0 en la recta de adentro, 1 en la de afuera
      tiras.push({s: (i + .5) / n, eje: [abajo ? -Math.sin(a) : Math.sin(a), Math.cos(a)], poli, lugar});
    }
    const y = h * (agarre + 1) / 2, punta = Math.min(n - 1, Math.floor(Math.atan(w / Math.abs(y - ya)) / total * n));
    return {w, h, ya, tiras, punta: {i: punta, x: w, y}};
  }

  const por = (A, B) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[j + 3] + A[i * 3 + 2] * B[j + 6]); return r; };
  function giroEn([a, b], ang) {
    const c = Math.cos(ang), s = -Math.sin(ang), t = 1 - c;      // el signo levanta la hoja hacia quien lee
    return [t * a * a + c, t * a * b, s * b, t * a * b, t * b * b + c, -s * a, -s * b, s * a, c];
  }
  const punto = (g, R, x, y) => [R[0] * x + R[1] * (y - g.ya), g.ya + R[3] * x + R[4] * (y - g.ya), R[6] * x + R[7] * (y - g.ya)];

  // vuelta: de 0 (a la derecha) a π (ya a la izquierda). curva > 0: el borde va adelante; < 0: el borde se queda atrás.
  function posturas(g, vuelta, curva) {
    const c = curva * Math.sin(vuelta); let R = null, antes = 0;
    return g.tiras.map(t => { const ang = Math.max(0, Math.min(Math.PI, vuelta + c * (2 * t.s - 1))), G = giroEn(t.eje, ang - antes); R = R ? por(R, G) : G; antes = ang; return R; });
  }
  const puntaEn = (g, vuelta, curva) => punto(g, posturas(g, vuelta, curva)[g.punta.i], g.punta.x, g.punta.y);
  // Qué vuelta pone la punta tomada en x: así la hoja sigue al dedo.
  function vueltaPara(g, x, curva) {
    let a = 0, b = Math.PI;
    for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (puntaEn(g, m, curva)[0] > x) a = m; else b = m; }
    return (a + b) / 2;
  }

  /* Los triángulos de la hoja en una postura: posición, normal y lugar en la página, 8 números por vértice.
     La normal pasa gradualmente de una tira a la otra, y así la luz no muestra las uniones. */
  function malla(g, Rs) {
    const v = [], normal = i => { const R = Rs[Math.max(0, Math.min(Rs.length - 1, i))]; return [R[2], R[5], R[8]]; };
    g.tiras.forEach((t, i) => {
      const n = normal(i), a = normal(i - 1).map((c, j) => (c + n[j]) / 2), b = normal(i + 1).map((c, j) => (c + n[j]) / 2);
      const ps = t.poli.map((p, k) => { const q = punto(g, Rs[i], ...p), u = t.lugar[k]; return [q[0], q[1], q[2], ...a.map((c, j) => c * (1 - u) + b[j] * u), p[0] / g.w, p[1] / g.h]; });
      for (let k = 2; k < ps.length; k++) v.push(...ps[0], ...ps[k - 1], ...ps[k]);
    });
    return new Float32Array(v);
  }

  const VERTICE = `#version 300 es
    in vec3 p; in vec3 n; in vec2 t; uniform vec4 lugar; uniform vec4 vista; out vec3 vn; out vec3 vp; out vec2 vt;
    void main(){ vn = n; vp = p; vt = t; float w = 1. - p.z / vista.z;
      vec2 q = lugar.xy + vista.xy * w + (p.xy - vista.xy);
      gl_Position = vec4(q.x / lugar.z * 2. - w, w - q.y / lugar.w * 2., -p.z / vista.z * .5 * w, w); }`;
  const FRAGMENTO = `#version 300 es
    precision highp float; in vec3 vn; in vec3 vp; in vec2 vt; uniform sampler2D frente, dorso; uniform vec4 vista; out vec4 c;
    const vec3 LUZ = vec3(${LUZ.join()});
    void main(){ vec3 n = normalize(vn); float s = gl_FrontFacing ? -1. : 1.;      // en la ventana la y va hacia abajo: el frente queda al revés
      vec3 a = texture(frente, vt).rgb, b = texture(dorso, vec2(1. - vt.x, vt.y)).rgb;
      float l = s * dot(n, LUZ) / LUZ.z;
      c = vec4((s > 0. ? a : b) * min(1.03, .7 + .3 * max(-.2, l)), 1.); }`;

  // Dibuja las hojas en el aire sobre un lienzo que cubre la ventana. Devuelve null si el equipo no puede.
  function escena(lienzo) {
    const gl = lienzo.getContext('webgl2', {antialias: true, premultipliedAlpha: true}); if (!gl) return null;
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]].forEach(([tipo, f]) => { const s = gl.createShader(tipo); gl.shaderSource(s, f); gl.compileShader(s); gl.attachShader(prog, s); });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const U = n => gl.getUniformLocation(prog, n), uLugar = U('lugar'), uVista = U('vista');
    gl.uniform1i(U('frente'), 0); gl.uniform1i(U('dorso'), 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [['p', 3, 0], ['n', 3, 12], ['t', 2, 24]].forEach(([n, k, d]) => { const a = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, 32, d); });
    const nitidez = gl.getExtension('EXT_texture_filter_anisotropic'), texturas = new Map();
    const textura = l => {
      if (texturas.has(l)) return texturas.get(l);
      const t = gl.createTexture(); texturas.set(l, t);
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, l); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (nitidez) gl.texParameterf(gl.TEXTURE_2D, nitidez.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return t;
    };
    return {
      perdida: () => gl.isContextLost(),
      preparar(v) { gl.activeTexture(gl.TEXTURE0); textura(v.frente); textura(v.dorso); },
      // lugar: lomo de la hoja en la ventana y tamaño de la ventana; vista: desde dónde se mira.
      dibujar(hojas, [ox, oy, ancho, alto], vista) {
        gl.viewport(0, 0, lienzo.width, lienzo.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform4f(uLugar, ox, oy, ancho, alto); gl.uniform4f(uVista, ...vista, 0);
        hojas.forEach(v => {                                     // de abajo hacia arriba; la profundidad solo ordena los pliegues de una misma hoja
          gl.clear(gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textura(v.frente));
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, textura(v.dorso));
          gl.bufferData(gl.ARRAY_BUFFER, v.malla, gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, v.malla.length / 8);
        });
      },
      vaciar() { texturas.forEach(t => gl.deleteTexture(t)); texturas.clear(); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
    };
  }

  const api = {geometria, posturas, punto, puntaEn, vueltaPara, malla, escena};
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.Hojeo = api;
})(typeof window === 'object' ? window : globalThis);
