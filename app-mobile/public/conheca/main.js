// SynCK · coreografia da página (GSAP + ScrollTrigger + SplitText) e demonstrações interativas.
// Rolagem sempre nativa do navegador: nada aqui prende ou suaviza a roda; a suavidade vem do scrub.
const { gsap, ScrollTrigger, SplitText, CustomEase } = window;
gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
CustomEase.create('liquido', 'M0,0 C0.62,0.02 0.18,1 1,1');
CustomEase.create('mare', 'M0,0 C0.45,0 0.1,1 1,1');

const html = document.documentElement;
const reduzido = html.classList.contains('movimento-reduzido');
const movel = window.matchMedia('(max-width: 820px)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- Rolagem nativa ---------- */
ScrollTrigger.config({ ignoreMobileResize: true });
const ponteiroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  const alvo = id.length > 1 && document.querySelector(id);
  if (!alvo) return;
  e.preventDefault();
  fecharMenu();
  const y = alvo.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: y, behavior: reduzido ? 'auto' : 'smooth' });
  if (id === '#conteudo') $('#conteudo').focus({ preventScroll: true });
}));

/* ---------- Conteúdo gerado: semana de papel e mês do computador ---------- */
const DIAS = [
  ['seg', 14, [{ h: '09:00', t: 'Planejar a semana', c: '#6FE3C6' }]],
  ['ter', 15, [{ h: '09:30', t: 'Levar a vó ao médico', c: '#FF6F4E' }]],
  ['qua', 16, [{ h: '17:00', t: 'Treino do Theo', c: '#A9B8FF' }]],
  ['qui', 17, [{ h: '19:00', t: 'Reunião da escola', c: '#6FE3C6' }], true],
  ['sex', 18, [{ h: 'tarefa', t: 'Pagar a luz', c: '#6FE3C6', tarefa: true }]],
  ['sáb', 19, [{ h: '10:00', t: 'Mercado do mês', c: '#FF6F4E' }, { h: 'tarefa', t: 'Presente da Lia', c: '#FF6F4E', tarefa: true }]],
  ['dom', 20, [{ h: 'dia todo', t: 'Aniversário da Lia', c: '#CDB998' }]],
];
const papel = $('#papel');
const paginas = [];
{
  let pai = papel;
  DIAS.forEach(([nome, num, evs, hoje]) => {
    const pg = document.createElement('div');
    pg.className = 'pagina' + (hoje ? ' hoje' : '');
    const face = document.createElement('div');
    face.className = 'pagina-face';
    face.innerHTML = `<span class="dia-nome">${nome}</span><span class="dia-num">${num}</span>` +
      evs.map((e) => `<div class="evento-papel${e.tarefa ? ' tarefa' : ''}" style="--c:${e.c}"><b>${e.h}</b>${e.t}</div>`).join('');
    pg.appendChild(face);
    pai.appendChild(pg);
    paginas.push({ pg, face });
    pai = pg;
  });
}
let papelTam = 0, papelVertical = false;
function medirPapel() {
  papelVertical = window.matchMedia('(max-width: 820px)').matches;
  papelTam = papelVertical ? papel.offsetHeight : papel.offsetWidth;
}
const papelSombra = document.querySelector('.papel-sombra');
function dobrar(theta) {
  const vertical = papelVertical;
  const eixo = vertical ? 'rotateX' : 'rotateY';
  const r = theta * Math.PI / 180;
  paginas.forEach(({ pg, face }, i) => {
    let rel = i === 0 ? theta : (i % 2 ? -2 * theta : 2 * theta);
    if (vertical) rel = -rel;
    pg.style.transform = `${eixo}(${rel.toFixed(2)}deg)`;
    face.style.setProperty('--sombra', ((i % 2 ? 0.95 : 0.2) * Math.sin(r)).toFixed(3));
  });
  const tam = papelTam;
  const off = vertical ? 0 : tam / 2 - 3.5 * tam * Math.cos(r);
  papel.style.setProperty('--off', off.toFixed(1) + 'px');
  const ev = Math.max(0, Math.min(1, (28 - theta) / 22));
  papel.style.setProperty('--ev', ev.toFixed(3));
  papelSombra.style.setProperty('--sx', (0.25 + 0.75 * Math.cos(r)).toFixed(3));
}
medirPapel();
dobrar(reduzido ? 0 : 80);
window.addEventListener('resize', medirPapel);

{
  const grade = $('.mes-grade');
  const marcas = { 3: '#6FE3C6', 8: '#FF6F4E', 15: '#FF6F4E', 16: '#A9B8FF', 19: '#FF6F4E', 20: '#CDB998', 24: '#6FE3C6', 27: '#A9B8FF' };
  let h = '';
  for (let i = 0; i < 35; i++) {
    const d = i - 1;
    const txt = d >= 1 && d <= 31 ? d : '';
    const cls = [d === 17 ? 'hoje' : '', marcas[d] ? 'marca-dia' : ''].join(' ').trim();
    h += `<span class="${cls}" style="${marcas[d] ? '--c:' + marcas[d] : ''}">${txt}</span>`;
  }
  grade.innerHTML = h;
}

/* ---------- Botões de entrada ---------- */
// Entrar, Criar conta e Experimentar são links comuns para as telas do app.
// Quem já tem sessão aberta neste navegador (o app guarda a sessão com a chave
// sb-...-auth-token) vê "Abrir o app" no lugar de "Entrar" e vai direto para o app.
{
  let logado = false;
  try { logado = Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch (e) { logado = false; }
  if (logado) $$('[data-rota="entrar"]').forEach((a) => { a.href = '../'; a.querySelector('span').textContent = 'Abrir o app'; });
}

/* ---------- Menu no celular ---------- */
const menuBotao = $('.menu-botao'), menuMovel = $('#menu-movel');
function fecharMenu() { if (!menuMovel.hidden) { menuMovel.hidden = true; menuBotao.setAttribute('aria-expanded', 'false'); } }
menuBotao.addEventListener('click', () => {
  const abrir = menuMovel.hidden;
  menuMovel.hidden = !abrir;
  menuBotao.setAttribute('aria-expanded', String(abrir));
  if (abrir) gsap.from(menuMovel.children, { y: 18, opacity: 0, stagger: 0.04, duration: 0.6, ease: 'expo.out' });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMenu(); });

/* ---------- Cursor e botões magnéticos ---------- */
const temCursor = !reduzido && ponteiroFino;
const cursor = $('.cursor');
if (temCursor) {
  html.classList.add('tem-cursor');
  const anel = $('.cursor-anel'), ponto = $('.cursor-ponto');
  const ax = gsap.quickTo(anel, 'x', { duration: 0.55, ease: 'power3.out' }), ay = gsap.quickTo(anel, 'y', { duration: 0.55, ease: 'power3.out' });
  const px = gsap.quickTo(ponto, 'x', { duration: 0.12 }), py = gsap.quickTo(ponto, 'y', { duration: 0.12 });
  window.addEventListener('pointermove', (e) => { ax(e.clientX); ay(e.clientY); px(e.clientX); py(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', (e) => { cursor.classList.toggle('grande', !!e.target.closest('a, button, [data-inclina], .interruptor')); }, { passive: true });
}
if (ponteiroFino) $$('.btn').forEach((b) => {
  b.addEventListener('pointerenter', (e) => {
    b.style.setProperty('--x', `${e.offsetX}px`);
    b.style.setProperty('--y', `${e.offsetY}px`);
  }, { passive: true });
});
if (temCursor) {
  $$('[data-magnetico]').forEach((el) => {
    const filho = el.querySelector('span, i');
    const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' }), my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
    const fx = filho && gsap.quickTo(filho, 'x', { duration: 0.6, ease: 'power3.out' }), fy = filho && gsap.quickTo(filho, 'y', { duration: 0.6, ease: 'power3.out' });
    let r = null; // retângulo medido uma vez por entrada, não a cada movimento
    el.addEventListener('pointerenter', () => { gsap.killTweensOf([el, filho]); r = el.getBoundingClientRect(); }, { passive: true });
    el.addEventListener('pointermove', (e) => {
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      mx(dx * 0.28); my(dy * 0.38);
      if (filho) { fx(dx * 0.12); fy(dy * 0.14); }
    }, { passive: true });
    el.addEventListener('pointerleave', () => {
      r = null;
      gsap.killTweensOf([el, filho]);
      gsap.to(el, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1,0.35)' });
      if (filho) gsap.to(filho, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1,0.35)' });
    });
  });
}

/* ---------- Cena 3D ---------- */
const canvas = $('#orbe');
let orbe = null;
function temWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
async function iniciarOrbe() {
  if (!temWebGL()) { html.classList.add('sem-webgl'); return; }
  try {
    await Promise.race([
      Promise.all([document.fonts.load('500 44px Outfit'), document.fonts.load('600 26px Outfit')]),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
    const { criarOrbe } = await import('./orbe.js');
    orbe = await criarOrbe(canvas, { estatico: reduzido, rotulos: $$('.rotulo') });
    requestAnimationFrame(() => canvas.classList.add('pronto'));
    atualizarZonas();
  } catch (erro) {
    console.warn('SynCK: cena 3D indisponível, usando o fundo de reserva.', erro);
    html.classList.add('sem-webgl');
  }
}

/* ---------- Zonas: fundo claro, cabeçalho, cursor e canvas ---------- */
const fundoClaro = $('.fundo-claro'), topo = $('.topo');
const secSemana = $('#semana'), secAparelhos = $('#aparelhos'), secChamada = $('#chamada'), rodape = $('.rodape');
const secSync = $('#sincronia');
let canvasVisivel = true, desligarTimer = 0;
const faixa = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
// Posições absolutas medidas só no carregamento e quando o ScrollTrigger recalcula; na rolagem só se lê scrollY.
const pos = { S: 0, A: 0, R: 0, C: 0, Cb: 0, Y: 0 };
function medirZonas() {
  const y = window.scrollY, abs = (el) => el.getBoundingClientRect().top + y;
  pos.S = abs(secSemana); pos.A = abs(secAparelhos); pos.R = abs(rodape); pos.Y = abs(secSync);
  pos.C = abs(secChamada); pos.Cb = pos.C + secChamada.offsetHeight;
}
let zonaPendente = false;
function pedirZonas() { if (!zonaPendente) { zonaPendente = true; requestAnimationFrame(() => { zonaPendente = false; atualizarZonas(); }); } }
let ultimoY = 0;
function atualizarZonas() {
  const H = window.innerHeight, y = window.scrollY;
  const tS = pos.S - y, tA = pos.A - y, tR = pos.R - y;
  const rc = { top: pos.C - y, bottom: pos.Cb - y };
  if (y > H * 0.8 && y > ultimoY + 4 && menuMovel.hidden) topo.classList.add('escondido');
  else if (y < ultimoY - 4 || y < 100) topo.classList.remove('escondido');
  ultimoY = y;
  const claro = (1 - faixa(tS, H * 0.15, H * 0.75)) * faixa(tA, H * 0.15, H * 0.75) + (1 - faixa(tR, H * 0.02, H * 0.3));
  fundoClaro.style.opacity = Math.min(1, claro).toFixed(3);
  const sobreClaro = claro > 0.5;
  topo.classList.toggle('sobre-claro', sobreClaro);
  cursor.classList.toggle('sobre-claro', sobreClaro);
  const visivel = tS > H * 0.15 || (rc.top < H * 0.9 && rc.bottom > H * 0.1 && tR > H * 0.05);
  if (visivel !== canvasVisivel) {
    canvasVisivel = visivel;
    canvas.classList.toggle('oculto', !visivel);
    clearTimeout(desligarTimer);
    if (orbe) {
      if (visivel) orbe.ativar(true);
      else desligarTimer = setTimeout(() => orbe && !canvasVisivel && orbe.ativar(false), 700);
    }
  }
  if (orbe && reduzido) {
    // Movimento reduzido: só poses fixas, sem animação contínua.
    const naSync = pos.Y - y < H * 0.5;
    const naCta = rc.top < H * 0.6;
    orbe.definir({ trans: naSync ? 1 : 0, sync: naSync ? 1 : 0, cta: naCta ? 1 : 0 });
  }
}
window.addEventListener('scroll', pedirZonas, { passive: true });
ScrollTrigger.addEventListener('refresh', () => { medirZonas(); atualizarZonas(); });
medirZonas();
topo.addEventListener('focusin', () => topo.classList.remove('escondido'));

/* ---------- Títulos com revelação por linha ---------- */
function revelarTitulos() {
  if (reduzido) return;
  $$('.titulo-secao, .titulo-chamada').forEach((t) => {
    const s = new SplitText(t, { type: 'lines', mask: 'lines', linesClass: 'linha-split' });
    gsap.from(s.lines, {
      yPercent: 110, rotate: 2.5, transformOrigin: '0 100%', duration: 1.5, ease: 'expo.out', stagger: 0.12,
      scrollTrigger: { trigger: t, start: 'top 85%', once: true },
    });
  });
  $$('.cabeca-secao .lead, .problema-lead, .nota-secao').forEach((p) => {
    gsap.from(p, { y: 30, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: p, start: 'top 90%', once: true } });
  });
}

/* ---------- Herói ---------- */
let heroiSplit = null;
function prepararHeroi() {
  const h1 = $('.titulo-heroi');
  heroiSplit = new SplitText(h1, { type: 'lines,words', mask: 'lines', linesClass: 'linha-split', wordsClass: 'palavra' });
  h1.classList.add('dividido');
  html.classList.remove('preparando');
  gsap.set(heroiSplit.words, { yPercent: 120, rotateX: -55, opacity: 0, transformOrigin: '50% 100%' });
  gsap.set(['.heroi .sobretitulo', '.heroi-lead', '.heroi-acoes .btn', '.heroi-nota', '.heroi-rolar', '.topo'], { opacity: 0, y: 24 });
}
function entrarHeroi() {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.topo', { opacity: 1, y: 0, duration: 1.2 }, 0)
    .to('.heroi .sobretitulo', { opacity: 1, y: 0, duration: 1.2 }, 0.05)
    .to(heroiSplit.words, { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.6, stagger: 0.07 }, 0.1)
    .to('.heroi-lead', { opacity: 1, y: 0, duration: 1.4 }, 0.55)
    .to('.heroi-acoes .btn', { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.7)
    .to(['.heroi-nota', '.heroi-rolar'], { opacity: 1, y: 0, duration: 1.2 }, 0.9);
  return tl;
}

/* ---------- Introdução (no máximo ~1,2 s, só na primeira visita da sessão, nunca prende a rolagem) ---------- */
function rodarIntro() {
  const intro = $('#intro');
  return new Promise((resolver) => {
    if (reduzido || !html.classList.contains('com-intro')) { intro.remove(); resolver(); return; }
    const portal = $('.intro-portal');
    const escala = (Math.hypot(innerWidth, innerHeight) * 2.2) / Math.max(40, portal.offsetWidth);
    let terminou = false;
    const eventos = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll'];
    const fim = () => {
      if (terminou) return; terminou = true;
      eventos.forEach((ev) => window.removeEventListener(ev, pular, true));
      tl.kill();
      intro.classList.add('saiu');
      gsap.to(intro, { opacity: 0, duration: 0.35, ease: 'power2.out', onComplete: () => intro.remove() });
      resolver();
    };
    const pular = () => fim();
    // A logo nasce da névoa e a bola de cristal vira o portal para o orbe.
    const tl = gsap.timeline({ onComplete: fim });
    tl.to('.intro-logo', { opacity: 1, scale: 1, duration: 0.55, ease: 'expo.out' }, 0)
      .to('.intro-anel circle', { strokeDashoffset: 0, duration: 0.7, ease: 'liquido', stagger: 0.08 }, 0)
      .to('.intro-frase span', { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'expo.out' }, 0.1)
      .to(portal, { scale: 1, duration: 0.3, ease: 'expo.out' }, 0.45)
      .to(['.intro-logo', '.intro-anel', '.intro-frase'], { opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.6)
      .to(portal, { scale: escala, duration: 0.55, ease: 'power3.in' }, 0.6);
    eventos.forEach((ev) => window.addEventListener(ev, pular, { capture: true, passive: true }));
  });
}

/* ---------- Rolagem: história do orbe ---------- */
function montarRolagem() {
  const mm = gsap.matchMedia();

  // Herói -> problema -> centro: o orbe desliza para o meio e absorve os momentos
  ScrollTrigger.create({
    trigger: '#topo', start: 'top top', endTrigger: '#sincronia', end: 'top top', scrub: true,
    onUpdate: (s) => orbe && !reduzido && orbe.definir({ trans: s.progress }),
  });
  gsap.to('.heroi-texto', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#topo', start: 'top top', end: 'bottom 20%', scrub: true } });

  // Faixas de perguntas, com inclinação pela velocidade
  const faixaA = $('.faixa-a .faixa-trilho'), faixaB = $('.faixa-b .faixa-trilho');
  gsap.fromTo(faixaA, { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '#problema', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo(faixaB, { xPercent: -50 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '#problema', start: 'top bottom', end: 'bottom top', scrub: true } });
  const inclina = gsap.quickTo('.faixa', 'skewX', { duration: 0.6, ease: 'power3.out' });
  ScrollTrigger.create({ trigger: '#problema', start: 'top bottom', end: 'bottom top', onUpdate: (s) => inclina(gsap.utils.clamp(-12, 12, s.getVelocity() / -260)) });

  // Bolhas de mensagem: surgem e são puxadas para o orbe
  $$('.bolha').forEach((b, i) => {
    gsap.timeline({ scrollTrigger: { trigger: '.problema-centro', start: 'top 85%', end: 'bottom 15%', scrub: 1 } })
      .from(b, { y: 80 + i * 30, opacity: 0, scale: 0.85, duration: 0.35, ease: 'power2.out' })
      .to(b, { x: () => (movel ? 20 : innerWidth * 0.08), y: -60 - i * 20, scale: 0.6, opacity: 0, duration: 0.4, ease: 'power2.in' }, 0.6);
  });

  // Sincronia fixada
  const proxy = { p: 0 };
  const passos = $$('.passo');
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '#sincronia', start: 'top top', end: () => '+=' + Math.round(innerHeight * (movel ? 2.4 : 2.8)),
      pin: true, scrub: 1, anticipatePin: 1,
    },
  });
  tl.to(proxy, { p: 1, duration: 1, ease: 'none', onUpdate: () => orbe && orbe.definir({ sync: proxy.p }) }, 0)
    .to('.sincronia-barra i', { scaleX: 1, duration: 1, ease: 'none' }, 0)
    .to(passos[0], { opacity: 0, y: -24, duration: 0.07 }, 0.27)
    .fromTo(passos[1], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.08 }, 0.33)
    .to(passos[1], { opacity: 0, y: -24, duration: 0.07 }, 0.6)
    .fromTo(passos[2], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.08 }, 0.66)
    .to('.contador-rolo', { yPercent: -75, duration: 0.3, ease: 'power2.inOut' }, 0.55)
    .to('.cr-a', { opacity: 0, y: -10, duration: 0.05 }, 0.8)
    .fromTo('.cr-b', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.05 }, 0.83);

  // Semana de papel: desdobra ao entrar, volta a dobrar um pouco ao sair
  ScrollTrigger.create({
    trigger: '.papel-palco', start: 'top 92%', end: 'bottom 8%', scrub: 1,
    onUpdate: (s) => {
      const p = s.progress;
      const e5 = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
      let th = 0;
      if (p < 0.5) th = 80 * (1 - e5(p / 0.5));
      else if (p > 0.82) th = 34 * e5((p - 0.82) / 0.18);
      dobrar(th);
    },
  });
  gsap.from('.planejar-grade .cartao-claro', { y: 80, rotateX: -12, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.15, scrollTrigger: { trigger: '.planejar-grade', start: 'top 85%', once: true } });
  gsap.from('.progresso i', { scaleX: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.progresso', start: 'top 90%', once: true } });

  // Privacidade, sem internet e recursos
  gsap.from('.visao', { y: 70, rotateY: -14, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.visoes', start: 'top 85%', once: true } });
  gsap.from(['.offline-painel', '.offline-nuvem', '.offline-historico'], { y: 70, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.offline-demo', start: 'top 85%', once: true } });
  gsap.from('.peca', { y: 90, rotateX: -18, opacity: 0, duration: 1.5, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.bento', start: 'top 88%', once: true } });

  // Aparelhos inclinados que pousam com a rolagem
  mm.add('(min-width: 821px)', () => {
    const tlA = gsap.timeline({ scrollTrigger: { trigger: '.vitrine', start: 'top 95%', end: 'center 50%', scrub: 1.2 } });
    tlA.fromTo('.computador', { rotateX: 62, y: 220, z: -300, opacity: 0 }, { rotateX: 12, y: 0, z: 0, opacity: 1, ease: 'none' }, 0)
      .fromTo('.tablet', { rotateY: 70, rotateX: 20, x: -200, z: -200, opacity: 0 }, { rotateY: 16, rotateX: 8, rotateZ: -2, x: 0, z: 30, opacity: 1, ease: 'none' }, 0.12)
      .fromTo('.celular', { rotateY: -70, rotateX: 20, x: 200, z: -200, opacity: 0 }, { rotateY: -16, rotateX: 6, rotateZ: 3, x: 0, z: 50, opacity: 1, ease: 'none' }, 0.2);
  });
  mm.add('(max-width: 820px)', () => {
    gsap.fromTo('[data-aparelho]', { rotateX: 50, y: 90, opacity: 0 }, { rotateX: 8, y: 0, opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '.vitrine', start: 'top 95%', end: 'center 60%', scrub: 1 } });
  });
  gsap.from('.onde li', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.onde', start: 'top 92%', once: true } });

  // Chamada final: o orbe volta
  ScrollTrigger.create({
    trigger: '#chamada', start: 'top bottom', end: 'center center', scrub: true,
    onUpdate: (s) => orbe && !reduzido && orbe.definir({ cta: s.progress }),
  });
  gsap.from('.chamada .lead, .chamada .heroi-acoes', { y: 40, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.chamada-texto', start: 'top 75%', once: true } });

  // Rodapé
  gsap.from('.rodape-marca img', { y: 60, rotate: -6, scale: 0.85, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.rodape', start: 'top 80%', once: true } });
}

/* ---------- Privacidade: o mesmo evento visto por três pessoas ---------- */
const EVENTO = { agenda: 'Agenda Família', titulo: 'Levar a vó ao médico', hora: 'terça, 9h30 às 11h', local: 'Clínica do bairro', obs: 'Levar a carteirinha do convênio', quem: 'Ana, Bruno e Vó Lúcia' };
const completa = (tag) => ({ tipo: 'completa', tag });
const ocupado = (tag) => ({ tipo: 'ocupado', tag });
const nada = (msg) => ({ tipo: 'nada', tag: msg });
const VISOES = {
  members: { ana: completa('vê e edita tudo'), bruno: completa('participante, vê tudo'), theo: completa('vê tudo, sem editar') },
  participants: { ana: completa('proprietária, vê tudo'), bruno: completa('participante, vê tudo'), theo: nada('Este evento não aparece para o Theo.') },
  private: { ana: completa('só quem criou vê'), bruno: nada('Este evento não aparece para o Bruno.'), theo: nada('Este evento não aparece para o Theo.') },
  busy: { ana: completa('quem criou vê tudo'), bruno: ocupado('vê só o horário'), theo: ocupado('vê só o horário') },
};
function htmlVisao(v) {
  if (v.tipo === 'completa') {
    return `<span class="vf-agenda">${EVENTO.agenda}</span><span class="vf-titulo">${EVENTO.titulo}</span><span class="vf-hora">${EVENTO.hora}</span>
      <span class="vf-linha"><b>Local</b>${EVENTO.local}</span><span class="vf-linha"><b>Participantes</b>${EVENTO.quem}</span>
      <span class="vf-linha"><b>Observações</b>${EVENTO.obs}</span><span class="vf-tag">${v.tag}</span>`;
  }
  if (v.tipo === 'ocupado') {
    return `<span class="vf-agenda">${EVENTO.agenda}</span><span class="vf-titulo">Ocupado</span><span class="vf-hora">${EVENTO.hora}</span>
      <span class="vf-linha">Sem título, local nem participantes.</span><span class="vf-tag">${v.tag}</span>`;
  }
  return `<span class="vf-titulo">Nada aqui.</span><span class="vf-linha">${v.tag}</span><span class="vf-tag">a agenda segue igual para ele</span>`;
}
function aplicarVisoes(nivel, animar) {
  $$('.visao').forEach((el, i) => {
    const v = VISOES[nivel][el.dataset.pessoa];
    const face = $('.visao-face', el), cartao = $('.visao-cartao', el);
    const trocar = () => { face.className = 'visao-face ' + v.tipo; face.innerHTML = htmlVisao(v); };
    if (!animar || reduzido) { trocar(); return; }
    if (face.dataset.ultimo === v.tipo + v.tag) return;
    gsap.timeline({ delay: i * 0.08 })
      .to(cartao, { rotateY: 90, scale: 0.96, duration: 0.32, ease: 'power2.in', onComplete: trocar })
      .fromTo(cartao, { rotateY: -90 }, { rotateY: 0, scale: 1, duration: 0.9, ease: 'expo.out' });
    face.dataset.ultimo = v.tipo + v.tag;
  });
}
{
  const botoes = $$('.privacidade-controle [role="radio"]');
  const bolha = $('.controle-bolha');
  const moverBolha = (b, animar) => {
    const props = { x: b.offsetLeft, y: b.offsetTop, width: b.offsetWidth };
    if (animar && !reduzido) gsap.to(bolha, { ...props, duration: 0.7, ease: 'expo.out' });
    else gsap.set(bolha, props);
  };
  const escolher = (b, animar, focar) => {
    botoes.forEach((x) => { const s = x === b; x.setAttribute('aria-checked', String(s)); x.tabIndex = s ? 0 : -1; });
    if (focar) b.focus();
    moverBolha(b, animar);
    aplicarVisoes(b.dataset.nivel, animar);
  };
  botoes.forEach((b, i) => {
    b.addEventListener('click', () => escolher(b, true));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      escolher(botoes[(i + d + botoes.length) % botoes.length], true, true);
    });
  });
  escolher(botoes[0], false);
  window.addEventListener('resize', () => moverBolha($('.privacidade-controle [aria-checked="true"]'), false));
  document.fonts.ready.then(() => moverBolha($('.privacidade-controle [aria-checked="true"]'), false));
}

/* ---------- Sem internet: fila que se envia quando a conexão volta ---------- */
{
  const ACOES = [
    { fila: 'Concluir “Comprar remédio”', hist: 'concluiu “Comprar remédio”' },
    { fila: 'Mover “Reunião da escola” para qui 19h', hist: 'moveu “Reunião da escola” para quinta, 19h' },
    { fila: 'Lembrete “Pagar a luz” no dia 10', hist: 'criou o lembrete “Pagar a luz”' },
  ];
  const sw = $('.interruptor'), estadoTxt = $('.estado-conexao'), lista = $('.fila-lista'), total = $('.fila-total');
  const historico = $('.historico-lista'), nuvem = $('.offline-nuvem'), miniOrbe = $('.mini-orbe');
  let online = false, enviando = false;
  const contar = () => { total.textContent = String(lista.children.length); };
  const noHistorico = (txt) => {
    const li = document.createElement('li');
    li.innerHTML = `<i style="--c:#6FE3C6"></i><span><b>Ana</b> ${txt}</span><time>agora</time>`;
    historico.prepend(li);
    if (!reduzido) gsap.from(li, { height: 0, opacity: 0, y: -12, duration: 0.9, ease: 'expo.out' });
    while (historico.children.length > 4) historico.lastElementChild.remove();
  };
  const voar = (deEl, txt) => new Promise((ok) => {
    if (reduzido) { ok(); return; }
    const r = deEl.getBoundingClientRect(), alvo = miniOrbe.getBoundingClientRect();
    const v = document.createElement('div');
    v.className = 'voando'; v.textContent = txt;
    document.body.appendChild(v);
    gsap.set(v, { x: r.left, y: r.top });
    const dx = alvo.left + alvo.width / 2 - r.left - 40, dy = alvo.top + alvo.height / 2 - r.top - 16;
    gsap.timeline({ onComplete: () => { v.remove(); ok(); } })
      .to(v, { x: r.left + dx, duration: 0.9, ease: 'power2.inOut' }, 0)
      .to(v, { y: r.top + dy, duration: 0.9, ease: 'back.in(1.4)' }, 0)
      .to(v, { scale: 0.2, opacity: 0, duration: 0.35, ease: 'power2.in' }, 0.6)
      .fromTo(miniOrbe, { scale: 1.06 }, { scale: 1.18, duration: 0.25, yoyo: true, repeat: 1, ease: 'power2.out' }, 0.75);
  });
  const enfileirar = (a) => {
    const li = document.createElement('li');
    li.innerHTML = `${a.fila}<small>aguardando conexão</small>`;
    li.dataset.hist = a.hist;
    lista.appendChild(li);
    if (!reduzido) gsap.from(li, { x: -30, opacity: 0, duration: 0.7, ease: 'expo.out' });
    contar();
  };
  const enviarFila = async () => {
    if (enviando) return;
    enviando = true;
    estadoTxt.textContent = lista.children.length ? 'ligada, enviando a fila' : 'ligada';
    while (online && lista.firstElementChild) {
      const li = lista.firstElementChild;
      li.querySelector('small').textContent = 'enviando';
      await voar(li, li.firstChild.textContent);
      noHistorico(li.dataset.hist);
      li.remove(); contar();
      await new Promise((r) => setTimeout(r, reduzido ? 0 : 140));
    }
    if (online) estadoTxt.textContent = 'ligada, tudo enviado';
    enviando = false;
  };
  sw.addEventListener('click', () => {
    online = !online;
    sw.setAttribute('aria-checked', String(online));
    nuvem.classList.toggle('online', online);
    estadoTxt.textContent = online ? 'ligada' : 'desligada';
    if (online) enviarFila();
  });
  $$('.chip-acao').forEach((b) => b.addEventListener('click', async () => {
    const a = ACOES[Number(b.dataset.acao)];
    if (online) { await voar(b, a.fila); noHistorico(a.hist); }
    else enfileirar(a);
  }));
  enfileirar(ACOES[1]);
  enfileirar(ACOES[0]);
}

/* ---------- Cartões com inclinação ---------- */
if (!reduzido && ponteiroFino) {
  $$('[data-inclina]').forEach((el) => {
    let r = null;
    el.addEventListener('pointerenter', () => { r = el.getBoundingClientRect(); }, { passive: true });
    el.addEventListener('pointermove', (e) => {
      if (!r) return;
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', `${(x - 0.5) * 14}deg`);
      el.style.setProperty('--rx', `${(0.5 - y) * 12}deg`);
      el.style.setProperty('--gx', `${x * 100}%`);
      el.style.setProperty('--gy', `${y * 100}%`);
    }, { passive: true });
    el.addEventListener('pointerleave', () => { r = null; el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}

/* ---------- Digitação ---------- */
function digitar(el, aoTerminar) {
  const txt = el.dataset.texto;
  if (reduzido) { el.textContent = txt; aoTerminar && aoTerminar(); return; }
  const prog = { n: 0 };
  gsap.to(prog, {
    n: txt.length, duration: txt.length * 0.048, ease: 'none',
    onUpdate: () => { const n = Math.round(prog.n); if (el.textContent.length !== n) el.textContent = txt.slice(0, n); },
    onComplete: () => { el.textContent = txt; aoTerminar && aoTerminar(); },
  });
}
{
  const obs = new IntersectionObserver((itens) => {
    itens.forEach((it) => {
      if (!it.isIntersecting) return;
      obs.unobserve(it.target);
      const el = it.target;
      if (el.classList.contains('rapida-texto')) {
        digitar(el, () => gsap.to('.rapida-chips span', { opacity: 1, y: 0, duration: 0.8, ease: 'back.out(2)', stagger: 0.12 }));
      } else {
        digitar(el, () => gsap.from('.sugestoes li', { scale: 0.6, opacity: 0, duration: 0.8, ease: 'back.out(2)', stagger: 0.1 }));
      }
    });
  }, { threshold: 0.6 });
  $$('.digitado, .rapida-texto').forEach((el) => obs.observe(el));
}

/* ---------- Partida ---------- */
async function partir() {
  const fontes = Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  const intro = rodarIntro();
  setTimeout(iniciarOrbe, 30); // a cena 3D compila enquanto a introdução roda
  await fontes;
  if (!reduzido) prepararHeroi();
  revelarTitulos();
  if (!reduzido) montarRolagem();
  else {
    gsap.set('.contador-rolo', { yPercent: -75 });
    gsap.set('.cr-a', { opacity: 0 });
    gsap.set('.cr-b', { opacity: 1 });
    gsap.set('.sincronia-barra i', { scaleX: 1 });
  }
  atualizarZonas();
  await intro;
  if (!reduzido) entrarHeroi();
  ScrollTrigger.refresh();
}
partir();
