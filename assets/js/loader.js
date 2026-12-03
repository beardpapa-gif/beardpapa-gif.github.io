// 召喚の儀（ローダー）→ 瞳孔に吸い込まれて本編へ
import { reduceMotion, pick } from './utils.js';
import { audio } from './audio.js';

const MSGS = [
  '召喚の儀を執り行っています…', 'スライムを起こしています…', 'ゴーストのシーツにアイロン中…',
  'ガイコツの骨を数えています…（1本足りない）', 'コウモリを逆さに吊るしています…', 'オクト卿の帽子を探しています…',
  'ろうそくに火を灯しています…', '月の角度を調整しています…',
];

export function runLoader() {
  return new Promise((resolve) => {
    const L = document.getElementById('loader');
    const num = L.querySelector('.num');
    const msg = L.querySelector('.loader-msg');
    const lines = L.querySelectorAll('.sigil-lines > *');

    lines.forEach((p) => {
      const len = p.getTotalLength ? p.getTotalLength() : 1000;
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
    });

    const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]);
    const counter = { v: 0 };
    const dur = reduceMotion ? 0.6 : 2.6;

    const tl = gsap.timeline();
    tl.to(lines, { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut', stagger: 0.08 }, 0)
      .from('.sigil-runes', { opacity: 0, scale: 0.8, transformOrigin: '50% 50%', duration: 1, stagger: 0.2 }, 0.3)
      .to(counter, {
        v: 100, duration: dur, ease: 'power1.inOut',
        onUpdate: () => { num.textContent = String(Math.round(counter.v)).padStart(3, '0'); },
      }, 0);

    let mi = 0;
    const msgTimer = setInterval(() => {
      mi++;
      gsap.to(msg, { opacity: 0, y: -6, duration: 0.2, onComplete: () => { msg.textContent = mi < 2 ? MSGS[mi] : pick(MSGS.slice(1)); gsap.fromTo(msg, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.25 }); } });
    }, 650);

    Promise.all([new Promise((r) => tl.eventCallback('onComplete', r)), fontsReady]).then(() => {
      clearInterval(msgTimer);
      return chooseSound(msg);
    }).then(() => {
      msg.textContent = '……目覚めよ。';
      const iris = document.getElementById('iris');
      const out = gsap.timeline({ onComplete: () => { L.remove(); iris.remove(); resolve(); } });
      out
        .to('.loader-count', { opacity: 0, scale: 0.6, duration: 0.3 })
        .to('.sigil', { scale: 1.08, filter: 'drop-shadow(0 0 30px #ff9a3d) brightness(1.8)', duration: 0.25, ease: 'power2.in' }, '<')
        .to('.sigil', { scale: 0.5, rotate: 180, opacity: 0, duration: 0.6, ease: 'expo.in' })
        .set('.loader-eye', { opacity: 1 }, '-=0.2')
        .to('.l-lid.top', { attr: { y: -122 }, duration: 0.5, ease: 'expo.out' })
        .to('.l-lid.bot', { attr: { y: 122 }, duration: 0.5, ease: 'expo.out' }, '<')
        .to('.l-iris', { x: -26, duration: 0.25, ease: 'power3.out' }, '+=0.1')
        .to('.l-iris', { x: 26, duration: 0.3, ease: 'power3.inOut' })
        .to('.l-iris', { x: 0, duration: 0.2, ease: 'power3.out' })
        .to('.l-pupil', { attr: { rx: 30, ry: 30 }, duration: 0.25, ease: 'back.out(3)' }, '+=0.05')
        .to('.loader-eye', { scale: 40, duration: 0.8, ease: 'expo.in' }, '+=0.05')
        .to('.loader-msg, .loader-foot', { opacity: 0, duration: 0.3 }, '<')
        .set(L, { background: '#0b0710' })
        .add(() => { document.body.classList.remove('is-loading'); L.style.opacity = 0; iris.style.display = 'block'; })
        .fromTo(iris, { '--r': '0vmax' }, { '--r': '150vmax', duration: 1.3, ease: 'expo.inOut' })
        .fromTo('.iris-ring', { width: 0, height: 0, opacity: 1 }, { width: '300vmax', height: '300vmax', duration: 1.3, ease: 'expo.inOut' }, '<');
      // ヒーロー演出はリング展開の途中から開始
      out.add(() => { audio.startMusic(); document.dispatchEvent(new CustomEvent('soiree:reveal')); }, '-=1.0');
    });
  });
}

/** 入場前に音あり／なしを選んでもらう（ブラウザは操作なしに音を出せないため） */
function chooseSound(msg) {
  return new Promise((resolve) => {
    const box = document.querySelector('.loader-enter');
    const btns = [...box.querySelectorAll('button')];
    gsap.killTweensOf(msg); gsap.set(msg, { opacity: 1, y: 0 });
    msg.textContent = '夜会の扉の前に着きました。音楽はいかが？';
    box.hidden = false;
    gsap.fromTo(btns, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.1, ease: 'expo.out' });
    const pref = audio.pref();
    (pref === false ? btns[1] : btns[0]).focus({ preventScroll: true });
    let chosen = false;
    btns.forEach((b) => b.addEventListener('click', () => {
      if (chosen) return; chosen = true;
      const on = b.dataset.sound === '1';
      audio.enable(on); // クリックの中で音声を有効化する
      if (on) audio.sfx('awaken');
      gsap.to(box, { opacity: 0, y: -10, duration: 0.35, onComplete: () => { box.hidden = true; resolve(); } });
    }, { once: true }));
  });
}
