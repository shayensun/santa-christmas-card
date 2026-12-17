// Viewer: what the recipient sees when they open the link.
import { CardScene, SEQ_END } from './scene3d.js';
import { loadStickers } from './render2d.js';
import { musicBox } from './music.js';
import { stickerSVG } from './stickers.js';
import { SantaStory } from './santa.js';
import { ensureFonts } from './santa-render.js';

// Pointer handling for a viewer-mode scene: first the envelope (tap seal, tap card),
// then everything goes to the story (pull, drag, tap).
export function bindSceneInput(scene, el, { onStart, onContinue } = {}) {
  let down = null;
  const story = () => scene.story;
  el.addEventListener('pointerdown', e => {
    if (story() && story().pointerDown(e.clientX, e.clientY)) { down = { story: true }; el.setPointerCapture?.(e.pointerId); e.preventDefault(); return; }
    down = { x: e.clientX, y: e.clientY };
  });
  el.addEventListener('pointermove', e => {
    if (down && down.story) { story().pointerMove(e.clientX, e.clientY); return; }
    if (!down) el.style.cursor = scene.seqStart == null || scene.holding ? 'pointer' : 'default';
  });
  const up = e => {
    if (!down) return;
    if (down.story) { story().pointerUp(e.clientX, e.clientY); down = null; return; }
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10) {
      if (scene.seqStart == null) onStart && onStart();
      else if (scene.holding) { scene.continueOpen(); onContinue && onContinue(); }
    }
    down = null;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', e => { if (down && down.story) story().pointerUp(e.clientX, e.clientY); down = null; });
  el.style.touchAction = 'none';
}

// Pull-cord charms in the top-left corner of the page: pull (or tap) to switch music / lights / snow / sparkle
export function mountCharms(container, scene) {
  const el = document.createElement('div'); el.className = 'charms';
  const items = [['music', 'bell', 'Music'], ['lights', 'bulb', 'Lights'], ['snow', 'snowflake', 'Snow'], ['sparkle', 'star', 'Sparkle']];
  el.innerHTML = items.map(([id, st, label], i) => `<div class="charm" data-fx="${id}" style="--len:${[34, 52, 42, 28][i]}px;--d:${i * 0.4}s">
      <i class="cord"></i><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(stickerSVG(st))}" alt="${label}" draggable="false"><b>${label}</b></div>`).join('');
  container.appendChild(el);
  const sync = () => el.querySelectorAll('.charm').forEach(c => c.classList.toggle('off', !scene.fx[c.dataset.fx]));
  el.querySelectorAll('.charm').forEach(c => {
    let y0 = null, pulled = 0;
    c.addEventListener('pointerdown', e => { e.stopPropagation(); y0 = e.clientY; pulled = 0; c.setPointerCapture(e.pointerId); c.classList.add('drag'); });
    c.addEventListener('pointermove', e => { if (y0 == null) return; pulled = Math.max(0, Math.min(46, e.clientY - y0)); c.style.setProperty('--pull', pulled + 'px'); });
    const up = () => {
      if (y0 == null) return; y0 = null; c.classList.remove('drag'); c.style.setProperty('--pull', '0px');
      c.classList.remove('boing'); void c.offsetWidth; c.classList.add('boing');
      scene.toggleFx(c.dataset.fx); sync();
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', () => { y0 = null; c.classList.remove('drag'); c.style.setProperty('--pull', '0px'); });
  });
  const iv = setInterval(() => { el.classList.toggle('show', scene.isOpened); sync(); }, 250);
  return { el, sync, destroy: () => { clearInterval(iv); el.remove(); } };
}

// Sticker taps → little sound effects

// Charm → effect: music needs the music box, everything else lives in the scene
export function charmHandler() {
  return (id, on) => {
    musicBox.ding(id === 'music' ? 1 : 1.12);
    if (id === 'music') { if (on) musicBox.play('jingle'); else musicBox.stop(); }
  };
}
// Paper sounds: the envelope opening, then the card opening
export function bindPaperSounds(scene) { scene.onEnvelope = () => musicBox.sfx('envelope'); scene.onCardOpen = () => musicBox.sfx('cardOpen'); }
// When the card opens everything is on — start the music too
export function autoFxHandler() { return () => musicBox.play('jingle'); }

export function makeStory(scene) {
  return new SantaStory(scene, { sfx: k => musicBox.sfx(k) });
}

export async function mountViewer(card) {
  const root = document.createElement('div');
  root.className = 'viewer';
  root.innerHTML = `
    <div class="gl"><canvas></canvas></div>
    <div class="title-top">${card.env.to ? `A Christmas card for ${escapeHTML(card.env.to)}` : 'A Christmas card for you'}</div>
    <div class="hint">Tap the wax seal to open ✉</div>
    <div class="bar" style="opacity:0;pointer-events:none">
      <button class="btn" data-act="replay">↺ Replay</button>
      <a class="btn primary" href="./">✏️ Make your own</a>
    </div>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);

  await loadStickers();
  await ensureFonts(card);
  const scene = new CardScene($('canvas'), { mode: 'viewer' });
  await scene.setCard(card);
  const story = makeStory(scene);
  story.onStage = st => { if (st === 'play') { bar.style.opacity = 1; bar.style.pointerEvents = 'auto'; } };
  scene.onCharm = charmHandler();
  scene.onAutoFx = autoFxHandler();
  bindPaperSounds(scene);
  scene.onHold = () => { hint.textContent = 'Tap the card to open it 💌'; hint.style.opacity = 1; };
  window.__viewerScene = scene; // handy for debugging
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))));

  const hint = $('.hint'), bar = $('.bar'), title = $('.title-top');
  const start = () => {
    if (scene.seqStart != null) return;
    musicBox.ensure();
    scene.play();
    hint.style.opacity = 0; title.style.opacity = 0;
  };
  bindSceneInput(scene, $('.gl'), { onStart: start, onContinue: () => { hint.style.opacity = 0; } });
  mountCharms(root, scene);
  window.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { if (scene.seqStart == null) start(); else if (scene.holding) { scene.continueOpen(); hint.style.opacity = 0; } } });

  root.addEventListener('click', e => {
    if (e.target.closest('[data-act=replay]')) {
      scene.resetSeq(); story.reset(); musicBox.stop();
      bar.style.opacity = 0; bar.style.pointerEvents = 'none';
      hint.textContent = 'Tap the wax seal to open ✉'; hint.style.opacity = 1; title.style.opacity = 1;
    }
  });
  return { scene, story };
}

export function escapeHTML(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
