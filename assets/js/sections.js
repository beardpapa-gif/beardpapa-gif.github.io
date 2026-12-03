// 各セクションの演出
import { MONSTERS, MONSTER_KEYS, createMonster, monsterSVG } from './monsters.js';
import { splitChars, scramble, say, shake, flash, trackEyes, mouse, rand, pick, clamp, reduceMotion, eyeOverride, autoPause } from './utils.js';
import { theme } from './bg.js';
import { cursorFx } from './cursor.js';
import { audio } from './audio.js';

/* ======================================================
   テーマ（セクションごとに夜の色が変わる）
====================================================== */
const THEMES = {
  night:   { top: '#07040c', bot: '#22113c', accent: '#ff9a3d', e: [255, 150, 70],  f: [120, 90, 200], fogA: 0.07, starA: 1 },
  violet:  { top: '#0d0718', bot: '#2c1350', accent: '#c7a6ff', e: [200, 150, 255], f: [150, 100, 255], fogA: 0.08, starA: 0.8 },
  crimson: { top: '#0d0408', bot: '#3c0b1c', accent: '#ff4d6d', e: [255, 80, 90],   f: [200, 40, 70],  fogA: 0.08, starA: 0.35 },
  abyss:   { top: '#030104', bot: '#0c0306', accent: '#ff5a2a', e: [255, 60, 30],   f: [120, 0, 20],   fogA: 0.1, starA: 0 },
  toxic:   { top: '#050d08', bot: '#12301a', accent: '#8dff5a', e: [150, 255, 90],  f: [80, 200, 90],  fogA: 0.07, starA: 0.45 },
  deepsea: { top: '#040a16', bot: '#0b2540', accent: '#6ef3ff', e: [110, 240, 255], f: [60, 140, 220], fogA: 0.08, starA: 0.8 },
  dawn:    { top: '#1b1033', bot: '#c8566a', accent: '#ffc27a', e: [255, 200, 120], f: [255, 150, 140], fogA: 0.07, starA: 0.25 },
};
let currentTheme = '';
const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function applyTheme(name, instant = false) {
  if (name === currentTheme) return;
  currentTheme = name;
  audio.setScene(name); // BGMの編曲も切り替え
  const t = THEMES[name]; if (!t) return;
  const d = instant ? 0 : 1.4;
  // :root の CSS変数を毎フレーム書き換えると全要素のスタイル再計算が走るため、
  // 空の色はキャンバス側で補間し、アクセント色は一度だけ切り替える
  document.documentElement.style.setProperty('--accent', t.accent);
  const [tr, tg, tb] = hexRGB(t.top), [br, bg, bb] = hexRGB(t.bot);
  gsap.to(theme, { tr, tg, tb, br, bg, bb, er: t.e[0], eg: t.e[1], eb: t.e[2], fr: t.f[0], fg: t.f[1], fb: t.f[2], fogA: t.fogA, starA: t.starA, duration: d, ease: 'power2.inOut', overwrite: 'auto' });
}

function initSectionTracking() {
  const ind = document.querySelector('.section-ind');
  const num = ind.querySelector('.si-num'), nm = ind.querySelector('.si-name');
  document.querySelectorAll('.sec').forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => {
        if (!self.isActive) return;
        applyTheme(sec.dataset.theme);
        if (num.textContent !== sec.dataset.num) {
          gsap.timeline()
            .to([num, nm], { yPercent: -110, opacity: 0, duration: 0.25, ease: 'power2.in' })
            .add(() => { num.textContent = sec.dataset.num; nm.textContent = sec.dataset.name; })
            .fromTo([num, nm], { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.4, ease: 'power3.out' });
        }
      },
    });
  });
  applyTheme('night', true);

  // 見出し：ルーン文字から解読
  document.querySelectorAll('[data-scramble]').forEach((h) => {
    ScrollTrigger.create({ trigger: h, start: 'top 85%', once: true, onEnter: () => { h.classList.add('in'); scramble(h, { duration: 1.2 }); } });
  });
  document.querySelectorAll('.sec-head').forEach((h) => {
    gsap.from(h.querySelectorAll('.sh-num, .sh-ja'), { y: 30, opacity: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });
}

/* ======================================================
   HERO
====================================================== */
const CROWD = [
  { k: 'ghost', s: 0.95, x: 6, b: 8 },
  { k: 'slime', s: 0.85, x: 17, b: 2 },
  { k: 'cyclops', s: 1.15, x: 30, b: 2 },
  { k: 'mushroom', s: 0.8, x: 44, b: 1 },
  { k: 'bat', s: 0.75, x: 54, b: 26 },
  { k: 'octo', s: 1.05, x: 64, b: 2 },
  { k: 'skull', s: 0.9, x: 78, b: 2 },
  { k: 'wisp', s: 0.8, x: 90, b: 10 },
];
const HELLOS = ['やあ！', 'ようこそ！', 'いらっしゃい', 'ばぁ！', 'こんばんは', 'ぷるん！', 'カタカタ！', 'ごきげんよう'];

function initHero() {
  const hero = document.getElementById('hero');
  const crowd = hero.querySelector('.hero-crowd');
  autoPause(hero.querySelector('.hero-layers'));
  autoPause(hero.querySelector('.spider'));
  CROWD.forEach((c, i) => {
    const m = createMonster(c.k, { cls: 'crowd-m' });
    m.style.setProperty('--s', c.s);
    m.style.left = `${c.x}%`;
    m.style.bottom = `${c.b}%`;
    m.setAttribute('data-cursor', 'つつく');
    m.tabIndex = 0; m.setAttribute('role', 'button'); m.setAttribute('aria-label', `${MONSTERS[c.k].name}をつつく`);
    m.dataset.i = i;
    crowd.appendChild(m);
  });
  trackEyes(crowd);

  // つつく → ジャンプ & おしゃべり
  crowd.addEventListener('click', (e) => {
    const m = e.target.closest('.monster'); if (!m) return;
    poke(m);
  });
  crowd.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const m = e.target.closest('.monster'); m && poke(m); } });

  const titleChars = [...hero.querySelectorAll('.ht-line')].flatMap((l) => [...splitChars(l)]);
  gsap.set(titleChars, { yPercent: 120, rotateX: -90, opacity: 0 });
  gsap.set('.hero-kicker, .hero-sub', { opacity: 0, y: 20 });
  gsap.set(crowd.children, { yPercent: 130 });
  gsap.set('.moon', { scale: 0.4, opacity: 0 });
  gsap.set('.spider', { yPercent: -200 });

  // 文字ホバーでぴょこっと
  titleChars.forEach((ch) => ch.addEventListener('pointerenter', () => {
    if (ch._busy) return; ch._busy = true;
    gsap.timeline({ onComplete: () => (ch._busy = false) })
      .to(ch, { yPercent: -30, rotate: rand(-20, 20), color: 'var(--accent)', duration: 0.2, ease: 'power2.out' })
      .to(ch, { yPercent: 0, rotate: 0, color: '', duration: 0.6, ease: 'bounce.out' });
  }));

  document.addEventListener('soiree:reveal', () => {
    const tl = gsap.timeline({ delay: 0.15 });
    tl.to('.moon', { scale: 1, opacity: 1, duration: 1.6, ease: 'expo.out' }, 0)
      .to(titleChars, { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.2, ease: 'expo.out', stagger: { each: 0.045, from: 'random' }, onComplete: () => gsap.set(titleChars, { clearProps: 'transform' }) }, 0.2)
      .to('.hero-kicker', { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.5)
      .to('.hero-sub', { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.8)
      .to(crowd.children, { yPercent: 0, duration: 0.9, ease: 'back.out(2)', stagger: { each: 0.09, from: 'center' } }, 0.9)
      .add(() => [...crowd.children].forEach((m, i) => { if (innerWidth < 700 && i % 2) return; setTimeout(() => say(m, HELLOS[i % HELLOS.length], { dur: 1800 }), i * 140 + rand(0, 200)); }), 1.4)
      .to('.spider', { yPercent: 0, duration: 1.4, ease: 'elastic.out(1, 0.35)' }, 1.6);
  }, { once: true });

  // スクロールで散り散りに
  const scatter = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 } });
  titleChars.forEach((ch) => {
    scatter.to(ch, { x: rand(-500, 500), y: rand(-400, 200), rotate: rand(-180, 180), scale: rand(0.3, 1.6), opacity: 0, ease: 'power2.in' }, 0);
  });
  scatter.to('.hero-kicker, .hero-sub', { y: -80, opacity: 0, ease: 'power1.in' }, 0)
    .to('.moon-wrap', { yPercent: -60, scale: 1.3, ease: 'none' }, 0)
    .to('.l-far', { yPercent: 10, ease: 'none' }, 0)
    .to('.l-mid', { yPercent: 18, ease: 'none' }, 0)
    .to(crowd, { yPercent: 35, ease: 'none' }, 0)
    .to('.spider', { opacity: 0, ease: 'none' }, 0);

  // マウスで奥行き
  const qx = [], layers = ['.l-far', '.l-mid', '.l-near', '.moon', '.hero-copy'];
  const depth = [8, 18, 30, -14, -10];
  layers.forEach((sel) => qx.push([gsap.quickTo(sel, 'x', { duration: 1.2, ease: 'power3.out' }), gsap.quickTo(sel, 'rotationY', { duration: 1.2, ease: 'power3.out' })]));
  window.addEventListener('pointermove', () => {
    const nx = mouse.x / innerWidth - 0.5;
    qx.forEach(([fx, fr], i) => { fx(-nx * depth[i]); if (i === 4) fr(nx * 6); });
  }, { passive: true });

  // 月：つつくと顔が出る
  const moon = hero.querySelector('.moon');
  const moonLines = ['……見たな？', 'ふふ、月にも顔くらいあるさ', 'くすぐったいよ', 'いい夜だね'];
  let mi = 0;
  moon.addEventListener('click', () => {
    moon.classList.toggle('has-face');
    gsap.fromTo(moon, { scale: 0.92 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1,0.3)' });
    if (moon.classList.contains('has-face')) { say(moon.parentElement, moonLines[mi++ % moonLines.length], { side: 'left' }); flash('#fff4d8', 0.25); }
  });

  // クモ：つつくと落下して戻る
  const spider = hero.querySelector('.spider');
  spider.addEventListener('click', () => {
    gsap.timeline().to(spider, { y: 160, duration: 0.5, ease: 'power3.in' }).to(spider, { y: 0, duration: 1.4, ease: 'elastic.out(1,0.3)' });
  });
}

export function poke(m) {
  const key = m.dataset.monster;
  if (m._jumping) return; m._jumping = true;
  const svg = m.querySelector('svg');
  gsap.timeline({ onComplete: () => (m._jumping = false) })
    .to(svg, { scaleY: 0.75, scaleX: 1.2, transformOrigin: '50% 100%', duration: 0.12, ease: 'power2.out' })
    .to(svg, { y: -70, scaleY: 1.15, scaleX: 0.9, rotate: rand(-15, 15), duration: 0.35, ease: 'power3.out' })
    .to(svg, { y: 0, scaleY: 1, scaleX: 1, rotate: 0, duration: 0.5, ease: 'bounce.out' });
  say(m, pick(MONSTERS[key].lines));
  audio.voice(key);
  const r = m.getBoundingClientRect();
  cursorFx.burst(r.left + r.width / 2, r.top + r.height * 0.6, 16, key === 'wisp' || key === 'slime' ? 170 : 30);
}

/* ======================================================
   MARQUEE（スクロール速度で加速）
====================================================== */
function initMarquee(lenis) {
  const a = ['WELCOME TO THE NIGHT', '怪物歓迎', 'NO HUMANS WERE HARMED', '夜更かし推奨', 'MONSTERS AT WORK', '噛みません（たぶん）'];
  const b = ['DESIGN', '✦', 'DEVELOP', '✦', 'ILLUSTRATE', '✦', 'SUMMON', '✦', 'ANIMATE', '✦', '仮テキスト', '✦'];
  const icons = ['slime', 'ghost', 'cyclops', 'skull', 'bat', 'octo'];
  const fill = (track, words, withIcons) => {
    let html = '';
    words.forEach((w, i) => { html += `<span class="mq-w">${w}</span>`; if (withIcons) html += `<span class="mq-i">${monsterSVG(icons[i % icons.length])}</span>`; });
    track.innerHTML = `<div class="mq-set">${html}</div><div class="mq-set">${html}</div>`;
  };
  const ta = document.querySelector('.mq-a .mq-track'), tb = document.querySelector('.mq-b .mq-track');
  fill(ta, a, true); fill(tb, b, false);
  let pa = 0, pb = 0, dir = 1, visible = false, lastSkew = 0;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(document.querySelector('.marquees'));
  gsap.ticker.add((_, dt) => {
    if (!visible) return;
    const v = lenis ? lenis.velocity : 0;
    if (Math.abs(v) > 0.5) dir = Math.sign(v);
    const sp = (0.02 + Math.min(Math.abs(v) * 0.01, 0.4)) * dt * 0.06;
    pa = (pa - sp * dir) % 50; pb = (pb + sp * dir * 0.8) % 50;
    ta.style.transform = `translate3d(${pa > 0 ? pa - 50 : pa}%,0,0)`;
    tb.style.transform = `translate3d(${pb > 0 ? pb - 50 : pb}%,0,0)`;
    const skew = Math.round(clamp(v * 0.3, -12, 12) * 4) / 4;
    if (skew !== lastSkew) { lastSkew = skew; ta.parentElement.style.transform = `rotate(-4deg) skewX(${skew}deg)`; }
  });
}

/* ======================================================
   ABOUT：魔法の鏡 & 文字の浮かび上がり
====================================================== */
function initAbout() {
  // 揺らぎフィルター
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.position = 'absolute';
  defs.innerHTML = `<filter id="ripple"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  document.body.appendChild(defs);
  const disp = defs.querySelector('feDisplacementMap');
  const turb = defs.querySelector('feTurbulence');

  const mirror = document.querySelector('.mirror');
  autoPause(mirror);
  const trueEl = mirror.querySelector('.mirror-true');
  trueEl.innerHTML = monsterSVG('cyclops');
  trackEyes(trueEl);
  const glass = mirror.querySelector('.mirror-glass');
  const ripple = { s: 0, f: 0.012 };
  const upd = () => { disp.setAttribute('scale', ripple.s); turb.setAttribute('baseFrequency', `${ripple.f} ${ripple.f * 2.5}`); };
  const enter = () => {
    mirror.classList.add('is-true');
    gsap.fromTo(ripple, { s: 80, f: 0.03 }, { s: 0, f: 0.012, duration: 1.6, ease: 'power3.out', onUpdate: upd });
    say(mirror, pick(['これが……本当の姿？', '鏡よ鏡、いちばん怪物なのは？', 'うそ、もっとかっこいいはず']), { dur: 2200 });
  };
  const leave = () => {
    mirror.classList.remove('is-true');
    gsap.fromTo(ripple, { s: 50 }, { s: 0, duration: 1, ease: 'power2.out', onUpdate: upd });
  };
  glass.style.filter = 'url(#ripple)';
  mirror.addEventListener('pointerenter', enter);
  mirror.addEventListener('pointerleave', leave);
  mirror.addEventListener('click', () => (mirror.classList.contains('is-true') ? leave() : enter()));

  gsap.from(mirror, { rotate: -8, y: 120, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: mirror, start: 'top 85%' } });

  // 文字が一つずつ灯る
  const p = document.querySelector('.reveal-text');
  const nodes = [...p.childNodes];
  p.innerHTML = '';
  nodes.forEach((n) => {
    const isEm = n.nodeType === 1;
    [...n.textContent].forEach((c) => {
      const s = document.createElement('span');
      s.className = 'rc' + (isEm ? ' em' : '');
      s.textContent = c;
      p.appendChild(s);
    });
  });
  gsap.fromTo(p.querySelectorAll('.rc'), { opacity: 0.12 }, {
    opacity: 1, stagger: 0.05, ease: 'none',
    scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: 0.6 },
  });

  // カウンター
  document.querySelectorAll('[data-count]').forEach((b) => {
    const o = { v: 0 }, to = +b.dataset.count;
    gsap.to(o, { v: to, duration: 2.2, ease: 'expo.out', onUpdate: () => (b.textContent = Math.round(o.v).toLocaleString()), scrollTrigger: { trigger: b, start: 'top 90%' } });
  });
  gsap.from('.stats > div', { y: 60, opacity: 0, rotate: 3, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.stats', start: 'top 90%' } });
}

/* ======================================================
   WORKS：呪物カード（横スクロール + 3D + FLIP詳細）
====================================================== */
const WORKS = [
  { n: 'I', t: '呪われた招待状', en: 'The Cursed Invitation', tags: 'Web / Interaction', m: 'ghost', c1: '#3a1240', c2: '#c2183b' },
  { n: 'II', t: '歌う頭蓋骨', en: 'The Singing Skull', tags: 'Branding / Motion', m: 'skull', c1: '#1b2a3a', c2: '#ff9a3d' },
  { n: 'III', t: '深海の晩餐会', en: 'Abyssal Banquet', tags: 'App / UI', m: 'octo', c1: '#0b2540', c2: '#6ef3ff' },
  { n: 'IV', t: '月を食べた茸', en: 'The Moon-eating Fungus', tags: 'Illustration', m: 'mushroom', c1: '#2a0f18', c2: '#e0445a' },
  { n: 'V', t: '一つ目の天文台', en: 'Observatory of One Eye', tags: 'WebGL / 3D', m: 'cyclops', c1: '#1a1040', c2: '#8b5cf6' },
  { n: 'VI', t: '溶けない飴', en: 'The Unmelting Candy', tags: 'Game / Pixel', m: 'slime', c1: '#0a2a20', c2: '#3fe0b0' },
];

function artHTML(w) {
  return `<div class="art" style="--c1:${w.c1};--c2:${w.c2}">
    <div class="art-rays"></div><div class="art-moon"></div>
    <div class="art-m">${monsterSVG(w.m)}</div>
    <span class="art-ph">IMAGE（仮）</span>
  </div>`;
}

function initWorks(lenis) {
  const sec = document.getElementById('works');
  const track = sec.querySelector('.works-track');
  track.innerHTML = WORKS.map((w, i) => `
    <article class="card" data-i="${i}" data-cursor="手に取る" tabindex="0" role="button" aria-label="${w.t}">
      <div class="card-in">
        <div class="card-frame">
          <span class="card-n">${w.n}</span>
          ${artHTML(w)}
          <h3 class="card-t">${w.t}</h3>
          <p class="card-en">${w.en}</p>
          <p class="card-tags">${w.tags}</p>
        </div>
        <div class="card-sheen"></div>
      </div>
    </article>`).join('') + `<div class="card-end"><p>まだまだ<br />蒐集中…</p>${monsterSVG('bat')}</div>`;
  trackEyes(track);

  const cards = [...track.querySelectorAll('.card')];
  cards.forEach(autoPause);
  const cur = sec.querySelector('.wb-cur');
  const fillEl = sec.querySelector('.wp-fill');
  const skull = sec.querySelector('.wp-skull');

  const dist = () => track.scrollWidth - innerWidth + Math.min(innerWidth * 0.1, 120);
  const horiz = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: sec, start: 'top top', end: () => `+=${dist()}`, pin: '.works-pin', scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
      onUpdate: (self) => {
        const p = self.progress;
        fillEl.style.transform = `scaleX(${p})`;
        skull.style.left = `${p * 100}%`;
        const idx = clamp(Math.floor(p * cards.length * 0.999) + 1, 1, cards.length);
        const s = String(idx).padStart(2, '0');
        if (cur.textContent !== s) { cur.textContent = s; gsap.fromTo(cur, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out' }); }
      },
    },
  });

  // カードが流れ込む
  cards.forEach((c) => {
    gsap.from(c.querySelector('.card-in'), {
      rotateY: -40, rotateZ: 6, y: 80, opacity: 0.2, ease: 'power2.out',
      scrollTrigger: { trigger: c, containerAnimation: horiz, start: 'left 100%', end: 'left 55%', scrub: true },
    });
  });

  // 速度でしなる
  const skewTo = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3.out' });
  let worksOn = false, lastSk = 0;
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: (st) => (worksOn = st.isActive) });
  gsap.ticker.add(() => {
    if (!worksOn) return;
    const sk = Math.round(clamp((lenis ? lenis.velocity : 0) * -0.25, -8, 8) * 2) / 2;
    if (sk !== lastSk) { lastSk = sk; skewTo(sk); }
  });

  // 3Dティルト + ホロ
  cards.forEach((c) => {
    const inner = c.querySelector('.card-in');
    const rx = gsap.quickTo(inner, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    const ry = gsap.quickTo(inner, 'rotationY', { duration: 0.6, ease: 'power3.out' });
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      rx((0.5 - y) * 22); ry((x - 0.5) * 26);
      c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`);
    });
    c.addEventListener('pointerleave', () => { rx(0); ry(0); });
    const open = () => openWork(+c.dataset.i, c, lenis);
    c.addEventListener('click', open);
    c.addEventListener('keydown', (e) => e.key === 'Enter' && open());
  });

  initWorkDetail(lenis);
}

let wdState = null;
function openWork(i, card, lenis) {
  if (wdState) return;
  const w = WORKS[i];
  const wd = document.getElementById('work-detail');
  const art = wd.querySelector('.wd-art');
  wd.querySelector('.wd-num').textContent = `No.${w.n} — ${w.en}`;
  wd.querySelector('.wd-title').textContent = w.t;
  wd.querySelector('.wd-tags').textContent = w.tags;
  wd.style.setProperty('--c1', w.c1); wd.style.setProperty('--c2', w.c2);
  art.innerHTML = artHTML(w);
  trackEyes(art);
  lenis && lenis.stop();

  const srcArt = card.querySelector('.art');
  const from = srcArt.getBoundingClientRect();
  wd.classList.add('open'); wd.setAttribute('aria-hidden', 'false');
  const to = art.getBoundingClientRect();
  const flyer = srcArt.cloneNode(true);
  flyer.classList.add('flyer');
  Object.assign(flyer.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.appendChild(flyer);
  srcArt.style.visibility = 'hidden';
  gsap.set(art, { opacity: 0 });
  const cx = ((from.left + from.width / 2) / innerWidth) * 100, cy = ((from.top + from.height / 2) / innerHeight) * 100;
  wdState = { card, srcArt, i };

  gsap.timeline()
    .add(() => audio.sfx('whoosh', true), 0)
    .fromTo(wd, { clipPath: `circle(0% at ${cx}% ${cy}%)` }, { clipPath: `circle(150% at ${cx}% ${cy}%)`, duration: 1, ease: 'expo.inOut' }, 0)
    .to(flyer, { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: 0, duration: 1, ease: 'expo.inOut' }, 0)
    .add(() => { gsap.set(art, { opacity: 1 }); flyer.remove(); })
    .fromTo(wd.querySelectorAll('.wd-body > *'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.8, ease: 'expo.out' }, 0.55)
    .fromTo('.wd-close', { opacity: 0, rotate: -20 }, { opacity: 1, rotate: 0, duration: 0.6 }, 0.8);
}

function initWorkDetail(lenis) {
  const wd = document.getElementById('work-detail');
  const close = () => {
    if (!wdState) return;
    audio.sfx('whoosh', false);
    const { card, srcArt } = wdState;
    const art = wd.querySelector('.wd-art .art');
    const from = art.getBoundingClientRect();
    const to = srcArt.getBoundingClientRect();
    const flyer = art.cloneNode(true); flyer.classList.add('flyer');
    Object.assign(flyer.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
    document.body.appendChild(flyer);
    const cx = ((to.left + to.width / 2) / innerWidth) * 100, cy = ((to.top + to.height / 2) / innerHeight) * 100;
    gsap.timeline({
      onComplete: () => {
        flyer.remove(); srcArt.style.visibility = ''; wd.classList.remove('open'); wd.setAttribute('aria-hidden', 'true');
        wdState = null; lenis && lenis.start(); void card;
      },
    })
      .to(wd.querySelectorAll('.wd-body > *, .wd-close'), { y: -20, opacity: 0, duration: 0.3, stagger: 0.03 }, 0)
      .to(wd, { clipPath: `circle(0% at ${cx}% ${cy}%)`, duration: 0.9, ease: 'expo.inOut' }, 0.1)
      .to(flyer, { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: 10, duration: 0.9, ease: 'expo.inOut' }, 0.1);
  };
  wd.querySelector('.wd-close').addEventListener('click', close);
  addEventListener('keydown', (e) => e.key === 'Escape' && close());
}

/* ======================================================
   WATCHER：巨大な目（ドッキリ → 実は友達）
====================================================== */
function initWatcher() {
  const sec = document.getElementById('watcher');
  const svg = sec.querySelector('.giant-eye');
  // 虹彩の筋
  const fib = svg.querySelector('.ge-fibers');
  let f = '';
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, r1 = rand(40, 70), r2 = rand(140, 186);
    f += `<line x1="${500 + Math.cos(a) * r1}" y1="${280 + Math.sin(a) * r1}" x2="${500 + Math.cos(a) * r2}" y2="${280 + Math.sin(a) * r2}"/>`;
  }
  fib.innerHTML = f;

  const lines = [...sec.querySelectorAll('.wl span')].map((s) => [...splitChars(s)]);
  const friends = sec.querySelector('.w-friends');
  const spots = [['slime', 8, 70, -8], ['ghost', 84, 18, 10], ['bat', 12, 14, -6], ['skull', 80, 72, 6]];
  spots.forEach(([k, x, y, r]) => { const m = createMonster(k, { label: false }); m.style.left = `${x}%`; m.style.top = `${y}%`; m.style.rotate = `${r}deg`; friends.appendChild(m); });
  trackEyes(friends);
  const fr = [...friends.children];

  const happy = svg.querySelector('.ge-happy path');
  const len = happy.getTotalLength(); happy.style.strokeDasharray = len; happy.style.strokeDashoffset = len;
  gsap.set(happy, { opacity: 0 }); // round cap が点として見えるのを防ぐ

  gsap.set(lines.flat(), { opacity: 0, y: 30 });
  gsap.set(svg, { scale: 0.82, transformOrigin: '50% 50%' });
  gsap.set(fr, { scale: 0, opacity: 0 });
  gsap.set(svg.querySelector('.ge-blush'), { opacity: 0 });
  gsap.set(svg.querySelector('.ge-lashes'), { opacity: 0 });

  let shook1 = false, shook2 = false;
  const tl = gsap.timeline({
    scrollTrigger: { trigger: sec, start: 'top top', end: '+=320%', pin: '.watcher-pin', scrub: 1, anticipatePin: 1 },
    onUpdate() { audio.setWatcherSmile(this.time() >= 6.2); }, // にっこりした後は長調の曲へ
    defaults: { ease: 'none' },
  });
  tl.to('.w-veil', { opacity: 1, duration: 1 })
    .to(lines[0], { opacity: 1, y: 0, stagger: 0.06, duration: 0.6 }, 0.3)
    .to(svg, { scale: 1, duration: 3 }, 0)
    // 薄目
    .to('.ge-lid.top', { attr: { y: -660 }, duration: 1.2, ease: 'power2.inOut' }, 1.6)
    .to('.ge-lid.bot', { attr: { y: 380 }, duration: 1.2, ease: 'power2.inOut' }, 1.6)
    .to(lines[0], { opacity: 0, y: -30, stagger: 0.02, duration: 0.5 }, 3)
    // 全開
    .to('.ge-lid.top', { attr: { y: -880 }, duration: 0.5, ease: 'expo.out' }, 3.6)
    .to('.ge-lid.bot', { attr: { y: 620 }, duration: 0.5, ease: 'expo.out' }, 3.6)
    .to('.ge-lashes', { opacity: 1, duration: 0.3 }, 3.6)
    .call(() => { if (!shook1) { shook1 = true; shake(22, 0.7); flash('#ff3b1f', 0.5); audio.sfx('boom'); } }, null, 3.65)
    .to(lines[1], { opacity: 1, y: 0, stagger: 0.04, duration: 0.4 }, 3.8)
    .to('.ge-pupil', { attr: { rx: 12 }, duration: 0.6 }, 4.2)
    .to(lines[1], { opacity: 0, scale: 1.4, stagger: 0.02, duration: 0.5 }, 5.2)
    // 閉じて……にっこり
    .to('.ge-lid.top', { attr: { y: -560 }, duration: 0.6, ease: 'power3.in' }, 5.6)
    .to('.ge-lid.bot', { attr: { y: 280 }, duration: 0.6, ease: 'power3.in' }, 5.6)
    .to('.ge-lashes', { opacity: 0, duration: 0.3 }, 5.8)
    .to('.ge-rim', { opacity: 0, duration: 0.4 }, 6)
    .set(happy, { opacity: 1 }, 6.2)
    .to(happy, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.out' }, 6.2)
    .to('.ge-blush', { opacity: 1, duration: 0.6 }, 6.6)
    .call(() => { if (!shook2) { shook2 = true; cursorFx.burst(innerWidth / 2, innerHeight / 2, 60, 340); audio.sfx('smile'); } }, null, 6.7)
    .to(lines[2], { opacity: 1, y: 0, stagger: 0.05, duration: 0.5 }, 6.8)
    .to(fr, { scale: 1, opacity: 1, duration: 0.6, stagger: 0.15, ease: 'back.out(2)' }, 7.2)
    .to('.w-veil', { opacity: 0.4, duration: 1 }, 7.6)
    .to({}, { duration: 1 });

  // 瞳が追いかけてくる
  const iris = svg.querySelector('.ge-iris');
  const ix = gsap.quickTo(iris, 'x', { duration: 0.8, ease: 'power3.out' });
  const iy = gsap.quickTo(iris, 'y', { duration: 0.8, ease: 'power3.out' });
  let active = false;
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: (s) => (active = s.isActive) });
  let er = null;
  addEventListener('scroll', () => (er = null), { passive: true });
  addEventListener('resize', () => (er = null));
  gsap.ticker.add(() => {
    if (!active) return;
    const r = er || (er = svg.getBoundingClientRect());
    const nx = clamp((mouse.x - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
    const ny = clamp((mouse.y - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    ix(nx * 170); iy(ny * 60);
  });

  // 吹き出し
  fr.forEach((m) => m.addEventListener('click', () => say(m, pick(['こいつ、照れ屋なんだ', '目力すごいでしょ', '怖がらせてごめんね', 'ほんとはいいやつだよ']))));
}

/* ======================================================
   SKILLS：ポーション棚 & 大釜
====================================================== */
const SKILLS = [
  { n: 'Skill A', ja: '仮の秘薬', lv: 92, c: '#8dff5a', shape: 'round' },
  { n: 'Skill B', ja: '仮の秘薬', lv: 78, c: '#6ef3ff', shape: 'tall' },
  { n: 'Skill C', ja: '仮の秘薬', lv: 85, c: '#ff4d6d', shape: 'heart' },
  { n: 'Skill D', ja: '仮の秘薬', lv: 64, c: '#c7a6ff', shape: 'square' },
  { n: 'Skill E', ja: '仮の秘薬', lv: 70, c: '#ffb347', shape: 'skull' },
  { n: 'Skill F', ja: '仮の秘薬', lv: 55, c: '#3fe0b0', shape: 'tall' },
];
const BOTTLE = {
  round: 'M40 30 H60 V52 C84 58 94 76 94 96 C94 122 74 140 50 140 C26 140 6 122 6 96 C6 76 16 58 40 52Z',
  tall: 'M38 20 H62 V44 C72 48 76 56 76 66 V130 C76 136 72 140 66 140 H34 C28 140 24 136 24 130 V66 C24 56 28 48 38 44Z',
  heart: 'M40 30 H60 V50 C64 50 70 46 78 50 C96 58 98 84 84 102 L50 140 L16 102 C2 84 4 58 22 50 C30 46 36 50 40 50Z',
  square: 'M40 28 H60 V46 H84 C88 46 90 48 90 52 V134 C90 138 88 140 84 140 H16 C12 140 10 138 10 134 V52 C10 48 12 46 16 46 H40Z',
  skull: 'M42 30 H58 V48 C82 50 92 68 92 88 C92 104 84 112 78 116 V134 C78 138 76 140 72 140 H28 C24 140 22 138 22 134 V116 C16 112 8 104 8 88 C8 68 18 50 42 48Z',
};

function initSkills() {
  const row = document.querySelector('.shelf-row');
  row.innerHTML = SKILLS.map((s, i) => `
    <div class="potion" data-i="${i}" style="--c:${s.c}" data-cursor="栓を抜く" tabindex="0" role="button" aria-label="${s.n} ${s.lv}%">
      <svg viewBox="0 0 100 150">
        <defs><clipPath id="pc${i}"><path d="${BOTTLE[s.shape]}"/></clipPath></defs>
        <g clip-path="url(#pc${i})">
          <rect width="100" height="150" fill="rgba(255,255,255,.06)"/>
          <g class="liquid" style="transform: translateY(150px)">
            <path class="wave" d="M-100 6 q12.5 -8 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V200 H-100Z" fill="${s.c}"/>
            <circle class="bub b1" cx="34" cy="40" r="3" fill="#fff" opacity=".5"/><circle class="bub b2" cx="60" cy="60" r="2" fill="#fff" opacity=".5"/><circle class="bub b3" cx="48" cy="30" r="2.5" fill="#fff" opacity=".5"/>
          </g>
        </g>
        <path d="${BOTTLE[s.shape]}" fill="none" stroke="#efe6d2" stroke-opacity=".75" stroke-width="3"/>
        <path d="M30 70 C28 90 30 110 36 124" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>
        <g class="cork"><rect x="38" y="10" width="24" height="24" rx="4" fill="#a8743f" stroke="#140b18" stroke-width="3"/><rect x="38" y="14" width="24" height="4" fill="#7a5028"/></g>
      </svg>
      <div class="p-label"><b>${s.n}</b><small>${s.ja}</small><span class="p-lv">${s.lv}%</span></div>
    </div>`).join('');

  const potions = [...row.querySelectorAll('.potion')];
  potions.forEach(autoPause);
  ScrollTrigger.create({
    trigger: row, start: 'top 80%', once: true,
    onEnter: () => {
      gsap.from(potions, { y: -260, rotate: () => rand(-40, 40), opacity: 0, duration: 1.1, ease: 'bounce.out', stagger: 0.1 });
      potions.forEach((p, i) => {
        const lv = SKILLS[i].lv;
        gsap.to(p.querySelector('.liquid'), { y: 150 - (150 - 30) * (lv / 100) - 10, duration: 2.2, delay: 0.6 + i * 0.12, ease: 'power2.out' });
        const lab = p.querySelector('.p-lv'); const o = { v: 0 };
        gsap.to(o, { v: lv, duration: 2.2, delay: 0.6 + i * 0.12, ease: 'power2.out', onUpdate: () => (lab.textContent = `${Math.round(o.v)}%`) });
      });
    },
  });
  potions.forEach((p) => {
    const pop = () => {
      const cork = p.querySelector('.cork');
      audio.sfx('pop');
      gsap.timeline().to(cork, { y: -90, rotate: rand(-200, 200), duration: 0.45, ease: 'power3.out', transformOrigin: '50% 50%' })
        .to(cork, { y: 0, rotate: 0, duration: 0.8, ease: 'bounce.out' });
      const r = p.getBoundingClientRect();
      const hue = { '#8dff5a': 100, '#6ef3ff': 185, '#ff4d6d': 350, '#c7a6ff': 265, '#ffb347': 35, '#3fe0b0': 160 }[SKILLS[+p.dataset.i].c];
      cursorFx.burst(r.left + r.width / 2, r.top + 20, 30, hue);
    };
    p.addEventListener('click', pop); p.addEventListener('keydown', (e) => e.key === 'Enter' && pop());
  });

  // 大釜
  const cw = document.querySelector('.cauldron-wrap');
  autoPause(cw);
  const bubbles = cw.querySelector('.cauldron-bubbles');
  for (let i = 0; i < 14; i++) {
    const b = document.createElement('i');
    b.style.left = `${rand(20, 80)}%`; b.style.setProperty('--d', `${rand(0, 3)}s`); b.style.setProperty('--s', `${rand(8, 22)}px`); b.style.setProperty('--dur', `${rand(1.8, 3.6)}s`);
    bubbles.appendChild(b);
  }
  let busy = false;
  const brew = () => {
    if (busy) return; busy = true;
    const k = pick(MONSTER_KEYS);
    audio.sfx('brew');
    const m = createMonster(k, { cls: 'brewed', label: false });
    cw.appendChild(m); trackEyes(m);
    gsap.timeline({ onComplete: () => { m.remove(); busy = false; } })
      .fromTo(m, { yPercent: 60, scale: 0.2, rotate: -30 }, { yPercent: -70, scale: 1, rotate: 0, duration: 0.8, ease: 'back.out(2)' })
      .add(() => { say(m, `${MONSTERS[k].name}だよ！ ${pick(MONSTERS[k].lines)}`, { dur: 2000 }); audio.voice(k); })
      .to(m, { yPercent: 60, scale: 0.2, rotate: 30, duration: 0.5, ease: 'back.in(2)' }, '+=2');
    shake(6, 0.3);
    const r = cw.querySelector('.cauldron').getBoundingClientRect();
    cursorFx.burst(r.left + r.width / 2, r.top + r.height * 0.25, 40, 100);
  };
  cw.addEventListener('click', brew);
}

/* ======================================================
   JOURNEY：ヒノタマが道をたどる
====================================================== */
const MILES = [
  { y: '20XX', t: '目覚め', d: '物語のはじまり（仮）。初めて呪文を唱えた日。' },
  { y: '20XX', t: '弟子入り', d: 'ここに学びの記録が入ります（仮）。' },
  { y: '20XX', t: '最初の召喚', d: '初めての案件・作品について（仮）。' },
  { y: '20XX', t: '仲間との出会い', d: 'チームや所属の話（仮）。怪物が増えた。' },
  { y: '20XX', t: '大いなる試練', d: '大きなプロジェクト・受賞歴など（仮）。' },
  { y: 'NOW', t: '夜会の主として', d: '現在の活動（仮）。扉はいつでも開いています。' },
];

function initJourney() {
  const wrap = document.querySelector('.path-wrap');
  const path = wrap.querySelector('.path-line');
  const ghostPath = wrap.querySelector('.path-ghost');
  const list = wrap.querySelector('.milestones');
  const walker = wrap.querySelector('.path-walker');
  walker.appendChild(createMonster('wisp', { label: false }));
  trackEyes(walker);

  const total = path.getTotalLength();
  const fracs = MILES.map((_, i) => 0.08 + (i / (MILES.length - 1)) * 0.84);
  list.innerHTML = MILES.map((m, i) => {
    const pt = path.getPointAtLength(total * fracs[i]);
    const side = pt.x > 300 ? 'l' : 'r';
    return `<li class="mile side-${side}" style="--x:${(pt.x / 600) * 100}%;--y:${(pt.y / 2000) * 100}%">
      <span class="lantern"><i></i></span>
      <div class="mile-card"><span class="mile-y">${m.y}</span><h3>${m.t}</h3><p>${m.d}</p></div>
    </li>`;
  }).join('');
  const miles = [...list.children];

  path.style.strokeDasharray = total; path.style.strokeDashoffset = total;
  void ghostPath;
  const st = { trigger: wrap, start: 'top 60%', end: 'bottom 60%', scrub: 0.8 };
  gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: st });
  gsap.to(walker, {
    ease: 'none',
    motionPath: { path, align: path, alignOrigin: [0.5, 0.75] },
    scrollTrigger: {
      ...st,
      onUpdate: (self) => {
        miles.forEach((m, i) => {
          const lit = self.progress >= fracs[i] - 0.01;
          if (lit !== m.classList.contains('lit')) {
            m.classList.toggle('lit', lit);
            if (lit) gsap.fromTo(m.querySelector('.mile-card'), { x: m.classList.contains('side-l') ? -60 : 60, opacity: 0, rotate: m.classList.contains('side-l') ? -4 : 4 }, { x: 0, opacity: 1, rotate: 0, duration: 0.9, ease: 'expo.out' });
          }
        });
      },
    },
  });
  gsap.set(list.querySelectorAll('.mile-card'), { opacity: 0 });
}

/* ======================================================
   CONTACT：封蝋の手紙 & 夜明け
====================================================== */
function initContact(lenis) {
  const env = document.querySelector('.envelope');
  const seal = env.querySelector('.seal');
  let opened = false;
  const open = () => {
    if (opened) return; opened = true;
    audio.sfx('seal');
    env.classList.add('opened');
    const r = seal.getBoundingClientRect();
    cursorFx.burst(r.left + r.width / 2, r.top + r.height / 2, 50, 350);
    shake(8, 0.3);
    gsap.timeline()
      .to(seal, { scale: 1.3, duration: 0.12 })
      .to(seal, { scale: 0, rotate: 140, opacity: 0, duration: 0.4, ease: 'back.in(2)' })
      .to(env.querySelector('.env-flap'), { rotateX: 180, duration: 0.7, ease: 'power3.inOut' }, '-=0.1')
      .set(env.querySelector('.env-flap'), { zIndex: 0 })
      .to(env.querySelector('.letter'), { yPercent: -62, duration: 1, ease: 'expo.out' })
      .from(env.querySelectorAll('.letter > *'), { opacity: 0, y: 14, stagger: 0.08, duration: 0.6 }, '-=0.6');
    farewellMs.forEach((m, i) => setTimeout(() => poke(m), i * 90));
  };
  env.addEventListener('click', open);

  gsap.from(env, { y: 200, rotate: -12, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: env, start: 'top 90%' } });

  // お見送り
  const fw = document.querySelector('.farewell');
  const farewellMs = ['bat', 'ghost', 'slime', 'cyclops', 'mushroom', 'octo', 'skull', 'wisp'].map((k) => {
    const m = createMonster(k, { cls: 'fw-m' }); m.setAttribute('data-cursor', 'つつく'); fw.appendChild(m); return m;
  });
  trackEyes(fw);
  fw.addEventListener('click', (e) => { const m = e.target.closest('.monster'); m && poke(m); });
  gsap.from(farewellMs, { yPercent: 120, duration: 1, ease: 'back.out(2)', stagger: 0.07, scrollTrigger: { trigger: fw, start: 'top 95%' } });

  // 最後まで来たら夜明け → あくび
  let yawned = false;
  ScrollTrigger.create({
    trigger: '.foot', start: 'top bottom', onEnter: () => {
      document.body.classList.add('dawn');
      if (yawned) return; yawned = true;
      farewellMs.forEach((m, i) => setTimeout(() => say(m, pick(['ふぁ〜あ…', 'おやすみ…', 'また来てね', 'もう朝か…', 'zzz…']), { dur: 3000 }), 400 + i * 160));
    },
    onLeaveBack: () => document.body.classList.remove('dawn'),
  });

  // コウモリ便
  document.querySelector('.to-top').addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('soiree:event', { detail: 'bats' }));
    lenis ? lenis.scrollTo(0, { duration: 2.6, easing: (t) => 1 - Math.pow(1 - t, 4) }) : scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ======================================================
   HUD：時計 & ろうそく
====================================================== */
function initHud() {
  const tEl = document.querySelector('.hc-time'), mEl = document.querySelector('.hc-msg');
  const tick = () => {
    const d = new Date();
    const hh = d.getHours(), mm = d.getMinutes();
    tEl.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    // 丑三つ時 = 2:00〜2:30
    const now = hh * 60 + mm; let target = 120; let diff = target - now; if (diff < 0) diff += 1440;
    if (now >= 120 && now < 150) mEl.textContent = '★ 只今、丑三つ時 ★';
    else mEl.textContent = `丑三つ時まで あと${Math.floor(diff / 60)}時間${diff % 60}分`;
  };
  tick(); setInterval(tick, 15000);

  ScrollTrigger.create({ trigger: '#hero', start: 'bottom 70%', onEnter: () => document.body.classList.add('past-hero'), onLeaveBack: () => document.body.classList.remove('past-hero') });
  const wax = document.querySelector('.candle-wax');
  const flame = document.querySelector('.candle');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (s) => { wax.style.transform = `scaleY(${1 - s.progress * 0.82})`; flame.style.setProperty('--p', s.progress); },
  });
}

export function initSections(lenis) {
  initHero();
  initMarquee(lenis);
  initAbout();
  initWorks(lenis);
  initWatcher();
  initSkills();
  initJourney();
  initContact(lenis);
  initHud();
  initSectionTracking(); // ピン留めセクションの後に作成（位置ずれ防止）
  void eyeOverride; void reduceMotion;
}
