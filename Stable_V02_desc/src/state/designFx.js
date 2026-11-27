import backdrop from '../assets/backdrop.svg';
import { hexLuminance, holeWeight, integralTable, meanUnderCover, pickTone, veiledLuminance } from '../engine/tone.js';
import { subscribeDesign } from './design.js';

const LOOSE = '.brand, .nav button, .design, .stage > .kicker, .stage > .screen-title';
const SAMPLE_WIDTH = 96;
const FOLLOW = 0.8;

export function startDesignFx() {
  const root = document.documentElement;
  const layer = document.createElement('div');
  layer.className = 'fx';
  layer.setAttribute('aria-hidden', 'true');
  document.body.prepend(layer);
  const viewport = () => ({ left: 0, top: 0, width: window.innerWidth, height: window.innerHeight });
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const state = { table: null, width: 0, height: 0, dark: 0.02, light: 0.9, raf: 0, moved: false };
  const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const hole = { x: target.x, y: target.y };

  const readTextTones = () => {
    const style = getComputedStyle(root);
    state.dark = hexLuminance(style.getPropertyValue('--lt-dark')) ?? state.dark;
    state.light = hexLuminance(style.getPropertyValue('--lt-light')) ?? state.light;
  };

  const retone = () => {
    if (!state.table) return;
    const frame = viewport();
    const reveal = root.dataset.reveal === 'on';
    const changes = [];
    for (const element of document.querySelectorAll(LOOSE)) {
      const rect = element.getBoundingClientRect();
      let value = meanUnderCover(state.table, state.width, state.height, rect, frame);
      if (reveal) {
        const dx = rect.left + rect.width / 2 - hole.x;
        const dy = rect.top + rect.height / 2 - hole.y;
        value = veiledLuminance(value, holeWeight(dx, dy));
      }
      const next = pickTone(value, state.dark, state.light, element.dataset.tone);
      if (next !== element.dataset.tone) changes.push([element, next]);
    }
    for (const [element, next] of changes) element.dataset.tone = next;
  };

  const tick = () => {
    state.raf = 0;
    const dx = target.x - hole.x;
    const dy = target.y - hole.y;
    const moving = Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5;
    if (moving) {
      hole.x += dx * FOLLOW;
      hole.y += dy * FOLLOW;
    }
    retone();
    layer.style.setProperty('--gx', `${hole.x}px`);
    layer.style.setProperty('--gy', `${hole.y}px`);
    if (moving) schedule();
  };

  function schedule() {
    if (!state.raf) state.raf = requestAnimationFrame(tick);
  }

  const refresh = () => {
    readTextTones();
    schedule();
  };

  const onMove = (event) => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    const control = event.target instanceof Element ? event.target.closest('button') : null;
    if (control) {
      const rect = control.getBoundingClientRect();
      control.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      control.style.setProperty('--my', `${event.clientY - rect.top}px`);
    }
    if (calm.matches) return;
    state.moved = true;
    target.x = event.clientX;
    target.y = event.clientY;
    schedule();
  };

  const onResize = () => {
    if (!state.moved) {
      target.x = window.innerWidth / 2;
      target.y = window.innerHeight / 2;
      hole.x = target.x;
      hole.y = target.y;
    }
    schedule();
  };

  const image = new Image();
  image.onload = () => {
    state.width = SAMPLE_WIDTH;
    state.height = Math.max(1, Math.round((SAMPLE_WIDTH * image.naturalHeight) / image.naturalWidth));
    const canvas = document.createElement('canvas');
    canvas.width = state.width;
    canvas.height = state.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, state.width, state.height);
    state.table = integralTable(context.getImageData(0, 0, state.width, state.height).data, state.width, state.height);
    refresh();
  };
  image.src = backdrop;

  const observer = new MutationObserver(schedule);
  observer.observe(document.querySelector('.app'), { childList: true, subtree: true, characterData: true });
  const unsubscribe = subscribeDesign(refresh);
  document.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', schedule, { passive: true });
  readTextTones();
  schedule();

  return () => {
    cancelAnimationFrame(state.raf);
    observer.disconnect();
    layer.remove();
    unsubscribe();
    document.removeEventListener('pointermove', onMove);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', schedule);
  };
}
