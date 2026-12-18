// Hand-drawn oil-pastel style: no dark outlines, waxy crayon grain, rough edges,
// light dashed "stitch" lines along the edges, dot eyes and rosy cheeks.
// These definitions override the sticker-style art of the same ids.
import { STICKERS } from './stickers.js';

export const C = {
  red: '#d4372f', red2: '#a8261f', redL: '#f3a08c', sleeve: '#c22e27', white: '#fbf5ea', shade: '#e6dccb', skin: '#f6d6bd', cheek: '#f09a94',
  nose: '#e47d82', brown: '#5a3424', brown2: '#3e231a', belt: '#3b2620', gold: '#e8b54a', wood: '#c9925a', wood2: '#9c6a3c',
  green: '#2f7a4f', green2: '#1f5a3a', deep: '#0f4430', brick: '#b5483a', brick2: '#8c3329', sky: '#14402f', moon: '#f4dc8a',
  blue: '#5f86b8', navy: '#22355e', cream: '#f6e3a8', pink: '#f2a7a2', ink: '#2c1d18',
};
// waxy grain + slightly wobbly edges, applied per drawing
const FILTER = `<defs><filter id="pastel" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="warp"/>
  <feDisplacementMap in="SourceGraphic" in2="warp" scale="4.5" xChannelSelector="R" yChannelSelector="G" result="rough"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.55 0.16" numOctaves="3" seed="9" result="streak"/>
  <feColorMatrix in="streak" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.6 1.45" result="light"/>
  <feComposite in="light" in2="rough" operator="in" result="lightIn"/>
  <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed="2" result="speck"/>
  <feColorMatrix in="speck" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 1.25" result="dark"/>
  <feComposite in="dark" in2="rough" operator="in" result="darkIn"/>
  <feComponentTransfer in="lightIn" result="lightSoft"><feFuncA type="linear" slope="0.34"/></feComponentTransfer>
  <feComponentTransfer in="darkIn" result="darkSoft"><feFuncA type="linear" slope="0.22"/></feComponentTransfer>
  <feMerge><feMergeNode in="rough"/><feMergeNode in="lightSoft"/><feMergeNode in="darkSoft"/></feMerge>
</filter>
<filter id="fluff" x="-10%" y="-10%" width="120%" height="120%">
  <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="11" result="w"/>
  <feDisplacementMap in="SourceGraphic" in2="w" scale="9" xChannelSelector="R" yChannelSelector="G"/>
</filter></defs>`;
const wrap = s => `${FILTER}<g filter="url(#pastel)">${s}</g>`;
// fill + an optional light dashed stitch line along the edge
const p = (fill, stitch = null, sw = 2.6) => `fill="${fill}"` + (stitch ? ` stroke="${stitch}" stroke-width="${sw}" stroke-dasharray="3.5 3.5" stroke-linecap="round"` : '');
const fur = (circles, col = C.white) => `<g filter="url(#fluff)"><g fill="${col}" stroke="#ffffff" stroke-width="2" stroke-dasharray="2.5 3">${circles}</g></g>`;
const fluffRow = (x1, x2, y, r = 10) => { const n = Math.max(2, Math.round((x2 - x1) / (r * 0.95))); let s = `<rect x="${x1}" y="${y - r * 0.7}" width="${x2 - x1}" height="${r * 1.4}" rx="${r * 0.7}"/>`; for (let i = 0; i <= n; i++) s += `<circle cx="${(x1 + (x2 - x1) * i / n + ((i * 53) % 5) - 2).toFixed(1)}" cy="${(y + ((i * 29) % 7) - 3).toFixed(1)}" r="${(r * (0.75 + ((i * 37) % 9) / 22)).toFixed(1)}"/>`; return s; };
const shadeStroke = (d, w = 6, col = 'rgba(120,20,15,0.35)') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
const ART = (w, h, body, extra = {}) => Object.assign({ name: 'art', w, h, nospark: true, noborder: true, body: wrap(body) }, extra);

// Chubby Santa: big head, short round body (all parts share one 260 x 300 viewBox)
const SW = 260, SH = 300;
// key points (sticker units) used by the story for pivots and targets
export const SP = {
  w: SW, h: SH, neck: [130, 162], armL: [66, 178], armR: [194, 178], beard: [130, 128], mouth: [130, 148],
  hat: [130, 70], pompom: [206, 40], headTop: [130, 6], belly: [130, 228], beardPull: [130, 180], hand: [36, 236], tickleY: 200,
  pompomHit: [214, 36],
};
const ARM = `<path d="M70 174 Q40 190 30 226 Q30 240 44 242 Q58 240 60 226 Q66 206 86 196 Z" ${p(C.sleeve, C.redL)}/>` +
  shadeStroke('M50 208 Q42 222 42 232', 5) +
  fur(`<ellipse cx="44" cy="234" rx="19" ry="9"/>`) + `<circle cx="42" cy="250" r="15" fill="${C.brown}"/><ellipse cx="28" cy="244" rx="6" ry="8" fill="${C.brown}"/>`;
const mir = s => `<g transform="translate(260 0) scale(-1 1)">${s}</g>`;
const legUp = (x, dir) =>
  `<path d="M${x - 22} 240 Q${x - 24} 190 ${x - 20} 154 L${x + 20} 154 Q${x + 24} 190 ${x + 22} 240 Z" ${p(C.red, C.redL)}/>` + shadeStroke(`M${x + 10} 228 L${x + 10} 170`, 5) +
  fur(fluffRow(x - 24, x + 24, 152, 11)) +
  `<rect x="${x - 20}" y="96" width="40" height="56" rx="14" fill="${C.brown}"/>` +
  `<ellipse cx="${x + dir * 12}" cy="92" rx="32" ry="20" fill="${C.brown}"/>` +
  `<ellipse cx="${x + dir * 12}" cy="78" rx="30" ry="9" fill="${C.brown2}"/>` +
  `<ellipse cx="${x + dir * 2}" cy="98" rx="10" ry="5" fill="rgba(255,230,210,0.25)"/>`;

Object.assign(STICKERS, {
  sp_body: ART(SW, SH,
    `<ellipse cx="98" cy="286" rx="32" ry="14" fill="${C.brown}"/><ellipse cx="162" cy="286" rx="32" ry="14" fill="${C.brown}"/>` +
    `<rect x="78" y="250" width="40" height="34" rx="10" fill="${C.red2}"/><rect x="142" y="250" width="40" height="34" rx="10" fill="${C.red2}"/>` +
    `<path d="M70 168 Q130 148 190 168 Q230 192 230 226 Q230 262 196 268 L64 268 Q30 262 30 226 Q30 192 70 168 Z" ${p(C.red, C.redL)}/>` +
    shadeStroke('M46 206 Q40 232 52 256', 10) + shadeStroke('M214 206 Q222 232 208 256', 10) +
    `<path d="M84 184 Q100 176 110 186" fill="none" stroke="rgba(255,190,170,0.5)" stroke-width="7" stroke-linecap="round"/>` +
    fur(`<rect x="120" y="170" width="20" height="96" rx="8"/>`) +
    `<rect x="32" y="212" width="196" height="26" rx="12" fill="${C.belt}"/>` +
    `<rect x="110" y="206" width="40" height="38" rx="10" fill="${C.gold}"/><rect x="121" y="216" width="18" height="18" rx="5" fill="${C.belt}"/>` +
    fur(fluffRow(40, 220, 266, 13))),
  sp_head: ART(SW, SH,
    fur(`<circle cx="70" cy="112" r="17"/><circle cx="68" cy="134" r="15"/><circle cx="190" cy="112" r="17"/><circle cx="192" cy="134" r="15"/>`) +
    `<ellipse cx="66" cy="102" rx="12" ry="15" fill="${C.skin}"/><ellipse cx="194" cy="102" rx="12" ry="15" fill="${C.skin}"/>` +
    `<ellipse cx="130" cy="98" rx="62" ry="60" ${p(C.skin, '#fff3e6', 2)}/>` +
    `<ellipse cx="92" cy="120" rx="16" ry="10" fill="${C.cheek}" opacity=".75"/><ellipse cx="168" cy="120" rx="16" ry="10" fill="${C.cheek}" opacity=".75"/>` +
    `<path d="M98 50 Q116 40 136 42" fill="none" stroke="#fff6ec" stroke-width="8" stroke-linecap="round"/>` +
    `<path d="M98 88 Q110 81 122 88 M138 88 Q150 81 162 88" fill="none" stroke="${C.white}" stroke-width="8" stroke-linecap="round"/>`),
  sp_eyesO: ART(SW, SH, `<circle cx="110" cy="105" r="7.5" fill="${C.ink}"/><circle cx="150" cy="105" r="7.5" fill="${C.ink}"/>` +
    `<circle cx="112" cy="102" r="2.2" fill="#fff"/><circle cx="152" cy="102" r="2.2" fill="#fff"/>`),
  sp_eyesC: ART(SW, SH, `<path d="M101 107 Q110 98 119 107 M141 107 Q150 98 159 107" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`),
  sp_blush: ART(SW, SH, `<ellipse cx="92" cy="120" rx="22" ry="13" fill="#e5606a" opacity=".7"/><ellipse cx="168" cy="120" rx="22" ry="13" fill="#e5606a" opacity=".7"/>` +
    `<path d="M80 44 Q130 22 180 44" fill="none" stroke="#e5606a" stroke-width="5" opacity=".6"/>`),
  sp_beard: ART(SW, SH,
    fur([[80, 128, 22], [86, 154, 24], [102, 176, 24], [130, 188, 26], [158, 176, 24], [174, 154, 24], [180, 128, 22], [130, 160, 30], [108, 150, 22], [152, 150, 22], [116, 182, 18], [144, 182, 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')) +
    `<path d="M98 168 Q106 178 114 170 M146 172 Q154 180 162 172 M122 194 Q130 200 138 194" fill="none" stroke="${C.shade}" stroke-width="4" stroke-linecap="round"/>`),
  sp_mouth: ART(SW, SH, `<ellipse cx="130" cy="148" rx="7" ry="8" fill="${C.brown2}"/>`),
  sp_stache: ART(SW, SH,
    fur(`<ellipse cx="114" cy="134" rx="16" ry="10" transform="rotate(-16 114 134)"/><ellipse cx="146" cy="134" rx="16" ry="10" transform="rotate(16 146 134)"/>`) +
    `<circle cx="130" cy="120" r="11" fill="${C.nose}"/><circle cx="126" cy="116" r="3" fill="#fff" opacity=".6"/>`),
  sp_hat: ART(SW, SH,
    `<path d="M68 72 Q70 22 124 12 Q182 4 210 36 Q192 32 176 40 Q192 54 194 72 Z" ${p(C.red, C.redL)}/>` +
    shadeStroke('M150 22 Q178 22 194 34', 6) + `<path d="M92 40 Q108 24 132 20" fill="none" stroke="rgba(255,190,170,0.55)" stroke-width="7" stroke-linecap="round"/>` +
    fur(fluffRow(62, 198, 70, 14))),
  sp_pompom: ART(SW, SH, fur(`<circle cx="214" cy="38" r="16"/><circle cx="203" cy="29" r="10"/><circle cx="226" cy="29" r="10"/><circle cx="226" cy="48" r="10"/><circle cx="203" cy="48" r="10"/>`)),
  sp_armL: ART(SW, SH, ARM),
  sp_armR: ART(SW, SH, mir(ARM)),
  sp_legL: ART(180, 260, legUp(66, -1)),
  sp_legR: ART(180, 260, legUp(114, 1)),
  sp_hem: ART(180, 260, `<path d="M20 238 Q90 222 160 238 L166 260 L14 260 Z" fill="${C.red}"/>` + fur(fluffRow(22, 158, 236, 12))),
  chimney: ART(200, 200,
    `<rect x="34" y="58" width="132" height="142" rx="10" ${p(C.brick, '#e08a74')}/>` +
    [[74, 0], [104, 1], [134, 0], [164, 1]].map(([y, o], j) => [42, 82, 122].map((x, i) => (i + j) % 2 ? '' : `<rect x="${x + (o ? 14 : 0)}" y="${y}" width="32" height="18" rx="6" fill="${C.brick2}" opacity=".45"/>`).join('')).join('') +
    `<rect x="18" y="36" width="164" height="32" rx="12" fill="${C.brick2}"/>` +
    fur(fluffRow(14, 186, 34, 13) + `<circle cx="40" cy="50" r="9"/><circle cx="152" cy="52" r="10"/>`)),
  moon: ART(170, 170, `<path d="M112 14 A72 72 0 1 0 156 122 A58 58 0 1 1 112 14 Z" fill="${C.moon}"/>` +
    `<circle cx="66" cy="94" r="5" fill="${C.ink}"/><circle cx="58" cy="108" r="7" fill="${C.cheek}" opacity=".7"/>`),
});
// ---- rooftop friends ----
const box = (x, y, w, h, col, rib, lid = true) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" ${p(col, '#ffffff', 2)}/>` +
  (lid ? `<rect x="${x - 6}" y="${y - 4}" width="${w + 12}" height="${h * 0.24}" rx="5" fill="${col}"/>` : '') +
  `<rect x="${x + w / 2 - 7}" y="${y - 4}" width="14" height="${h + 4}" fill="${rib}"/>` +
  `<path d="M${x + w / 2} ${y - 4} Q${x + w / 2 - 26} ${y - 30} ${x + w / 2 - 30} ${y - 8} Q${x + w / 2 - 22} ${y + 2} ${x + w / 2} ${y - 4} Q${x + w / 2 + 26} ${y - 30} ${x + w / 2 + 30} ${y - 8} Q${x + w / 2 + 22} ${y + 2} ${x + w / 2} ${y - 4} Z" fill="${rib}"/>`;
Object.assign(STICKERS, {
  reindeer: ART(230, 250,
    `<path d="M92 66 Q70 30 80 10 M84 38 Q66 30 58 16 M140 66 Q160 30 150 10 M146 38 Q164 30 172 16" fill="none" stroke="${C.wood2}" stroke-width="9" stroke-linecap="round"/>` +
    `<ellipse cx="116" cy="176" rx="58" ry="52" ${p(C.wood, '#f0c79a')}/>` +
    `<rect x="72" y="200" width="22" height="44" rx="9" fill="${C.wood2}"/><rect x="138" y="200" width="22" height="44" rx="9" fill="${C.wood2}"/>` +
    `<ellipse cx="116" cy="190" rx="30" ry="28" fill="#f3dcb8"/>` +
    `<ellipse cx="80" cy="84" rx="16" ry="9" transform="rotate(-30 80 84)" fill="${C.wood}"/><ellipse cx="152" cy="84" rx="16" ry="9" transform="rotate(30 152 84)" fill="${C.wood}"/>` +
    `<ellipse cx="116" cy="104" rx="40" ry="38" ${p(C.wood, '#f0c79a')}/>` +
    `<ellipse cx="116" cy="124" rx="22" ry="16" fill="#f3dcb8"/>` +
    `<circle cx="100" cy="98" r="5.5" fill="${C.ink}"/><circle cx="132" cy="98" r="5.5" fill="${C.ink}"/>` +
    `<ellipse cx="90" cy="114" rx="9" ry="6" fill="${C.cheek}" opacity=".7"/><ellipse cx="142" cy="114" rx="9" ry="6" fill="${C.cheek}" opacity=".7"/>` +
    `<circle cx="116" cy="120" r="10" fill="${C.red}"/>` +
    `<path d="M80 142 Q116 158 152 142 L150 158 Q116 172 82 158 Z" fill="${C.green}"/><path d="M134 154 L142 190 L128 188 Z" fill="${C.green}"/>`),
  sleigh: ART(260, 220,
    box(78, 58, 50, 46, C.green, C.red) + box(128, 40, 56, 64, '#7fa7c9', C.gold) +
    `<path d="M30 92 Q36 70 56 74 L218 74 Q236 76 236 98 L230 150 Q226 170 204 170 L60 170 Q34 168 30 142 Z" ${p(C.red, C.redL)}/>` +
    `<path d="M40 110 Q130 128 226 108" fill="none" stroke="${C.gold}" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M20 196 L226 196 Q252 196 250 176 M70 170 L66 196 M190 170 L194 196" fill="none" stroke="${C.gold}" stroke-width="9" stroke-linecap="round"/>`),
  gifts: ART(240, 220, box(30, 110, 90, 96, C.red, C.white) + box(110, 70, 100, 136, C.green, C.red) + box(60, 34, 70, 72, '#7fa7c9', C.gold)),
  hand: ART(120, 160,
    `<rect x="36" y="8" width="24" height="84" rx="12" ${p('#fbf5ea', '#c9b9a0', 2)}/>` +
    `<path d="M26 82 Q22 62 40 60 L96 64 Q108 66 106 86 L102 126 Q98 140 82 140 L46 140 Q30 138 28 122 Z" ${p('#fbf5ea', '#c9b9a0', 2)}/>` +
    `<path d="M60 70 Q72 60 80 70 M80 70 Q90 62 100 72" fill="none" stroke="#c9b9a0" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M28 96 Q8 92 10 108 Q14 122 32 122 Z" fill="#fbf5ea"/>` +
    `<rect x="36" y="134" width="56" height="20" rx="6" fill="${C.red}"/>`),
});

// ---- living room (chubby, hand-drawn) ----
const giftBox = (col, rib, deco = '') =>
  `<rect x="20" y="66" width="120" height="84" rx="14" ${p(col, '#ffffff', 2)}/>${deco}` +
  `<rect x="12" y="50" width="136" height="30" rx="12" fill="${col}"/><rect x="12" y="70" width="136" height="8" fill="rgba(0,0,0,0.12)"/>` +
  `<rect x="70" y="50" width="20" height="100" fill="${rib}"/>` +
  `<path d="M80 50 Q50 14 40 34 Q38 52 80 50 Q110 14 120 34 Q122 52 80 50 Z" fill="${rib}"/><circle cx="80" cy="48" r="9" fill="${rib}"/>`;
const sock = (c, c2) =>
  `<path d="M24 38 L90 38 L90 96 Q92 112 106 120 Q128 134 116 158 Q104 176 76 166 L40 150 Q20 140 22 116 Z" ${p(c, '#ffffff', 2)}/>` +
  `<path d="M76 166 Q104 176 116 158 Q124 142 110 128 Q96 150 76 166 Z" fill="${c2}"/>` +
  `<path d="M22 116 Q20 140 40 150 L46 126 Q32 124 22 116 Z" fill="${c2}"/>` +
  fur(fluffRow(16, 98, 34, 15)) + `<path d="M60 8 Q50 18 56 26" fill="none" stroke="${C.cream}" stroke-width="5" stroke-linecap="round"/>`;
const cookie = (bites) => {
  const holes = [[86, 20, 22], [96, 52, 18], [70, 8, 16]].slice(0, bites).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/>`).join('');
  return `<defs><mask id="bite${bites}"><rect width="100" height="100" fill="#fff"/>${holes}</mask></defs>` +
    `<g mask="url(#bite${bites})"><circle cx="50" cy="52" r="40" fill="#d9a066"/>` +
    [[34, 38], [60, 32], [48, 58], [70, 62], [30, 66], [56, 80]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="5" fill="#5a3424"/>`).join('') + `</g>`;
};
Object.assign(STICKERS, {
  gift_red: ART(160, 160, giftBox(C.red, C.cream)),
  gift_green: ART(160, 160, giftBox(C.green, C.red, [[42, 96], [116, 100], [52, 132], [108, 134]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${C.cream}"/>`).join(''))),
  gift_blue: ART(160, 160, giftBox(C.blue, C.cream, `<path d="M20 94 H140 M20 120 H140" stroke="#ffffff" stroke-width="8" opacity=".7"/>`)),
  gift_pink: ART(160, 160, giftBox(C.pink, C.red)),
  gift_gold: ART(160, 160, giftBox(C.cream, C.red, `<path d="M24 70 L136 146 M136 70 L24 146" stroke="${C.gold}" stroke-width="6"/>`)),
  stocking_r: ART(120, 175, sock(C.red, C.green)),
  stocking_g: ART(120, 175, sock(C.green, C.red)),
  stocking_b: ART(120, 175, sock(C.blue, C.red)),
  table: ART(240, 190,
    `<path d="M92 84 Q88 130 82 170 L104 170 Q110 130 112 84 Z M128 84 Q130 130 136 170 L158 170 Q152 130 148 84 Z" fill="${C.wood2}"/>` +
    `<ellipse cx="120" cy="174" rx="60" ry="12" fill="${C.wood2}"/>` +
    `<path d="M12 70 Q120 104 228 70 L224 104 Q120 126 16 104 Z" ${p(C.cream, '#ffffff', 2)}/>` +
    `<ellipse cx="120" cy="66" rx="112" ry="28" ${p(C.red, C.redL)}/>` +
    `<ellipse cx="76" cy="60" rx="46" ry="13" fill="#fbf5ea"/>`),
  cookie0: ART(100, 100, cookie(0)), cookie1: ART(100, 100, cookie(1)), cookie2: ART(100, 100, cookie(2)),
  milk: ART(100, 110,
    `<path d="M14 20 Q14 10 24 10 L76 10 Q86 10 86 20 L82 96 Q80 106 70 106 L30 106 Q20 106 18 96 Z" fill="#dfe9f0"/>` +
    `<path d="M17 36 Q50 44 83 36 L81 94 Q80 102 70 102 L30 102 Q20 102 19 94 Z" fill="#fffdf6"/>` +
    `<path d="M86 34 Q104 36 102 56 Q100 74 84 74" fill="none" stroke="#dfe9f0" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M30 22 L32 86" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>`),
  sack: ART(210, 210,
    `<rect x="84" y="26" width="48" height="44" rx="8" fill="${C.green}"/><rect x="102" y="26" width="12" height="44" fill="${C.red}"/>` +
    `<rect x="56" y="40" width="40" height="34" rx="8" fill="${C.blue}"/>` +
    `<path d="M40 196 Q0 150 34 100 Q52 76 74 72 L136 72 Q158 76 176 100 Q210 150 170 196 Q105 214 40 196 Z" ${p('#b98a5a', '#e9c79a')}/>` +
    `<path d="M70 74 Q104 92 140 74" fill="none" stroke="${C.red}" stroke-width="10" stroke-linecap="round"/>` +
    `<path d="M48 150 Q46 120 60 104" fill="none" stroke="rgba(255,235,200,0.5)" stroke-width="8" stroke-linecap="round"/>`),
  tree: ART(200, 240,
    `<rect x="86" y="200" width="28" height="30" rx="6" fill="${C.brown}"/>` +
    `<path d="M100 120 Q40 160 20 200 Q100 222 180 200 Q160 160 100 120 Z" fill="${C.green}"/>` +
    `<path d="M100 74 Q52 108 36 150 Q100 168 164 150 Q148 108 100 74 Z" fill="${C.green}"/>` +
    `<path d="M100 30 Q64 64 54 104 Q100 118 146 104 Q136 64 100 30 Z" ${p(C.green, '#8fc79f')}/>` +
    `<path d="M40 190 Q100 170 166 186 M52 140 Q100 124 150 140" fill="none" stroke="${C.cream}" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"/>` +
    [[70, 176, C.red], [124, 182, C.cream], [96, 140, C.red], [132, 130, C.blue], [62, 132, C.cream], [100, 96, C.blue], [150, 176, C.red]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="8" fill="${c}"/>`).join('') +
    `<path d="M100 6 L108 24 L126 26 L112 38 L116 56 L100 46 L84 56 L88 38 L74 26 L92 24 Z" fill="${C.gold}"/>`),
  fireplace: ART(400, 300,
    `<rect x="34" y="50" width="332" height="250" rx="14" ${p(C.brick, '#e08a74')}/>` +
    [[80, 0], [118, 1], [156, 0], [194, 1], [232, 0], [270, 1]].map(([y, o]) => [50, 110, 260, 320].map(x => `<rect x="${x + (o ? 18 : 0)}" y="${y}" width="40" height="22" rx="7" fill="${C.brick2}" opacity=".4"/>`).join('')).join('') +
    `<path d="M100 300 L100 160 Q100 110 150 110 L250 110 Q300 110 300 160 L300 300 Z" fill="#2a1a16"/>` +
    `<ellipse cx="200" cy="290" rx="86" ry="14" fill="${C.brown}"/>` +
    `<path d="M142 286 Q130 236 162 210 Q162 236 180 240 Q174 196 202 170 Q206 212 224 220 Q228 198 244 192 Q268 236 252 286 Z" fill="#f08a3c"/>` +
    `<path d="M166 286 Q160 252 182 238 Q188 258 200 260 Q206 232 220 224 Q236 256 228 286 Z" fill="${C.cream}"/>` +
    `<rect x="10" y="18" width="380" height="38" rx="14" fill="${C.wood2}"/>` +
    `<g fill="${C.green}">${Array.from({ length: 13 }, (_, i) => `<circle cx="${26 + i * 29}" cy="${18 + (i % 2) * 6}" r="15"/>`).join('')}</g>` +
    [44, 110, 170, 236, 300, 360].map((x, i) => `<circle cx="${x}" cy="${20 + (i % 2) * 7}" r="7" fill="${[C.red, C.cream, C.blue][i % 3]}"/>`).join('')),
  window: ART(230, 250,
    `<path d="M30 216 L30 96 Q30 26 115 26 Q200 26 200 96 L200 216 Z" fill="${C.navy}"/>` +
    `<circle cx="150" cy="80" r="20" fill="${C.moon}"/><circle cx="160" cy="72" r="18" fill="${C.navy}"/>` +
    [[60, 90], [90, 130], [70, 170], [130, 150], [170, 186], [110, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fbf5ea"/>`).join('') +
    `<path d="M30 180 Q80 164 120 182 Q160 168 200 178 L200 216 L30 216 Z" fill="#fbf5ea"/>` +
    `<path d="M115 26 V216 M30 128 H200" stroke="${C.cream}" stroke-width="10"/>` +
    `<path d="M30 216 L30 96 Q30 26 115 26 Q200 26 200 96 L200 216 Z" fill="none" stroke="${C.cream}" stroke-width="14"/>` +
    `<rect x="14" y="212" width="202" height="20" rx="8" fill="${C.cream}"/>` +
    `<path d="M8 8 Q48 120 20 216 L54 216 Q74 110 60 8 Z" fill="${C.red}"/><path d="M222 8 Q182 120 210 216 L176 216 Q156 110 170 8 Z" fill="${C.red}"/>` +
    `<rect x="2" y="0" width="226" height="16" rx="8" fill="${C.wood2}"/>`),
  letter: ART(150, 110,
    `<rect x="8" y="12" width="134" height="88" rx="12" fill="${C.cream}"/><path d="M10 18 L75 62 L140 18" fill="none" stroke="#d9b977" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M75 52 m0 16 c-16 -10 -22 -20 -14 -27 c6 -5 12 -2 14 3 c2 -5 8 -8 14 -3 c8 7 2 17 -14 27 z" fill="${C.red}"/>`),
});

// ---- round sticker buttons for the effects (front = on, back = off) ----
const badge = (bg, inner) => `<circle cx="60" cy="60" r="54" ${p(bg, '#ffffff', 3)}/>` + inner;
const icons = {
  music: c => `<path d="M48 82 L48 36 L84 28 L84 72" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="40" cy="84" rx="12" ry="9" fill="${c}"/><ellipse cx="76" cy="76" rx="12" ry="9" fill="${c}"/>`,
  lights: c => `<path d="M60 22 Q40 22 40 46 Q40 60 50 68 L50 80 L70 80 L70 68 Q80 60 80 46 Q80 22 60 22 Z" fill="${c}"/><rect x="50" y="82" width="20" height="12" rx="4" fill="${C.brown}"/><path d="M28 34 L20 30 M92 34 L100 30 M24 54 L14 54 M96 54 L106 54" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
  snow: c => `<path d="M60 22 V98 M27 41 L93 79 M27 79 L93 41" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M50 28 L60 36 L70 28 M50 92 L60 84 L70 92" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
  sparkle: c => `<path d="M60 18 L70 46 L100 48 L76 66 L84 96 L60 78 L36 96 L44 66 L20 48 L50 46 Z" fill="${c}"/>`,
};
for (const [k, fn] of Object.entries(icons)) {
  STICKERS['ic_' + k] = ART(120, 120, badge(C.cream, fn(k === 'sparkle' ? C.gold : k === 'snow' ? C.blue : C.red)));
  STICKERS['ic_' + k + '_off'] = ART(120, 120, badge('#d9d2c4', fn('#9a9288')) + `<path d="M24 96 L96 24" stroke="#9a9288" stroke-width="6" stroke-linecap="round"/>`);
}

for (const id of ['fireplace', 'window']) STICKERS[id].res = 620;
