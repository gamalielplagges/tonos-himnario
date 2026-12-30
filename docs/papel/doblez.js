/* El doblez de la hoja, con la misma cuenta que usa la revista Unidos.
   La esquina tomada (derecha, arriba o abajo) va a (x·w, base·h + y·h); el doblez es la mediatriz entre la esquina y ese punto. */
(function (raiz) {
  function doblez(w, h, gx, gy, base) {
    const cy = base * h, oy = h - cy;
    let x = Math.min(gx * w, w - .5), y = cy + gy * h;
    const ceñir = (ax, ay, r) => { const l = Math.hypot(x - ax, y - ay); if (l > r) { x = ax + (x - ax) * r / l; y = ay + (y - ay) * r / l; } };
    ceñir(0, cy, w - .25); ceñir(0, oy, Math.hypot(w, h) - .25);   // el papel no se estira ni se suelta del lomo
    const l = Math.hypot(w - x, cy - y), nx = (w - x) / l, ny = (cy - y) / l;
    const mx = (w + x) / 2, my = (cy + y) / 2, k = mx * nx + my * ny;
    const pagina = [[0, 0], [w, 0], [w, h], [0, h]];
    const cortar = lado => {
      const r = [];
      pagina.forEach((p, i) => {
        const s = pagina[(i + 1) % 4], dp = (p[0] * nx + p[1] * ny - k) * lado, ds = (s[0] * nx + s[1] * ny - k) * lado;
        if (dp >= 0) r.push(p);
        if (dp * ds < 0) { const u = dp / (dp - ds); r.push([p[0] + (s[0] - p[0]) * u, p[1] + (s[1] - p[1]) * u]); }
      });
      return r;
    };
    // reflejo a través del doblez, con el dorso puesto del derecho
    const A = 1 - 2 * nx * nx, B = -2 * nx * ny, D = 1 - 2 * ny * ny;
    return {x, y, l, nx, ny, mx, my, k, queda: cortar(-1), dobla: cortar(1), reflejo: [-A, -B, B, D, A * w + 2 * k * nx, B * w + 2 * k * ny]};
  }
  const api = {doblez};
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.Doblez = api;
})(typeof window === 'object' ? window : globalThis);
