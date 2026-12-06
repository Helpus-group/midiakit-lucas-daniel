/* Lucas Daniel · v2 */
(function () {
"use strict";
var $ = function (s, e) { return (e || document).querySelector(s); }, $$ = function (s, e) { return Array.from((e || document).querySelectorAll(s)); };
var parado = matchMedia("(prefers-reduced-motion: reduce)").matches, cel = matchMedia("(max-width:760px)");
var lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, mix = function (a, b, t) { return a + (b - a) * t; };

/* ---------- dados: noite primeiro, praia por último ---------- */
var VIDEOS = [
  { id: "nola", t: "Nola", d: "0:37" }, { id: "leclub", t: "Le Club", d: "0:39" }, { id: "petecao", t: "Petecão", d: "0:19" },
  { id: "thebaile", t: "The Baile", d: "0:34" }, { id: "after2026", t: "Aftermovie 2026", d: "0:33" }, { id: "makingof", t: "Making of", d: "0:34" },
  { id: "miguelopolis", t: "Miguelópolis", d: "0:30" }, { id: "drop1", t: "Drop 1", d: "0:54" }, { id: "drop2", t: "Drop 2", d: "0:32" }];
/* três colunas, estúdio e noite alternados: [arquivo, proporção, descrição] */
var FOTOS = [
  [["braco", "16/11", "Lucas Daniel de braço erguido diante do telão"], ["cadeira", "4/5", "Lucas Daniel sentado, em estúdio azul"], ["palco", "4/5.4", "Palco com o símbolo de Lucas Daniel no telão"]],
  [["pb", "4/5", "Retrato em preto e branco"], ["multidao", "16/11", "Multidão diante do palco"], ["mesa", "4/5.2", "Lucas Daniel apoiado na mesa"]],
  [["dedo", "4/5.4", "Lucas Daniel com fone, sob luz azul"], ["casaco", "1/1.1", "Lucas Daniel de perfil, com casaco escuro"], ["nolapb", "16/11.6", "Lucas Daniel no palco, em preto e branco"]]];

/* ---------- música ---------- */
var audio = $("audio"), R = window.RITMO || [[0], [0], [0]], forca = .6;
function banda(k, atras) {
  var t = (audio.paused ? (parado ? 4 : performance.now() / 1000) : audio.currentTime) - (atras || 0), n = R[k].length, x = ((t * 30) % n + n) % n, i = x | 0;
  return mix(R[k][i], R[k][(i + 1) % n], x - i) / 99 * forca;
}
function som(liga) { if (liga) audio.play().catch(function () { avisar("Não foi possível tocar o som"); }); else audio.pause(); }
["play", "pause"].forEach(function (ev) { audio.addEventListener(ev, function () {
  var on = !audio.paused; $$("[data-som]").forEach(function (b) { b.setAttribute("aria-pressed", on); $("[data-som-txt]", b).textContent = on ? "Desligar o som" : "Ligar o som"; });
}); });
$$("[data-som]").forEach(function (b) { b.addEventListener("click", function () { som(audio.paused); }); });

/* ---------- avisos, copiar, janela ---------- */
var av = $(".aviso"), avT;
function avisar(t) { av.textContent = t; av.classList.add("on"); clearTimeout(avT); avT = setTimeout(function () { av.classList.remove("on"); }, 2400); }
function copiar(t, ok) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { avisar(ok); }, function () { prompt("Copie o texto:", t); }); }
$("[data-copiar]").addEventListener("click", function () { copiar($$("#bio p").map(function (p) { return p.textContent.trim(); }).join("\n\n"), "Release copiado"); });
$("[data-copiar-texto]").addEventListener("click", function () { copiar(this.dataset.copiarTexto, "E-mail copiado"); });
var jan = $(".janela"), jc = $(".janela-c");
function abrir(html) { som(false); jc.innerHTML = html; jan.showModal(); }
jan.addEventListener("close", function () { jc.innerHTML = ""; });
jan.addEventListener("click", function (e) { if (!e.target.closest("video,img")) jan.close(); });

/* ---------- vídeos: a rolagem troca o quadro ---------- */
var vids = $(".vids"), palco = $(".v-palco"), lista = $(".v-lista"), atual = -1, perto = false;
function toca(v, sim) { if (sim && !parado) v.play().catch(function () {}); else v.pause(); }
VIDEOS.forEach(function (v, i) {
  var b = document.createElement("button"); b.type = "button"; b.className = "v";
  b.innerHTML = '<video muted loop playsinline preload="none" src="assets/videos/' + v.id + '-p.mp4" poster="assets/videos/' + v.id + '.webp"></video><span class="v-t"><span><b>' + v.t + "</b><small>" + v.d + '</small></span><span class="play">Assistir</span></span>';
  palco.appendChild(b);
  b.addEventListener("click", function () { abrir('<video src="assets/videos/' + v.id + '.mp4" controls autoplay playsinline></video>'); });
  var li = document.createElement("li"); li.innerHTML = '<button type="button"><span>0' + (i + 1) + "</span>" + v.t + "</button>"; lista.appendChild(li);
  li.firstChild.addEventListener("click", function () { scrollTo({ top: vids.getBoundingClientRect().top + scrollY + (i + .5) / VIDEOS.length * (vids.offsetHeight - innerHeight) }); });
});
var vs = $$(".v"), ls = $$("button", lista);
function mostra(i) {
  if (i === atual) return;
  vs.forEach(function (b, n) { b.classList.toggle("foi", n === atual); b.classList.toggle("on", n === i); if (!cel.matches) toca($("video", b), n === i && perto); });
  ls.forEach(function (b, n) { b.setAttribute("aria-current", n === i); }); atual = i;
}
mostra(0);
new IntersectionObserver(function (e) { perto = e[0].isIntersecting; if (!cel.matches) toca($("video", vs[atual]), perto); }).observe(vids);
var vo = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.target.hasAttribute("data-toca") || cel.matches) toca(e.target, e.isIntersecting); }); }, { threshold: .2 });
$$("[data-toca],.v video").forEach(function (v) { v.muted = true; vo.observe(v); });

/* ---------- rastro de fotos: uma a cada 100 ms, no ar por 1,06 s (valores do preset Fade Scale) ---------- */
(function () {
  var z = $(".rastro"), n = 0, ult = 0, px = -999, py = 0, volta, mostrou = false, N = 12, cheio = matchMedia("(hover: hover) and (min-width:1001px)");
  if (parado) return;
  function poe(x, y) {
    var i = new Image(); i.alt = ""; i.src = "assets/rastro/" + ("0" + (n++ % N + 1)).slice(-2) + ".webp"; z.appendChild(i);
    i.style.translate = "calc(" + x + "px - 50%) calc(" + y + "px - 50%)";
    setTimeout(function () { i.classList.add("sai"); setTimeout(function () { i.remove(); }, 400); }, 1060);
  }
  vids.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || !cheio.matches) return;
    var r = z.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = performance.now();
    if (x > r.width || y < 0 || y > r.height) return;
    mostrou = true; z.classList.add("viva"); clearTimeout(volta); volta = setTimeout(function () { z.classList.remove("viva"); }, 2200);
    if (t - ult < 100 || Math.hypot(x - px, y - py) < 36) return;
    ult = t; px = x; py = y; poe(x, y);
  });
  /* demonstração curta na primeira vez que a seção ocupa a tela */
  new IntersectionObserver(function (e, o) {
    if (!e[0].isIntersecting || !cheio.matches) return; o.disconnect();
    for (var i = 1; i < N; i++) (new Image()).src = "assets/rastro/" + ("0" + (i + 1)).slice(-2) + ".webp";
    setTimeout(function () { if (mostrou) return; z.classList.add("viva"); volta = setTimeout(function () { z.classList.remove("viva"); }, 1700); for (var k = 0; k < 6; k++) setTimeout(function (k) { if (!mostrou) poe(z.offsetWidth * (.3 + k * .11), z.offsetHeight * (.56 + Math.sin(k * 1.1) * .07)); }, k * 130, k); }, 1100);
  }, { threshold: .95 }).observe($(".vids-fixo"));
})();

/* ---------- redes: cada nome abre o seu clipe; no toque, alternam sozinhos ---------- */
(function () {
  var s = $(".redes"), as = $$(".redes-l a"), vv = $$(".rede-v"), toque = matchMedia("(hover: none)"), k = -1, rel;
  function liga(i) {
    s.classList.toggle("tem", i >= 0);
    as.forEach(function (a, n) { a.classList.toggle("on", n === i); vv[n].classList.toggle("on", n === i); toca(vv[n], n === i); });
  }
  vv.forEach(function (v) { v.muted = true; });
  as.forEach(function (a, i) { a.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") liga(i); }); a.addEventListener("focus", function () { if (a.matches(":focus-visible")) liga(i); }); a.addEventListener("blur", function () { liga(-1); }); });
  $(".redes-l").addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") liga(-1); });
  new IntersectionObserver(function (e) {
    clearInterval(rel); if (!e[0].isIntersecting) { liga(-1); k = -1; return; }
    if (toque.matches && !cel.matches && !parado) rel = setInterval(function () { k = k >= as.length - 1 ? -1 : k + 1; liga(k); }, 2000);
  }, { threshold: .3 }).observe(s);
})();

/* ---------- falha de sinal em azul na faixa ---------- */
(function () {
  var s = $(".faixa"), z = $(".falha"), ts = [], rel, sobre = false, passo = 0;
  if (parado) return;
  for (var i = 0; i < 9; i++) { var m = new Image(); m.alt = ""; m.className = "tira"; m.loading = "lazy"; m.src = "assets/fotos/faixa" + (i % 3 === 2 ? "" : "-azul") + ".webp"; z.appendChild(m); ts.push(m); }
  function bate() {
    passo++; var c = passo % 34, forte = sobre || c < 9, k = forte ? .7 : c > 20 && c < 23 ? .22 : 0;
    ts.forEach(function (t) {
      if (Math.random() < .35 && k) return; /* segura a tira por mais um passo */
      if (Math.random() > k) { t.style.visibility = "hidden"; return; }
      var y = 16 + Math.random() * 78, h = 1.5 + Math.random() * Math.random() * 20;
      t.style.clipPath = "inset(" + y.toFixed(1) + "% 0 " + Math.max(0, 100 - y - h).toFixed(1) + "% 0)";
      t.style.transform = "translateX(" + ((Math.random() - .5) * (forte ? 13 : 5)).toFixed(2) + "%)"; t.style.visibility = "visible";
    });
  }
  s.addEventListener("pointerenter", function (e) { sobre = e.pointerType === "mouse"; }); s.addEventListener("pointerleave", function () { sobre = false; });
  new IntersectionObserver(function (e) { clearInterval(rel); passo = -4; if (e[0].isIntersecting) rel = setInterval(bate, 85); }, { threshold: .2 }).observe(s);
})();

/* ---------- ver mais (celular) ---------- */
$(".ver-mais").addEventListener("click", function () { var a = $("#bio").classList.toggle("aberta"); this.setAttribute("aria-expanded", a); this.textContent = a ? "Ver menos" : "Ver mais"; });

/* ---------- sets ---------- */
$$("[data-yt]").forEach(function (a) { a.addEventListener("click", function (e) {
  if (location.protocol === "file:" || e.ctrlKey || e.metaKey) return; /* aberto do disco, o YouTube não incorpora */
  e.preventDefault(); som(false);
  var d = document.createElement("div"); d.className = "set";
  d.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + a.dataset.yt + '?autoplay=1&rel=0" title="Set de Lucas Daniel" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
  a.replaceWith(d);
}); });

/* ---------- fotos ---------- */
var fg = $(".fotos-g");
fg.innerHTML = FOTOS.map(function (c) { return "<div>" + c.map(function (f) { return '<button type="button" style="aspect-ratio:' + f[1] + '"><img src="assets/fotos/' + f[0] + '.webp" alt="' + f[2] + '" loading="lazy"></button>'; }).join("") + "</div>"; }).join("");
fg.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) abrir('<img src="' + $("img", b).getAttribute("src") + '" alt="' + $("img", b).alt + '">'); });

fg.addEventListener("scroll", function () { var b = $$("button", fg), i = Math.round(fg.scrollLeft / (fg.scrollWidth - fg.clientWidth || 1) * (b.length - 1)); $(".fotos-n").textContent = "0" + (i + 1) + " / 0" + b.length; }, { passive: true });

/* ---------- títulos ---------- */
var ro = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("on"); ro.unobserve(e.target); } }); }, { threshold: .2 });
$$("[data-revela]").forEach(function (h) { h.innerHTML = h.innerHTML.split(/<br\s*\/?>/).map(function (l, i) { return '<span class="ln"><span style="--i:' + i + '">' + l + "</span></span>"; }).join(" "); ro.observe(h); });

/* ---------- carregamento: progresso real, mínimo de 2,2 s e máximo de 8 s ---------- */
(function () {
  var ab = $(".abre"), sv = $("svg", ab), ps = $$("path", ab), t0 = performance.now(), feito = 0, saiu = false;
  var espera = $$(".hero img").map(function (i) { return i.decode ? i.decode() : 0; });
  espera.push(document.fonts ? document.fonts.ready : 0, new Promise(function (ok) { if (document.readyState === "complete") ok(); else addEventListener("load", ok); }));
  espera.forEach(function (p) { Promise.resolve(p).catch(function () {}).then(function () { feito++; }); });
  function fim() { ab.remove(); }
  function sai() {
    saiu = true; ab.style.animation = "none";
    if (parado || scrollY > 20) { ab.classList.add("some"); setTimeout(fim, 450); return; }
    var d = sv.getBoundingClientRect(), p = $(".painel-marca img").getBoundingClientRect(), e = p.width / (d.width * 1400 / 1408), f = d.width * 4 / 1408 * e;
    ab.classList.add("sai");
    sv.style.transform = "translate(" + (p.left - f - d.left) + "px," + (p.top - f - d.top) + "px) scale(" + e + ")"; setTimeout(function () { ab.classList.add("some"); }, 1120); setTimeout(fim, 1560);
  }
  function passo() {
    var t = (performance.now() - t0) / 1000, k = t > 8 ? 1 : Math.min(feito / espera.length, parado ? 1 : (t - .7) / 1.1);
    ps.forEach(function (p, i) { if (k >= (i + 1) / ps.length) p.classList.add("cheia-l"); });
    if (k >= 1 && !saiu && (parado || t > 2.2)) sai(); else requestAnimationFrame(passo);
  }
  passo();
})();

/* ---------- laço ---------- */
var topo = $(".topo"), hero = $(".hero"), painel = $(".painel"), foto = $(".hero-foto img"), marca = $(".hero h1"), fx = $(".faixa"), f1 = $(".faixa-1"), f2 = $(".faixa-2"), f3 = $(".faixa-3"), px = $$("[data-px]").map(function (e) { return { e: e, k: +e.dataset.px, v: 0 }; }), rf = $(".rel-foto"), escuro = $(".escuro"), aurora = $(".escuro video"), pretos = [hero, $(".release"), $(".fotos")], l1 = $(".v-l1"), l2 = $(".v-l2"), cols = $$(".fotos-g>div"), barras = $$(".barras i"), yt = scrollY;
var vis = function (r) { return r.bottom > 0 && r.top < innerHeight; };
var preto = true, auroraOn = false, saida = 0; aurora.muted = true;
function quadro(ms) {
  var y = scrollY, H = innerHeight, W = innerWidth, curso = Math.max(hero.offsetHeight - H, H * .7), r, q; forca = mix(forca, audio.paused ? .6 : 1, .05);
  if (y < hero.offsetHeight) { q = lim(y / (curso * .8), 0, 1); q = q * q * (3 - 2 * q); painel.style.setProperty("--p", q.toFixed(4)); painel.style.visibility = q === 1 ? "hidden" : ""; foto.style.transform = cel.matches ? "" : "translateX(" + ((q - 1) * 22.5).toFixed(3) + "%)"; marca.style.opacity = lim((q - .55) / .45, 0, 1).toFixed(3); }
  q = pretos.some(function (s) { r = s.getBoundingClientRect(); return r.top <= H * .5 && r.bottom > H * .5; });
  if (q !== preto) { preto = q; escuro.classList.toggle("on", q); }
  q = !parado && (y > H * .2) && (preto || ms - saida < 900); if (preto) saida = ms; if (q !== auroraOn) { auroraOn = q; if (q) aurora.play().catch(function () {}); else aurora.pause(); }
  topo.classList.toggle("off", y < curso * .8);
  if (y < curso * .8 || y > yt + 3) topo.classList.remove("on"); else if (y < yt - 3) topo.classList.add("on"); yt = y;
  if (!cel.matches && vis(r = vids.getBoundingClientRect())) mostra(lim(Math.floor(-r.top / (r.height - H) * VIDEOS.length), 0, VIDEOS.length - 1));
  if (!parado) {
    if (vis(r = fx.getBoundingClientRect())) { q = lim((H - r.top) / (H + r.height), 0, 1) - .5; f1.style.transform = "translateX(" + (q * W * .12).toFixed(1) + "px)"; f2.style.transform = "translateX(" + (Math.max(0, -.06 - q) * -W * .9).toFixed(1) + "px)"; f3.style.transform = "translateX(" + (Math.max(0, -.06 - q) * W * .9).toFixed(1) + "px)"; }
    if (vis(r = rf.getBoundingClientRect())) rf.firstElementChild.style.transform = "translateY(" + (lim((r.top + r.height / 2) / H - .5, -1, 1) * -6).toFixed(2) + "%)";
    px.forEach(function (o) { /* parallax com leve inércia; o deslocamento atual é descontado da medida */
      r = o.e.getBoundingClientRect(); if (r.bottom < -300 || r.top > H + 300) return;
      q = lim((r.top - o.v + r.height / 2 - H / 2) / H, -1, 1) * o.k * (cel.matches ? .4 : 1); o.v = Math.abs(q - o.v) < .1 ? q : mix(o.v, q, .14); o.e.style.translate = "0 " + o.v.toFixed(1) + "px";
    });
    if (vis(r = vids.getBoundingClientRect())) { q = cel.matches ? 0 : lim(-r.top / (r.height - H), -.2, 1.1); l1.style.transform = "translateX(" + (q * -W * .09).toFixed(1) + "px)"; l2.style.transform = "translateX(" + (q * W * .08).toFixed(1) + "px)"; }
    if (vis(r = fg.getBoundingClientRect())) { q = lim((r.top + r.height / 2 - H / 2) / H, -1, 1); cols.forEach(function (c, n) { c.style.transform = cel.matches ? "" : "translateY(" + (q * [0, 70, -40][n]).toFixed(1) + "px)"; }); }
  }
  barras.forEach(function (e, n) { e.style.setProperty("--b", audio.paused ? .2 : (.2 + .8 * banda(n % 3, n * .04)).toFixed(2)); });
  requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
})();
