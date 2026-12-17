// Data model, templates, palettes, shapes, and share-link encoding

export const PAGE_W = 1600;
export const PAGE_H = 1200;

export const PALETTES = {
  midnight: { name: 'Midnight Blue', main: '#2f4370', deep: '#16213d', accent: '#d4372f', light: '#f6e3a8', paper: '#f7efdc', ink: '#2c1d18' },
  forest: { name: 'Pine Green', main: '#2f6b4f', deep: '#0f3a2a', accent: '#d4372f', light: '#f6e3a8', paper: '#f4ecdc', ink: '#2c1d18' },
  cranberry: { name: 'Cranberry', main: '#8e2a2c', deep: '#4e1418', accent: '#f6e3a8', light: '#f6e3a8', paper: '#f7efdc', ink: '#2c1d18' },
  cocoa: { name: 'Hot Cocoa', main: '#7a5238', deep: '#3e2a1f', accent: '#d4372f', light: '#f6e3a8', paper: '#f7efdc', ink: '#2c1d18' },
};

export const TEMPLATES = {
  plaid: { name: 'Cozy Plaid' },
  knit: { name: 'Knit Sweater' },
  night: { name: 'Snowy Night' },
  dots: { name: 'Cream Dots' },
  stripe: { name: 'Candy Stripe' },
};

export const SHAPES = {
  round: { name: 'Rounded' },
  scallop: { name: 'Scallop' },
};

// Fixed fonts per text role (no font picker). Chinese / other scripts fall back per-glyph.
export const FONTS = {
  script: { css: '"Pacifico", "ZCOOL KuaiLe", "Brush Script MT", cursive' },
  round: { css: '"Fredoka", "ZCOOL KuaiLe", "PingFang SC", "Microsoft YaHei", sans-serif' },
  hand: { css: '"Caveat", "Long Cang", "Kaiti SC", cursive' },
  brush: { css: '"Caveat Brush", "Caveat", "Long Cang", cursive' },
};
export const ROLE_FONT = { title: 'script', msg: 'hand', sign: 'hand' };

export const TEXT_COLORS = ['#5b3a2c', '#a9443e', '#d9605a', '#5f8450', '#4f6587', '#c08a2a', '#ffffff', '#fff3c4'];

// Gift-box wrapping paper (c = paper, p = little pattern) and ribbon colors
export const ENV_COLORS = {
  navy: { name: 'Starry Navy', c: '#22355e', p: '#f6e3a8' },
  red: { name: 'Cranberry', c: '#c2322b', p: '#fbf5ea' },
  green: { name: 'Pine', c: '#2f6b4f', p: '#f6e3a8' },
  kraft: { name: 'Kraft', c: '#c9a06a', p: '#d4372f' },
  cream: { name: 'Cream', c: '#f3e6c8', p: '#d4372f' },
};
export const SEAL_COLORS = {
  red: { name: 'Red', c: '#d4372f' },
  cream: { name: 'Butter', c: '#f6e3a8' },
  gold: { name: 'Gold', c: '#e8b54a' },
  green: { name: 'Green', c: '#2f7a4f' },
  navy: { name: 'Navy', c: '#22355e' },
};
export const EMBLEMS = { tree: '🎄', star: '⭐', heart: '❤', snowflake: '❄', bell: '🔔', char: 'Aa' };

export const GIFTS = ['gift_red', 'gift_green', 'gift_blue', 'gift_pink', 'gift_gold'];
export const MAX_GIFTS = 3;

export function defaultCard() {
  return {
    v: 1,
    tpl: 'plaid', shape: 'round',
    pal: 'midnight',
    env: { color: 'navy', seal: 'red', emblem: 'tree', ch: 'S', to: '', from: '' },
    msg: 'Thank you for always being my favorite person.\nMerry Christmas — I miss you!',
    sign: '— With love',
    gifts: [
      { k: 'gift_red', t: 'A big warm hug' },
      { k: 'gift_green', t: 'Hot cocoa date ☕' },
      { k: 'gift_blue', t: 'Concert tickets 🎫' },
    ],
  };
}

// Validate / fill in external data so a broken link can't crash the page
export function normalizeCard(c) {
  const d = defaultCard();
  if (!c || typeof c !== 'object') return d;
  const out = {
    v: 1, tpl: 'plaid', shape: 'round',
    pal: PALETTES[c.pal] ? c.pal : d.pal,
    env: Object.assign({}, d.env, c.env || {}),
    msg: typeof c.msg === 'string' ? c.msg.slice(0, 280) : d.msg,
    sign: typeof c.sign === 'string' ? c.sign.slice(0, 40) : d.sign,
    gifts: Array.isArray(c.gifts) ? c.gifts.slice(0, MAX_GIFTS).filter(g => g && GIFTS.includes(g.k)).map(g => ({ k: g.k, t: String(g.t ?? '').slice(0, 40) })) : d.gifts,
  };
  if (!out.gifts.length) out.gifts = [{ k: 'gift_red', t: '' }];
  if (!ENV_COLORS[out.env.color]) out.env.color = d.env.color;
  if (!SEAL_COLORS[out.env.seal]) out.env.seal = d.env.seal;
  if (!EMBLEMS[out.env.emblem]) out.env.emblem = d.env.emblem;
  out.env.to = String(out.env.to || '').slice(0, 40);
  out.env.from = String(out.env.from || '').slice(0, 40);
  out.env.ch = String(out.env.ch || 'S').slice(0, 2);
  return out;
}
function clampNum(v, a, b, def) { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : def; }

// Compact storage: drop ids, round numbers
function pack(card) {
  const { tpl, shape, ...c } = JSON.parse(JSON.stringify(card));
  return c;
}

function b64urlEncode(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const bin = atob(str); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function streamBytes(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

export async function encodeCard(card) {
  const json = new TextEncoder().encode(JSON.stringify(pack(card)));
  if (typeof CompressionStream !== 'undefined') {
    return 'z' + b64urlEncode(await streamBytes(json, new CompressionStream('deflate-raw')));
  }
  return 'j' + b64urlEncode(json);
}
export async function decodeCard(str) {
  const kind = str[0]; const bytes = b64urlDecode(str.slice(1));
  const raw = kind === 'z' ? await streamBytes(bytes, new DecompressionStream('deflate-raw')) : bytes;
  return normalizeCard(JSON.parse(new TextDecoder().decode(raw)));
}
