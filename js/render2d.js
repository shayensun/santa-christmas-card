// 2D 绘制：页面背景、贴纸、文字、信封、封蜡纹理
import './art.js';
// 编辑器画布和 3D 贴图共用同一套绘制函数，保证所见即所得
import { STICKERS, stickerSVG, foilMaskSVG, ANIMS } from './stickers.js';
import { PALETTES, FONTS, PAGE_W, PAGE_H, ENV_COLORS, SEAL_COLORS } from './data.js';

const W = PAGE_W, H = PAGE_H;

// ---------- 工具 ----------
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function makeCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c;
}
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function hexA(hex, a) {
  const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h.slice(0, 6), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}
export function mix(h1, h2, t) {
  const p = h => { const n = parseInt(h.replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const a = p(h1), b = p(h2);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export function starPath2D(ctx, cx, cy, R, r, n = 5, rot = -90) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (rot + i * 180 / n) * Math.PI / 180, rad = i % 2 ? r : R;
    ctx[i ? 'lineTo' : 'moveTo'](cx + rad * Math.cos(a), cy + rad * Math.sin(a));
  }
  ctx.closePath();
}
function heartPath(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(cx - s * 1.3, cy + s * 0.1, cx - s * 0.9, cy - s * 0.9, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.9, cy - s * 0.9, cx + s * 1.3, cy + s * 0.1, cx, cy + s * 0.9);
  ctx.closePath();
}
function paperGrain(ctx, w, h, r, amount = 2200) {
  for (let i = 0; i < amount; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(90,58,46,0.05)' : 'rgba(255,255,255,0.10)';
    const s = 1 + r() * 2.4; ctx.fillRect(r() * w, r() * h, s, s);
  }
}

// ---------- 贴纸图像（带白色描边，像模切贴纸） ----------
const stickerCache = {};
export const BORDER = 0.045; // 白边宽度（相对内容宽度）
const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
const svgSrc = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
// One printable layer of a sticker: die-cut art (white border), paper back, and a gold-foil mask
export async function buildLayer(id, svg, withBorder = true) {
  const st = STICKERS[id]; if (st.noborder) withBorder = false;
  // phones have a tight canvas-memory budget: keep layers small and skip the foil mask (this card has no foil)
  const img = await loadImg(svgSrc(svg)), mimg = null;
  if (!img) return null;
  const cw = st.res || (SMALL_SCREEN ? 340 : 420), k = cw / st.w, ch = Math.round(st.h * k), b = withBorder ? Math.round(cw * BORDER) : 2;
  const sil = makeCanvas(cw, ch); const sc = sil.getContext('2d');
  sc.drawImage(img, 0, 0, cw, ch);
  { // binary silhouette: soft glows don't get a white border
    const d0 = sc.getImageData(0, 0, cw, ch), d = d0.data;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] >= 150 ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a; }
    sc.putImageData(d0, 0, 0);
  }
  const white = makeCanvas(cw + 2 * b, ch + 2 * b); const wc = white.getContext('2d');
  if (withBorder) for (const rad of [b, b * 0.66, b * 0.33]) for (let a = 0; a < 360; a += 12) wc.drawImage(sil, b + Math.cos(a * Math.PI / 180) * rad, b + Math.sin(a * Math.PI / 180) * rad);
  else wc.drawImage(sil, b, b);
  const cut = makeCanvas(white.width, white.height); const cc = cut.getContext('2d');
  cc.drawImage(white, 0, 0); cc.drawImage(img, b, b, cw, ch);
  { // soft paper grain on top of the art
    const gr = rng(id.length * 97 + cw); cc.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 2600; i++) { cc.fillStyle = gr() < 0.5 ? 'rgba(90,58,44,0.07)' : 'rgba(255,255,255,0.10)'; const s = 1 + gr() * 2.2; cc.fillRect(gr() * cut.width, gr() * cut.height, s, s); }
    cc.globalCompositeOperation = 'source-over';
  }
  const back = makeCanvas(white.width, white.height); const bc = back.getContext('2d');
  bc.drawImage(white, 0, 0); bc.globalCompositeOperation = 'source-in'; bc.fillStyle = '#f3ece0'; bc.fillRect(0, 0, back.width, back.height);
  const mask = null;
  if (mimg) {
    const mc = mask.getContext('2d'); mc.drawImage(mimg, b, b, cw, ch);
    const d0 = mc.getImageData(0, 0, mask.width, mask.height), d = d0.data;
    for (let i = 0; i < d.length; i += 4) { const a = d[i] > 128 && d[i + 3] > 128 ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a; }
    mc.putImageData(d0, 0, 0);
  }
  return { img, cut, back, mask, cw, ch, b, ratio: st.h / st.w, sw: st.w };
}
// Only the art this card actually uses (building every sticker runs phones out of canvas memory)
export const USED_STICKERS = ['sp_body', 'sp_armL', 'sp_head', 'sp_eyesO', 'sp_eyesC', 'sp_blush', 'sp_beard', 'sp_mouth', 'sp_stache', 'sp_hat', 'sp_pompom', 'sp_armR',
  'sp_legL', 'sp_legR', 'sp_hem', 'chimney', 'sleigh', 'reindeer', 'gifts', 'gift_red', 'gift_green', 'gift_blue', 'gift_pink', 'gift_gold',
  'stocking_r', 'stocking_g', 'stocking_b', 'table', 'cookie0', 'cookie1', 'cookie2', 'milk', 'sack', 'tree', 'fireplace', 'window', 'letter', 'moon', 'hand'];
const SMALL_SCREEN = typeof window !== 'undefined' && Math.min(screen.width, screen.height) < 600;
export function loadStickers() {
  if (loadStickers.p) return loadStickers.p;
  // a few at a time, so a phone never holds many half-built canvases at once
  return (loadStickers.p = (async () => {
    const ids = USED_STICKERS.filter(id => STICKERS[id]);
    for (let i = 0; i < ids.length; i += 4) {
      await Promise.all(ids.slice(i, i + 4).map(async id => { const full = await buildLayer(id, stickerSVG(id)); if (full) stickerCache[id] = full; }));
    }
  })());
}
export function getSticker(id) { return stickerCache[id]; }

// ---------- 字体 ----------
export function fontCSS(key) { return (FONTS[key] || FONTS.round).css; }
export async function ensureFonts(card) {
  if (!document.fonts || !document.fonts.load) return;
  const jobs = [];
  const add = (f, text) => { const fam = fontCSS(f); jobs.push(document.fonts.load(`48px ${fam}`, text || 'A').catch(() => { })); };
  for (const p in card.pages) for (const it of card.pages[p]) if (it.k === 'tx') add(it.f, it.tx);
  add('hand', 'To:From' + (card.env.to || '') + (card.env.from || ''));
  add('round', (card.env.ch || 'M') + 'NORTHPOLE2026');
  await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 2500))]);
}

// ---------- 页面背景 ----------
const bgCache = new Map();
export function getBackground(tpl, palKey, page) {
  const key = tpl + '|' + palKey + '|' + page;
  if (bgCache.has(key)) return bgCache.get(key);
  const c = makeCanvas(W, H); const ctx = c.getContext('2d');
  drawBackground(ctx, tpl, PALETTES[palKey], page);
  if (bgCache.size > 40) bgCache.clear();
  bgCache.set(key, c);
  return c;
}

function plaid(ctx, x, y, w, h, base, band, line) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  const step = 170, bw = 84;
  ctx.fillStyle = hexA(band, 0.5);
  for (let i = -1; i * step < w + step; i++) ctx.fillRect(x + i * step + 20, y, bw, h);
  for (let j = -1; j * step < h + step; j++) ctx.fillRect(x, y + j * step + 20, w, bw);
  ctx.strokeStyle = hexA(line, 0.35); ctx.lineWidth = 5;
  for (let i = -1; i * step < w + step; i++) { ctx.beginPath(); ctx.moveTo(x + i * step + 62, y); ctx.lineTo(x + i * step + 62, y + h); ctx.stroke(); }
  for (let j = -1; j * step < h + step; j++) { ctx.beginPath(); ctx.moveTo(x, y + j * step + 62); ctx.lineTo(x + w, y + j * step + 62); ctx.stroke(); }
  ctx.restore();
}
function knit(ctx, x, y, w, h, base) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let j = 0; j < h / 22 + 1; j++) for (let i = 0; i < w / 26 + 1; i++) {
    const px = x + i * 26 + (j % 2) * 0, py = y + j * 22;
    ctx.strokeStyle = 'rgba(0,0,0,0.10)';
    ctx.beginPath(); ctx.moveTo(px + 3, py + 4); ctx.lineTo(px + 13, py + 18); ctx.lineTo(px + 23, py + 4); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.moveTo(px + 4, py + 2); ctx.lineTo(px + 13, py + 14); ctx.stroke();
  }
  ctx.restore();
}
function fairIsle(ctx, y, h, bg, fg, motif = 'heart') {
  ctx.fillStyle = bg; ctx.fillRect(0, y, W, h);
  ctx.fillStyle = fg;
  const z = 26;
  for (const yy of [y + 8, y + h - 8 - z / 2]) {
    ctx.beginPath(); ctx.moveTo(0, yy + z / 2);
    for (let x = 0; x <= W + z; x += z) ctx.lineTo(x, (x / z) % 2 ? yy : yy + z / 2);
    ctx.lineTo(W, yy + z / 2); ctx.lineTo(0, yy + z / 2); ctx.fill();
  }
  const cy = y + h / 2, n = Math.round(W / 130);
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.5) * W / n;
    if (i % 2 === 0) { heartPath(ctx, cx, cy, h * 0.2); ctx.fill(); }
    else { // 小雪花
      ctx.save(); ctx.strokeStyle = fg; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let a = 0; a < 3; a++) { ctx.beginPath(); const an = a * Math.PI / 3; ctx.moveTo(cx - Math.cos(an) * h * 0.2, cy - Math.sin(an) * h * 0.2); ctx.lineTo(cx + Math.cos(an) * h * 0.2, cy + Math.sin(an) * h * 0.2); ctx.stroke(); }
      ctx.restore();
    }
  }
}
function scallopFrame(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  const nx = Math.round(w / (r * 1.7)), ny = Math.round(h / (r * 1.7));
  for (let i = 0; i <= nx; i++) { const px = x + i * w / nx; ctx.beginPath(); ctx.arc(px, y, r, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(px, y + h, r, 0, 7); ctx.fill(); }
  for (let j = 0; j <= ny; j++) { const py = y + j * h / ny; ctx.beginPath(); ctx.arc(x, py, r, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + w, py, r, 0, 7); ctx.fill(); }
}
function stitch(ctx, x, y, w, h, rad, color, lw = 5) {
  ctx.save(); ctx.setLineDash([18, 14]); ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = lw;
  rr(ctx, x, y, w, h, rad); ctx.stroke(); ctx.restore();
}
function candyStripes(ctx, x, y, w, h, c1, c2) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = c2; ctx.fillRect(x, y, w, h); ctx.fillStyle = c1;
  for (let i = -h; i < w + h; i += 90) { ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i + 45, y); ctx.lineTo(x + i + 45 - h, y + h); ctx.lineTo(x + i - h, y + h); ctx.fill(); }
  ctx.restore();
}
function nightSky(ctx, pal, r, h = H) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, mix(pal.deep, '#1d2240', 0.35)); g.addColorStop(1, mix(pal.main, '#8a6f9e', 0.25));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
  for (let i = 0; i < 140; i++) {
    const x = r() * W, y = r() * h * 0.85, s = r();
    ctx.fillStyle = `rgba(255,248,220,${0.35 + s * 0.6})`;
    if (s > 0.92) { starPath2D(ctx, x, y, 14, 4, 4, 0); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(x, y, 1.5 + s * 3, 0, 7); ctx.fill(); }
  }
}
function snowHills(ctx, y0, colorA = '#ffffff', colorB = '#e7eef8') {
  ctx.fillStyle = colorB;
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, y0 + 40); ctx.bezierCurveTo(W * 0.25, y0 - 60, W * 0.45, y0 + 80, W * 0.7, y0 + 10); ctx.bezierCurveTo(W * 0.85, y0 - 30, W, y0 + 20, W, y0 + 20); ctx.lineTo(W, H); ctx.fill();
  ctx.fillStyle = colorA;
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, y0 + 110); ctx.bezierCurveTo(W * 0.3, y0 + 40, W * 0.55, y0 + 150, W, y0 + 70); ctx.lineTo(W, H); ctx.fill();
}
// Base (floor) of the pop-up: the same warm paper as the rest of the card, dusted with snow
function snowGround(ctx, pal, r) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(pal.paper, pal.light, 0.35)); g.addColorStop(1, mix(pal.paper, '#ffffff', 0.25));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  paperGrain(ctx, W, H, r, 1800);
  for (let i = 0; i < 22; i++) {
    const x = r() * W, y = r() * H, rad = 80 + r() * 200;
    const gg = ctx.createRadialGradient(x, y, 0, x, y, rad);
    gg.addColorStop(0, 'rgba(255,255,255,0.55)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = hexA(pal.main, 0.12 + r() * 0.15);
    ctx.beginPath(); ctx.arc(r() * W, r() * H, 1.5 + r() * 3, 0, 7); ctx.fill();
  }
  ctx.fillStyle = hexA(pal.deep, 0.16);
  for (let i = 0; i < 9; i++) {
    const x = W * 0.06 + i * 70, y = H * 0.93 - i * 26 + (i % 2) * 22;
    ctx.beginPath(); ctx.ellipse(x, y, 13, 19, -0.6, 0, 7); ctx.fill();
  }
}

export function drawBackground(ctx, tpl, pal, page) {
  const r = rng((tpl + page).split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
  ctx.save();
  if (page === 'floor') {
    snowGround(ctx, pal, r);
    // 靠近读者一侧的花边
    if (tpl === 'plaid') plaid(ctx, 0, H - 70, W, 70, pal.main, pal.deep, pal.paper);
    else if (tpl === 'knit') { knit(ctx, 0, H - 90, W, 90, pal.main); }
    else if (tpl === 'stripe') candyStripes(ctx, 0, H - 60, W, 60, pal.main, pal.paper);
    else if (tpl === 'dots') scallopFrame(ctx, 0, H, W, 0, 34, pal.main);
    else { ctx.fillStyle = hexA(pal.deep, 0.15); ctx.fillRect(0, H - 30, W, 30); }
    ctx.restore(); return;
  }
  if (tpl === 'plaid') {
    if (page === 'cover') {
      plaid(ctx, 0, 0, W, H, pal.main, pal.deep, pal.paper);
      const lw = W * 0.66, lh = H * 0.66, lx = (W - lw) / 2, ly = (H - lh) / 2;
      ctx.shadowColor = 'rgba(60,30,20,0.25)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
      scallopFrame(ctx, lx, ly, lw, lh, 30, pal.paper);
      ctx.fillStyle = pal.paper; rr(ctx, lx, ly, lw, lh, 10); ctx.fill();
      ctx.shadowColor = 'transparent';
      stitch(ctx, lx + 26, ly + 26, lw - 52, lh - 52, 30, hexA(pal.main, 0.7));
    } else {
      ctx.fillStyle = pal.paper; ctx.fillRect(0, 0, W, H); paperGrain(ctx, W, H, r);
      plaid(ctx, 0, 0, W, 110, pal.main, pal.deep, pal.paper);
      plaid(ctx, 0, H - 70, W, 70, pal.main, pal.deep, pal.paper);
      ctx.strokeStyle = hexA(pal.main, 0.6); ctx.lineWidth = 5; ctx.setLineDash([18, 14]);
      ctx.beginPath(); ctx.moveTo(0, 140); ctx.lineTo(W, 140); ctx.moveTo(0, H - 100); ctx.lineTo(W, H - 100); ctx.stroke();
    }
  } else if (tpl === 'knit') {
    if (page === 'cover') {
      knit(ctx, 0, 0, W, H, pal.main);
      fairIsle(ctx, 70, 150, pal.paper, pal.main);
      fairIsle(ctx, H - 220, 150, pal.paper, pal.main);
      ctx.fillStyle = hexA(pal.deep, 0.2); ctx.fillRect(0, 60, W, 10); ctx.fillRect(0, H - 70, W, 10);
    } else {
      ctx.fillStyle = pal.paper; ctx.fillRect(0, 0, W, H); paperGrain(ctx, W, H, r);
      knit(ctx, 0, 0, W, 170, pal.main);
      fairIsle(ctx, 20, 130, pal.paper, pal.main);
      knit(ctx, 0, H - 60, W, 60, pal.main);
    }
  } else if (tpl === 'night') {
    if (page === 'cover') {
      nightSky(ctx, pal, r);
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(W * 0.83, H * 0.2, 70, 0, 7); ctx.fill();
      ctx.fillStyle = mix(pal.deep, '#1d2240', 0.35); ctx.beginPath(); ctx.arc(W * 0.83 + 34, H * 0.2 - 24, 62, 0, 7); ctx.fill();
      snowHills(ctx, H * 0.74);
    } else {
      nightSky(ctx, pal, r);
      snowHills(ctx, H * 0.8);
    }
  } else if (tpl === 'dots') {
    ctx.fillStyle = pal.paper; ctx.fillRect(0, 0, W, H); paperGrain(ctx, W, H, r);
    for (let j = 0; j < 14; j++) for (let i = 0; i < 18; i++) {
      ctx.fillStyle = (i + j) % 3 === 0 ? hexA(pal.main, 0.35) : hexA(pal.accent, 0.18);
      ctx.beginPath(); ctx.arc(i * 96 + (j % 2) * 48 + 20, j * 92 + 30, 12, 0, 7); ctx.fill();
    }
    if (page === 'cover') {
      scallopFrame(ctx, 50, 50, W - 100, H - 100, 30, pal.main);
      ctx.fillStyle = pal.paper; rr(ctx, 64, 64, W - 128, H - 128, 20); ctx.fill();
      for (let j = 0; j < 14; j++) for (let i = 0; i < 18; i++) {
        if ((i + j) % 2) continue;
        ctx.fillStyle = hexA(pal.main, 0.16); ctx.beginPath(); ctx.arc(i * 96 + (j % 2) * 48 + 20, j * 92 + 30, 10, 0, 7); ctx.fill();
      }
      stitch(ctx, 96, 96, W - 192, H - 192, 24, hexA(pal.main, 0.55));
    } else {
      ctx.fillStyle = pal.paper; rr(ctx, 60, 120, W - 120, H - 200, 40); ctx.fill();
      scallopFrame(ctx, -20, 0, W + 40, 0, 46, pal.main);
      stitch(ctx, 90, 150, W - 180, H - 260, 30, hexA(pal.main, 0.45));
    }
  } else if (tpl === 'stripe') {
    candyStripes(ctx, 0, 0, W, H, pal.main, pal.paper);
    const m = page === 'cover' ? 70 : 54;
    ctx.shadowColor = 'rgba(60,30,20,0.2)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
    ctx.fillStyle = pal.paper; rr(ctx, m, m, W - 2 * m, H - 2 * m, 46); ctx.fill();
    ctx.shadowColor = 'transparent';
    const rr2 = rng(99); paperGrain(ctx, W, H, rr2, 900);
    stitch(ctx, m + 24, m + 24, W - 2 * m - 48, H - 2 * m - 48, 30, hexA(pal.accent, 0.6));
  }
  ctx.restore();
}

// 模板默认文字颜色
export function inkFor(tpl, palKey, page) {
  const pal = PALETTES[palKey];
  if (tpl === 'night' && page !== 'floor') return '#fff6dc';
  return pal.ink;
}

// ---------- Card shapes ----------
// Outline of a page in pixel space. The hinge (fold) edge stays straight.
// hingeTop=false: hinge at the bottom (inside·top page); true: hinge at the top (cover, base).
const shapeCache = new Map();
export function shapeOutline(shape, hingeTop, w = W, h = H) {
  const key = shape + hingeTop + w + 'x' + h;
  if (shapeCache.has(key)) return shapeCache.get(key);
  let pts = [];
  const arc = (cx, cy, rx, ry, a0, a1, n = 18) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } };
  if (shape === 'round') {
    const r = w * 0.075;
    arc(r, r, r, r, Math.PI, Math.PI * 1.5); arc(w - r, r, r, r, Math.PI * 1.5, Math.PI * 2);
    pts.push([w, h], [0, h]);
  } else if (shape === 'arch') {
    const top = h * 0.34;
    pts.push([0, h], [0, top]);
    arc(w / 2, top, w / 2, top, Math.PI, Math.PI * 2, 48);
    pts.push([w, h]);
  } else if (shape === 'scallop') {
    const amp = w * 0.022, d = amp;
    const edge = (P, Q, n, nx, ny) => {
      for (let b = 0; b < n; b++) for (let i = 0; i <= 8; i++) {
        const t = (b + i / 8) / n, s = Math.sin(Math.PI * i / 8);
        pts.push([P[0] + (Q[0] - P[0]) * t + nx * amp * s, P[1] + (Q[1] - P[1]) * t + ny * amp * s]);
      }
    };
    edge([d, h], [d, d], 9, -1, 0);
    edge([d, d], [w - d, d], 12, 0, -1);
    edge([w - d, d], [w - d, h], 9, 1, 0);
  } else {
    pts.push([0, 0], [w, 0], [w, h], [0, h]);
  }
  if (hingeTop) pts = pts.map(([x, y]) => [x, h - y]).reverse();
  shapeCache.set(key, pts);
  return pts;
}
export function shapePath(ctx, shape, hingeTop, w, h) {
  const pts = shapeOutline(shape, hingeTop, w, h);
  ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.closePath();
}

// ---------- 元素 ----------
const measureCtx = makeCanvas(4, 4).getContext('2d');
export function textFont(it, h = H) { return `${Math.round(it.s * h)}px ${fontCSS(it.f)}`; }
export function itemSize(it, w = W, h = H) {
  if (it.k === 'st') {
    const st = STICKERS[it.st]; const sw = it.s * w; return { w: sw, h: sw * (st ? st.h / st.w : 1) };
  }
  measureCtx.font = textFont(it, h);
  const lines = String(it.tx || ' ').split('\n');
  const fs = it.s * h;
  let mw = 0; for (const l of lines) mw = Math.max(mw, measureCtx.measureText(l || ' ').width);
  return { w: Math.max(mw, fs * 0.6) + fs * 0.3, h: lines.length * fs * 1.28 + fs * 0.1 };
}

export function drawItem(ctx, it, opts = {}) {
  const w = opts.w || W, h = opts.h || H;
  if (opts.mask && it.k !== 'st') return;
  const { w: iw, h: ih } = itemSize(it, w, h);
  ctx.save();
  ctx.translate(it.x * w, it.y * h);
  ctx.rotate(it.r * Math.PI / 180);
  if (it.k === 'st') {
    const sc = stickerCache[it.st];
    if (sc) {
      if (it.fl) ctx.scale(-1, 1);
      const k = iw / sc.cw; const dw = sc.cut.width * k, dh = sc.cut.height * k;
      if (opts.popPreview) {
        // 在底座页面上：画一个落地阴影
        ctx.fillStyle = 'rgba(70,90,120,0.22)'; ctx.beginPath(); ctx.ellipse(0, ih / 2, iw * 0.45, iw * 0.07, 0, 0, 7); ctx.fill();
      }
      if (opts.mask) { ctx.drawImage(sc.mask, -dw / 2, -dh / 2, dw, dh); }
      else {
        ctx.shadowColor = 'rgba(70,40,30,0.25)'; ctx.shadowBlur = iw * 0.05; ctx.shadowOffsetY = iw * 0.02;
        ctx.drawImage(sc.cut, -dw / 2, -dh / 2, dw, dh);
      }
    }
  } else {
    const fs = it.s * h; const lines = String(it.tx || '').split('\n');
    ctx.font = textFont(it, h); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lh = fs * 1.28, y0 = -((lines.length - 1) * lh) / 2;
    if (it.o) {
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = fs * 0.2;
      lines.forEach((l, i) => ctx.strokeText(l, 0, y0 + i * lh));
    }
    ctx.fillStyle = it.c;
    lines.forEach((l, i) => ctx.fillText(l, 0, y0 + i * lh));
  }
  ctx.restore();
}

// Draw a whole page. page: cover | back | floor
export function renderPage(ctx, card, page, opts = {}) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  shapePath(ctx, card.shape || 'rect', page !== 'back', w, h); ctx.clip();
  if (!opts.mask) ctx.drawImage(getBackground(card.tpl, card.pal, page), 0, 0, w, h);
  for (const it of card.pages[page]) {
    if (page === 'floor' && it.pop && it.k === 'st') {
      if (opts.forTexture) continue; // pop-ups stand up in 3D instead of being printed
      drawItem(ctx, it, { w, h, popPreview: true });
    } else if (!(opts.noStickers && it.k === 'st')) drawItem(ctx, it, { w, h, mask: opts.mask });
  }
  ctx.restore();
}

// Outside back of the card (under the base)
export function renderCardBack(ctx, card) {
  const pal = PALETTES[card.pal]; const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.save(); shapePath(ctx, card.shape || 'rect', false, w, h); ctx.clip();
  ctx.fillStyle = pal.paper; ctx.fillRect(0, 0, w, h); paperGrain(ctx, w, h, rng(5), 1200);
  ctx.fillStyle = hexA(pal.main, 0.8); starPath2D(ctx, w / 2, h * 0.8, 26, 11); ctx.fill();
  ctx.font = `30px ${fontCSS('round')}`; ctx.textAlign = 'center'; ctx.fillStyle = hexA(pal.ink, 0.55);
  ctx.fillText('Merry Christmas · Holiday Card Workshop', w / 2, h * 0.88);
  ctx.restore();
}

// ---------- 信封 ----------
export const ENV_TEX_W = 1800, ENV_TEX_H = 1360;
export const STAMP = { x: 0.79, y: 0.62, w: 170, h: 200, rot: 0.06 };
// metallic gold-foil gradient
export function foil(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  [[0, '#a8752a'], [0.18, '#f6dd8a'], [0.32, '#c8963a'], [0.5, '#fff1bf'], [0.62, '#d4a548'], [0.8, '#9a6a22'], [1, '#eccb6c']].forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
// The stamp, centred at the origin. mask=true draws the gold-foil areas white on black.
function drawStamp(ctx, col, mask, cutHoles) {
  const sw = STAMP.w, sh = STAMP.h;
  ctx.save();
  ctx.fillStyle = mask ? '#000' : '#fffaf0';
  if (!mask && !cutHoles) { ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; }
  ctx.beginPath(); ctx.rect(-sw / 2, -sh / 2, sw, sh); ctx.fill(); ctx.shadowColor = 'transparent';
  if (cutHoles) ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = mask ? '#000' : col; // perforations
  for (let i = 0; i <= 8; i++) { const x = -sw / 2 + i * sw / 8; ctx.beginPath(); ctx.arc(x, -sh / 2, 7, 0, 7); ctx.arc(x, sh / 2, 7, 0, 7); ctx.fill(); }
  for (let i = 0; i <= 9; i++) { const y = -sh / 2 + i * sh / 9; ctx.beginPath(); ctx.arc(-sw / 2, y, 7, 0, 7); ctx.arc(sw / 2, y, 7, 0, 7); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
  const ix = -sw / 2 + 14, iy = -sh / 2 + 14, iw = sw - 28, ih = sh - 28;
  ctx.fillStyle = mask ? '#000' : '#9c3c37'; ctx.fillRect(ix, iy, iw, ih);
  const fg = mask ? '#fff' : foil(ctx, ix, iy, ix + iw, iy + ih);
  ctx.strokeStyle = fg; ctx.lineWidth = 4; ctx.strokeRect(ix + 6, iy + 6, iw - 12, ih - 12);
  ctx.lineWidth = 1.5; ctx.strokeRect(ix + 12, iy + 12, iw - 24, ih - 24);
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(30, -16); ctx.lineTo(16, -16); ctx.lineTo(40, 20); ctx.lineTo(20, 20); ctx.lineTo(48, 52);
  ctx.lineTo(-48, 52); ctx.lineTo(-20, 20); ctx.lineTo(-40, 20); ctx.lineTo(-16, -16); ctx.lineTo(-30, -16); ctx.closePath(); ctx.fill();
  ctx.fillRect(-8, 52, 16, 12);
  starPath2D(ctx, 0, -66, 13, 5.5); ctx.fill();
  ctx.fillStyle = mask ? '#000' : '#9c3c37'; for (const [x, y] of [[-12, 4], [14, -4], [-20, 38], [18, 34], [0, 22]]) { ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill(); }
  ctx.fillStyle = fg; ctx.font = `600 22px ${fontCSS('round')}`; ctx.textAlign = 'center'; ctx.fillText('2026', 0, 82);
  if (!mask) foilSpeckle(ctx, ix, iy, iw, ih);
  ctx.restore();
}
// Stamp textures for the 3D envelope (colour + foil mask), 2× resolution
export function renderStampTex(colorCanvas, maskCanvas, card) {
  const col = ENV_COLORS[card.env.color].c;
  for (const [cv, m] of [[colorCanvas, false], [maskCanvas, true]]) {
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    c.save(); c.translate(cv.width / 2, cv.height / 2); c.scale(2, 2); drawStamp(c, col, m, true); c.restore();
  }
}
function foilSpeckle(ctx, x, y, w, h) {
  const r = rng(77); ctx.save(); ctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 160; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(120,80,20,0.25)'; ctx.fillRect(x + r() * w, y + r() * h, 1.5, 1.5); }
  ctx.restore();
}
export const FLAP_RATIO = 0.58; // 封口三角高度 / 信封高度

function envPaper(ctx, w, h, color, seed) {
  ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(80,50,30,0.05)' : 'rgba(255,255,255,0.08)';
    const s = 1 + r() * 3; ctx.fillRect(r() * w, r() * h, s, s);
  }
}
export function renderEnvFront(ctx, card) {
  const w = ctx.canvas.width, h = ctx.canvas.height; const col = ENV_COLORS[card.env.color].c;
  const vY = h * 0.56;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w / 2, vY); ctx.lineTo(w, 0); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.clip();
  envPaper(ctx, w, h, col, 11);
  // 侧翼与底翼的折痕阴影
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.47, h * 0.6); ctx.lineTo(0, h); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.53, h * 0.6); ctx.lineTo(w, h); ctx.fill();
  ctx.strokeStyle = 'rgba(70,40,25,0.18)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(w * 0.47, h * 0.6); ctx.lineTo(w * 0.53, h * 0.6); ctx.lineTo(w, h); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(w / 2, vY - 4); ctx.lineTo(w - 4, 0); ctx.stroke();
  // 文字
  const dark = ['red', 'green', 'blue'].includes(card.env.color);
  const ink = dark ? '#fff8ec' : '#5b3a2c';
  ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  if (card.env.to) {
    ctx.font = `92px ${fontCSS('hand')}`; ctx.fillText('To: ' + card.env.to, w * 0.2, h * 0.76);
    ctx.strokeStyle = hexA(ink, 0.35); ctx.lineWidth = 4; ctx.setLineDash([2, 14]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(w * 0.19, h * 0.81); ctx.lineTo(w * 0.72, h * 0.81); ctx.stroke(); ctx.setLineDash([]);
  }
  if (card.env.from) { ctx.font = `66px ${fontCSS('hand')}`; ctx.textAlign = 'right'; ctx.fillText('From: ' + card.env.from, w * 0.84, h * 0.91); }
  // Stamp with gold-foil detailing
  const sx = w * STAMP.x, sy = h * STAMP.y;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(STAMP.rot); drawStamp(ctx, col, false, false); ctx.restore();
  // 邮戳
  ctx.save(); ctx.translate(sx - 150, sy - 20); ctx.rotate(-0.25);
  ctx.strokeStyle = 'rgba(80,60,90,0.4)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 70, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(80,60,90,0.45)'; ctx.font = `bold 24px ${fontCSS('round')}`; ctx.textAlign = 'center'; ctx.fillText('NORTH', 0, -10); ctx.fillText('POLE', 0, 20);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(80, -24 + i * 24); ctx.bezierCurveTo(130, -44 + i * 24, 170, -4 + i * 24, 230, -24 + i * 24); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}
export function renderEnvLining(ctx, card) {
  const pal = PALETTES[card.pal]; const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.fillStyle = pal.paper; ctx.fillRect(0, 0, w, h);
  // 内衬：细小格纹 + 小星星
  ctx.globalAlpha = 0.9; plaidSmall(ctx, w, h, pal); ctx.globalAlpha = 1;
}
function plaidSmall(ctx, w, h, pal) {
  ctx.fillStyle = pal.light; ctx.fillRect(0, 0, w, h);
  const step = 90;
  ctx.fillStyle = hexA(pal.main, 0.28);
  for (let x = 0; x < w; x += step) ctx.fillRect(x, 0, 36, h);
  for (let y = 0; y < h; y += step) ctx.fillRect(0, y, w, 36);
  ctx.fillStyle = hexA(pal.paper, 0.8);
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) { starPath2D(ctx, x + 63, y + 63, 9, 4); ctx.fill(); }
}
export function renderEnvFlap(ctx, card, inner) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w / 2 + 70, h - 50); ctx.quadraticCurveTo(w / 2, h + 6, w / 2 - 70, h - 50); ctx.closePath(); ctx.clip();
  if (inner) renderEnvLining(ctx, card);
  else {
    envPaper(ctx, w, h, mix(ENV_COLORS[card.env.color].c, '#ffffff', 0.06), 23);
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0.06)'); g.addColorStop(1, 'rgba(255,255,255,0.08)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(70,40,25,0.25)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w / 2 + 70, h - 50); ctx.quadraticCurveTo(w / 2, h + 6, w / 2 - 70, h - 50); ctx.lineTo(w, 0); ctx.stroke();
  }
  ctx.restore();
}
// 封蜡纹理：颜色贴图 + 凹凸贴图
export function renderSeal(colorCanvas, bumpCanvas, card) {
  const s = colorCanvas.width, c = colorCanvas.getContext('2d'), b = bumpCanvas.getContext('2d');
  const col = SEAL_COLORS[card.env.seal].c;
  const g = c.createRadialGradient(s * 0.42, s * 0.4, s * 0.05, s / 2, s / 2, s * 0.55);
  g.addColorStop(0, mix(col, '#ffffff', 0.18)); g.addColorStop(1, mix(col, '#000000', 0.18));
  c.fillStyle = g; c.fillRect(0, 0, s, s);
  b.fillStyle = '#808080'; b.fillRect(0, 0, s, s);
  // 外缘隆起、内圈凹陷
  const rg = b.createRadialGradient(s / 2, s / 2, s * 0.30, s / 2, s / 2, s * 0.5);
  rg.addColorStop(0, '#5a5a5a'); rg.addColorStop(0.55, '#5a5a5a'); rg.addColorStop(0.75, '#d0d0d0'); rg.addColorStop(1, '#909090');
  b.fillStyle = rg; b.fillRect(0, 0, s, s);
  const ring = (ctx, color, lw) => { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.3, 0, 7); ctx.stroke(); };
  ring(c, mix(col, '#ffffff', 0.12), s * 0.018); ring(b, '#d8d8d8', s * 0.02);
  const draw = (ctx, color) => {
    ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const cx = s / 2, cy = s / 2, k = s / 512;
    switch (card.env.emblem) {
      case 'tree':
        ctx.beginPath(); ctx.moveTo(cx, cy - 95 * k); ctx.lineTo(cx + 45 * k, cy - 25 * k); ctx.lineTo(cx + 25 * k, cy - 25 * k); ctx.lineTo(cx + 65 * k, cy + 35 * k); ctx.lineTo(cx + 30 * k, cy + 35 * k);
        ctx.lineTo(cx + 80 * k, cy + 90 * k); ctx.lineTo(cx - 80 * k, cy + 90 * k); ctx.lineTo(cx - 30 * k, cy + 35 * k); ctx.lineTo(cx - 65 * k, cy + 35 * k); ctx.lineTo(cx - 25 * k, cy - 25 * k); ctx.lineTo(cx - 45 * k, cy - 25 * k); ctx.closePath();
        ctx.fill(); ctx.fillRect(cx - 12 * k, cy + 88 * k, 24 * k, 26 * k); break;
      case 'star': starPath2D(ctx, cx, cy + 6 * k, 105 * k, 45 * k); ctx.fill(); break;
      case 'heart': heartPath(ctx, cx, cy + 6 * k, 95 * k); ctx.fill(); break;
      case 'snowflake':
        ctx.lineWidth = 20 * k;
        for (let i = 0; i < 6; i++) {
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(i * Math.PI / 3);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -100 * k); ctx.moveTo(0, -55 * k); ctx.lineTo(-26 * k, -80 * k); ctx.moveTo(0, -55 * k); ctx.lineTo(26 * k, -80 * k); ctx.stroke(); ctx.restore();
        } break;
      case 'bell':
        ctx.beginPath(); ctx.moveTo(cx - 70 * k, cy + 60 * k); ctx.quadraticCurveTo(cx - 50 * k, cy + 40 * k, cx - 50 * k, cy - 10 * k); ctx.quadraticCurveTo(cx - 50 * k, cy - 90 * k, cx, cy - 90 * k);
        ctx.quadraticCurveTo(cx + 50 * k, cy - 90 * k, cx + 50 * k, cy - 10 * k); ctx.quadraticCurveTo(cx + 50 * k, cy + 40 * k, cx + 70 * k, cy + 60 * k); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy + 78 * k, 20 * k, 0, 7); ctx.fill(); break;
      default:
        ctx.font = `600 ${Math.round(180 * k)}px ${fontCSS('round')}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(card.env.ch || 'M', cx, cy + 10 * k);
    }
    ctx.restore();
  };
  draw(c, mix(col, '#ffffff', 0.1)); draw(b, '#e8e8e8');
  // 蜡的光泽斑点
  const r = rng(3);
  for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.06})`; c.beginPath(); c.arc(r() * s, r() * s, 4 + r() * 18, 0, 7); c.fill(); }
}

// 场景背景：暖色渐变 + 散景光斑
export function renderSceneBg(ctx, card) {
  const pal = PALETTES[card.pal]; const w = ctx.canvas.width, h = ctx.canvas.height;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, mix(pal.deep, '#2a1a22', 0.55)); g.addColorStop(0.65, mix(pal.deep, '#4a2a2a', 0.3)); g.addColorStop(1, mix(pal.main, '#5a3a2e', 0.45));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const r = rng(42);
  const glow = ctx.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, Math.max(w, h) * 0.6);
  glow.addColorStop(0, 'rgba(255,214,150,0.28)'); glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  const cols = ['255,214,120', '255,170,140', '255,240,200', '200,230,190'];
  const unit = Math.min(w, h);
  for (let i = 0; i < 46; i++) {
    const x = r() * w, y = r() * h, rad = unit * (0.012 + r() * 0.05);
    const gg = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const c = cols[i % cols.length], a = 0.12 + r() * 0.3;
    gg.addColorStop(0, `rgba(${c},${a})`); gg.addColorStop(0.7, `rgba(${c},${a * 0.6})`); gg.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
  }
}
