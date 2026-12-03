// メニュー & 「噛みつき」画面遷移
import { shake, flash, reduceMotion, mouse } from './utils.js';
import { monsterSVG } from './monsters.js';
import { cursorFx } from './cursor.js';
import { audio } from './audio.js';

let busy = false;

/** 巨大な顎が閉じ、midFn を実行し、また開く */
export function chomp(midFn) {
  if (busy) return Promise.resolve();
  busy = true;
  const jaws = document.getElementById('jaws');
  const top = jaws.querySelector('.jaw-top'), bot = jaws.querySelector('.jaw-bot');
  return new Promise((res) => {
    if (reduceMotion) { midFn && midFn(); busy = false; res(); return; }
    const tl = gsap.timeline({ onComplete: () => { jaws.style.visibility = 'hidden'; busy = false; res(); } });
    tl.set(jaws, { visibility: 'visible' })
      .fromTo(top, { yPercent: -100 }, { yPercent: 0, duration: 0.42, ease: 'power4.in' }, 0)
      .fromTo(bot, { yPercent: 100 }, { yPercent: 0, duration: 0.42, ease: 'power4.in' }, 0)
      .add(() => { shake(14, 0.35); flash('#ff2a4a', 0.25); cursorFx.burst(innerWidth / 2, innerHeight / 2, 40, 0); }, '-=0.02')
      .add(() => audio.sfx('chomp'), '-=0.06')
      .add(async () => { tl.pause(); await (midFn && midFn()); tl.resume(); })
      .to(top, { yPercent: -6, duration: 0.08, ease: 'power1.out' }, '+=0.12')
      .to(bot, { yPercent: 6, duration: 0.08, ease: 'power1.out' }, '<')
      .to(top, { yPercent: 0, duration: 0.08 }).to(bot, { yPercent: 0, duration: 0.08 }, '<')
      .to(top, { yPercent: -100, duration: 0.7, ease: 'expo.inOut' }, '+=0.05')
      .to(bot, { yPercent: 100, duration: 0.7, ease: 'expo.inOut' }, '<');
  });
}

export function initMenu(lenis) {
  gsap.set('.jaw-top', { yPercent: -100 });
  gsap.set('.jaw-bot', { yPercent: 100 });
  const btn = document.querySelector('.hud-menu');
  const menu = document.getElementById('menu');
  const peek = menu.querySelector('.menu-peek');
  let open = false;

  const setOpen = (v) => {
    open = v;
    menu.classList.toggle('open', v);
    menu.setAttribute('aria-hidden', String(!v));
    btn.setAttribute('aria-expanded', String(v));
    btn.classList.toggle('is-open', v);
    document.body.classList.toggle('menu-open', v);
    v ? lenis && lenis.stop() : lenis && lenis.start();
    if (v) gsap.fromTo(menu.querySelectorAll('.menu-list li'), { yPercent: 120, opacity: 0, rotate: 4 }, { yPercent: 0, opacity: 1, rotate: 0, stagger: 0.06, duration: 0.8, ease: 'expo.out', delay: 0.15 });
  };

  btn.addEventListener('click', () => chomp(() => setOpen(!open)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) chomp(() => setOpen(false)); });

  // すべての内部リンク → 顎遷移でジャンプ
  document.querySelectorAll('a[data-nav]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(a.getAttribute('href'));
      chomp(() => {
        if (open) setOpen(false);
        if (lenis) lenis.scrollTo(target, { immediate: true, force: true }); else target.scrollIntoView();
        ScrollTrigger.update();
        return new Promise((r) => setTimeout(r, 60));
      });
    });
  });

  // メニュー項目ホバー → 住人が顔を出してついてくる
  const items = menu.querySelectorAll('.menu-list a');
  let px = 0, py = 0;
  items.forEach((a) => {
    a.addEventListener('pointerenter', () => {
      peek.innerHTML = monsterSVG(a.dataset.monster);
      gsap.fromTo(peek.firstElementChild, { scale: 0.3, rotate: -30, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.5, ease: 'back.out(2.5)' });
    });
    a.addEventListener('pointerleave', () => peek.firstElementChild && gsap.to(peek.firstElementChild, { scale: 0.3, opacity: 0, duration: 0.25 }));
  });
  gsap.ticker.add(() => {
    if (!open) return;
    px += (mouse.x + 40 - px) * 0.12; py += (mouse.y - 90 - py) * 0.12;
    peek.style.transform = `translate(${px}px, ${py}px) rotate(${(mouse.x - px) * 0.05}deg)`;
  });
}
