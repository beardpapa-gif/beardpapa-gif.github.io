// 背景キャンバス：星・霧・火の粉
import { mouse, rand, reduceMotion } from './utils.js';

export const theme = { er: 255, eg: 140, eb: 60, fr: 120, fg: 80, fb: 180, fogA: 0.07, starA: 1, speed: 1 };

export function initSky() {
  const cv = document.getElementById('sky');
  const ctx = cv.getContext('2d');
  let W, H, DPR;
  const stars = [], embers = [], fogs = [];

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  const area = innerWidth * innerHeight;
  const nStars = Math.min(260, Math.round(area / 6000));
  for (let i = 0; i < nStars; i++) stars.push({ x: Math.random(), y: Math.random(), z: rand(0.15, 1), p: rand(0, 6.28), s: rand(0.4, 1.6) });
  const nEmbers = reduceMotion ? 0 : Math.min(80, Math.round(area / 18000));
  for (let i = 0; i < nEmbers; i++) embers.push(newEmber(true));
  for (let i = 0; i < 9; i++) fogs.push({ x: Math.random(), y: rand(0.35, 1.05), r: rand(0.25, 0.55), vx: rand(-0.012, 0.012), p: rand(0, 6.28) });

  function newEmber(anyY) {
    return { x: rand(0, innerWidth), y: anyY ? rand(0, innerHeight) : innerHeight + 10, vx: 0, vy: -rand(0.2, 0.9), s: rand(0.6, 2.4), p: rand(0, 6.28), life: 1 };
  }

  let scrollY = 0;
  window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last) / 16.67; last = now;
    const t = now / 1000;
    ctx.clearRect(0, 0, W, H);

    // stars
    ctx.globalCompositeOperation = 'lighter';
    if (theme.starA > 0.01) {
      for (const s of stars) {
        const y = ((s.y * H - scrollY * 0.06 * s.z) % H + H) % H;
        const x = s.x * W + (mouse.x - W / 2) * -0.012 * s.z;
        const tw = 0.55 + 0.45 * Math.sin(t * (1 + s.z * 2) + s.p);
        ctx.globalAlpha = tw * s.z * theme.starA;
        ctx.fillStyle = '#e8e4ff';
        ctx.fillRect(x, y, s.s * s.z * 1.6, s.s * s.z * 1.6);
      }
    }

    // fog
    ctx.globalCompositeOperation = 'source-over';
    for (const f of fogs) {
      f.x += f.vx * 0.016 * dt * theme.speed;
      if (f.x < -0.6) f.x = 1.6; if (f.x > 1.6) f.x = -0.6;
      const cx = f.x * W, cy = f.y * H + Math.sin(t * 0.3 + f.p) * 20, r = f.r * Math.max(W, H);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(${theme.fr},${theme.fg},${theme.fb},${theme.fogA})`);
      g.addColorStop(1, `rgba(${theme.fr},${theme.fg},${theme.fb},0)`);
      ctx.globalAlpha = 1; ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    // embers
    ctx.globalCompositeOperation = 'lighter';
    const er = theme.er | 0, eg = theme.eg | 0, eb = theme.eb | 0;
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      const dx = e.x - mouse.x, dy = e.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 140 * 140) { const d = Math.sqrt(d2) || 1; const f = (1 - d / 140) * 0.6; e.vx += (dx / d) * f; e.vy += (dy / d) * f * 0.5; }
      e.vx *= 0.94; e.vy = e.vy * 0.97 + -0.03;
      e.x += (e.vx + Math.sin(t * 1.3 + e.p) * 0.35) * dt * theme.speed;
      e.y += e.vy * dt * theme.speed;
      if (e.y < -20 || e.x < -40 || e.x > W + 40) embers[i] = newEmber(false);
      const fl = 0.6 + 0.4 * Math.sin(t * 6 + e.p);
      const r = e.s * 3.2;
      const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r);
      g.addColorStop(0, `rgba(255,240,200,${0.9 * fl})`);
      g.addColorStop(0.35, `rgba(${er},${eg},${eb},${0.55 * fl})`);
      g.addColorStop(1, `rgba(${er},${eg},${eb},0)`);
      ctx.globalAlpha = 1; ctx.fillStyle = g;
      ctx.fillRect(e.x - r, e.y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
