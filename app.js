// Millena Brito · Harpa & Canto. JS puro, sem build.
const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
const celular = matchMedia("(max-width: 760px)").matches;
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (k) => 1 - Math.pow(1 - k, 3);
// O filme anda com a rolagem mesmo com "reduzir movimento": quem comanda é a pessoa, nada se mexe sozinho
// (o site anterior da Millena já fazia assim). Poeira, abertura e títulos continuam parados nesse modo.
const filmeParado = false;

/* WhatsApp: todo botão de contato abre a conversa com a mensagem pronta */
const WHATS = "5561981907523";
const MSG = {
  aula: "Olá, Millena! Visitei o site e gostaria de agendar minha aula experimental.",
  evento: "Olá, Millena! Visitei o site e gostaria de consultar disponibilidade e orçamento para um evento.",
};
const wa = (txt) => `https://wa.me/${WHATS}?text=${encodeURIComponent(txt)}`;
$$("[data-whats]").forEach((a) => (a.href = wa(MSG[a.dataset.whats])));

/* Títulos que sobem palavra por palavra e assinatura que se escreve sozinha */
if (!reduzido) {
  document.documentElement.classList.add("js-anima");
  $$(".titulo").forEach((h) => {
    const txt = h.textContent.trim();
    h.setAttribute("aria-label", txt);
    h.innerHTML = txt.split(/\s+/).map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(" ");
  });
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -12% 0px" });
  $$(".titulo, .assinatura").forEach((el) => io.observe(el));
}

/* Quadros do vídeo real desenhados num canvas (cobrindo a moldura, como object-fit: cover) */
class Quadros {
  constructor(canvas, molde, total) {
    this.c = canvas; this.ctx = canvas.getContext("2d"); this.molde = molde; this.total = total; this.img = []; this.atual = -1; this.baixando = false;
    new ResizeObserver(() => { this.ajustar(); if (this.atual >= 0) this.desenhar(this.atual, true); }).observe(canvas);
  }
  carregar(i) {
    if (!this.img[i]) {
      const im = new Image(); im.decoding = "async";
      im.src = this.molde.replace("{n}", String(i + 1).padStart(4, "0"));
      im.onload = () => { if (i === this.alvo) this.desenhar(i, true); };
      this.img[i] = im;
    }
    return this.img[i];
  }
  pronto(i) { const im = this.img[i]; return !!(im?.complete && im.naturalWidth); }
  limpar() { if (this.atual >= 0) { this.ctx.clearRect(0, 0, this.c.width, this.c.height); this.atual = -1; } }
  ajustar() { // clientWidth ignora o scale() do pai: o canvas tem sempre a resolução do tamanho final
    const d = Math.min(devicePixelRatio || 1, 1.5);
    this.c.width = Math.round(this.c.clientWidth * d); this.c.height = Math.round(this.c.clientHeight * d);
  }
  desenhar(i, forcar = false) {
    this.alvo = i; if (i === this.atual && !forcar) return true;
    let im = this.carregar(i);
    if (!this.pronto(i)) { im = null; for (let k = 1; k < 16; k++) if (this.pronto(i - k)) { im = this.img[i - k]; break; } if (!im) return false; }
    const W = this.c.width, H = this.c.height; if (!W || !H) return false;
    const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    this.ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); this.atual = i;
    return true;
  }
  baixar(lista) { // em ordem, 4 de cada vez
    if (this.baixando) return; this.baixando = true;
    const fila = lista || [...Array(this.total).keys()];
    let k = 0;
    const proximo = () => {
      if (k >= fila.length) return;
      const i = fila[k++], im = this.carregar(i);
      if (this.pronto(i)) return proximo();
      im.addEventListener("load", proximo, { once: true }); im.addEventListener("error", proximo, { once: true });
    };
    for (let j = 0; j < 4; j++) proximo();
  }
}

/* 1. Palco: o vídeo real anda com a rolagem dentro do arco, em 4 capítulos */
const palco = $(".palco");
const TOTAL = 134, INICIO = 0.05, FIM = 0.96;
const CORTES = [26, 64, 96];          // quadro em que começa cada capítulo (rastro de luz, anel, olhar)
const CHAVES = [0, 40, 76, 120];      // se o filme ficar parado: um quadro por capítulo
const qp = new Quadros($(".arco-tela"), `assets/frames/palco/${celular ? "cel" : "pc"}/f_{n}.webp?v=4`, TOTAL);
const gigas = $$(".giga-cap"), caps = $$(".cap"), trilho = $$(".trilho li");
let cap = -1;
const comecar = () => qp.baixar(filmeParado ? CHAVES : null);
addEventListener("scroll", comecar, { passive: true, once: true });
addEventListener("pointerdown", comecar, { once: true });
palco.atualizar = () => {
  const r = palco.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = limitar(-r.top / (r.height - innerHeight));
  let c = 0, f = -1;
  if (p >= INICIO) {
    if (filmeParado) { c = p < 0.35 ? 1 : p < 0.66 ? 2 : 3; f = CHAVES[c]; }
    else { f = Math.round(limitar((p - INICIO) / (FIM - INICIO)) * (TOTAL - 1)); c = f < CORTES[0] ? 0 : f < CORTES[1] ? 1 : f < CORTES[2] ? 2 : 3; }
  }
  const desenhou = f >= 0 && qp.desenhar(f);
  if (!desenhou) qp.limpar(); // de volta ao topo: o pôster (1º quadro) aparece sem o quadro antigo por cima
  palco.classList.toggle("passou", desenhou);
  if (c !== cap) {
    cap = c; palco.dataset.cap = c;
    gigas.forEach((w) => w.classList.toggle("ativa", +w.dataset.c === c));
    caps.forEach((w) => { const on = +w.dataset.c === c; w.classList.toggle("ativo", on); w.inert = !on; });
    trilho.forEach((w, k) => w.classList.toggle("cheio", k <= c));
  }
};

/* 2. Poeira de luz dourada (a mesma do rastro no vídeo): flutua sozinha, só com transform; para fora da tela */
const poeira = $$(".poeira i").map((el, i) => {
  const d = parseFloat(el.style.getPropertyValue("--d"));
  return { el, d, fase: i * 1.73, vel: 0.55 + (i % 5) * 0.12, amp: 10 + d * 22 };
});
let mx = 0, my = 0, laco = 0, palcoNaTela = true;
const rodando = () => !reduzido && palcoNaTela && !document.hidden;
function flutuar(t) {
  laco = 0;
  const s = t / 1000;
  for (const g of poeira) {
    const dx = Math.sin(s * g.vel + g.fase) * g.amp + mx * g.d * 22;
    const dy = Math.cos(s * g.vel * 0.8 + g.fase) * g.amp * 1.4 + my * g.d * 14 - Math.sin(s * 0.21 + g.fase) * 26 * g.d;
    const k = 0.75 + 0.35 * Math.sin(s * g.vel * 2.3 + g.fase * 2);
    g.el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${k.toFixed(2)})`;
  }
  if (rodando()) laco = requestAnimationFrame(flutuar);
}
const ligarPoeira = () => { if (!laco && rodando()) laco = requestAnimationFrame(flutuar); };
new IntersectionObserver((e) => { palcoNaTela = e[0].isIntersecting; ligarPoeira(); }).observe(palco);
document.addEventListener("visibilitychange", ligarPoeira);
if (mouse && !reduzido) palco.addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

/* 3. Final: o filme do terraço cresce e anda com a rolagem; o texto entra quando ele enche a tela */
const fin = $(".final"), filme = $(".final-filme");
const TOTAL_F = 90;
const qf = new Quadros($(".final-tela"), `assets/frames/terraco/${celular ? "cel" : "pc"}/f_{n}.webp?v=2`, TOTAL_F);
new IntersectionObserver((e, io) => { if (e[0].isIntersecting) { io.disconnect(); qf.baixar(filmeParado ? [60] : null); } }, { rootMargin: "120% 0px" }).observe(fin);
fin.atualizar = () => {
  const r = fin.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = limitar(-r.top / (r.height - innerHeight));
  const de = celular ? 0.82 : 0.64; // no celular o texto e os botões já estão no cartão: ele cresce menos, para os botões terem tamanho de toque
  const esc = reduzido ? 1 : de + (1 - de) * suave(limitar(p / 0.45));
  const veu = reduzido ? 1 : limitar((p - 0.4) / 0.2);
  filme.style.setProperty("--esc", esc.toFixed(3));
  fin.style.setProperty("--veu", veu.toFixed(3)); // no .final: o filme e a palavra "Perto" usam
  filme.style.setProperty("--vis", veu > 0.02 ? "visible" : "hidden");
  const f = filmeParado ? 60 : Math.round(limitar(p / 0.92) * (TOTAL_F - 1));
  fin.classList.toggle("passou", qf.desenhar(f));
};

/* Rolagem: palco, faixa e final num único rAF */
const faixa = $(".faixa-texto");
let pedido = 0;
function rolar() {
  pedido = 0;
  if (!reduzido) {
    const r = faixa.parentElement.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) faixa.style.transform = `translate3d(${(-(innerHeight - r.top) / (innerHeight + r.height) * 30).toFixed(2)}%, 0, 0)`;
  }
  palco.atualizar(); fin.atualizar();
}
const agendar = () => { if (!pedido) pedido = requestAnimationFrame(rolar); };
addEventListener("scroll", agendar, { passive: true });
addEventListener("resize", agendar);
rolar();

/* 4. Harpa tocável: 22 cordas (Dó 2 a Dó 5 na nomenclatura brasileira, em que o Dó central é o Dó 3), com som de harpa gravada */
const harpa = $(".harpa"), telaH = $(".harpa-cordas"), ctxH = telaH.getContext("2d");
const btnSom = $(".btn-som"), notaGiga = $(".nota-giga"), aviso = $("#nota-tocada");
const NOMES = ["Dó", "Ré", "Mi", "Fá", "Sol", "Lá", "Si"], GRAUS = [0, 2, 4, 5, 7, 9, 11], N = 22;
const COR = { do: "#B4232F", fa: "#1C1613", outra: "#B8914A" };
// topo das cordas segue a curva do pescoço da harpa (amostrada do próprio SVG); a base segue o tampo
const pescoco = $(".harpa-pescoco"), comp = pescoco.getTotalLength();
const curva = Array.from({ length: 121 }, (_, k) => pescoco.getPointAtLength((comp * k) / 120));
const topoY = (x) => { for (let k = 1; k < curva.length; k++) if (curva[k].x >= x) { const a = curva[k - 1], b = curva[k]; return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1); } return curva[curva.length - 1].y; };
const baseY = (x) => 3.6 + ((22.6 - x) * 23.4) / 14.4;
const cordas = Array.from({ length: N }, (_, i) => {
  const grau = i % 7, oitava = Math.floor(i / 7), x = 9 + (i * (21.3 - 9)) / (N - 1);
  return { x, y0: topoY(x) + 0.45, y1: baseY(x) - 0.35, nome: NOMES[grau], cheio: `${NOMES[grau]} ${2 + oitava}`,
    cor: grau === 0 ? COR.do : grau === 3 ? COR.fa : COR.outra, larg: 0.3 - i * 0.0085, amp: 0, t0: 0 };
});
let escala = 1, dpr = 1, sel = 0, focoTeclado = false, animH = 0;
function medirHarpa() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  telaH.width = Math.round(telaH.clientWidth * dpr); telaH.height = Math.round(telaH.clientHeight * dpr);
  escala = (telaH.clientWidth / 26) * dpr; desenharHarpa(performance.now());
}
function desenharHarpa(t) {
  animH = 0;
  ctxH.clearRect(0, 0, telaH.width, telaH.height);
  let viva = false;
  cordas.forEach((c, i) => {
    const dt = (t - c.t0) / 1000, dec = c.amp * Math.exp(-dt * 3.2);
    const desvio = dec * Math.sin(dt * (70 + i * 3)) * 0.55; // resposta direta ao toque: vibra também no modo reduzido
    if (dec > 0.01) viva = true;
    const meio = (c.y0 + c.y1) / 2;
    ctxH.beginPath();
    ctxH.moveTo(c.x * escala, c.y0 * escala);
    ctxH.quadraticCurveTo((c.x + desvio) * escala, meio * escala, c.x * escala, c.y1 * escala);
    ctxH.strokeStyle = c.cor; ctxH.globalAlpha = 0.85 + Math.min(0.15, dec);
    ctxH.lineWidth = Math.max(1, (c.larg + dec * 0.1) * escala * 0.42);
    ctxH.stroke();
    ctxH.globalAlpha = 1; ctxH.fillStyle = COR.outra; // disco do mecanismo dos pedais, no pescoço, onde a corda passa
    ctxH.beginPath(); ctxH.arc(c.x * escala, (c.y0 + 0.12) * escala, 0.13 * escala, 0, Math.PI * 2); ctxH.fill();
    if (focoTeclado && i === sel) { // corda escolhida pelo teclado
      ctxH.globalAlpha = 1; ctxH.lineWidth = 1.5 * dpr; ctxH.strokeStyle = COR.do;
      ctxH.beginPath(); ctxH.arc(c.x * escala, (c.y1 + 0.9) * escala, 0.32 * escala, 0, Math.PI * 2); ctxH.stroke();
    }
  });
  ctxH.globalAlpha = 1;
  if (viva) animH = requestAnimationFrame(desenharHarpa);
}
const pedirHarpa = () => { if (!animH) animH = requestAnimationFrame(desenharHarpa); };
new ResizeObserver(medirHarpa).observe(telaH);

let ac = null, mestre = null, somLigado = false, carregado = null;
const vozes = [];
// Som de harpa de concerto GRAVADO (VSCO-2 Community Edition, CC0), uma amostra a cada terça; as notas do meio
// saem da amostra mais próxima com no máximo 2 semitons de ajuste. Os arquivos só baixam perto da seção.
const AMOSTRAS = [["C3", 48], ["E3", 52], ["G3", 55], ["B3", 59], ["D4", 62], ["F4", 65], ["A4", 69], ["C5", 72], ["E5", 76], ["G5", 79], ["B5", 83], ["D6", 86]];
let arquivos = null;
const baixarAmostras = () => (arquivos ??= Promise.all(AMOSTRAS.map(([n]) => fetch(`assets/som/${n}.mp3?v=1`).then((r) => r.arrayBuffer()))));
new IntersectionObserver((es, ob) => { if (es.some((e) => e.isIntersecting)) { baixarAmostras(); ob.disconnect(); } }, { rootMargin: "600px" }).observe(harpa);
function ligarSom(on) {
  if (on && !ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); mestre = ac.createGain(); mestre.gain.value = 0.8; mestre.connect(ac.destination);
    carregado = baixarAmostras().then((bs) => Promise.all(bs.map((b) => new Promise((ok, falha) => ac.decodeAudioData(b.slice(0), ok, falha)))));
  }
  somLigado = on; if (on) ac.resume();
  btnSom.setAttribute("aria-pressed", on); $("span", btnSom).textContent = on ? "Som ligado" : "Ligar o som";
  harpa.classList.toggle("com-som", on);
}
const midi = (i) => 48 + Math.floor(i / 7) * 12 + GRAUS[i % 7];
function tocar(i, forca = 0.7, falar = false) {
  const c = cordas[i]; c.amp = Math.max(c.amp * Math.exp(-((performance.now() - c.t0) / 1000) * 3.2), 0.4 + forca * 0.6); c.t0 = performance.now();
  pedirHarpa();
  notaGiga.textContent = c.nome; notaGiga.classList.remove("soou"); void notaGiga.offsetWidth; notaGiga.classList.add("soou");
  if (falar) aviso.textContent = c.cheio;
  if (!somLigado || !ac) return;
  carregado.then((bufs) => {
    const m = midi(i); let k = 0;
    AMOSTRAS.forEach(([, am], j) => { if (Math.abs(am - m) < Math.abs(AMOSTRAS[k][1] - m)) k = j; });
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = bufs[k]; src.playbackRate.value = 2 ** ((m - AMOSTRAS[k][1]) / 12);
    g.gain.value = 0.35 + forca * 0.55;
    let saida = g;
    if (ac.createStereoPanner) { const pan = ac.createStereoPanner(); pan.pan.value = (i / (N - 1)) * 1.2 - 0.6; g.connect(pan); saida = pan; }
    src.connect(g); saida.connect(mestre); src.start();
    vozes.push(src); src.onended = () => vozes.splice(vozes.indexOf(src), 1);
    if (vozes.length > 18) vozes.shift().stop();
  }).catch(() => {});
}
const coord = (e) => { const r = telaH.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 26, y: ((e.clientY - r.top) / r.height) * 30 }; };
let ultimo = null;
harpa.addEventListener("pointermove", (e) => {
  const p = coord(e);
  if (ultimo) {
    const a = Math.min(ultimo.x, p.x), b = Math.max(ultimo.x, p.x), forca = limitar(Math.abs(p.x - ultimo.x) / 1.2, 0.25, 1);
    cordas.forEach((c, i) => { if (c.x > a && c.x <= b && p.y > c.y0 - 0.4 && p.y < c.y1 + 0.4) tocar(i, forca); });
  }
  ultimo = p;
});
harpa.addEventListener("pointerleave", () => (ultimo = null));
harpa.addEventListener("pointerdown", (e) => {
  if (!somLigado) ligarSom(true); // o toque é o gesto que o navegador exige para liberar o áudio
  const p = coord(e); ultimo = p;
  let perto = -1, dist = 0.5;
  cordas.forEach((c, i) => { const d = Math.abs(c.x - p.x); if (d < dist && p.y > c.y0 - 0.4 && p.y < c.y1 + 0.4) { dist = d; perto = i; } });
  if (perto >= 0) tocar(perto, 0.8);
});
harpa.addEventListener("keydown", (e) => {
  const passo = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (passo) { e.preventDefault(); sel = (sel + passo + N) % N; focoTeclado = true; pedirHarpa(); aviso.textContent = cordas[sel].cheio; return; }
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!somLigado) ligarSom(true); focoTeclado = true; tocar(sel, 0.8, true); }
});
harpa.addEventListener("focus", () => { focoTeclado = harpa.matches(":focus-visible"); pedirHarpa(); });
harpa.addEventListener("blur", () => { focoTeclado = false; pedirHarpa(); });
btnSom.addEventListener("click", () => {
  ligarSom(!somLigado);
  if (somLigado && !reduzido) [0, 2, 4, 7, 9, 11, 14].forEach((k, j) => setTimeout(() => tocar(k, 0.5), j * 70)); // um arpejo para mostrar que ligou
});

/* Os dois desenhos de harpa (sinfônica e celta): cordas com Dó vermelho e Fá preto, alavancas na celta */
$$(".harpa-ficha").forEach((fig) => {
  const svg = $("svg", fig), celta = fig.classList.contains("harpa-ficha--celta");
  const [x0, x1, n] = celta ? [46, 88, 11] : [34, 100, 16];
  const topo = celta ? (x) => 52 + 5 * Math.sin(((x - 30) / 64) * Math.PI * 2) + 2 : (x) => 16 + 7 * Math.sin(((x - 22) / 84) * Math.PI * 2) + 3;
  const base = celta ? (x) => 53 + ((94 - x) * 81) / 52 : (x) => 17 + ((106 - x) * 117) / 70;
  let html = "", alav = "";
  for (let i = 0; i < n; i++) {
    const x = x0 + (i * (x1 - x0)) / (n - 1), cls = i % 7 === 0 ? "do" : i % 7 === 3 ? "fa" : "";
    html += `<path class="${cls}" d="M${x.toFixed(1)} ${topo(x).toFixed(1)}V${(base(x) - 1).toFixed(1)}"/>`;
    if (celta) alav += `<circle cx="${x.toFixed(1)}" cy="${(topo(x) + 3).toFixed(1)}" r="1.4"/>`;
  }
  $(".ficha-cordas", svg).innerHTML = html;
  if (celta) $(".ficha-alavancas", svg).innerHTML = alav;
});

/* 5. Ingressos que inclinam com o mouse */
if (mouse && !reduzido) $$(".ingresso").forEach((el) => {
  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--rx", `${(-((e.clientY - r.top) / r.height - 0.5) * 8).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(((e.clientX - r.left) / r.width - 0.5) * 10).toFixed(2)}deg`);
  });
  el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
});

/* 6. Montador do pedido: as escolhas preenchem o programa e viram a mensagem do WhatsApp (ou um e-mail) */
const form = $(".montador"), linhas = $(".programa-linhas"), erro = $(".programa-erro"), ok = $(".programa-ok");
let antes = {};
function dados() { return Object.fromEntries(new FormData(form)); }
function itens(o) {
  const l = [["Pedido", o.tipo === "aula" ? "Aula experimental" : "Harpa para evento"]];
  if (o.tipo === "aula") l.push(["Modalidade", o.modalidade], ["Formato", o.formato]);
  else l.push(["Evento", o.evento], ["Formação", o.formacao], ["Data e local", o.quando?.trim()]);
  l.push(["Nome", o.nome?.trim()]);
  return l;
}
function desenharPrograma() {
  const o = dados();
  $$(".ramo", form).forEach((r) => (r.hidden = r.dataset.ramo !== o.tipo));
  const novos = {};
  linhas.replaceChildren(...itens(o).map(([k, v]) => {
    const div = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = k; dd.textContent = v || "a escolher"; dd.classList.toggle("vazio", !v);
    if (v && antes[k] !== v) div.className = "novo";
    novos[k] = v; div.append(dt, dd); return div;
  }));
  antes = novos;
}
function mensagem(o) {
  const l = [MSG[o.tipo], ""];
  if (o.tipo === "aula") l.push(`• Modalidade: ${o.modalidade || "ainda não sei"}`, `• Formato: ${o.formato || "a combinar"}`);
  else l.push(`• Evento: ${o.evento || "a definir"}`, `• Formação: ${o.formacao || "a combinar"}`, `• Data e local: ${o.quando?.trim() || "a definir"}`);
  l.push(`• Nome: ${o.nome.trim()}`);
  if (o.mensagem?.trim()) l.push(`• Mais: ${o.mensagem.trim()}`);
  return l.join("\n");
}
function mostrarErro(txt, campo) {
  erro.textContent = txt; erro.hidden = false;
  if (campo) { campo.setAttribute("aria-invalid", "true"); campo.focus(); campo.addEventListener("input", () => campo.removeAttribute("aria-invalid"), { once: true }); }
}
form.addEventListener("input", desenharPrograma);
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const o = dados(), modo = e.submitter?.value || "whats";
  erro.hidden = ok.hidden = true;
  if (!o.nome.trim()) return mostrarErro("Escreva seu nome para a Millena saber com quem está falando.", form.elements.nome);
  if (modo === "whats") return void window.open(wa(mensagem(o)), "_blank", "noopener");
  if (!o.contato.trim()) return mostrarErro("Para a resposta por e-mail, deixe seu WhatsApp ou e-mail.", form.elements.contato);
  const btn = e.submitter, rotulo = $("span", btn), txt = rotulo.textContent;
  btn.disabled = true; rotulo.textContent = "Enviando…";
  try {
    const r = await fetch("https://formsubmit.co/ajax/millenaharpa@gmail.com", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ _subject: "Novo pedido pelo site", _template: "table", _captcha: "false", Nome: o.nome.trim(), Contato: o.contato.trim(), Pedido: mensagem(o) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || String(j.success) === "false") throw new Error("falhou");
    ok.textContent = "Pedido enviado. A Millena responde pelo WhatsApp ou por e-mail."; ok.hidden = false;
  } catch {
    mostrarErro("Não deu para enviar agora. Tente pelo WhatsApp, que chega na hora.");
  } finally { btn.disabled = false; rotulo.textContent = txt; }
});
// botões das seções ("Agendar aula de canto", "Pedir orçamento" do casamento…) chegam com o montador já escolhido
$$("[data-ir]").forEach((a) => a.addEventListener("click", () => {
  const [tipo, valor] = a.dataset.ir.split(":");
  form.elements.tipo.value = tipo;
  if (valor) { const r = $$(`input[type=radio][value="${valor}"]`, form)[0]; if (r) r.checked = true; }
  desenharPrograma();
}));
desenharPrograma();

/* 7. Aviso de cookies: aparece depois da abertura e some de vez com a resposta (só a escolha fica guardada) */
const avisoCookies = $(".cookies");
let escolhaCookies = null;
try { escolhaCookies = localStorage.getItem("millena-cookies"); } catch {}
if (!escolhaCookies) {
  const mostrar = () => { avisoCookies.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => avisoCookies.classList.add("mostra"))); };
  const esperar = () => (document.getElementById("carregando") ? setTimeout(esperar, 300) : setTimeout(mostrar, 700));
  esperar();
}
$$("[data-cookies]").forEach((b) => b.addEventListener("click", () => {
  try { localStorage.setItem("millena-cookies", b.dataset.cookies); } catch {}
  avisoCookies.classList.remove("mostra");
  setTimeout(() => (avisoCookies.hidden = true), reduzido ? 0 : 600);
}));
