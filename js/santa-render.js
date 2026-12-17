// 2D textures for "Santa's Stuck!": cover, the two pop-up scenes, gift tags, speech bubbles, the letter.
import { PALETTES, PAGE_W, PAGE_H } from './data.js';
import { makeCanvas, rng, getSticker, fontCSS, getBackground, shapePath, starPath2D, mix } from './render2d.js';

const W = PAGE_W, H = PAGE_H;
const INK = '#5b3a2c';

function grain(ctx, w, h, r, n = 2000) {
  for (let i = 0; i < n; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(90,58,46,0.05)' : 'rgba(255,255,255,0.09)'; const s = 1 + r() * 2.4; ctx.fillRect(r() * w, r() * h, s, s); }
}
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// Draw a die-cut sticker so that its art (without the white border) is `w` wide, centred at cx, with its bottom at `bottom` (or centred at cy)
export function drawSticker(ctx, id, cx, { w, cy, bottom, mask = false, rot = 0 }) {
  const s = getSticker(id); if (!s) return null;
  const k = w / s.cw, h = s.ch * k, img = mask ? s.mask : s.cut;
  const y = bottom != null ? bottom - h / 2 : cy;
  ctx.save(); ctx.translate(cx, y); ctx.rotate(rot);
  ctx.drawImage(img, -w / 2 - s.b * k, -h / 2 - s.b * k, img.width * k, img.height * k);
  ctx.restore();
  return { top: y - h / 2, h, k };
}
function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(/(\s+)/)) {
      const test = line + word;
      if (ctx.measureText(test.trim()).width > maxW && line.trim()) { out.push(line.trim()); line = word.trimStart(); }
      else line = test;
    }
    out.push(line.trim());
  }
  return out;
}
function fitText(ctx, text, font, size, maxW, maxH, lh = 1.2, min = 18) {
  let s = size, lines;
  for (; s >= min; s -= 2) { ctx.font = font(s); lines = wrap(ctx, text, maxW); if (lines.length * s * lh <= maxH) break; }
  return { s, lines };
}

// ---------- layout shared with the 3D scene (fractions of the page) ----------
export const LAYOUT = {
  fire: { cx: 0.6, w: 0.52 },          // fireplace on the backdrop (bottom on the fold)
  window: { cx: 0.2, w: 0.27, top: 0.1 },
  moon: { cx: 0.8, cy: 0.2, w: 0.15 },
};
// mantle shelf (from the fold, as a fraction of the page height) and its x span
export function mantle() {
  const fw = LAYOUT.fire.w * W, fh = fw * 300 / 400, top = H - fh;
  return { y: (H - (top + fh * 54 / 300)) / H, x0: (LAYOUT.fire.cx * W - fw * 0.42) / W, x1: (LAYOUT.fire.cx * W + fw * 0.42) / W };
}

// ---------- cover ----------
export function renderCover(ctx, card, { mask = false } = {}) {
  const pal = PALETTES[card.pal];
  ctx.clearRect(0, 0, W, H);
  ctx.save(); shapePath(ctx, 'round', true, W, H); ctx.clip();
  if (mask) { ctx.restore(); return; }
  ctx.drawImage(getBackground('plaid', card.pal, 'cover'), 0, 0, W, H);
  ctx.restore();
  // night-sky window on the cover
  const px = W * 0.1, py = H * 0.09, pw = W * 0.8, ph = H * 0.82;
  ctx.save(); rr(ctx, px, py, pw, ph, 46); ctx.clip();
  const g = ctx.createLinearGradient(0, py, 0, py + ph);
  g.addColorStop(0, mix(pal.deep, '#1d2240', 0.55)); g.addColorStop(1, mix(pal.main, '#4f6587', 0.55));
  ctx.fillStyle = g; ctx.fillRect(px, py, pw, ph);
  const r = rng(11);
  for (let i = 0; i < 90; i++) { const x = px + r() * pw, y = py + r() * ph * 0.7, s = r(); ctx.fillStyle = `rgba(255,248,220,${0.3 + s * 0.6})`; if (s > 0.9) { starPath2D(ctx, x, y, 12, 4, 4, 0); ctx.fill(); } else { ctx.beginPath(); ctx.arc(x, y, 1.5 + s * 2.5, 0, 7); ctx.fill(); } }
  // snowy roof line
  ctx.fillStyle = '#9a463c'; ctx.beginPath(); ctx.moveTo(px, py + ph); ctx.lineTo(px, py + ph * 0.8); ctx.quadraticCurveTo(px + pw / 2, py + ph * 0.7, px + pw, py + ph * 0.8); ctx.lineTo(px + pw, py + ph); ctx.fill();
  ctx.fillStyle = '#fbf6ee'; ctx.beginPath(); ctx.moveTo(px, py + ph * 0.8); ctx.quadraticCurveTo(px + pw / 2, py + ph * 0.7, px + pw, py + ph * 0.8);
  for (let i = 12; i >= 0; i--) { const x = px + pw * i / 12; ctx.quadraticCurveTo(x + pw / 24, py + ph * (0.84 + (i % 2) * 0.02) - Math.sin(i / 12 * Math.PI) * ph * 0.08, x, py + ph * 0.83 - Math.sin(i / 12 * Math.PI) * ph * 0.08); }
  ctx.fill();
  grain(ctx, W, H, rng(3), 1500);
  ctx.restore();
  ctx.save(); rr(ctx, px, py, pw, ph, 46); ctx.lineWidth = 10; ctx.strokeStyle = '#fbf1de'; ctx.stroke(); ctx.restore();
  drawSticker(ctx, 'moon', W * 0.24, { w: W * 0.1, cy: H * 0.58 });
  // title
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${Math.round(H * 0.13)}px ${fontCSS('script')}`;
  ctx.lineJoin = 'round'; ctx.lineWidth = 26; ctx.strokeStyle = '#fbf1de'; ctx.strokeText("Santa's Stuck!", W / 2, H * 0.21);
  ctx.fillStyle = pal.deep; ctx.fillText("Santa's Stuck!", W / 2, H * 0.21);
  ctx.font = `${Math.round(H * 0.06)}px ${fontCSS('hand')}`; ctx.lineWidth = 14; ctx.strokeText('…can you help him?', W / 2, H * 0.33);
  ctx.fillStyle = INK; ctx.fillText('…can you help him?', W / 2, H * 0.33);
}

// ---------- scene 1: rooftop at night ----------
function roofBack(ctx, card, mask) {
  const pal = PALETTES[card.pal];
  if (mask) { ctx.clearRect(0, 0, W, H); drawSticker(ctx, 'moon', W * LAYOUT.moon.cx, { w: W * LAYOUT.moon.w, cy: H * LAYOUT.moon.cy, mask: true }); return; }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(pal.deep, '#1b2040', 0.6)); g.addColorStop(0.75, mix(pal.main, '#4f6587', 0.6)); g.addColorStop(1, '#8a9cc0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng(7);
  for (let i = 0; i < 170; i++) { const x = r() * W, y = r() * H * 0.7, s = r(); ctx.fillStyle = `rgba(255,248,220,${0.3 + s * 0.6})`; if (s > 0.93) { starPath2D(ctx, x, y, 16, 5, 4, 0); ctx.fill(); } else { ctx.beginPath(); ctx.arc(x, y, 1.5 + s * 3, 0, 7); ctx.fill(); } }
  // distant snowy town
  const base = H;
  for (let i = 0; i < 9; i++) {
    const x = -40 + i * 205 + r() * 40, w = 150 + r() * 70, h = 150 + r() * 130, y = base - h * 0.75;
    ctx.fillStyle = i % 2 ? '#34405f' : '#2c3755';
    ctx.fillRect(x, y, w, h);
    ctx.beginPath(); ctx.moveTo(x - 16, y + 2); ctx.lineTo(x + w / 2, y - h * 0.45); ctx.lineTo(x + w + 16, y + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eef2f8'; ctx.beginPath(); ctx.moveTo(x - 16, y + 2); ctx.lineTo(x + w / 2, y - h * 0.45); ctx.lineTo(x + w + 16, y + 2); ctx.lineTo(x + w / 2, y - h * 0.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd77a';
    for (let k = 0; k < 2; k++) { const wx = x + w * (0.22 + k * 0.38), wy = y + h * 0.18; ctx.fillRect(wx, wy, w * 0.18, h * 0.16); ctx.fillStyle = 'rgba(255,215,122,0.25)'; ctx.beginPath(); ctx.arc(wx + w * 0.09, wy + h * 0.08, w * 0.22, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd77a'; }
  }
  ctx.fillStyle = '#f4f6fb'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * 0.9);
  for (let i = 0; i <= 8; i++) ctx.quadraticCurveTo(W * (i - 0.5) / 8, H * (0.86 + (i % 2) * 0.03), W * i / 8, H * 0.9);
  ctx.lineTo(W, H); ctx.fill();
  grain(ctx, W, H, rng(9), 1400);
  drawSticker(ctx, 'moon', W * LAYOUT.moon.cx, { w: W * LAYOUT.moon.w, cy: H * LAYOUT.moon.cy });
}
function roofFloor(ctx, card, mask) {
  if (mask) { ctx.clearRect(0, 0, W, H); return; }
  ctx.fillStyle = '#9a463c'; ctx.fillRect(0, 0, W, H);
  const r = rng(13), rowH = 92;
  for (let row = 0; row * rowH < H + rowH; row++) {
    const y = row * rowH, off = (row % 2) * 60;
    for (let x = -120 + off; x < W + 120; x += 120) {
      ctx.fillStyle = r() < 0.5 ? '#b9574a' : '#a94f43';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 120, y); ctx.lineTo(x + 120, y + rowH * 0.7); ctx.quadraticCurveTo(x + 60, y + rowH * 1.25, x, y + rowH * 0.7); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e2e28'; ctx.lineWidth = 5; ctx.stroke();
    }
  }
  // snow drifts
  for (let i = 0; i < 16; i++) {
    const x = r() * W, y = r() * H, rx = 120 + r() * 220, ry = 40 + r() * 60;
    ctx.fillStyle = '#fbf6ee'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8eef6'; ctx.beginPath(); ctx.ellipse(x, y + ry * 0.5, rx * 0.8, ry * 0.35, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#fbf6ee'; ctx.fillRect(0, 0, W, 50);
  for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(i * 56, 50, 30, 0, Math.PI); ctx.fill(); }
  // gutter + icicles at the front edge
  ctx.fillStyle = '#7d8ea6'; ctx.fillRect(0, H - 46, W, 46);
  ctx.fillStyle = '#e2ebf1'; for (let x = 20; x < W; x += 70 + r() * 40) { ctx.beginPath(); ctx.moveTo(x, H - 46); ctx.lineTo(x + 26, H - 46); ctx.lineTo(x + 12, H - 46 + 10 + r() * 30); ctx.fill(); }
  grain(ctx, W, H, rng(17), 1600);
}

// ---------- scene 2: living room ----------
function livingBack(ctx, card, mask) {
  const pal = PALETTES[card.pal];
  const fw = LAYOUT.fire.w * W;
  if (mask) {
    ctx.clearRect(0, 0, W, H);
    drawSticker(ctx, 'fireplace', LAYOUT.fire.cx * W, { w: fw, bottom: H, mask: true });
    drawSticker(ctx, 'window', LAYOUT.window.cx * W, { w: LAYOUT.window.w * W, cy: H * LAYOUT.window.top + LAYOUT.window.w * W * 250 / 230 / 2, mask: true });
    return;
  }
  ctx.fillStyle = mix(pal.light, '#fbf1de', 0.35); ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = mix(pal.main, '#fbf1de', 0.72);
  for (let x = 0; x < W; x += 110) ctx.fillRect(x, 0, 44, H);
  const r = rng(21);
  ctx.fillStyle = mix(pal.main, '#fbf1de', 0.45);
  for (let x = 77; x < W; x += 110) for (let y = 60; y < H; y += 120) { starPath2D(ctx, x, y + (Math.floor(x / 110) % 2) * 60, 13, 5, 4, 0); ctx.fill(); }
  // wainscot
  const wy = H * 0.72;
  ctx.fillStyle = mix(pal.deep, '#8a5a3c', 0.5); ctx.fillRect(0, wy, W, H - wy);
  ctx.fillStyle = mix(pal.deep, '#5b3a2c', 0.4); ctx.fillRect(0, wy - 16, W, 26);
  ctx.strokeStyle = 'rgba(255,240,220,0.18)'; ctx.lineWidth = 6;
  for (let x = 40; x < W; x += 180) { ctx.strokeRect(x, wy + 50, 130, H - wy - 90); }
  grain(ctx, W, H, r, 1800);
  drawSticker(ctx, 'window', LAYOUT.window.cx * W, { w: LAYOUT.window.w * W, cy: H * LAYOUT.window.top + LAYOUT.window.w * W * 250 / 230 / 2 });
  // a little framed picture + garland above the fireplace
  const m = mantle(), fx = LAYOUT.fire.cx * W, top = H - fw * 300 / 400;
  ctx.save(); ctx.translate(fx, top - H * 0.17); ctx.rotate(-0.03);
  ctx.fillStyle = '#fbf1de'; ctx.strokeStyle = INK; ctx.lineWidth = 8; rr(ctx, -110, -80, 220, 160, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = mix(pal.main, '#fbf1de', 0.2); rr(ctx, -84, -56, 168, 112, 8); ctx.fill();
  ctx.fillStyle = '#fbf6ee'; ctx.font = `bold 54px ${fontCSS('script')}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Joy', 0, 4);
  ctx.restore();
  drawSticker(ctx, 'fireplace', fx, { w: fw, bottom: H });
  void m;
}
function livingFloor(ctx, card, mask) {
  const pal = PALETTES[card.pal];
  if (mask) { ctx.clearRect(0, 0, W, H); return; }
  ctx.fillStyle = '#c4925f'; ctx.fillRect(0, 0, W, H);
  const r = rng(31);
  for (let y = 0; y < H; y += 100) {
    ctx.fillStyle = r() < 0.5 ? '#b9825a' : '#c99a68'; ctx.fillRect(0, y, W, 96);
    ctx.fillStyle = '#8a5a3c'; ctx.fillRect(0, y + 96, W, 5);
    for (let x = (y / 100 % 2) * 260; x < W; x += 520) ctx.fillRect(x, y, 5, 100);
  }
  // round rug
  ctx.save(); ctx.translate(W * 0.5, H * 0.55);
  ctx.fillStyle = pal.main; ctx.beginPath(); ctx.ellipse(0, 0, W * 0.4, H * 0.36, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fbf1de'; ctx.lineWidth = 14; ctx.setLineDash([30, 20]); ctx.beginPath(); ctx.ellipse(0, 0, W * 0.35, H * 0.31, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = pal.deep; ctx.beginPath(); ctx.ellipse(0, 0, W * 0.24, H * 0.2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fbf1de'; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; starPath2D(ctx, Math.cos(a) * W * 0.3, Math.sin(a) * H * 0.255, 20, 8); ctx.fill(); }
  ctx.restore();
  grain(ctx, W, H, rng(33), 1800);
}

export function renderScene(ctx, card, act, page, { mask = false } = {}) {
  if (act === 'roof') (page === 'back' ? roofBack : roofFloor)(ctx, card, mask);
  else (page === 'back' ? livingBack : livingFloor)(ctx, card, mask);
}

// ---------- labels ----------
// Kraft gift tag with the sender's words
export function tagCanvas(text, to) {
  const c = makeCanvas(640, 300), x = c.getContext('2d');
  x.translate(320, 150); x.rotate(-0.04);
  x.fillStyle = '#f3dcb4'; x.strokeStyle = INK; x.lineWidth = 9; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(-250, -110); x.lineTo(200, -110); x.lineTo(285, 0); x.lineTo(200, 110); x.lineTo(-250, 110); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#fbf1de'; x.beginPath(); x.arc(212, 0, 18, 0, 7); x.fill(); x.stroke();
  x.strokeStyle = '#d9605a'; x.lineWidth = 7; x.beginPath(); x.moveTo(230, 0); x.quadraticCurveTo(280, -60, 300, -20); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#a9443e';
  x.font = `600 34px ${fontCSS('round')}`; x.fillText(to ? `For ${to}` : 'For you', -24, -66);
  const { s, lines } = fitText(x, text || '♥', sz => `${sz}px ${fontCSS('hand')}`, 76, 400, 150, 1.05, 30);
  x.fillStyle = INK; x.font = `${s}px ${fontCSS('hand')}`;
  lines.forEach((l, i) => x.fillText(l, -24, 22 + (i - (lines.length - 1) / 2) * s * 1.05));
  return c;
}
// Speech bubble
export function bubbleCanvas(text) {
  const c = makeCanvas(760, 340), x = c.getContext('2d');
  const { s, lines } = fitText(x, text, sz => `600 ${sz}px ${fontCSS('round')}`, 66, 620, 210, 1.18, 34);
  x.font = `600 ${s}px ${fontCSS('round')}`;
  const tw = Math.min(680, Math.max(...lines.map(l => x.measureText(l).width)) + 90), th = lines.length * s * 1.18 + 60;
  const bx = (760 - tw) / 2, by = (280 - th) / 2 + 10;
  x.fillStyle = '#fffaf0'; x.strokeStyle = INK; x.lineWidth = 9; x.lineJoin = 'round';
  rr(x, bx, by, tw, th, 46); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(380 - 34, by + th - 4); x.lineTo(380 - 10, 334); x.lineTo(380 + 30, by + th - 4); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#fffaf0'; x.fillRect(380 - 30, by + th - 12, 58, 14);
  x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, 380, by + th / 2 + (i - (lines.length - 1) / 2) * s * 1.18 + 2));
  return c;
}
// The letter Santa hands over
export function letterCanvas(card) {
  const c = makeCanvas(1200, 900), x = c.getContext('2d'), pal = PALETTES[card.pal];
  x.fillStyle = '#fbf3e2'; x.strokeStyle = INK; x.lineWidth = 10;
  rr(x, 20, 20, 1160, 860, 30); x.fill(); x.stroke();
  x.save(); rr(x, 20, 20, 1160, 860, 30); x.clip();
  x.strokeStyle = mix(pal.main, '#fbf3e2', 0.55); x.lineWidth = 3;
  for (let y = 250; y < 820; y += 74) { x.beginPath(); x.moveTo(90, y); x.lineTo(1110, y); x.stroke(); }
  x.fillStyle = pal.main; for (let i = 0; i < 30; i++) { x.fillRect(20 + i * 80, 20, 40, 22); x.fillRect(60 + i * 80, 858, 40, 22); }
  grain(x, 1200, 900, rng(5), 2000);
  x.restore();
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = pal.deep;
  x.font = `${84}px ${fontCSS('script')}`; x.fillText(card.env.to ? `Dear ${card.env.to},` : 'Dear you,', 90, 180);
  const { s, lines } = fitText(x, card.msg || 'Merry Christmas!', sz => `${sz}px ${fontCSS('hand')}`, 70, 1000, 74 * 6, 1.06, 36);
  x.fillStyle = INK; x.font = `${s}px ${fontCSS('hand')}`;
  const lh = Math.max(74, s * 1.06);
  lines.slice(0, 8).forEach((l, i) => x.fillText(l, 96, 236 + i * lh));
  x.textAlign = 'right'; x.fillStyle = pal.deep; x.font = `${64}px ${fontCSS('hand')}`;
  const sign = (card.sign || '') + (card.env.from ? (card.sign ? ' ' : '— ') + card.env.from : '');
  x.fillText(sign, 1100, 830);
  // tiny Santa stamp
  x.save(); x.translate(1010, 150); x.rotate(0.12);
  x.strokeStyle = '#c9534b'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 70, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 56, 0, 7); x.stroke();
  x.fillStyle = '#c9534b'; x.font = `700 22px ${fontCSS('round')}`; x.textAlign = 'center'; x.fillText('NORTH POLE', 0, -8); x.fillText('★ ★ ★', 0, 22);
  x.restore();
  return c;
}
// Outside back of the card
export function renderBack(ctx, card) {
  const pal = PALETTES[card.pal], w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.save(); shapePath(ctx, 'round', false, w, h); ctx.clip();
  ctx.fillStyle = pal.paper; ctx.fillRect(0, 0, w, h); grain(ctx, w, h, rng(5), 1200);
  ctx.font = `30px ${fontCSS('round')}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(91,58,44,0.55)';
  ctx.fillText("Santa's Stuck! · a pop-up Christmas card", w / 2, h * 0.88);
  ctx.restore();
}
export async function ensureFonts(card) {
  if (!document.fonts || !document.fonts.load) return;
  const t = [card.msg, card.sign, card.env.to, card.env.from, ...card.gifts.map(g => g.t)].join(' ');
  const jobs = [['script', "Santa's Stuck!Dear Joy" + t], ['hand', t + '…can you help him?For'], ['round', 'NORTH POLE Little help?! ' + t]]
    .map(([k, s]) => document.fonts.load(`48px ${fontCSS(k)}`, s).catch(() => { }));
  await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 2500))]);
}
