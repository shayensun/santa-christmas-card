// Data model, templates, palettes, shapes, and share-link encoding

export const PAGE_W = 1600;
export const PAGE_H = 1200;

export const PALETTES = {
  berry: { name: 'Berry Red', main: '#d9605a', deep: '#a9443e', accent: '#8fab74', light: '#f8e2d6', paper: '#fbf1de', ink: '#5b3a2c' },
  pine: { name: 'Sage Green', main: '#8fab74', deep: '#5f8450', accent: '#d9605a', light: '#e6eedb', paper: '#fbf3e2', ink: '#3f4f36' },
  night: { name: 'Dusk Blue', main: '#86a3bd', deep: '#4f6587', accent: '#f2c35b', light: '#e2ebf1', paper: '#fbf5ea', ink: '#3e4c6b' },
  latte: { name: 'Gingerbread', main: '#c4925f', deep: '#8a5a3c', accent: '#d9605a', light: '#f3e4cf', paper: '#fcf3e3', ink: '#5b3a2c' },
  candy: { name: 'Rose Pink', main: '#e49a98', deep: '#bf6b6c', accent: '#8fab74', light: '#fbe5df', paper: '#fdf4ea', ink: '#6b3a42' },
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
};
export const ROLE_FONT = { title: 'script', msg: 'hand', sign: 'hand' };

export const TEXT_COLORS = ['#5b3a2c', '#a9443e', '#d9605a', '#5f8450', '#4f6587', '#c08a2a', '#ffffff', '#fff3c4'];

export const ENV_COLORS = {
  cream: { name: 'Cream', c: '#f4e3c6' },
  kraft: { name: 'Kraft', c: '#d6b088' },
  red: { name: 'Red', c: '#d65a50' },
  green: { name: 'Green', c: '#5f9e74' },
  blue: { name: 'Blue', c: '#7f9cc9' },
  pink: { name: 'Pink', c: '#f0b4b6' },
};
export const SEAL_COLORS = {
  red: { name: 'Wine', c: '#b3322d' },
  gold: { name: 'Gold', c: '#d4a12e' },
  green: { name: 'Forest', c: '#2f6b48' },
  navy: { name: 'Navy', c: '#2f3b66' },
  pink: { name: 'Rose', c: '#c9566e' },
};
export const EMBLEMS = { tree: '🎄', star: '⭐', heart: '❤', snowflake: '❄', bell: '🔔', char: 'Aa' };

export const GIFTS = ['gift_red', 'gift_green', 'gift_blue', 'gift_pink', 'gift_gold'];
export const MAX_GIFTS = 3;

export function defaultCard() {
  return {
    v: 1,
    tpl: 'plaid', shape: 'round',
    pal: 'berry',
    env: { color: 'cream', seal: 'red', emblem: 'tree', ch: 'S', to: '', from: '' },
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
