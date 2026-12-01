// 背景キャンバス：空のグラデーション・星・霧・火の粉
// 軽量化：グラデーションは毎フレーム生成せずスプライト化、霧は低解像度バッファに描いて拡大
import { mouse, rand, reduceMotion } from './utils.js';

export const theme = {
  // 空（上・下）
  tr: 7, tg: 4, tb: 12, br: 34, bg: 17, bb: 60,
  // 火の粉・霧
  er: 255, eg: 140, eb: 60, fr: 120, fg: 80, fb: 180, fogA: 0.07, starA: 1, speed: 1,
};

// 端末の余力に応じて品質を落とす
const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || innerWidth < 760;

export function initSky() {
  const cv = document.getElementById('sky');
  const ctx = cv.getContext('2d', { alpha: false });
  let W, H, DPR;
  const stars = [], embers = [], fogs = [];

  // 霧用の低解像度バッファ
  const fogCv = document.createElement('canvas');
  const fctx = fogCv.getContext('2d');
  const FOG_SCALE = 0.125;

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, lowPower ? 1 : 1.25);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fogCv.width = Math.max(1, Math.round(W * FOG_SCALE)); fogCv.height = Math.max(1, Math.round(H * FOG_SCALE));
    skyKey = '';
  }

  const area = innerWidth * innerHeight;
  const nStars = Math.min(lowPower ? 120 : 200, Math.round(area / 7000));
  for (let i = 0; i < nStars; i++) stars.push({ x: Math.random(), y: Math.random(), z: rand(0.15, 1), p: rand(0, 6.28), s: rand(0.4, 1.6) });
  const nEmbers = reduceMotion ? 0 : Math.min(lowPower ? 30 : 60, Math.round(area / 22000));
  for (let i = 0; i < nEmbers; i++) embers.push(newEmber(true));
  for (let i = 0; i < (lowPower ? 5 : 7); i++) fogs.push({ x: Math.random(), y: rand(0.35, 1.05), r: rand(0.25, 0.55), vx: rand(-0.012, 0.012), p: rand(0, 6.28) });

  function newEmber(anyY) {
    return { x: rand(0, innerWidth), y: anyY ? rand(0, innerHeight) : innerHeight + 10, vx: 0, vy: -rand(0.2, 0.9), s: rand(0.6, 2.4), p: rand(0, 6.28) };
  }

  // 火の粉スプライト（色が変わった時だけ作り直す）
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const sctx = sprite.getContext('2d');
  let spriteKey = '';
  function updateSprite() {
    const r = theme.er | 0, g = theme.eg | 0, b = theme.eb | 0;
    const key = `${r >> 3},${g >> 3},${b >> 3}`;
    if (key === spriteKey) return;
    spriteKey = key;
    sctx.clearRect(0, 0, 64, 64);
    const gr = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,200,0.9)');
    gr.addColorStop(0.35, `rgba(${r},${g},${b},0.55)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    sctx.fillStyle = gr; sctx.fillRect(0, 0, 64, 64);
  }

  // 空のグラデーション（色が変わった時だけ作り直す）
  let skyGrad = null, skyKey = '';
  function updateSky() {
    const key = `${theme.tr | 0},${theme.tg | 0},${theme.tb | 0},${theme.br | 0},${theme.bg | 0},${theme.bb | 0}`;
    if (key === skyKey) return;
    skyKey = key;
    skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, `rgb(${theme.tr | 0},${theme.tg | 0},${theme.tb | 0})`);
    skyGrad.addColorStop(1, `rgb(${theme.br | 0},${theme.bg | 0},${theme.bb | 0})`);
  }

  resize();
  addEventListener('resize', resize);

  let scrollY = window.scrollY;
  window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

  let last = performance.now(), frameNo = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(50, now - last) / 16.67; last = now;
    const t = now / 1000;
    frameNo++;

    updateSky();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, H);

    // 星
    if (theme.starA > 0.01) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#e8e4ff';
      const mx = (mouse.x - W / 2) * -0.012;
      for (const s of stars) {
        const y = ((s.y * H - scrollY * 0.06 * s.z) % H + H) % H;
        const tw = 0.55 + 0.45 * Math.sin(t * (1 + s.z * 2) + s.p);
        ctx.globalAlpha = tw * s.z * theme.starA;
        const sz = s.s * s.z * 1.6;
        ctx.fillRect(s.x * W + mx * s.z, y, sz, sz);
      }
    }

    // 霧：低解像度バッファを2フレームに1回更新して拡大描画
    if (frameNo % 2 === 0) {
      const fw = fogCv.width, fh = fogCv.height;
      fctx.clearRect(0, 0, fw, fh);
      for (const f of fogs) {
        f.x += f.vx * 0.032 * dt * theme.speed;
        if (f.x < -0.6) f.x = 1.6; if (f.x > 1.6) f.x = -0.6;
        const cx = f.x * fw, cy = f.y * fh + Math.sin(t * 0.3 + f.p) * 20 * FOG_SCALE, r = f.r * Math.max(fw, fh);
        const g = fctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgba(${theme.fr | 0},${theme.fg | 0},${theme.fb | 0},${theme.fogA})`);
        g.addColorStop(1, `rgba(${theme.fr | 0},${theme.fg | 0},${theme.fb | 0},0)`);
        fctx.fillStyle = g; fctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(fogCv, 0, 0, W, H);

    // 火の粉（スプライトを drawImage）
    if (embers.length) {
      updateSprite();
      ctx.globalCompositeOperation = 'lighter';
      const mx = mouse.x, my = mouse.y;
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        const dx = e.x - mx, dy = e.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 19600) { const d = Math.sqrt(d2) || 1; const f = (1 - d / 140) * 0.6; e.vx += (dx / d) * f; e.vy += (dy / d) * f * 0.5; }
        e.vx *= 0.94; e.vy = e.vy * 0.97 - 0.03;
        e.x += (e.vx + Math.sin(t * 1.3 + e.p) * 0.35) * dt * theme.speed;
        e.y += e.vy * dt * theme.speed;
        if (e.y < -20 || e.x < -40 || e.x > W + 40) { embers[i] = newEmber(false); continue; }
        const r = e.s * 3.2;
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 6 + e.p);
        ctx.drawImage(sprite, e.x - r, e.y - r, r * 2, r * 2);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}
