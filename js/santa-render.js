// 2D textures for "Santa's Stuck!": cover, the two pop-up scenes, gift tags, speech bubbles, the letter.
import { PALETTES, PAGE_W, PAGE_H, ENV_COLORS, SEAL_COLORS } from './data.js';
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
// ---------- oil-pastel helpers ----------
// short waxy strokes on top of a flat fill (clipped to whatever is already drawn when atop=true)
export function crayon(ctx, x, y, w, h, r, { light = 0.16, dark = 0.12, density = 1, angle = -0.9, atop = true } = {}) {
  ctx.save(); if (atop) ctx.globalCompositeOperation = 'source-atop';
  const n = Math.round(w * h / 70 * density);
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const px = x + r() * w, py = y + r() * h, len = 5 + r() * 16, a = angle + (r() - 0.5) * 0.7;
    const lightOne = r() < 0.55;
    ctx.strokeStyle = lightOne ? `rgba(255,250,240,${light * (0.3 + r())})` : `rgba(20,10,5,${dark * (0.3 + r())})`;
    ctx.lineWidth = 1 + r() * 2.6;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len); ctx.stroke();
  }
  ctx.restore();
}
// a blob with a wobbly, crayon-ish edge
export function fuzzy(ctx, cx, cy, rx, ry, color, r, wob = 0.12) {
  const n = 28, ph = r() * 6;
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, k = 1 + wob * (Math.sin(a * 5 + ph) * 0.5 + (r() - 0.5));
    const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill();
}
function snowDots(ctx, w, h, r, n = 60, maxR = 12, yMax = 1) {
  for (let i = 0; i < n; i++) fuzzy(ctx, r() * w, r() * h * yMax, 4 + r() * maxR, 4 + r() * maxR, `rgba(251,245,234,${0.75 + r() * 0.25})`, r, 0.18);
}
function pine(ctx, x, base, hgt, col, snow, r) {
  for (let k = 0; k < 3; k++) {
    const y0 = base - hgt * (0.32 + k * 0.26), wd = hgt * (0.5 - k * 0.12);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y0 - hgt * 0.3); ctx.lineTo(x + wd / 2, y0 + hgt * 0.12); ctx.lineTo(x - wd / 2, y0 + hgt * 0.12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = snow; ctx.beginPath(); ctx.moveTo(x, y0 - hgt * 0.3); ctx.lineTo(x + wd * 0.18, y0 - hgt * 0.16); ctx.lineTo(x - wd * 0.18, y0 - hgt * 0.16); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#3e231a'; ctx.fillRect(x - hgt * 0.04, base - hgt * 0.22, hgt * 0.08, hgt * 0.22);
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
  if (mask) return;
  ctx.save(); shapePath(ctx, 'round', true, W, H); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(pal.deep, '#0b2a20', 0.25)); g.addColorStop(1, pal.deep);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng(11);
  crayon(ctx, 0, 0, W, H, r, { light: 0.07, dark: 0.12, density: 0.8 });
  snowDots(ctx, W, H * 0.8, r, 46, 11);
  for (let i = 0; i < 6; i++) { const x = r() * W, y = r() * H * 0.7; fuzzy(ctx, x, y, 14, 14, '#d4372f', r, 0.08); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(x - 4, y - 5, 3.5, 0, 7); ctx.fill(); }
  // snowy ground
  ctx.fillStyle = '#fbf5ea'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let i = 0; i <= 16; i++) ctx.lineTo(W * i / 16, H * 0.86 + Math.sin(i * 1.7) * 14 + r() * 10 - Math.sin(i / 16 * Math.PI) * 40);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  crayon(ctx, 0, H * 0.78, W, H * 0.22, r, { light: 0, dark: 0.06 });
  ctx.restore();
  // hand lettering
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save(); ctx.translate(W / 2, H * 0.2); ctx.rotate(-0.04);
  ctx.font = `${Math.round(H * 0.15)}px ${fontCSS('brush')}`; ctx.fillStyle = '#f6ecd6'; ctx.fillText("Santa's Stuck!", 0, 0);
  ctx.font = `${Math.round(H * 0.065)}px ${fontCSS('brush')}`; ctx.fillStyle = '#f2c96a'; ctx.fillText('…can you help him? ☆', 0, H * 0.12);
  ctx.restore();
  crayon(ctx, 0, 0, W, H * 0.45, rng(5), { light: 0.0, dark: 0.18, density: 0.5 });
}

// ---------- scene 1: rooftop at night ----------
function roofBack(ctx, card, mask) {
  const pal = PALETTES[card.pal];
  if (mask) { ctx.clearRect(0, 0, W, H); return; }
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(pal.deep, '#0a241b', 0.3)); g.addColorStop(1, mix(pal.deep, pal.main, 0.45));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = rng(7);
  crayon(ctx, 0, 0, W, H, r, { light: 0.06, dark: 0.12, density: 0.8 });
  snowDots(ctx, W, H, r, 70, 10, 0.75);
  // far hills with little pines and houses
  ctx.fillStyle = mix(pal.deep, '#08201a', 0.35);
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * 0.72); ctx.quadraticCurveTo(W * 0.3, H * 0.6, W * 0.55, H * 0.7); ctx.quadraticCurveTo(W * 0.8, H * 0.78, W, H * 0.66); ctx.lineTo(W, H); ctx.fill();
  for (let i = 0; i < 14; i++) pine(ctx, r() * W, H * (0.78 + r() * 0.1), 90 + r() * 80, mix(pal.deep, '#1f5a3a', 0.6), '#f6efe2', r);
  for (let i = 0; i < 5; i++) {
    const x = 120 + i * 320 + r() * 80, w = 120 + r() * 50, h = 90 + r() * 40, y = H * 0.84 - h;
    ctx.fillStyle = ['#c9925a', '#b5483a', '#7fa7c9', '#e8b54a'][i % 4]; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fbf5ea'; ctx.beginPath(); ctx.moveTo(x - 18, y + 6); ctx.lineTo(x + w / 2, y - h * 0.55); ctx.lineTo(x + w + 18, y + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd77a'; ctx.fillRect(x + w * 0.3, y + h * 0.3, w * 0.3, h * 0.32);
  }
  ctx.fillStyle = '#fbf5ea'; ctx.beginPath(); ctx.moveTo(0, H);
  for (let i = 0; i <= 20; i++) ctx.lineTo(W * i / 20, H * 0.88 + Math.sin(i * 2.1) * 10 + r() * 8);
  ctx.lineTo(W, H); ctx.fill();
  crayon(ctx, 0, H * 0.6, W, H * 0.4, rng(8), { light: 0.05, dark: 0.08 });
  drawSticker(ctx, 'moon', W * LAYOUT.moon.cx, { w: W * LAYOUT.moon.w, cy: H * LAYOUT.moon.cy });
}
function roofFloor(ctx, card, mask) {
  if (mask) { ctx.clearRect(0, 0, W, H); return; }
  ctx.fillStyle = '#8c3329'; ctx.fillRect(0, 0, W, H);
  const r = rng(13), rowH = 96;
  for (let row = 0; row * rowH < H + rowH; row++) {
    const y = row * rowH, off = (row % 2) * 70;
    for (let x = -140 + off; x < W + 140; x += 140) {
      ctx.fillStyle = ['#c0473a', '#b5402f', '#c9533f'][Math.floor(r() * 3)];
      ctx.beginPath(); ctx.moveTo(x + 4, y); ctx.lineTo(x + 136, y); ctx.lineTo(x + 136, y + rowH * 0.62); ctx.quadraticCurveTo(x + 70, y + rowH * 1.2, x + 4, y + rowH * 0.62); ctx.closePath(); ctx.fill();
    }
  }
  crayon(ctx, 0, 0, W, H, r, { light: 0.14, dark: 0.12, density: 1.1 });
  for (let i = 0; i < 18; i++) fuzzy(ctx, r() * W, r() * H, 90 + r() * 200, 30 + r() * 50, '#fbf5ea', r, 0.16);
  ctx.fillStyle = '#fbf5ea'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 40);
  for (let i = 24; i >= 0; i--) ctx.lineTo(W * i / 24, 40 + Math.sin(i * 1.9) * 12 + r() * 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3424'; ctx.fillRect(0, H - 44, W, 44);
  ctx.fillStyle = '#e7eef3'; for (let x = 30; x < W; x += 80 + r() * 50) { ctx.beginPath(); ctx.moveTo(x, H - 44); ctx.lineTo(x + 22, H - 44); ctx.lineTo(x + 10, H - 44 + 12 + r() * 26); ctx.fill(); }
  crayon(ctx, 0, H * 0.5, W, H * 0.5, rng(19), { light: 0.08, dark: 0.06 });
}

// ---------- scene 2: living room ----------
function livingBack(ctx, card, mask) {
  const pal = PALETTES[card.pal];
  const fw = LAYOUT.fire.w * W;
  if (mask) { ctx.clearRect(0, 0, W, H); return; }
  const r = rng(21);
  ctx.fillStyle = '#f3dfa6'; ctx.fillRect(0, 0, W, H);
  crayon(ctx, 0, 0, W, H, r, { light: 0.12, dark: 0.07, density: 1 });
  // little hand-drawn pattern: red dots and tiny trees
  for (let y = 70, row = 0; y < H * 0.7; y += 130, row++) for (let x = 60 + (row % 2) * 90; x < W; x += 180) {
    if ((x + y) % 360 < 180) fuzzy(ctx, x, y, 10, 10, 'rgba(212,55,47,0.55)', r, 0.15);
    else { ctx.fillStyle = 'rgba(47,107,79,0.5)'; ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x + 14, y + 12); ctx.lineTo(x - 14, y + 12); ctx.closePath(); ctx.fill(); }
  }
  // wainscot
  const wy = H * 0.7;
  ctx.fillStyle = pal.main; ctx.fillRect(0, wy, W, H - wy);
  ctx.fillStyle = pal.deep; ctx.fillRect(0, wy - 10, W, 24);
  crayon(ctx, 0, wy - 10, W, H - wy + 10, r, { light: 0.14, dark: 0.1 });
  ctx.strokeStyle = 'rgba(246,227,168,0.55)'; ctx.lineWidth = 5; ctx.setLineDash([14, 12]);
  for (let x = 40; x < W; x += 190) { rr(ctx, x, wy + 50, 140, H - wy - 90, 18); ctx.stroke(); }
  ctx.setLineDash([]);
  drawSticker(ctx, 'window', LAYOUT.window.cx * W, { w: LAYOUT.window.w * W, cy: H * LAYOUT.window.top + LAYOUT.window.w * W * 250 / 230 / 2 });
  // a little framed doodle above the fireplace
  const fx = LAYOUT.fire.cx * W, top = H - fw * 300 / 400;
  ctx.save(); ctx.translate(fx, top - H * 0.16); ctx.rotate(-0.03);
  ctx.fillStyle = '#9c6a3c'; rr(ctx, -116, -84, 232, 168, 22); ctx.fill();
  ctx.fillStyle = pal.deep; rr(ctx, -94, -62, 188, 124, 14); ctx.fill();
  crayon(ctx, -116, -84, 232, 168, rng(4), { light: 0.12, dark: 0.08 });
  ctx.fillStyle = '#f6e3a8'; ctx.font = `64px ${fontCSS('brush')}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Joy', 0, 2);
  ctx.restore();
  drawSticker(ctx, 'fireplace', fx, { w: fw, bottom: H });
}
function livingFloor(ctx, card, mask) {
  const pal = PALETTES[card.pal];
  if (mask) { ctx.clearRect(0, 0, W, H); return; }
  const r = rng(31);
  for (let y = 0; y < H; y += 110) {
    ctx.fillStyle = ['#c9925a', '#bd8650', '#d39d65'][Math.floor(r() * 3)]; ctx.fillRect(0, y, W, 104);
    ctx.fillStyle = '#9c6a3c'; ctx.fillRect(0, y + 104, W, 6);
  }
  crayon(ctx, 0, 0, W, H, r, { light: 0.14, dark: 0.1, angle: 0 });
  // round rug
  ctx.save(); ctx.translate(W * 0.5, H * 0.56);
  fuzzy(ctx, 0, 0, W * 0.4, H * 0.36, '#d4372f', r, 0.03);
  ctx.strokeStyle = '#f6e3a8'; ctx.lineWidth = 12; ctx.setLineDash([22, 18]); ctx.beginPath(); ctx.ellipse(0, 0, W * 0.35, H * 0.31, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  fuzzy(ctx, 0, 0, W * 0.23, H * 0.19, pal.main, r, 0.03);
  ctx.restore();
  crayon(ctx, W * 0.08, H * 0.18, W * 0.84, H * 0.76, rng(37), { light: 0.18, dark: 0.08 });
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
  x.fillStyle = '#e3c08e';
  x.beginPath(); x.moveTo(-250, -100); x.quadraticCurveTo(-250, -110, -240, -110); x.lineTo(200, -110); x.lineTo(285, 0); x.lineTo(200, 110); x.lineTo(-240, 110); x.quadraticCurveTo(-250, 110, -250, 100); x.closePath(); x.fill();
  crayon(x, -260, -120, 560, 240, rng(text.length + 1), { light: 0.15, dark: 0.12 });
  x.strokeStyle = '#fbf5ea'; x.lineWidth = 4; x.setLineDash([10, 9]); x.beginPath(); x.moveTo(-232, -92); x.lineTo(192, -92); x.lineTo(262, 0); x.lineTo(192, 92); x.lineTo(-232, 92); x.closePath(); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#fbf5ea'; x.beginPath(); x.arc(212, 0, 16, 0, 7); x.fill();
  x.strokeStyle = '#d4372f'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(226, 0); x.quadraticCurveTo(278, -60, 304, -24); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#d4372f';
  x.font = `36px ${fontCSS('brush')}`; x.fillText(to ? `For ${to}` : 'For you', -24, -62);
  const { s, lines } = fitText(x, text || '♥', sz => `${sz}px ${fontCSS('brush')}`, 78, 400, 140, 1.02, 30);
  x.fillStyle = '#2c1d18'; x.font = `${s}px ${fontCSS('brush')}`;
  lines.forEach((l, i) => x.fillText(l, -24, 24 + (i - (lines.length - 1) / 2) * s * 1.02));
  return c;
}
// Speech bubble (hand-drawn: cream paper, dashed edge, brush lettering)
export function bubbleCanvas(text) {
  const c = makeCanvas(760, 340), x = c.getContext('2d');
  const { s, lines } = fitText(x, text, sz => `${sz}px ${fontCSS('brush')}`, 76, 620, 210, 1.1, 36);
  x.font = `${s}px ${fontCSS('brush')}`;
  const tw = Math.min(700, Math.max(...lines.map(l => x.measureText(l).width)) + 96), th = lines.length * s * 1.1 + 56;
  const bx = (760 - tw) / 2, by = (280 - th) / 2 + 10;
  x.fillStyle = '#fbf5ea'; rr(x, bx, by, tw, th, 50); x.fill();
  x.beginPath(); x.moveTo(380 - 34, by + th - 6); x.lineTo(380 - 6, 334); x.lineTo(380 + 30, by + th - 6); x.closePath(); x.fill();
  crayon(x, 0, 0, 760, 340, rng(text.length + 3), { light: 0, dark: 0.08 });
  x.strokeStyle = '#c9a98a'; x.lineWidth = 4; x.setLineDash([12, 10]); rr(x, bx + 10, by + 10, tw - 20, th - 20, 40); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#2c1d18'; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, 380, by + th / 2 + (i - (lines.length - 1) / 2) * s * 1.1 + 3));
  return c;
}
// The letter Santa hands over
export function letterCanvas(card) {
  const c = makeCanvas(1200, 900), x = c.getContext('2d'), pal = PALETTES[card.pal];
  x.fillStyle = '#f7ecd4'; rr(x, 20, 20, 1160, 860, 44); x.fill();
  crayon(x, 0, 0, 1200, 900, rng(5), { light: 0.12, dark: 0.08 });
  x.save(); rr(x, 20, 20, 1160, 860, 44); x.clip();
  x.strokeStyle = 'rgba(47,67,112,0.22)'; x.lineWidth = 3;
  for (let y = 274; y < 800; y += 74) { x.beginPath(); x.moveTo(90, y); x.lineTo(1110, y); x.stroke(); }
  x.restore();
  x.strokeStyle = '#d4372f'; x.lineWidth = 6; x.setLineDash([18, 14]); rr(x, 46, 46, 1108, 808, 30); x.stroke(); x.setLineDash([]);
  const rr2 = rng(9); for (let i = 0; i < 10; i++) fuzzy(x, 70 + rr2() * 1060, 60 + rr2() * 40, 5, 5, ['#d4372f', pal.main, '#e8b54a'][i % 3], rr2, 0.2);
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = pal.main;
  x.font = `${88}px ${fontCSS('brush')}`; x.fillText(card.env.to ? `Dear ${card.env.to},` : 'Dear you,', 90, 186);
  const { s, lines } = fitText(x, card.msg || 'Merry Christmas!', sz => `${sz}px ${fontCSS('hand')}`, 70, 1000, 74 * 6, 1.06, 36);
  x.fillStyle = '#2c1d18'; x.font = `${s}px ${fontCSS('hand')}`;
  const lh = Math.max(74, s * 1.06);
  lines.slice(0, 7).forEach((l, i) => x.fillText(l, 96, 262 + i * lh));
  x.textAlign = 'right'; x.fillStyle = '#d4372f'; x.font = `${66}px ${fontCSS('brush')}`;
  const sign = (card.sign || '') + (card.env.from ? (card.sign ? ' ' : '— ') + card.env.from : '');
  x.fillText(sign, 1100, 826);
  x.save(); x.translate(1020, 150); x.rotate(0.12); drawSticker(x, 'tree', 0, { w: 120, cy: 0 }); x.restore();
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

// ---------- the gift box ----------
// wrapping paper, tiled on the box
export function wrapCanvas(card) {
  const w = ENV_COLORS[card.env.color] || ENV_COLORS.navy;
  const c = makeCanvas(512, 512), x = c.getContext('2d'), r = rng(42);
  x.fillStyle = w.c; x.fillRect(0, 0, 512, 512);
  crayon(x, 0, 0, 512, 512, r, { light: 0.12, dark: 0.12, density: 1.2, atop: false });
  for (let i = 0; i < 9; i++) {
    const px = (i % 3) * 170 + 50 + ((i / 3 | 0) % 2) * 60, py = (i / 3 | 0) * 170 + 60;
    if (i % 2) { x.fillStyle = w.p; starPath2D(x, px, py, 26, 11, 5, -Math.PI / 2); x.fill(); }
    else fuzzy(x, px, py, 12, 12, w.p, r, 0.2);
    fuzzy(x, px + 60, py + 40, 5, 5, w.p, r, 0.3);
  }
  return c;
}
// a hand-drawn ribbon strip (tiles along its length)
export function ribbonCanvas(card) {
  const col = (SEAL_COLORS[card.env.seal] || SEAL_COLORS.red).c;
  const c = makeCanvas(64, 256), x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, 64, 256);
  crayon(x, 0, 0, 64, 256, rng(3), { light: 0.2, dark: 0.12, angle: 1.4, atop: false });
  x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 3; x.setLineDash([10, 8]);
  x.beginPath(); x.moveTo(9, 0); x.lineTo(9, 256); x.moveTo(55, 0); x.lineTo(55, 256); x.stroke();
  return c;
}
// the bow on top, drawn as one flat piece
export function bowCanvas(card) {
  const col = (SEAL_COLORS[card.env.seal] || SEAL_COLORS.red).c;
  const c = makeCanvas(512, 340), x = c.getContext('2d'), r = rng(8);
  const dark = mix(col, '#000000', 0.25);
  x.lineJoin = 'round';
  // tails
  x.fillStyle = dark;
  x.beginPath(); x.moveTo(236, 170); x.lineTo(150, 320); x.lineTo(190, 300); x.lineTo(214, 330); x.lineTo(262, 182); x.fill();
  x.beginPath(); x.moveTo(276, 170); x.lineTo(362, 320); x.lineTo(322, 300); x.lineTo(298, 330); x.lineTo(250, 182); x.fill();
  // loops
  for (const s of [-1, 1]) {
    x.fillStyle = col; x.beginPath(); x.moveTo(256, 168);
    x.bezierCurveTo(256 + s * 60, 40, 256 + s * 250, 40, 256 + s * 220, 150);
    x.bezierCurveTo(256 + s * 200, 230, 256 + s * 90, 220, 256, 168); x.fill();
    x.fillStyle = dark; x.beginPath(); x.moveTo(256, 168); x.bezierCurveTo(256 + s * 70, 110, 256 + s * 150, 110, 256 + s * 140, 160); x.bezierCurveTo(256 + s * 110, 180, 256 + s * 60, 180, 256, 168); x.fill();
  }
  fuzzy(x, 256, 168, 42, 38, col, r, 0.08);
  crayon(x, 0, 0, 512, 340, r, { light: 0.22, dark: 0.12 });
  x.strokeStyle = 'rgba(255,255,255,0.65)'; x.lineWidth = 4; x.setLineDash([9, 8]);
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(256 + s * 30, 150); x.bezierCurveTo(256 + s * 70, 62, 256 + s * 220, 66, 256 + s * 200, 146); x.stroke(); }
  return c;
}
// little tag on the box: who it's for
export function boxTagCanvas(card) {
  const c = makeCanvas(420, 260), x = c.getContext('2d');
  x.fillStyle = '#e3c08e';
  x.beginPath(); x.moveTo(70, 20); x.lineTo(400, 20); x.lineTo(400, 240); x.lineTo(70, 240); x.lineTo(14, 130); x.closePath(); x.fill();
  crayon(x, 0, 0, 420, 260, rng(6), { light: 0.15, dark: 0.12 });
  x.fillStyle = '#fbf5ea'; x.beginPath(); x.arc(62, 130, 14, 0, 7); x.fill();
  x.strokeStyle = '#fbf5ea'; x.lineWidth = 4; x.setLineDash([9, 8]); x.strokeRect(92, 38, 290, 184); x.setLineDash([]);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#d4372f'; x.font = `44px ${fontCSS('brush')}`; x.fillText('To', 236, 78);
  const name = card.env.to || 'you';
  const { s } = fitText(x, name, sz => `${sz}px ${fontCSS('brush')}`, 78, 260, 90, 1, 30);
  x.fillStyle = '#2c1d18'; x.font = `${s}px ${fontCSS('brush')}`; x.fillText(name, 236, 150);
  return c;
}

// ---------- page background: a crayon night sky ----------
export function renderNightBg(ctx, card) {
  const pal = PALETTES[card.pal], w = ctx.canvas.width, h = ctx.canvas.height;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, mix(pal.deep, '#0b1226', 0.35)); g.addColorStop(0.7, pal.deep); g.addColorStop(1, mix(pal.deep, pal.main, 0.4));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const r = rng(77);
  crayon(ctx, 0, 0, w, h, r, { light: 0.07, dark: 0.14, density: 0.9, atop: false });
  for (let i = 0; i < 70; i++) fuzzy(ctx, r() * w, r() * h, 2 + r() * 5, 2 + r() * 5, `rgba(251,245,234,${0.35 + r() * 0.5})`, r, 0.2);
  // little doodled stars
  ctx.strokeStyle = 'rgba(246,227,168,0.85)'; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = r() * w, y = r() * h * 0.8, s = 6 + r() * 9; ctx.lineWidth = 2 + r() * 1.5;
    ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
    ctx.moveTo(x - s * 0.6, y - s * 0.6); ctx.lineTo(x + s * 0.6, y + s * 0.6); ctx.moveTo(x + s * 0.6, y - s * 0.6); ctx.lineTo(x - s * 0.6, y + s * 0.6); ctx.stroke();
  }
  // soft vignette
  const v = ctx.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.3, w / 2, h * 0.55, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(5,8,20,0.45)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}

// ---------- hand-drawn garland (tiles along its length) ----------
export function garlandCanvas() {
  const c = makeCanvas(1024, 160), x = c.getContext('2d'), r = rng(64);
  for (let i = 0; i < 70; i++) { const px = (i / 70) * 1024 + (r() - 0.5) * 20, py = 80 + (r() - 0.5) * 50; fuzzy(x, px, py, 26 + r() * 14, 20 + r() * 10, i % 3 ? '#2f6b4f' : '#245a41', r, 0.3); }
  for (let i = 0; i < 40; i++) { const px = r() * 1024, py = 80 + (r() - 0.5) * 60; x.strokeStyle = i % 2 ? '#3f8a62' : '#1f4d38'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 40, py + (r() - 0.5) * 30); x.stroke(); }
  crayon(x, 0, 0, 1024, 160, r, { light: 0.2, dark: 0.12 });
  for (let i = 0; i < 12; i++) { const px = 40 + i * 85 + r() * 20, py = 70 + (r() - 0.5) * 40; for (let k = 0; k < 3; k++) fuzzy(x, px + k * 12 - 12, py + (k % 2) * 8, 9, 9, '#d4372f', r, 0.15); }
  for (let i = 0; i < 6; i++) { const px = 90 + i * 170, py = 96; fuzzy(x, px, py, 14, 18, '#7a5238', r, 0.1); }
  return c;
}
