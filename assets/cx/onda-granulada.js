/* Onda granulada: inspirada no "grain-gradient" da biblioteca, em canvas 2D.
   A cor é desenhada pequena e ampliada (lisa e leve em qualquer tela); o grão fino fica no CSS (grao-azul.webp).
   Sem WebGL de propósito: em alguns computadores a placa de vídeo reinicia quando um vídeo toca e o WebGL não volta.
   Uso: <canvas data-onda></canvas> dentro de um bloco posicionado. */
(function () {
  "use strict";
  var parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var P = [[9, 20, 150], [14, 35, 236], [44, 73, 255], [14, 35, 236], [14, 35, 236], [11, 26, 182], [9, 20, 150]], N = 2048, cor = new Uint32Array(N);
  for (var i = 0; i < N; i++) {
    var f = i / N * (P.length - 1), a = P[f | 0], b = P[(f | 0) + 1], k = f % 1; k = k * k * (3 - 2 * k);
    cor[i] = (255 << 24 | Math.round(a[2] + (b[2] - a[2]) * k) << 16 | Math.round(a[1] + (b[1] - a[1]) * k) << 8 | Math.round(a[0] + (b[0] - a[0]) * k)) >>> 0;
  }
  var telas = [].map.call(document.querySelectorAll("canvas[data-onda]"), function (c) {
    var o = { c: c, x: c.getContext("2d", { willReadFrequently: true }), v: false };
    function medir() {
      var w = c.clientWidth, h = c.clientHeight, e; if (!w || !h) return;
      e = 220 / Math.max(w, h); o.w = c.width = Math.max(2, Math.round(w * e)); o.h = c.height = Math.max(2, Math.round(h * e));
      o.img = o.x.createImageData(o.w, o.h); o.px = new Uint32Array(o.img.data.buffer); pinta(o, 9);
    }
    new ResizeObserver(medir).observe(c); medir();
    new IntersectionObserver(function (e) { o.v = e[0].isIntersecting; }).observe(c);
    return o;
  });
  function pinta(o, t) {
    var w = o.w, h = o.h, px = o.px, x, y, u, v, b = 1e5 + t * 62 + scrollY * .12;
    for (y = 0; y < h; y++) {
      v = y / h;
      for (x = 0; x < w; x++) {
        u = x / h;
        px[y * w + x] = cor[(b + v * 1150 + 300 * Math.sin(u * 2 + t * .3 + v * .9) + 150 * Math.sin(u * 3.9 - t * .42 + v * 2.2)) & (N - 1)];
      }
    }
    o.x.putImageData(o.img, 0, 0);
  }
  function quadro(t) {
    requestAnimationFrame(quadro);
    telas.forEach(function (o) {
      if (!o.v || !o.px || (o.c.parentElement.className === "fundo" && scrollY < innerHeight * .3)) return;
      pinta(o, 9 + t / 1000);
    });
  }
  if (!parado) requestAnimationFrame(quadro);
})();
