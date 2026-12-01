export const rand = (a, b) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** 共有マウス座標 */
export const mouse = { x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0, moved: false };
window.addEventListener('pointermove', (e) => {
  mouse.vx = e.clientX - mouse.x; mouse.vy = e.clientY - mouse.y;
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = true;
}, { passive: true });

/** テキストを1文字ずつ span に分割 */
export function splitChars(el) {
  if (el.dataset.splitDone) return el.querySelectorAll('.ch');
  const text = el.textContent;
  el.setAttribute('aria-label', text.trim());
  el.innerHTML = [...text].map((c) => c === ' '
    ? '<span class="ch sp" aria-hidden="true">&nbsp;</span>'
    : `<span class="ch" aria-hidden="true">${c}</span>`).join('');
  el.dataset.splitDone = '1';
  return el.querySelectorAll('.ch');
}

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ☾✦†';
/** ルーン文字からのスクランブル解読 */
export function scramble(el, { duration = 1.1, delay = 0 } = {}) {
  const final = el.dataset.final || el.textContent;
  el.dataset.final = final;
  const start = performance.now() + delay * 1000;
  const len = final.length;
  return new Promise((res) => {
    const tick = (now) => {
      const t = clamp((now - start) / (duration * 1000), 0, 1);
      if (now < start) { requestAnimationFrame(tick); return; }
      let out = '';
      for (let i = 0; i < len; i++) {
        const reveal = i / len < t * 1.15 - 0.1;
        out += reveal || final[i] === ' ' ? final[i] : RUNES[Math.floor(Math.random() * RUNES.length)];
      }
      el.textContent = out;
      if (t < 1) requestAnimationFrame(tick); else { el.textContent = final; res(); }
    };
    requestAnimationFrame(tick);
  });
}

/** モンスターの吹き出し */
export function say(target, text, { dur = 2600, side = 'top' } = {}) {
  let b = target.querySelector(':scope > .bubble');
  if (!b) { b = document.createElement('span'); b.className = 'bubble'; target.appendChild(b); }
  b.dataset.side = side;
  b.textContent = text;
  clearTimeout(b._t);
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  b._t = setTimeout(() => b.classList.remove('show'), dur);
}

/** 画面シェイク
 *  #main に transform を掛けると pin（position:fixed）が壊れるため、
 *  画面内のセクション子要素へ独立プロパティ translate で揺れを与える */
let shakeRaf = 0;
export function shake(power = 10, dur = 0.5) {
  if (reduceMotion) return;
  cancelAnimationFrame(shakeRaf);
  const sel = '#main > .sec > :not(.pin-spacer), .works-pin > *, .watcher-pin > *, #main > .marquees, #events';
  const els = [...document.querySelectorAll(sel)].filter((el) => {
    const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight;
  });
  const t0 = performance.now();
  const step = (now) => {
    const t = (now - t0) / (dur * 1000);
    if (t >= 1) { els.forEach((el) => (el.style.translate = '')); return; }
    const p = power * (1 - t);
    const x = rand(-p, p).toFixed(1), y = rand(-p, p).toFixed(1);
    els.forEach((el) => (el.style.translate = `${x}px ${y}px`));
    shakeRaf = requestAnimationFrame(step);
  };
  shakeRaf = requestAnimationFrame(step);
}

/** 画面フラッシュ */
export function flash(color = '#fff', strength = 0.85) {
  const el = document.querySelector('.fx-flash');
  window.gsap.fromTo(el, { opacity: strength, background: color }, { opacity: 0, duration: 0.6, ease: 'power2.out' });
}

/* ---------- 目玉トラッキング ---------- */
const watched = new Set();
const io = new IntersectionObserver((ents) => {
  ents.forEach((e) => e.isIntersecting ? watched.add(e.target) : watched.delete(e.target));
  rectsDirty = true;
}, { rootMargin: '100px' });

/** コンテナ内のモンスターの瞳をカーソル追従させる */
export function trackEyes(root) {
  root.querySelectorAll('.m-eye').forEach((eyeEl) => {
    if (eyeEl._tracked) return;
    eyeEl._tracked = true;
    eyeEl._pupil = eyeEl.querySelector('.m-pupil');
    eyeEl._max = parseFloat(eyeEl._pupil.dataset.max) || 4;
    eyeEl._cur = { x: 0, y: 0 };
    io.observe(eyeEl);
  });
}

export const eyeOverride = { target: null }; // {x,y} を入れると全員がそこを見る

// 位置の計測（getBoundingClientRect）は強制レイアウトを起こすため、
// スクロール・リサイズ時と数フレームに1回だけ行い、結果をキャッシュする
let rectsDirty = true, frameNo = 0;
addEventListener('scroll', () => (rectsDirty = true), { passive: true });
addEventListener('resize', () => (rectsDirty = true));

function eyeLoop() {
  requestAnimationFrame(eyeLoop);
  if (!watched.size) return;
  frameNo++;
  if (rectsDirty || frameNo % 10 === 0) {
    watched.forEach((e) => {
      const r = e.getBoundingClientRect();
      e._cx = r.left + r.width / 2; e._cy = r.top + r.height / 2; e._ok = r.width > 0;
    });
    rectsDirty = false;
  }
  const tx = eyeOverride.target ? eyeOverride.target.x : mouse.x;
  const ty = eyeOverride.target ? eyeOverride.target.y : mouse.y;
  watched.forEach((e) => {
    if (!e._ok) return;
    const dx = tx - e._cx, dy = ty - e._cy;
    const dist = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, dist / 220);
    const gx = (dx / dist) * e._max * k, gy = (dy / dist) * e._max * k;
    const nx = e._cur.x + (gx - e._cur.x) * 0.2, ny = e._cur.y + (gy - e._cur.y) * 0.2;
    if (Math.abs(nx - e._cur.x) < 0.01 && Math.abs(ny - e._cur.y) < 0.01) return; // 静止中は書き込まない
    e._cur.x = nx; e._cur.y = ny;
    e._pupil.setAttribute('transform', `translate(${nx.toFixed(2)} ${ny.toFixed(2)})`);
  });
}
requestAnimationFrame(eyeLoop);

/* ---------- 画面外のCSSアニメーションを一時停止 ---------- */
const pauseIO = new IntersectionObserver((ents) => {
  ents.forEach((e) => e.target.classList.toggle('anim-off', !e.isIntersecting));
}, { rootMargin: '80px' });
/** 要素（モンスター・ポーション等）が画面外の間はアニメーションを止める */
export function autoPause(el) { pauseIO.observe(el); }
