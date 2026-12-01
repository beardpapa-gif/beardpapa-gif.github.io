// ヒノタマ・カーソル + 炎の軌跡
import { mouse, rand, finePointer, reduceMotion } from './utils.js';

export const cursorFx = { burst: () => {} };

export function initCursor() {
  if (!finePointer) { document.getElementById('cursor').remove(); document.getElementById('trail').remove(); return; }
  document.documentElement.classList.add('has-cursor');
  const el = document.getElementById('cursor');
  const label = el.querySelector('.c-label');
  const cv = document.getElementById('trail');
  const ctx = cv.getContext('2d');
  let W, H, DPR;
  const resize = () => { DPR = 1; /* 炎はぼけていて良いので等倍で十分 */ W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); };
  resize(); addEventListener('resize', resize);

  const pos = { x: mouse.x, y: mouse.y };
  const parts = [];
  let hue = 190; // 青白い炎 → ホバー時は橙に

  const setX = gsap.quickSetter(el, 'x', 'px');
  const setY = gsap.quickSetter(el, 'y', 'px');

  let hoverEl = null;
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-cursor], a, button');
    if (t === hoverEl) return;
    hoverEl = t;
    if (t) {
      el.classList.add('is-hover');
      label.textContent = t.dataset.cursor || '';
      el.classList.toggle('has-label', !!t.dataset.cursor);
    } else {
      el.classList.remove('is-hover', 'has-label');
      label.textContent = '';
    }
  });
  document.addEventListener('pointerdown', (e) => { el.classList.add('is-down'); burst(e.clientX, e.clientY, 18); });
  document.addEventListener('pointerup', () => el.classList.remove('is-down'));
  document.addEventListener('pointerleave', () => el.classList.add('is-gone'));
  document.addEventListener('pointerenter', () => el.classList.remove('is-gone'));

  function burst(x, y, n = 24, h) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), sp = rand(1.5, 6);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 1, s: rand(2, 6), h: h ?? hue + rand(-20, 20) });
    }
  }
  cursorFx.burst = burst;

  let lastT = performance.now(), drawn = false;
  function frame(now) {
    const dt = Math.min(50, now - lastT) / 16.67; lastT = now;
    pos.x += (mouse.x - pos.x) * 0.35; pos.y += (mouse.y - pos.y) * 0.35;
    setX(pos.x); setY(pos.y);

    const targetHue = hoverEl ? 28 : 190;
    hue += (targetHue - hue) * 0.08;
    const sp = Math.min(40, Math.hypot(mouse.vx, mouse.vy));
    mouse.vx *= 0.8; mouse.vy *= 0.8;
    if (!reduceMotion) {
      const n = sp > 0.5 ? Math.min(3, 1 + sp / 10) : 0; // 止まっている時は出さない
      for (let i = 0; i < n; i++) parts.push({ x: pos.x + rand(-3, 3), y: pos.y + rand(-3, 3), vx: rand(-0.4, 0.4), vy: rand(-1.6, -0.4), life: 1, s: rand(2, 5) + sp * 0.05, h: hue + rand(-15, 15) });
    }

    if (!parts.length && !drawn) { requestAnimationFrame(frame); return; }
    ctx.clearRect(0, 0, W, H);
    drawn = parts.length > 0;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= 0.035 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 0.03 * dt; p.vx *= 0.97;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      const r = p.s * (0.4 + p.life);
      ctx.fillStyle = `hsla(${p.h},100%,${55 + p.life * 25}%,${p.life * 0.5})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
    if (parts.length > 220) parts.splice(0, parts.length - 220);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
