// 予測不能な出来事：コウモリの群れ・稲妻・覗き見・流れ星・闇の目・パーティー
import { MONSTERS, MONSTER_KEYS, createMonster, monsterSVG } from './monsters.js';
import { rand, randi, pick, say, shake, flash, trackEyes, reduceMotion } from './utils.js';
import { audio } from './audio.js';

const layer = () => document.getElementById('events');
let lastEvent = 0;

function bats(n = randi(10, 18)) {
  const L = layer();
  audio.sfx('bats');
  const dir = Math.random() < 0.5 ? 1 : -1;
  const baseY = rand(0.1, 0.6) * innerHeight;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('div');
    b.className = 'ev-bat';
    b.innerHTML = monsterSVG('bat');
    const s = rand(28, 70);
    b.style.width = b.style.height = `${s}px`;
    L.appendChild(b);
    const y0 = baseY + rand(-120, 120);
    const dur = rand(2.2, 3.8);
    const startX = dir > 0 ? -100 - rand(0, 300) : innerWidth + 100 + rand(0, 300);
    const endX = dir > 0 ? innerWidth + 120 : -120;
    gsap.set(b, { x: startX, y: y0, scaleX: dir });
    const amp = rand(30, 90);
    gsap.to(b, { x: endX, duration: dur, ease: 'none', onComplete: () => b.remove() });
    gsap.to(b, { y: `+=${amp}`, duration: dur / 4, yoyo: true, repeat: 3, ease: 'sine.inOut' });
  }
}

function lightning() {
  const L = layer();
  audio.sfx('thunder');
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'ev-bolt');
  svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
  let x = rand(0.2, 0.8) * innerWidth, y = 0, d = `M${x} ${y}`;
  while (y < innerHeight * rand(0.6, 1)) { x += rand(-70, 70); y += rand(30, 80); d += ` L${x} ${y}`; }
  svg.innerHTML = `<path d="${d}" fill="none" stroke="#fff" stroke-width="4" /><path d="${d}" fill="none" stroke="#b9a8ff" stroke-width="14" opacity=".35"/>`;
  L.appendChild(svg);
  flash('#e8e2ff', 0.9);
  setTimeout(() => flash('#e8e2ff', 0.6), 140);
  shake(12, 0.5);
  gsap.to(svg, { opacity: 0, duration: 0.6, delay: 0.25, onComplete: () => svg.remove() });
  // 怪物たちがビクッ
  document.querySelectorAll('.monster svg').forEach((s) => {
    const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    gsap.fromTo(s, { y: 0 }, { y: -18, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out' });
  });
}

function peek() {
  const L = layer();
  const k = pick(MONSTER_KEYS);
  const side = pick(['left', 'right', 'bottom']);
  const m = createMonster(k, { cls: `ev-peek from-${side}`, label: false });
  L.appendChild(m); trackEyes(m);
  setTimeout(() => audio.voice(k), 700);
  if (side === 'bottom') m.style.left = `${rand(15, 75)}%`; else m.style.top = `${rand(25, 65)}%`;
  const prop = side === 'bottom' ? { yPercent: 100 } : side === 'left' ? { xPercent: -100, rotate: 90 } : { xPercent: 100, rotate: -90 };
  const shown = side === 'bottom' ? { yPercent: 35 } : side === 'left' ? { xPercent: -30, rotate: 90 } : { xPercent: 30, rotate: -90 };
  gsap.timeline({ onComplete: () => m.remove() })
    .fromTo(m, prop, { ...shown, duration: 0.7, ease: 'back.out(1.8)' })
    .add(() => say(m, pick(['……じー', 'あ、見つかった', `${MONSTERS[k].name}です、どうも`, 'お邪魔してます', 'いい作品だね…', 'しーっ、ナイショだよ']), { dur: 1800, side: side === 'bottom' ? 'top' : side === 'left' ? 'right' : 'left' }))
    .to(m, { ...prop, duration: 0.5, ease: 'back.in(1.8)' }, '+=2.2');
}

function ghostPass() {
  const L = layer();
  const g = createMonster('ghost', { cls: 'ev-ghost', label: false });
  L.appendChild(g); trackEyes(g);
  setTimeout(() => audio.voice('ghost'), 2500);
  const dir = Math.random() < 0.5 ? 1 : -1;
  const y = rand(0.15, 0.6) * innerHeight;
  gsap.set(g, { x: dir > 0 ? -220 : innerWidth + 20, y, scaleX: 1 });
  gsap.timeline({ onComplete: () => g.remove() })
    .to(g, { x: dir > 0 ? innerWidth + 20 : -220, duration: 7, ease: 'none' })
    .to(g, { y: y - 60, duration: 1.75, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
    .add(() => say(g, pick(['おっと失礼', '通り抜けまーす', 'ひゅ〜〜']), { dur: 1600 }), 2.5);
}

function shootingStar() {
  const L = layer();
  audio.sfx('twinkle');
  for (let i = 0; i < randi(1, 3); i++) {
    const s = document.createElement('div'); s.className = 'ev-star';
    L.appendChild(s);
    const x = rand(0.1, 0.9) * innerWidth, y = rand(0, 0.3) * innerHeight;
    gsap.fromTo(s, { x, y, opacity: 0, rotate: 155 }, { x: x - 600, y: y + 300, opacity: 1, duration: 1.1, delay: i * 0.3, ease: 'power2.in', onComplete: () => s.remove() });
  }
}

function eyesInDark() {
  const L = layer();
  audio.sfx('eyes');
  const n = randi(8, 16);
  for (let i = 0; i < n; i++) {
    const e = document.createElement('div'); e.className = 'ev-eyes';
    const edge = Math.random();
    e.style.left = `${edge < 0.5 ? rand(1, 18) : rand(80, 96)}%`;
    e.style.top = `${rand(10, 88)}%`;
    e.style.setProperty('--sz', `${rand(0.6, 1.6)}`);
    e.style.setProperty('--hue', pick(['#ffde5a', '#ff5a3d', '#8dff5a', '#6ef3ff', '#c7a6ff']));
    L.appendChild(e);
    gsap.timeline({ delay: rand(0, 1.2), onComplete: () => e.remove() })
      .fromTo(e, { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: 1, duration: 0.18 })
      .to(e, { scaleY: 0.1, duration: 0.08, yoyo: true, repeat: 1 }, `+=${rand(0.4, 1.2)}`)
      .to(e, { scaleY: 0, opacity: 0, duration: 0.2 }, `+=${rand(0.6, 1.6)}`);
  }
}

const EVENTS = { bats, lightning, peek, ghostPass, shootingStar, eyesInDark };
const WEIGHTED = ['bats', 'bats', 'peek', 'peek', 'peek', 'ghostPass', 'ghostPass', 'shootingStar', 'shootingStar', 'eyesInDark', 'lightning'];

export function trigger(name) {
  if (document.body.classList.contains('menu-open')) return;
  (EVENTS[name] || EVENTS[pick(WEIGHTED)])();
  lastEvent = performance.now();
}

/* ---------- パーティーモード ---------- */
function party() {
  const on = document.body.classList.toggle('party');
  if (!on) { audio.party(0); return; }
  audio.party(12000); // BGMもテンポアップ
  audio.sfx('fanfare');
  flash('#ff5ad1', 0.4);
  shake(10, 0.4);
  confetti();
  bats(24);
  document.querySelectorAll('.monster').forEach((m, i) => {
    const r = m.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    setTimeout(() => say(m, pick(['パーティーだ！', 'イェーイ！', '踊ろう！', '♪〜', 'カタカタカタ！']), { dur: 2200 }), i * 60);
  });
  setTimeout(() => document.body.classList.remove('party'), 12000);
}

function confetti() {
  const cv = document.getElementById('confetti');
  const ctx = cv.getContext('2d');
  cv.width = innerWidth; cv.height = innerHeight; cv.style.display = 'block';
  const glyphs = ['✦', '☾', '★', '♥', '☠', '✧', '🦴', '🍬', '🕯', '🎃'];
  const cols = ['#ff9a3d', '#8dff5a', '#c7a6ff', '#6ef3ff', '#ff4d6d', '#ffde5a'];
  const ps = Array.from({ length: 180 }, () => ({
    x: innerWidth / 2 + rand(-80, 80), y: innerHeight + 20, vx: rand(-9, 9), vy: rand(-26, -12), r: rand(0, 6.28), vr: rand(-0.2, 0.2), s: rand(14, 30), g: pick(glyphs), c: pick(cols),
  }));
  let t0 = performance.now();
  const loop = (now) => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ps.forEach((p) => {
      p.vy += 0.45; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.font = `${p.s}px serif`; ctx.textAlign = 'center'; ctx.fillText(p.g, 0, 0); ctx.restore();
    });
    if (now - t0 < 4500) requestAnimationFrame(loop); else { ctx.clearRect(0, 0, cv.width, cv.height); cv.style.display = 'none'; }
  };
  requestAnimationFrame(loop);
}

export function initEvents() {
  document.addEventListener('soiree:event', (e) => trigger(e.detail));

  // 合言葉
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let buf = [];
  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    buf.push(e.key.length === 1 ? e.key.toLowerCase() : e.key); buf = buf.slice(-10);
    if (buf.slice(-5).join('') === 'party' || buf.join(',') === KONAMI.join(',')) { buf = []; party(); }
  });

  if (reduceMotion) return;

  // ランダムに出来事が起こる
  const schedule = () => setTimeout(() => {
    if (!document.hidden && performance.now() - lastEvent > 12000) trigger();
    schedule();
  }, rand(14000, 26000));
  setTimeout(schedule, 6000);

  // 放置していると闇の中に目が…
  let idle;
  const resetIdle = () => { clearTimeout(idle); idle = setTimeout(() => { trigger('eyesInDark'); resetIdle(); }, 15000); };
  ['pointermove', 'keydown', 'wheel', 'touchstart'].forEach((ev) => addEventListener(ev, resetIdle, { passive: true }));
  resetIdle();
}
