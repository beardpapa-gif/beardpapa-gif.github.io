// BGM & 効果音 — Web Audio API でその場で合成（音声ファイルなし）
//
// 曲のコンセプト：「暗いけれど、住人たちは陽気」
//  ・土台は D短調の3拍子ワルツ（オルゴール旋律 + ピチカート低音 + くぐもったオルガン）
//  ・Bフレーズは平行調のF長調寄りで跳ねる旋律 → 怪物たちの明るさ
//  ・小節の終わりに高いチェレスタの「きらり」、怪物ごとの鳴き声で陽気さを足す
//  ・セクションごとに編曲（テンポ・楽器・音数）が変わる

const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);
const VOL = 0.55;
const PREF_KEY = 'soiree-sound';

/* ---------- 和音とフレーズ ---------- */
// [ベース音, [和音構成音]]
const CH = {
  Dm: [38, [62, 65, 69]], Gm: [43, [62, 67, 70]], A7: [45, [61, 64, 67]], Bb: [46, [62, 65, 70]],
  F: [41, [60, 65, 69]], C: [36, [60, 64, 67]], D: [38, [62, 66, 69]], G: [43, [62, 67, 71]], A: [45, [61, 64, 69]],
};
// 旋律は [8分音符位置(0-5), MIDI音, 長さ(8分音符)]
const PHRASES = {
  // A：不気味なワルツ（D短調・導音C#で怪しく）
  A: {
    ch: ['Dm', 'Dm', 'Gm', 'A7', 'Dm', 'Bb', 'A7', 'Dm'],
    mel: [
      [[0, 69, 2], [2, 74, 1], [3, 77, 1], [4, 76, 1], [5, 74, 1]],
      [[0, 73, 2], [2, 74, 1], [3, 76, 1], [4, 77, 2]],
      [[0, 79, 2], [2, 77, 1], [3, 76, 1], [4, 74, 1], [5, 70, 1]],
      [[0, 69, 2], [2, 73, 1], [3, 76, 1], [4, 79, 2]],
      [[0, 77, 2], [2, 76, 1], [3, 77, 1], [4, 81, 2]],
      [[0, 82, 2], [2, 81, 1], [3, 79, 1], [4, 77, 2]],
      [[0, 76, 1], [1, 73, 1], [2, 69, 1], [3, 73, 1], [4, 76, 1], [5, 79, 1]],
      [[0, 74, 2], [2, 69, 2], [4, 62, 2]],
    ],
  },
  // B：住人たちのダンス（F長調寄りで跳ねる）
  B: {
    ch: ['F', 'C', 'Dm', 'A7', 'Bb', 'F', 'A7', 'Dm'],
    mel: [
      [[0, 72, 1], [1, 77, 1], [2, 81, 2], [4, 84, 2]],
      [[0, 82, 1], [1, 81, 1], [2, 79, 2], [4, 76, 2]],
      [[0, 77, 1], [1, 81, 1], [2, 86, 2], [4, 81, 2]],
      [[0, 79, 1], [1, 77, 1], [2, 76, 2], [4, 73, 2]],
      [[0, 74, 1], [1, 77, 1], [2, 82, 2], [4, 86, 2]],
      [[0, 84, 1], [1, 81, 1], [2, 77, 2], [4, 72, 2]],
      [[0, 82, 1], [1, 79, 1], [2, 76, 1], [3, 79, 1], [4, 85, 2]],
      [[0, 86, 2], [2, 81, 1], [3, 77, 1], [4, 74, 2]],
    ],
  },
  // M：「友達になって」の長調（巨大な目が笑った後・夜明け）
  M: {
    ch: ['D', 'G', 'A', 'D'],
    mel: [
      [[0, 78, 1], [1, 81, 1], [2, 86, 2], [4, 81, 2]],
      [[0, 83, 1], [1, 79, 1], [2, 74, 2], [4, 79, 2]],
      [[0, 73, 1], [1, 76, 1], [2, 81, 2], [4, 85, 2]],
      [[0, 86, 4], [4, 74, 2]],
    ],
  },
};

/* ---------- セクションごとの編曲 ---------- */
// lv: 各パートの音量（0で鳴らさない）
const SCENES = {
  night:   { tempo: 132, seq: ['A', 'A', 'B', 'A'], mel: 'box', sparkle: true, lv: { melody: 1, bass: 1, stab: 1, pad: 0.6, perc: 0.7, drone: 0, heart: 0 } },
  violet:  { tempo: 116, seq: ['A', 'B'], mel: 'celesta', sparkle: true, lv: { melody: 0.9, bass: 0.8, stab: 0, pad: 0.9, perc: 0.3, drone: 0, heart: 0 } },
  crimson: { tempo: 140, seq: ['A', 'B', 'A', 'A'], mel: 'box', clatter: true, lv: { melody: 1, bass: 1, stab: 1, pad: 0.4, perc: 1, drone: 0, heart: 0 } },
  abyss:   { tempo: 60, seq: null, lv: { melody: 0, bass: 0, stab: 0, pad: 0, perc: 0, drone: 1, heart: 1 } },
  smile:   { tempo: 104, seq: ['M'], mel: 'celesta', sparkle: true, lv: { melody: 1, bass: 0.6, stab: 0, pad: 0.8, perc: 0, drone: 0.25, heart: 0 } },
  toxic:   { tempo: 144, seq: ['B', 'A'], mel: 'box', bubbles: true, lv: { melody: 0.9, bass: 1, stab: 0.8, pad: 0.3, perc: 0.6, drone: 0, heart: 0 } },
  deepsea: { tempo: 96, seq: ['A', 'B'], mel: 'celesta', sparse: true, lv: { melody: 0.8, bass: 0.7, stab: 0, pad: 1, perc: 0, drone: 0.3, heart: 0 } },
  dawn:    { tempo: 88, seq: ['B', 'M'], mel: 'celesta', sparkle: true, lv: { melody: 0.9, bass: 0.5, stab: 0.3, pad: 0.9, perc: 0, drone: 0, heart: 0 } },
  party:   { tempo: 168, seq: ['A', 'B'], mel: 'box', sparkle: true, bubbles: true, clatter: true, lv: { melody: 1, bass: 1, stab: 1, pad: 0.5, perc: 1, drone: 0, heart: 0 } },
};
const BASE = { melody: 1, bass: 0.9, stab: 0.8, pad: 1, perc: 0.5, drone: 0.5, heart: 1 };

/* ---------- エンジン ---------- */
let ctx = null, master, musicBus, sfxBus, delay, noiseBuf;
const bus = {};
let on = false, musicAllowed = false, schedTimer = 0;
const listeners = new Set();

function createCtx() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = 0;
  master.connect(comp).connect(ctx.destination);

  // 残響（ノイズから作るインパルス応答）
  const reverb = ctx.createConvolver();
  const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  reverb.buffer = ir;
  const revOut = gain(master, 0.5); reverb.connect(revOut);

  // オルゴール用ディレイ
  delay = ctx.createDelay(2); delay.delayTime.value = 0.68;
  const fb = gain(delay, 0.28); delay.connect(fb);
  delay.connect(gain(master, 0.22));

  musicBus = gain(master, 0.9); musicBus.connect(gain(reverb, 0.3));
  sfxBus = gain(master, 0.85); sfxBus.connect(gain(reverb, 0.25));
  for (const k of Object.keys(BASE)) bus[k] = gain(musicBus, 0);
  bus.melody.connect(gain(delay, 0.3));

  // ノイズ素材
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  // 地の底のドローン（常時鳴らし、音量はバスで制御）
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 3; lp.connect(bus.drone);
  [[26, -6], [33, 5], [38, 0], [39, 0]].forEach(([m, d], i) => {
    const o = ctx.createOscillator(); o.type = i === 3 ? 'sine' : 'sawtooth'; o.frequency.value = NOTE(m); o.detune.value = d;
    const g = gain(lp, i === 3 ? 0.06 : 0.22); o.connect(g); o.start();
  });
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = gain(lp.frequency, 160); lfo.connect(lg); lfo.start();

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (on) ctx.resume();
  });
}

function gain(dest, v = 1) { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g; }
function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function osc(type, f, t, stop, dest) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  o.connect(dest); o.start(t); o.stop(stop); return o;
}
function noise(t, dur, dest, offset = Math.random()) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.connect(dest); s.start(t, offset); s.stop(t + dur); return s;
}
function filt(type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; }

/* ---------- 楽器 ---------- */
const I = {
  box(t, m, v, dest) { // オルゴール
    const f = NOTE(m);
    const g = gain(dest, 0); env(g, t, 0.004, 0.2 * v, 1.5); osc('sine', f, t, t + 1.6, g);
    const g2 = gain(dest, 0); env(g2, t, 0.002, 0.05 * v, 0.3); osc('sine', f * 4.01, t, t + 0.35, g2);
    const g3 = gain(dest, 0); env(g3, t, 0.003, 0.05 * v, 0.7); osc('triangle', f * 2, t, t + 0.8, g3);
  },
  celesta(t, m, v, dest) { // チェレスタ（柔らかい鐘）
    const f = NOTE(m);
    const g = gain(dest, 0); env(g, t, 0.006, 0.17 * v, 2.2); osc('sine', f, t, t + 2.3, g);
    const g2 = gain(dest, 0); env(g2, t, 0.004, 0.045 * v, 0.6); osc('sine', f * 2, t, t + 0.7, g2);
  },
  bass(t, m, v, dest) { // ピチカート低音
    const f = NOTE(m);
    const g = gain(dest, 0); env(g, t, 0.005, 0.3 * v, 0.42);
    const lp = filt('lowpass', 1200, 6, g);
    lp.frequency.setValueAtTime(1200, t); lp.frequency.exponentialRampToValueAtTime(170, t + 0.25);
    osc('sawtooth', f, t, t + 0.5, lp);
    osc('sine', f, t, t + 0.5, g);
  },
  stab(t, notes, v, dest) { // 2・3拍目の「ズン・チャッ・チャッ」
    const g = gain(dest, 0); env(g, t, 0.003, 0.045 * v, 0.16);
    const lp = filt('lowpass', 1500, 1, g);
    notes.forEach((m) => osc('square', NOTE(m), t, t + 0.2, lp));
  },
  pad(t, notes, dur, v, dest) { // くぐもったオルガン
    const g = gain(dest, 0);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03 * v, t + 0.35);
    g.gain.setValueAtTime(0.03 * v, t + Math.max(0.4, dur - 0.1)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    const lp = filt('lowpass', 650, 0.7, g);
    notes.forEach((m) => [-7, 7].forEach((c) => { const o = osc('sawtooth', NOTE(m - 12), t, t + dur + 0.7, lp); o.detune.value = c; }));
  },
  tick(t, hi, v, dest) { // 骨のカタカタ（ウッドブロック風）
    const g = gain(dest, 0); env(g, t, 0.001, 0.3 * v, 0.06);
    noise(t, 0.08, filt('bandpass', hi ? 3200 : 1700, 5, g));
  },
  bubble(t, v, dest) {
    const g = gain(dest, 0); env(g, t, 0.005, 0.09 * v, 0.1);
    const o = osc('sine', 220, t, t + 0.13, g); o.frequency.exponentialRampToValueAtTime(rnd(700, 1200), t + 0.1);
  },
  heart(t, v, dest) { // 心音
    [[0, 0.55], [0.2, 0.35]].forEach(([d, a]) => {
      const g = gain(dest, 0); env(g, t + d, 0.005, a * v, 0.25);
      const o = osc('sine', 70, t + d, t + d + 0.3, g); o.frequency.exponentialRampToValueAtTime(34, t + d + 0.18);
    });
  },
  bell(t, m, v, dest) { // 低い弔いの鐘
    const f = NOTE(m);
    [[1, 0.16, 3.5], [2.76, 0.07, 2], [5.4, 0.035, 1.2]].forEach(([r, a, d]) => {
      const g = gain(dest, 0); env(g, t, 0.004, a * v, d); osc('sine', f * r, t, t + d + 0.1, g);
    });
  },
};

/* ---------- シーケンサー ---------- */
let reqScene = 'night', sceneKey = 'night', pending = null, pendingNow = false;
let smile = false, party = false, partyTimer = 0;
let nextTime = 0, stepInBar = 0, seqI = 0, barI = 0, barCount = 0, cur = null;

function eighth() { return 60 / SCENES[sceneKey].tempo / 2; }

function refresh() {
  const k = party ? 'party' : (reqScene === 'abyss' && smile ? 'smile' : reqScene);
  if (k === sceneKey && !pending) return;
  if (k === pending) return;
  pending = k === sceneKey ? null : k;
  // 覗く者の場面は待たずに次の8分音符で切り替える
  pendingNow = ['abyss', 'smile'].includes(k) || ['abyss', 'smile'].includes(sceneKey);
}

function applyScene(k, t) {
  sceneKey = k; seqI = 0; barI = 0;
  const S = SCENES[k];
  for (const [name, b] of Object.entries(bus)) b.gain.setTargetAtTime((S.lv[name] || 0) * BASE[name], t, 0.4);
  delay.delayTime.setTargetAtTime(eighth() * 3, t, 0.1);
}

function scheduleStep(t) {
  if (pending && (stepInBar === 0 || pendingNow)) { stepInBar = 0; applyScene(pending, t); pending = null; pendingNow = false; }
  const S = SCENES[sceneKey], lv = S.lv, pos = stepInBar, e = eighth();

  if (pos === 0) {
    cur = null;
    if (S.seq) {
      const ph = PHRASES[S.seq[seqI % S.seq.length]];
      const [root, tones] = CH[ph.ch[barI]];
      cur = { root, tones, mel: ph.mel[barI], len: ph.ch.length };
      if (lv.bass) I.bass(t, barCount % 2 ? root + 7 : root, 1, bus.bass);
      if (lv.pad) I.pad(t, tones, e * 6, 1, bus.pad);
    } else if (barCount % 2 === 0) {
      I.bell(t, 38, 0.8, bus.drone); // 深淵：遠くで鳴る鐘
    }
  }

  if (cur) {
    if (lv.melody) {
      for (const [p, m] of cur.mel) {
        if (p !== pos) continue;
        if (S.sparse && p % 2) continue;
        I[S.mel](t, m, 0.9 + Math.random() * 0.2, bus.melody);
      }
      // 住人たちの「きらり」：奇数小節の最後に高い装飾音
      if (S.sparkle && pos === 5 && barCount % 2 === 1) I.celesta(t, cur.tones[Math.floor(Math.random() * 3)] + 24, 0.35, bus.melody);
    }
    if (lv.stab && (pos === 2 || pos === 4)) I.stab(t, cur.tones, 1, bus.stab);
    if (lv.perc) {
      if (pos === 0) I.tick(t, false, 1, bus.perc);
      else if (pos === 2 || pos === 4) I.tick(t, true, 0.6, bus.perc);
      else if (S.clatter && pos === 5) I.tick(t, true, 0.45, bus.perc);
    }
    if (S.bubbles && Math.random() < 0.25) I.bubble(t + Math.random() * e * 0.5, 1, bus.perc);
  }
  if (lv.heart && (pos === 0 || pos === 3)) I.heart(t, 1, bus.heart);

  stepInBar++;
  if (stepInBar >= 6) {
    stepInBar = 0; barCount++;
    if (cur) { barI++; if (barI >= cur.len) { barI = 0; seqI++; } }
  }
}

function startScheduler() {
  if (schedTimer) return;
  applyScene(sceneKey, ctx.currentTime);
  nextTime = ctx.currentTime + 0.1;
  schedTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextTime < now - 0.2) nextTime = now + 0.05; // タブ復帰時などの遅れを捨てる
    while (nextTime < now + 0.12) { scheduleStep(nextTime); nextTime += eighth(); }
  }, 25);
}

/* ---------- 効果音 ---------- */
const now = () => ctx.currentTime + 0.01;
const SFX = {
  chomp() { // 顎が閉じる
    const t = now();
    const g = gain(sfxBus, 0); env(g, t, 0.004, 0.55, 0.22);
    const o = osc('sine', 150, t, t + 0.3, g); o.frequency.exponentialRampToValueAtTime(42, t + 0.2);
    const n = gain(sfxBus, 0); env(n, t, 0.002, 0.3, 0.12); noise(t, 0.15, filt('lowpass', 900, 1, n));
    I.tick(t, true, 1.2, sfxBus); I.tick(t + 0.035, false, 1, sfxBus);
  },
  thunder() {
    const t = now();
    const c = gain(sfxBus, 0); env(c, t, 0.002, 0.5, 0.18); noise(t, 0.2, filt('highpass', 1500, 0.7, c));
    const r = gain(sfxBus, 0); env(r, t + 0.05, 0.08, 0.65, 2.2);
    const lp = filt('lowpass', 300, 0.8, r); lp.frequency.setValueAtTime(400, t); lp.frequency.exponentialRampToValueAtTime(70, t + 2.4);
    noise(t + 0.05, 2.5, lp, 0);
    const s = gain(sfxBus, 0); env(s, t, 0.02, 0.4, 1.5); osc('sine', 45, t, t + 1.6, s);
  },
  boom() { // 巨大な目が見開く
    const t = now();
    const s = gain(sfxBus, 0); env(s, t, 0.01, 0.8, 1.4);
    const o = osc('sine', 90, t, t + 1.5, s); o.frequency.exponentialRampToValueAtTime(28, t + 1.2);
    [38, 39, 44, 50].forEach((m) => I.bell(t, m, 1.2, sfxBus));
    const n = gain(sfxBus, 0); env(n, t, 0.3, 0.12, 0.8); noise(t, 1.2, filt('bandpass', 500, 0.6, n));
  },
  smile() { // 目がにっこり
    const t = now();
    [74, 78, 81, 86, 90, 93].forEach((m, i) => I.celesta(t + i * 0.07, m, 0.8, sfxBus));
  },
  pop() { // ポーションの栓
    const t = now();
    const g = gain(sfxBus, 0); env(g, t, 0.002, 0.3, 0.07);
    const o = osc('sine', 350, t, t + 0.1, g); o.frequency.exponentialRampToValueAtTime(1500, t + 0.06);
    I.celesta(t + 0.08, 86 + Math.floor(rnd(0, 3)) * 2, 0.6, sfxBus);
    I.celesta(t + 0.16, 93, 0.4, sfxBus);
  },
  brew() { // 大釜
    const t = now();
    for (let i = 0; i < 9; i++) I.bubble(t + rnd(0, 0.7), 1.6, sfxBus);
    const g = gain(sfxBus, 0); env(g, t, 0.01, 0.35, 0.35);
    const o = osc('sine', 120, t, t + 0.4, g); o.frequency.exponentialRampToValueAtTime(55, t + 0.3);
  },
  seal() { // 封蝋が割れる
    const t = now();
    const g = gain(sfxBus, 0); env(g, t, 0.001, 0.4, 0.07); noise(t, 0.09, filt('highpass', 2000, 1, g));
    [81, 86, 90, 93].forEach((m, i) => I.celesta(t + 0.12 + i * 0.09, m, 0.8, sfxBus));
  },
  whoosh(open = true) { // 作品詳細の開閉
    const t = now();
    const g = gain(sfxBus, 0); env(g, t, 0.25, 0.22, 0.45);
    const bp = filt('bandpass', 400, 1.2, g);
    bp.frequency.setValueAtTime(open ? 350 : 2400, t); bp.frequency.exponentialRampToValueAtTime(open ? 2400 : 350, t + 0.6);
    noise(t, 0.75, bp);
  },
  bats() {
    const t = now();
    for (let i = 0; i < 9; i++) {
      const tt = t + rnd(0, 1.3), g = gain(sfxBus, 0); env(g, tt, 0.004, 0.05, 0.05);
      const o = osc('sine', rnd(2200, 2800), tt, tt + 0.07, g); o.frequency.exponentialRampToValueAtTime(rnd(3200, 3800), tt + 0.05);
    }
  },
  twinkle() { const t = now(); [93, 98, 105].forEach((m, i) => I.celesta(t + i * 0.12, m, 0.4 - i * 0.1, sfxBus)); },
  eyes() { // 闇の中の目
    const t = now();
    I.bell(t, 50, 0.5, sfxBus); I.bell(t + 0.05, 56, 0.4, sfxBus);
    const g = gain(sfxBus, 0); env(g, t, 0.5, 0.06, 0.8); noise(t, 1.4, filt('bandpass', 1200, 3, g));
  },
  fanfare() {
    const t = now();
    [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => I.box(t + i * 0.06, m, 1, sfxBus));
    I.stab(t + 0.45, [74, 78, 81], 3, sfxBus);
  },
  awaken() { // 入場：低いオルガンが膨らみ、オルゴールが目覚める
    const t = now();
    I.pad(t, [50, 53, 57], 2.4, 2.2, sfxBus);
    I.bell(t, 38, 1, sfxBus);
    [62, 65, 69, 74, 77, 81].forEach((m, i) => I.box(t + 0.7 + i * 0.11, m, 0.8, sfxBus));
  },
};

/** 住人ごとの鳴き声 */
const VOICES = {
  slime(t, r) { // ぷるん
    const g = gain(sfxBus, 0); env(g, t, 0.01, 0.22, 0.32);
    const o = osc('sine', 520 * r, t, t + 0.4, g);
    o.frequency.exponentialRampToValueAtTime(250 * r, t + 0.12); o.frequency.exponentialRampToValueAtTime(480 * r, t + 0.28);
  },
  ghost(t, r) { // ひゅ〜
    const g = gain(sfxBus, 0);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    const o = osc('triangle', 300 * r, t, t + 1.2, g);
    o.frequency.linearRampToValueAtTime(540 * r, t + 0.45); o.frequency.linearRampToValueAtTime(360 * r, t + 1);
    const l = osc('sine', 6, t, t + 1.2, gain(o.frequency, 14));
    void l;
  },
  cyclops(t, r) { // ぴこっ
    [0, 0.12].forEach((d, i) => {
      const g = gain(sfxBus, 0); env(g, t + d, 0.004, 0.08, 0.1);
      const o = osc('square', (i ? 330 : 220) * r, t + d, t + d + 0.14, filt('lowpass', 1800, 1, g));
      o.frequency.exponentialRampToValueAtTime((i ? 660 : 440) * r, t + d + 0.08);
    });
  },
  mushroom(t, r) { // ぽっ・ぽん
    [[0, 392], [0.1, 523]].forEach(([d, f]) => { const g = gain(sfxBus, 0); env(g, t + d, 0.005, 0.16, 0.2); osc('triangle', f * r, t + d, t + d + 0.25, g); });
  },
  octo(t, r) { // ぶくぶく + ごきげんよう
    [0, 0.09, 0.18].forEach((d) => { const g = gain(sfxBus, 0); env(g, t + d, 0.004, 0.14, 0.08); const o = osc('sine', 180 * r, t + d, t + d + 0.1, g); o.frequency.exponentialRampToValueAtTime(90 * r, t + d + 0.08); });
    I.celesta(t + 0.3, 79, 0.7, sfxBus); I.celesta(t + 0.42, 84, 0.7, sfxBus);
  },
  bat(t, r) { // キキッ
    [0, 0.07, 0.14].forEach((d) => { const g = gain(sfxBus, 0); env(g, t + d, 0.003, 0.06, 0.05); const o = osc('sine', 2400 * r, t + d, t + d + 0.07, g); o.frequency.exponentialRampToValueAtTime(3400 * r, t + d + 0.05); });
  },
  skull(t) { // カタカタ
    for (let i = 0; i < 6; i++) I.tick(t + i * 0.055, i % 2 === 0, 1.1, sfxBus);
  },
  wisp(t, r) { // きらきら上昇
    [74, 78, 81, 86].forEach((m, i) => I.celesta(t + i * 0.055, m + Math.round((r - 1) * 10), 0.7, sfxBus));
  },
};

/* ---------- 公開API ---------- */
function setMaster(v) { if (!ctx) return; master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(v, ctx.currentTime, 0.25); }
function emit() { listeners.forEach((f) => f(on)); }
function savePref(v) { try { localStorage.setItem(PREF_KEY, v ? '1' : '0'); } catch (_) { /* 保存できなくても動作は続ける */ } }

export const audio = {
  /** 前回の選択（未選択なら null） */
  pref() { try { const v = localStorage.getItem(PREF_KEY); return v === null ? null : v === '1'; } catch (_) { return null; } },
  get on() { return on; },
  onChange(f) { listeners.add(f); },

  /** 音のON/OFF（クリックなどのユーザー操作の中で呼ぶこと） */
  enable(v) {
    savePref(v);
    if (v) {
      createCtx(); if (!ctx) return;
      ctx.resume();
      on = true; setMaster(VOL);
      if (musicAllowed) startScheduler();
    } else {
      on = false; setMaster(0);
      setTimeout(() => { if (!on && ctx) ctx.suspend(); }, 600);
    }
    emit();
  },
  toggle() { this.enable(!on); },

  /** 本編開始時に呼ぶ（以後BGMが流れる） */
  startMusic() { musicAllowed = true; if (on && ctx) startScheduler(); },

  setScene(name) { if (SCENES[name]) { reqScene = name; refresh(); } },
  setWatcherSmile(v) { if (v !== smile) { smile = v; refresh(); } },
  party(ms = 12000) {
    party = true; refresh(); clearTimeout(partyTimer);
    partyTimer = setTimeout(() => { party = false; refresh(); }, ms);
  },

  sfx(name, ...args) { if (on && ctx && SFX[name]) SFX[name](...args); },
  voice(key) { if (on && ctx && VOICES[key]) VOICES[key](now(), rnd(0.92, 1.1)); },
};
