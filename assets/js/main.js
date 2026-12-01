import { reduceMotion } from './utils.js';
import { initSky } from './bg.js';
import { initCursor } from './cursor.js';
import { runLoader } from './loader.js';
import { initMenu } from './menu.js';
import { initSections } from './sections.js';
import { initEvents } from './events.js';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

let lenis = null;
if (!reduceMotion && window.Lenis) {
  lenis = new Lenis({ duration: 1.25, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
window.__lenis = lenis;

initSky();
initCursor();
initSections(lenis);
initMenu(lenis);

runLoader().then(() => {
  lenis && lenis.start();
  ScrollTrigger.refresh();
  initEvents();
});

addEventListener('load', () => ScrollTrigger.refresh());
