// Original SVG stickers in a soft, retro, hand-drawn style:
// muted colors, chunky brown outlines, closed-eye smiles, creamy snow trims.
// Every sticker: { name, w, h, body }  (viewBox = 0 0 w h)

const O = '#5b3a2c';   // outline
const SW = 5;
export const PAL = {
  red: '#d9605a', red2: '#b9473f', cream: '#fbf1de', cream2: '#f1e0c2', green: '#8fab74', green2: '#6f8f5a',
  mustard: '#f2c35b', mustard2: '#d9a23c', blue: '#a9c7d6', blue2: '#86a9bb', brown: '#b9825a', brown2: '#8a5a3c',
  skin: '#f8dcc4', blush: '#f3a39a', gray: '#7d8ea6', orange: '#eea25a', pink: '#f2b9b0', glass: '#d6e7ec',
};
const P = PAL;
const f = (fill, w = SW) => `fill="${fill}" stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const ln = (w = SW, c = O) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
// union of shapes with one clean outline
const blob = (shapes, fill, w = SW) => `<g fill="${O}" stroke="${O}" stroke-width="${w * 2}" stroke-linejoin="round">${shapes}</g><g fill="${fill}">${shapes}</g>`;
const happy = (cx, cy, gap, k = 1) => [cx - gap, cx + gap].map(x => `<path d="M${x - 6 * k} ${cy + 2 * k} Q${x} ${cy - 6 * k} ${x + 6 * k} ${cy + 2 * k}" ${ln(3.6 * k)}/>`).join('');
const dots = (cx, cy, gap, k = 1) => [cx - gap, cx + gap].map(x => `<ellipse cx="${x}" cy="${cy}" rx="${4 * k}" ry="${5 * k}" fill="${O}"/><circle cx="${x + 1.4 * k}" cy="${cy - 1.8 * k}" r="${1.5 * k}" fill="#fff"/>`).join('');
const blush = (cx, cy, gap, k = 1) => [cx - gap, cx + gap].map(x => `<ellipse cx="${x}" cy="${cy}" rx="${8 * k}" ry="${5.5 * k}" fill="${P.blush}" opacity=".85"/>`).join('');
const mouth = (cx, cy, k = 1) => `<path d="M${cx - 7 * k} ${cy} Q${cx} ${cy + 12 * k} ${cx + 7 * k} ${cy} Z" ${f('#c9534b', 3 * k)}/><path d="M${cx - 3.5 * k} ${cy + 5.5 * k} Q${cx} ${cy + 3 * k} ${cx + 3.5 * k} ${cy + 5.5 * k}" fill="#f3a39a"/>`;
const smile = (cx, cy, k = 1) => `<path d="M${cx - 6 * k} ${cy} Q${cx} ${cy + 7 * k} ${cx + 6 * k} ${cy}" ${ln(3.2 * k)}/>`;
// wavy snow / icing band between x1..x2 at y (bumps hang down)
function wave(x1, x2, y, h = 8, n = 6) {
  const step = (x2 - x1) / n; let d = `M${x1} ${y}`;
  for (let i = 0; i < n; i++) d += ` Q${x1 + step * (i + 0.5)} ${y + h * 2} ${x1 + step * (i + 1)} ${y}`;
  return d;
}
// fluffy cloud-like band (fur trim): bumps along a line
function fluff(x1, x2, y, r = 10) {
  const n = Math.max(2, Math.round((x2 - x1) / (r * 1.5))); let s = '';
  for (let i = 0; i <= n; i++) s += `<circle cx="${(x1 + (x2 - x1) * i / n).toFixed(1)}" cy="${y + (i % 2 ? 2 : -2)}" r="${r}"/>`;
  return s;
}
function star(cx, cy, R, r, n = 5, rot = -90) {
  let d = '';
  for (let i = 0; i < n * 2; i++) { const a = (rot + i * 180 / n) * Math.PI / 180, rr = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); }
  return d + 'Z';
}
function flake(cx, cy, r, color = '#fff', w = 4) {
  let d = '';
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, c = Math.cos(a) * r, s = Math.sin(a) * r; d += `M${cx - c} ${cy - s} L${cx + c} ${cy + s} `; }
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = cx + Math.cos(a) * r * 0.6, y = cy + Math.sin(a) * r * 0.6;
    const b1 = a + 0.9, b2 = a - 0.9, l = r * 0.3;
    d += `M${x} ${y} L${x + Math.cos(b1) * l} ${y + Math.sin(b1) * l} M${x} ${y} L${x + Math.cos(b2) * l} ${y + Math.sin(b2) * l} `;
  }
  return `<path d="${d}" ${ln(w, color)}/>`;
}
const bow = (cx, cy, s = 1, col = P.red) =>
  `<path d="M${cx} ${cy} Q${cx - 34 * s} ${cy - 30 * s} ${cx - 40 * s} ${cy - 4 * s} Q${cx - 38 * s} ${cy + 18 * s} ${cx} ${cy} Z" ${f(col)}/>` +
  `<path d="M${cx} ${cy} Q${cx + 34 * s} ${cy - 30 * s} ${cx + 40 * s} ${cy - 4 * s} Q${cx + 38 * s} ${cy + 18 * s} ${cx} ${cy} Z" ${f(col)}/>` +
  `<path d="M${cx - 4 * s} ${cy + 2 * s} L${cx - 18 * s} ${cy + 32 * s} L${cx - 6 * s} ${cy + 28 * s} Z M${cx + 4 * s} ${cy + 2 * s} L${cx + 18 * s} ${cy + 32 * s} L${cx + 6 * s} ${cy + 28 * s} Z" ${f(col, 4)}/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${10 * s}" ry="${9 * s}" ${f(col)}/>`;
const holly = (cx, cy, s = 1) =>
  `<path d="M${cx} ${cy} Q${cx - 20 * s} ${cy - 30 * s} ${cx - 50 * s} ${cy - 26 * s} Q${cx - 40 * s} ${cy - 14 * s} ${cx - 44 * s} ${cy - 2 * s} Q${cx - 24 * s} ${cy + 4 * s} ${cx} ${cy} Z" ${f(P.green)}/>` +
  `<path d="M${cx} ${cy} Q${cx + 20 * s} ${cy - 30 * s} ${cx + 50 * s} ${cy - 26 * s} Q${cx + 40 * s} ${cy - 14 * s} ${cx + 44 * s} ${cy - 2 * s} Q${cx + 24 * s} ${cy + 4 * s} ${cx} ${cy} Z" ${f(P.green)}/>` +
  [[-9, -4], [9, -4], [0, -14], [0, 5]].map(([dx, dy]) => `<circle cx="${cx + dx * s}" cy="${cy + dy * s}" r="${9 * s}" ${f(P.red, 4)}/>`).join('');

const SNOW_ARM_L = `<path d="M70 150 L34 112" ${ln(6, P.brown2)}/><ellipse cx="30" cy="104" rx="15" ry="17" ${f(P.blue)}/>`;
const SNOW_ARM_R = `<path d="M160 150 L196 112" ${ln(6, P.brown2)}/><ellipse cx="200" cy="104" rx="15" ry="17" ${f(P.blue)}/>`;
const SANTA_ARM = `<path d="M152 150 Q186 130 190 98" ${ln(30)}/><path d="M152 150 Q186 130 190 98" ${ln(20, P.red)}/><ellipse cx="192" cy="92" rx="18" ry="20" ${f(P.red)}/>`;

export const STICKERS = {
  santa: { name: 'Waving Santa', w: 230, h: 250, body:
    `<rect x="72" y="208" width="34" height="30" rx="12" ${f(P.brown2)}/><rect x="124" y="208" width="34" height="30" rx="12" ${f(P.brown2)}/>` +
    SANTA_ARM +
    `<path d="M74 152 Q50 170 54 196" ${ln(30)}/><path d="M74 152 Q50 170 54 196" ${ln(20, P.red)}/><circle cx="55" cy="200" r="14" ${f(P.cream)}/>` +
    `<path d="M70 146 Q115 130 160 146 L172 206 Q115 218 58 206 Z" ${f(P.red)}/>` +
    blob(fluff(60, 170, 206, 11), P.cream) +
    `<rect x="64" y="172" width="102" height="16" ${f(P.brown2, 4)}/><rect x="102" y="167" width="26" height="26" rx="4" ${f(P.mustard, 4)}/><rect x="110" y="175" width="10" height="10" fill="${P.brown2}"/>` +
    blob(`<circle cx="115" cy="132" r="34"/><circle cx="82" cy="118" r="15"/><circle cx="84" cy="140" r="16"/><circle cx="98" cy="158" r="16"/><circle cx="118" cy="164" r="16"/><circle cx="138" cy="158" r="16"/><circle cx="150" cy="140" r="16"/><circle cx="150" cy="118" r="15"/>`, P.cream) +
    `<ellipse cx="115" cy="112" rx="34" ry="27" ${f(P.skin)}/>` +
    happy(115, 108, 15) + blush(115, 118, 25) + `<circle cx="115" cy="117" r="6" ${f(P.pink, 3)}/>` +
    `<path d="M115 124 Q100 118 92 128 Q104 136 115 128 Q126 136 138 128 Q130 118 115 124 Z" ${f(P.cream, 3.5)}/>` + mouth(115, 136, 0.8) +
    `<path d="M76 84 Q76 36 126 30 Q160 28 168 66 L156 86 Z" ${f(P.red)}/><path d="M80 58 Q60 46 46 64" ${ln(28)}/><path d="M80 58 Q60 46 46 64" ${ln(18, P.red)}/><circle cx="40" cy="70" r="16" ${f(P.cream)}/>` +
    blob(fluff(72, 160, 84, 11), P.cream) },

  snowman: { name: 'Cheery Snowman', w: 230, h: 250, body: SNOW_ARM_L + SNOW_ARM_R +
    `<ellipse cx="115" cy="188" rx="64" ry="54" ${f(P.cream)}/>` +
    `<circle cx="115" cy="172" r="8" ${f(P.blue, 3.5)}/><circle cx="115" cy="198" r="8" ${f(P.blue, 3.5)}/>` +
    `<circle cx="115" cy="104" r="48" ${f(P.cream)}/>` +
    `<path d="M66 138 Q115 156 164 138 L166 156 Q115 172 64 156 Z" ${f(P.red)}/>` +
    `<path d="M80 144 L80 160 M98 148 L98 165 M116 149 L116 166 M134 148 L134 164 M152 144 L152 159" stroke="${P.cream}" stroke-width="7"/><path d="M66 138 Q115 156 164 138 L166 156 Q115 172 64 156 Z" ${ln()}/>` +
    `<path d="M134 156 L140 206 L162 204 L152 154 Z" ${f(P.red)}/><path d="M139 172 L156 170 M140 186 L158 184" stroke="${P.cream}" stroke-width="7"/><path d="M134 156 L140 206 L162 204 L152 154 Z" ${ln()}/><path d="M144 206 v10 M152 205 v10 M159 204 v10" ${ln(3)}/>` +
    `<path d="M68 88 Q66 36 115 34 Q164 36 162 88 Z" ${f(P.cream)}/>` +
    `<path d="M86 44 V86 M100 38 V86 M115 36 V86 M130 38 V86 M144 44 V86" ${ln(2.5, P.cream2)}/>` +
    `<rect x="62" y="78" width="106" height="20" rx="10" ${f(P.blue)}/><circle cx="115" cy="28" r="16" ${f(P.cream)}/>` +
    happy(115, 112, 16) + blush(115, 124, 28) + `<path d="M112 116 L124 120 L112 124 Z" ${f(P.orange, 3)}/>` + mouth(115, 132, 0.8) },

  wreath: { name: 'Cozy Wreath', w: 230, h: 230, body: (() => {
    let ring = '';
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ring += `<circle cx="${(115 + Math.cos(a) * 72).toFixed(1)}" cy="${(125 + Math.sin(a) * 72).toFixed(1)}" r="28"/>`; }
    const orn = [[52, 108, P.mustard], [178, 100, P.blue], [72, 176, P.blue], [160, 178, P.mustard], [115, 198, P.mustard], [60, 140, P.red]];
    return `<mask id="hole"><rect width="230" height="230" fill="#fff"/><circle cx="115" cy="125" r="40" fill="#000"/></mask>` +
      `<g mask="url(#hole)">${blob(ring, P.green)}</g>` +
      `<circle cx="115" cy="125" r="40" fill="none" stroke="${O}" stroke-width="${SW}"/>` +
      `<path d="M58 152 Q70 162 80 154 Q90 166 100 158 M138 160 Q150 168 160 156 Q170 162 176 150 M150 76 Q160 86 172 78" ${ln(6, P.cream)}/>` +
      orn.map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="10" ${f(c, 3.5)}/>`).join('') +
      bow(115, 54, 1.05);
  })() },

  globe: { name: 'Snow Globe', w: 230, h: 250, body:
    `<path d="M50 196 L180 196 L196 238 L34 238 Z" ${f(P.red)}/><path d="${wave(48, 182, 214, 6, 6)}" ${ln(5, P.cream)}/>` +
    `<circle cx="115" cy="106" r="88" ${f(P.glass)}/>` +
    `<path d="M32 140 Q115 120 198 140 Q196 176 160 192 L70 192 Q34 176 32 140 Z" fill="${P.cream}"/>` +
    `<path d="M64 132 L80 98 L96 132 Z M134 132 L150 96 L166 132 Z" ${f(P.green, 4)}/><path d="M72 110 Q80 102 88 110 M142 108 Q150 100 158 108" ${ln(4, P.cream)}/>` +
    `<rect x="92" y="100" width="46" height="42" ${f(P.cream)}/><path d="M84 104 L115 76 L146 104 Z" ${f(P.red)}/><path d="M86 102 Q100 92 115 78 Q130 92 144 102 Q132 108 122 102 Q112 110 100 102 Q92 108 86 102 Z" ${f('#fff', 3.5)}/>` +
    `<rect x="128" y="74" width="10" height="18" ${f(P.red, 3.5)}/><rect x="98" y="112" width="14" height="14" rx="2" ${f(P.mustard, 3)}/><path d="M118 142 V124 Q118 116 126 116 Q134 116 134 124 V142 Z" ${f(P.brown, 3)}/>` +
    `<path d="M32 140 Q115 120 198 140" ${ln(4)}/>` +
    [[60, 60], [90, 40], [150, 46], [176, 80], [50, 100], [178, 118], [118, 30], [140, 70], [72, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`).join('') +
    `<path d="M58 66 Q70 40 98 28" ${ln(8, '#ffffff')} opacity=".7"/>` +
    `<circle cx="115" cy="106" r="88" fill="none" stroke="${O}" stroke-width="${SW}"/>` },

  bell: { name: 'Jingle Bells', w: 240, h: 230, body: (() => {
    const b = (cx) => `<path d="M${cx - 44} 188 Q${cx - 34} 176 ${cx - 34} 140 Q${cx - 32} 96 ${cx} 92 Q${cx + 32} 96 ${cx + 34} 140 Q${cx + 34} 176 ${cx + 44} 188 Z" ${f(P.mustard)}/><circle cx="${cx}" cy="196" r="13" ${f(P.mustard2, 4)}/><path d="M${cx - 18} 112 Q${cx - 24} 140 ${cx - 22} 172" ${ln(7, '#fbe3a1')}/>`;
    return `<g transform="rotate(-12 82 150)">${b(82)}</g><g transform="rotate(12 158 150)">${b(158)}</g>` + holly(120, 54, 1.1) + bow(120, 92, 0.95);
  })() },

  mittens: { name: 'Warm Mittens', w: 240, h: 220, body: (() => {
    const m = (dx, rot) => `<g transform="translate(${dx} 0) rotate(${rot} 70 110)">` +
      blob(`<rect x="28" y="30" width="92" height="140" rx="46"/><rect x="2" y="78" width="44" height="64" rx="22" transform="rotate(-20 24 110)"/>`, P.red) +
      `<path d="${wave(34, 114, 62, 5, 4)}" ${ln(5, P.cream)}/>` + flake(74, 110, 22, P.cream, 5) +
      blob(fluff(24, 124, 176, 13), P.cream) + `</g>`;
    return m(-4, -10) + m(96, 10);
  })() },

  penguin: { name: 'Santa Penguin', w: 230, h: 250, body:
    `<ellipse cx="82" cy="232" rx="26" ry="12" ${f(P.mustard)}/><ellipse cx="148" cy="232" rx="26" ry="12" ${f(P.mustard)}/>` +
    `<path d="M48 140 Q20 170 34 196 Q52 182 60 160 Z" ${f(P.gray)}/><path d="M182 140 Q210 170 196 196 Q178 182 170 160 Z" ${f(P.gray)}/>` +
    `<path d="M115 56 Q182 56 180 140 Q184 228 115 228 Q46 228 50 140 Q48 56 115 56 Z" ${f(P.gray)}/>` +
    `<path d="M72 112 Q80 76 115 84 Q150 76 158 112 Q170 160 156 196 Q140 220 115 220 Q90 220 74 196 Q60 160 72 112 Z" fill="${P.cream}"/>` +
    happy(115, 116, 19) + blush(115, 130, 32) + `<path d="M104 126 Q115 120 126 126 Q122 140 115 142 Q108 140 104 126 Z" ${f(P.mustard, 3.5)}/>` +
    `<path d="M60 156 Q115 176 170 156 L172 176 Q115 196 58 176 Z" ${f(P.red)}/>` + [[78, 168], [100, 174], [122, 176], [144, 172], [162, 165]].map(([x, y]) => flake(x, y, 6, P.cream, 2.4)).join('') +
    `<path d="M70 176 L64 216 L84 218 L88 178 Z" ${f(P.red)}/><path d="M66 218 v8 M74 219 v8 M82 219 v8" ${ln(3)}/>` +
    `<path d="M62 64 Q64 14 122 10 Q170 10 178 46 L162 66 Z" ${f(P.red)}/><path d="M168 50 Q196 52 200 84" ${ln(28)}/><path d="M168 50 Q196 52 200 84" ${ln(18, P.red)}/><circle cx="200" cy="92" r="16" ${f(P.cream)}/>` +
    blob(fluff(58, 174, 66, 11), P.cream) },

  house: { name: 'Gingerbread House', w: 230, h: 240, body:
    `<rect x="150" y="40" width="28" height="50" ${f(P.brown)}/><path d="M144 40 Q164 24 184 40 Q176 48 164 44 Q152 48 144 40 Z" ${f(P.cream)}/>` +
    `<rect x="42" y="106" width="146" height="110" ${f(P.brown)}/>` +
    `<path d="M24 118 L115 34 L206 118 Q115 126 24 118 Z" ${f(P.cream)}/><path d="M30 116 ${wave(30, 200, 116, 7, 8).slice(1)}" ${ln(4)}/>` +
    [[60, 104, P.red], [82, 88, P.blue], [104, 74, P.red], [126, 72, P.mustard], [148, 84, P.blue], [170, 98, P.red], [92, 108, P.mustard], [138, 108, P.red], [115, 96, P.blue]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="6" ${f(c, 2.6)}/>`).join('') +
    `<circle cx="115" cy="142" r="20" ${f(P.mustard)}/><path d="M115 122 V162 M95 142 H135" ${ln(4)}/>` +
    [62, 146].map(x => `<path d="M${x} 196 V170 Q${x} 156 ${x + 11} 156 Q${x + 22} 156 ${x + 22} 170 V196 Z" ${f(P.mustard)}/><path d="M${x + 11} 156 V196 M${x} 176 H${x + 22}" ${ln(3.5)}/>`).join('') +
    `<path d="M94 216 V184 Q94 166 115 166 Q136 166 136 184 V216 Z" ${f(P.red)}/><circle cx="128" cy="194" r="3.5" fill="${P.cream}"/>` +
    `<path d="M42 216 V108" ${ln(14)}/><path d="M42 216 V108" ${ln(8, P.cream)}/><path d="M42 216 V108" fill="none" stroke="${P.red}" stroke-width="8" stroke-dasharray="7 7"/>` +
    `<path d="M188 216 V108" ${ln(14)}/><path d="M188 216 V108" ${ln(8, P.cream)}/><path d="M188 216 V108" fill="none" stroke="${P.red}" stroke-width="8" stroke-dasharray="7 7"/>` +
    blob(fluff(30, 200, 222, 12), P.cream) },

  sleigh: { name: 'Gift Sleigh', w: 250, h: 220, body:
    `<rect x="70" y="40" width="70" height="66" rx="6" ${f(P.green)}/><path d="M105 40 V106 M70 72 H140" ${ln(10, P.red)}/><rect x="70" y="40" width="70" height="66" rx="6" ${ln()}/>` +
    `<rect x="36" y="78" width="66" height="56" rx="6" ${f(P.blue)}/><path d="M69 78 V134" ${ln(10, P.mustard)}/><rect x="36" y="78" width="66" height="56" rx="6" ${ln()}/>` +
    bow(105, 40, 0.55) + bow(69, 78, 0.5, P.mustard) +
    `<path d="M24 196 Q210 196 226 196 Q240 192 236 178" ${ln(16)}/><path d="M24 196 Q210 196 226 196 Q240 192 236 178" ${ln(8, P.cream2)}/>` +
    `<path d="M60 170 V194 M180 170 V194" ${ln(8)}/>` +
    `<path d="M20 112 Q40 104 52 120 L190 120 Q204 90 226 96 Q240 104 230 118 Q214 120 210 134 Q206 172 170 176 L66 176 Q30 172 26 142 Q16 132 20 112 Z" ${f(P.red)}/>` +
    `<path d="M30 118 Q40 112 46 122" ${ln(6, P.cream2)}/><path d="M216 104 Q228 104 226 114" ${ln(6, P.cream2)}/>` +
    flake(122, 148, 18, P.cream, 4.5) + `<circle cx="64" cy="150" r="4" fill="${P.cream}"/><circle cx="84" cy="160" r="4" fill="${P.cream}"/><circle cx="170" cy="152" r="4" fill="${P.cream}"/><circle cx="188" cy="140" r="4" fill="${P.cream}"/>` },

  tree: { name: 'Christmas Tree', w: 220, h: 250, body:
    `<rect x="94" y="206" width="32" height="30" rx="5" ${f(P.brown2)}/>` +
    `<path d="M110 112 L188 202 Q110 220 32 202 Z" ${f(P.green2)}/>` +
    `<path d="M110 72 L166 150 Q110 164 54 150 Z" ${f(P.green)}/>` +
    `<path d="M110 36 L148 104 Q110 116 72 104 Z" ${f(P.green)}/>` +
    `<path d="M50 188 Q110 168 172 186 M70 140 Q110 126 152 140 M84 96 Q110 88 136 96" ${ln(6, P.cream)}/>` +
    [[66, 196, P.red], [154, 194, P.mustard], [110, 176, P.blue], [84, 150, P.mustard], [136, 152, P.red], [100, 110, P.red], [124, 106, P.blue]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="8" ${f(c, 3.5)}/>`).join('') +
    `<path d="${star(110, 32, 24, 11)}" ${f(P.mustard)}/>` },

  reindeer: { name: 'Little Reindeer', w: 230, h: 250, body:
    `<path d="M88 66 Q70 44 76 16 M78 42 Q60 38 50 24 M146 66 Q164 44 158 16 M156 42 Q174 38 184 24" ${ln(17)}/><path d="M88 66 Q70 44 76 16 M78 42 Q60 38 50 24 M146 66 Q164 44 158 16 M156 42 Q174 38 184 24" ${ln(9, P.cream2)}/>` +
    `<rect x="82" y="200" width="28" height="40" rx="12" ${f(P.brown2)}/><rect x="124" y="200" width="28" height="40" rx="12" ${f(P.brown2)}/>` +
    `<ellipse cx="117" cy="182" rx="52" ry="44" ${f(P.brown)}/><ellipse cx="117" cy="190" rx="28" ry="26" fill="${P.cream}"/>` +
    `<ellipse cx="58" cy="86" rx="26" ry="12" transform="rotate(-24 58 86)" ${f(P.brown)}/><ellipse cx="176" cy="86" rx="26" ry="12" transform="rotate(24 176 86)" ${f(P.brown)}/>` +
    `<circle cx="117" cy="104" r="50" ${f(P.brown)}/><ellipse cx="117" cy="130" rx="30" ry="22" fill="${P.cream}"/>` +
    happy(117, 100, 18) + blush(117, 118, 33) + `<circle cx="117" cy="122" r="11" ${f(P.red, 4)}/><circle cx="113" cy="118" r="3" fill="#fff" opacity=".8"/>` + smile(117, 138) +
    `<path d="M70 146 Q117 166 164 146 L166 162 Q117 182 68 162 Z" ${f(P.green)}/><path d="${wave(76, 158, 156, 4, 6)}" ${ln(3.5, P.cream)}/>` },

  gingerbread: { name: 'Gingerbread Pal', w: 220, h: 240, body:
    blob(`<circle cx="110" cy="62" r="44"/><rect x="66" y="92" width="88" height="88" rx="34"/><rect x="18" y="104" width="80" height="38" rx="19" transform="rotate(-18 58 123)"/><rect x="122" y="104" width="80" height="38" rx="19" transform="rotate(18 162 123)"/><rect x="64" y="152" width="42" height="80" rx="21" transform="rotate(12 85 192)"/><rect x="114" y="152" width="42" height="80" rx="21" transform="rotate(-12 135 192)"/>`, P.brown) +
    `<path d="M32 112 q6 6 0 12 q6 6 0 12 M188 112 q-6 6 0 12 q-6 6 0 12 M70 222 q8 -6 16 0 q8 -6 16 0 M116 222 q8 -6 16 0 q8 -6 16 0" ${ln(5, P.cream)}/>` +
    `<path d="M80 38 Q110 22 140 38" ${ln(5, P.cream)}/>` +
    `<circle cx="110" cy="124" r="8" ${f(P.red, 3.5)}/><circle cx="110" cy="150" r="8" ${f(P.green, 3.5)}/>` +
    happy(110, 60, 17) + blush(110, 74, 30) + mouth(110, 76) },

  gifts: { name: 'Gift Stack', w: 240, h: 220, body:
    `<rect x="20" y="110" width="112" height="98" rx="8" ${f(P.red)}/><rect x="68" y="112" width="16" height="94" fill="${P.mustard}"/><rect x="20" y="110" width="112" height="98" rx="8" ${ln()}/>` +
    `<rect x="120" y="136" width="100" height="72" rx="8" ${f(P.green)}/><path d="M120 170 H220" ${ln(14, P.cream)}/><rect x="120" y="136" width="100" height="72" rx="8" ${ln()}/>` +
    [[36, 130], [112, 186], [40, 190], [108, 128]].map(([x, y]) => flake(x, y, 9, P.cream, 3)).join('') +
    `<rect x="48" y="44" width="84" height="68" rx="8" ${f(P.blue)}/><path d="M90 44 V112" ${ln(14, P.red)}/><rect x="48" y="44" width="84" height="68" rx="8" ${ln()}/>` +
    `<circle cx="64" cy="60" r="4" fill="${P.cream}"/><circle cx="116" cy="96" r="4" fill="${P.cream}"/><circle cx="64" cy="96" r="4" fill="${P.cream}"/><circle cx="116" cy="60" r="4" fill="${P.cream}"/>` +
    bow(90, 44, 0.7) + bow(170, 136, 0.55, P.red) },

  candy: { name: 'Candy Cane', w: 170, h: 240, body: (() => {
    const p = 'M108 224 L108 82 Q108 32 72 32 Q38 32 38 68';
    return `<path d="${p}" ${ln(38)}/><path d="${p}" ${ln(28, P.cream)}/><path d="${p}" fill="none" stroke="${P.red}" stroke-width="28" stroke-dasharray="13 13"/>` + holly(108, 130, 0.7) + bow(108, 140, 0.65, P.red);
  })() },

  cocoa: { name: 'Hot Cocoa', w: 230, h: 230, body:
    `<g transform="translate(0 8)"><path d="M88 52 Q76 36 88 22 Q100 8 88 -2 M120 52 Q108 36 120 22 Q132 8 120 -2" ${ln(10)}/><path d="M88 52 Q76 36 88 22 Q100 8 88 -2 M120 52 Q108 36 120 22 Q132 8 120 -2" ${ln(5, '#ffffff')}/></g>` +
    `<path d="M168 104 Q208 104 204 140 Q200 172 160 168" ${ln(28)}/><path d="M168 104 Q208 104 204 140 Q200 172 160 168" ${ln(18, P.red)}/>` +
    `<path d="M34 86 L178 86 L168 196 Q166 214 146 214 L66 214 Q46 214 44 196 Z" ${f(P.red)}/>` +
    `<path d="M40 128 H174" ${ln(16, P.cream)}/><path d="${wave(42, 172, 142, 6, 7)}" ${ln(5, P.cream)}/>` + flake(106, 178, 16, P.cream, 4) +
    `<ellipse cx="106" cy="88" rx="72" ry="16" ${f(P.brown2)}/>` +
    `<rect x="60" y="64" width="38" height="32" rx="10" transform="rotate(-10 79 80)" ${f(P.cream, 4)}/><rect x="104" y="62" width="36" height="30" rx="10" transform="rotate(10 122 77)" ${f(P.pink, 4)}/>` },

  ornament: { name: 'Bauble', w: 190, h: 230, body:
    `<path d="M95 14 Q74 14 76 34 M95 14 Q116 14 114 34" ${ln(4)}/>` +
    `<rect x="74" y="30" width="42" height="26" rx="5" ${f(P.mustard)}/><path d="M84 30 V56 M95 30 V56 M106 30 V56" ${ln(2.5)}/>` +
    `<circle cx="95" cy="138" r="78" ${f(P.red)}/>` +
    `<path d="M20 120 Q95 104 170 120 M20 158 Q95 174 170 158" ${ln(18, P.cream)}/>` +
    `<path d="${wave(20, 170, 128, 6, 8)}" ${ln(4, P.green)}/>` + [42, 72, 95, 118, 148].map(x => `<circle cx="${x}" cy="${164 + (x === 95 ? 4 : 0)}" r="5" fill="${P.green}"/>`).join('') +
    `<path d="M46 92 Q58 70 86 62" ${ln(8, '#fff')} opacity=".6"/><circle cx="95" cy="138" r="78" fill="none" stroke="${O}" stroke-width="${SW}"/>` },

  star: { name: 'Happy Star', w: 220, h: 220, body:
    `<path d="${star(110, 118, 94, 46)}" ${f(P.mustard)}/>` +
    `<path d="${star(110, 118, 74, 37)}" ${ln(4, '#fbe3a1')} stroke-dasharray="2 10"/>` +
    happy(110, 112, 20, 1.1) + blush(110, 128, 34) + mouth(110, 128, 0.9) },

  snowflake: { name: 'Snowflake', w: 220, h: 220, body:
    `<g>${flake(110, 110, 92, O, 22)}</g>${flake(110, 110, 92, P.blue, 13)}${flake(110, 110, 92, '#ffffff', 4)}` +
    `<circle cx="110" cy="110" r="22" ${f(P.cream)}/>` + happy(110, 108, 8, 0.6) + blush(110, 116, 13, 0.5) },

  cat: { name: 'Stocking Kitty', w: 210, h: 250, body:
    `<path d="M60 100 L60 172 Q60 184 50 192 L30 208 Q10 230 34 242 Q56 250 84 232 L144 190 Q154 182 154 166 L154 100 Z" ${f(P.red)}/>` +
    `<path d="M30 208 Q10 230 34 242 Q56 250 72 238 Q52 222 50 194 Z" ${f(P.cream, 4)}/>` +
    flake(104, 168, 16, P.cream, 4) +
    `<path d="M70 52 L62 16 L96 36 Z" ${f(P.orange)}/><path d="M144 52 L152 16 L118 36 Z" ${f(P.orange)}/><path d="M70 44 L66 26 L84 36 Z M144 44 L148 26 L130 36 Z" fill="${P.pink}"/>` +
    `<ellipse cx="107" cy="72" rx="50" ry="42" ${f(P.orange)}/>` +
    `<path d="M96 34 l3 12 M107 32 v14 M118 34 l-3 12" ${ln(4, '#d98544')}/>` +
    happy(107, 72, 19) + blush(107, 86, 32) + `<path d="M102 82 L112 82 L107 88 Z" fill="${P.pink}" stroke="${O}" stroke-width="2"/><path d="M107 88 Q101 95 95 91 M107 88 Q113 95 119 91" ${ln(2.8)}/>` +
    blob(fluff(46, 168, 108, 14), P.cream) +
    `<ellipse cx="76" cy="104" rx="17" ry="11" ${f(P.orange)}/><ellipse cx="138" cy="104" rx="17" ry="11" ${f(P.orange)}/>` },

  polarbear: { name: 'Polar Bear', w: 230, h: 240, body:
    `<ellipse cx="115" cy="180" rx="70" ry="54" ${f(P.cream)}/>` +
    `<ellipse cx="76" cy="226" rx="24" ry="12" ${f(P.cream)}/><ellipse cx="154" cy="226" rx="24" ry="12" ${f(P.cream)}/>` +
    `<circle cx="62" cy="70" r="18" ${f(P.cream)}/><circle cx="168" cy="70" r="18" ${f(P.cream)}/><circle cx="62" cy="70" r="8" fill="${P.pink}"/><circle cx="168" cy="70" r="8" fill="${P.pink}"/>` +
    `<ellipse cx="115" cy="104" rx="58" ry="50" ${f(P.cream)}/>` +
    happy(115, 104, 20) + blush(115, 120, 34) + `<ellipse cx="115" cy="118" rx="9" ry="6" fill="${O}"/>` + smile(115, 128, 0.9) +
    `<rect x="78" y="152" width="74" height="60" rx="8" ${f(P.green)}/><path d="M115 152 V212 M78 182 H152" ${ln(10, P.red)}/><rect x="78" y="152" width="74" height="60" rx="8" ${ln()}/>` + bow(115, 152, 0.5) +
    `<ellipse cx="72" cy="184" rx="16" ry="22" transform="rotate(30 72 184)" ${f(P.cream)}/><ellipse cx="158" cy="184" rx="16" ry="22" transform="rotate(-30 158 184)" ${f(P.cream)}/>` +
    `<path d="M66 64 Q72 20 124 18 Q168 18 178 52 L170 66 Z" ${f(P.red)}/><path d="M172 52 Q200 60 198 92" ${ln(26)}/><path d="M172 52 Q200 60 198 92" ${ln(16, P.red)}/><circle cx="198" cy="98" r="14" ${f(P.cream)}/>` +
    blob(fluff(60, 172, 66, 11), P.cream) },

  lamp: { name: 'Lamppost', w: 150, h: 260, body:
    `<rect x="66" y="96" width="18" height="140" ${f(P.green2)}/>` +
    `<rect x="48" y="228" width="54" height="22" rx="8" ${f(P.green2)}/>` +
    `<path d="M50 94 L100 94 L94 48 L56 48 Z" ${f(P.mustard)}/><path d="M60 54 Q62 72 60 88" ${ln(6, '#fbe3a1')}/>` +
    `<path d="M42 48 L108 48 L75 20 Z" ${f(P.green2)}/><circle cx="75" cy="16" r="6" ${f(P.green2, 3.5)}/>` +
    `<path d="M46 46 Q60 30 75 22 Q90 30 104 46 Q94 52 86 46 Q78 52 70 46 Q60 52 46 46 Z" ${f(P.cream, 3.5)}/>` +
    `<rect x="44" y="92" width="62" height="10" rx="5" ${f(P.green2)}/>` +
    `<circle cx="75" cy="146" r="20" fill="none" stroke="${O}" stroke-width="16"/><circle cx="75" cy="146" r="20" fill="none" stroke="${P.green}" stroke-width="8"/>` +
    bow(75, 164, 0.42) },

  pinetrees: { name: 'Snowy Pines', w: 250, h: 230, body: (() => {
    const tree = (cx, base, h, w) => `<rect x="${cx - 7}" y="${base - 4}" width="14" height="18" ${f(P.brown2, 4)}/>` +
      [0, 1, 2].map(i => { const top = base - h + i * h * 0.28, bw = w * (0.55 + i * 0.22); return `<path d="M${cx} ${top} L${cx + bw / 2} ${top + h * 0.42} Q${cx} ${top + h * 0.5} ${cx - bw / 2} ${top + h * 0.42} Z" ${f(i === 2 ? P.green2 : P.green)}/><path d="M${cx - bw * 0.32} ${top + h * 0.36} Q${cx} ${top + h * 0.3} ${cx + bw * 0.32} ${top + h * 0.36}" ${ln(5, P.cream)}/>`; }).reverse().join('') +
      `<path d="M${cx - 8} ${base - h + 8} Q${cx} ${base - h - 4} ${cx + 8} ${base - h + 8}" ${f(P.cream, 3.5)}/>`;
    return tree(66, 200, 140, 90) + tree(184, 200, 120, 80) + tree(125, 206, 186, 116) +
      blob(fluff(20, 230, 212, 14), P.cream);
  })() },

  candles: { name: 'Candle Trio', w: 230, h: 250, body: (() => {
    const flame = (cx, y) => `<path d="M${cx} ${y - 30} Q${cx + 14} ${y - 12} ${cx + 9} ${y - 2} Q${cx} ${y + 6} ${cx - 9} ${y - 2} Q${cx - 14} ${y - 12} ${cx} ${y - 30} Z" ${f(P.mustard, 4)}/><path d="M${cx} ${y - 18} Q${cx + 5} ${y - 8} ${cx} ${y - 4} Q${cx - 5} ${y - 8} ${cx} ${y - 18} Z" fill="${P.orange}"/><path d="M${cx} ${y} V${y + 8}" ${ln(3)}/>`;
    const candle = (x, top, w, fill, stripes) => `<rect x="${x}" y="${top}" width="${w}" height="${204 - top}" rx="6" ${f(fill)}/>` +
      (stripes ? `<path d="M${x + 4} ${top + 30} L${x + w - 4} ${top + 14} M${x + 4} ${top + 62} L${x + w - 4} ${top + 46} M${x + 4} ${top + 94} L${x + w - 4} ${top + 78}" ${ln(7, P.red)}/>` : '') +
      `<path d="M${x} ${top + 4} Q${x + w * 0.2} ${top + 22} ${x + w * 0.35} ${top + 6} Q${x + w * 0.55} ${top + 28} ${x + w * 0.7} ${top + 6} Q${x + w * 0.85} ${top + 18} ${x + w} ${top + 4}" ${f(P.cream, 3.5)}/>` + flame(x + w / 2, top - 4);
    return candle(30, 110, 44, P.red, false) + candle(150, 96, 44, P.green, false) + candle(88, 64, 54, P.cream, true) +
      `<ellipse cx="115" cy="210" rx="104" ry="22" ${f(P.mustard)}/><ellipse cx="115" cy="204" rx="86" ry="12" fill="${P.mustard2}"/>` +
      holly(56, 222, 0.55) + holly(174, 222, 0.55);
  })() },

  lantern: { name: 'Glow Lantern', w: 170, h: 260, body:
    `<path d="M85 34 Q60 34 62 14 Q85 -2 108 14 Q110 34 85 34" ${ln(6, P.green2)}/>` +
    `<path d="M30 74 L140 74 L85 34 Z" ${f(P.green2)}/><path d="M36 72 Q52 52 85 38 Q118 52 134 72 Q122 80 110 72 Q98 82 85 72 Q72 82 60 72 Q48 80 36 72 Z" ${f(P.cream, 3.5)}/>` +
    `<rect x="40" y="76" width="90" height="140" rx="8" ${f(P.mustard)}/>` +
    `<rect x="70" y="150" width="30" height="50" rx="4" ${f(P.cream, 4)}/><path d="M85 112 Q97 128 93 140 Q85 148 77 140 Q73 128 85 112 Z" ${f(P.orange, 3.5)}/><path d="M85 140 V150" ${ln(3)}/>` +
    `<path d="M40 112 H130 M40 180 H130 M85 76 V112 M85 200 V216" ${ln(6, P.green2)}/><rect x="40" y="76" width="90" height="140" rx="8" ${ln()}/>` +
    `<path d="M54 90 Q52 120 56 150" ${ln(7, '#fbe3a1')}/>` +
    `<rect x="32" y="214" width="106" height="22" rx="8" ${f(P.green2)}/>` + bow(85, 214, 0.6) + blob(fluff(26, 144, 240, 10), P.cream) },

  poinsettia: { name: 'Poinsettia Pot', w: 230, h: 240, body: (() => {
    const leaf = (a, len, w, col) => `<path d="M115 100 Q${115 - w} ${100 - len * 0.5} 115 ${100 - len} Q${115 + w} ${100 - len * 0.5} 115 100 Z" transform="rotate(${a} 115 100)" ${f(col)}/>`;
    let s = '';
    for (let i = 0; i < 5; i++) s += leaf(i * 72 + 36, 92, 26, P.green);
    for (let i = 0; i < 6; i++) s += leaf(i * 60, 76, 26, i % 2 ? P.red : P.red2);
    for (let i = 0; i < 6; i++) s += `<path d="M115 100 L115 ${100 - 52}" transform="rotate(${i * 60} 115 100)" ${ln(2.4, '#9c3a34')}/>`;
    return s + [[-8, -4], [6, -8], [8, 6], [-6, 8], [0, 0]].map(([dx, dy]) => `<circle cx="${115 + dx}" cy="${100 + dy}" r="5" ${f(P.mustard, 2.5)}/>`).join('') +
      `<path d="M62 164 L168 164 L156 234 L74 234 Z" ${f(P.red)}/><rect x="54" y="154" width="122" height="24" rx="6" ${f(P.red2)}/><path d="${wave(70, 160, 198, 6, 5)}" ${ln(5, P.cream)}/>` + flake(115, 216, 9, P.cream, 3);
  })() },

  fence: { name: 'Lit-up Fence', w: 260, h: 210, body: (() => {
    const xs = [22, 70, 118, 166, 214];
    return `<rect x="10" y="104" width="240" height="18" rx="4" ${f(P.cream)}/><rect x="10" y="150" width="240" height="18" rx="4" ${f(P.cream)}/>` +
      xs.map(x => `<path d="M${x} 190 V64 L${x + 12} 46 L${x + 24} 64 V190 Z" ${f(P.cream)}/><path d="M${x - 2} 64 Q${x + 12} 40 ${x + 26} 64 Q${x + 18} 70 ${x + 12} 64 Q${x + 6} 70 ${x - 2} 64 Z" ${f('#fff', 3.5)}/>`).join('') +
      `<path d="M10 92 Q46 120 82 92 Q118 120 154 92 Q190 120 226 92 Q240 104 250 96" ${ln(3.5)}/>` +
      [[24, 101, P.red], [46, 110, P.mustard], [68, 101, P.blue], [96, 101, P.green], [118, 110, P.red], [140, 101, P.mustard], [168, 101, P.blue], [190, 110, P.green], [212, 101, P.red], [238, 101, P.mustard]].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y + 8}" rx="6" ry="8" ${f(c, 3)}/>`).join('') +
      blob(fluff(4, 256, 192, 14), P.cream) + holly(118, 132, 0.45);
  })() },

  mailbox: { name: 'Santa Mailbox', w: 205, h: 260, body:
    `<rect x="84" y="140" width="22" height="100" ${f(P.brown2)}/>` +
    `<path d="M30 140 V84 Q30 40 95 40 Q160 40 160 84 V140 Z" ${f(P.red)}/>` +
    `<path d="M30 84 Q30 40 95 40 Q160 40 160 84" ${ln(6, P.red2)}/>` +
    `<path d="M26 74 Q34 30 95 30 Q156 30 164 74 Q150 82 140 72 Q128 84 116 72 Q104 84 92 72 Q80 84 68 72 Q56 84 44 72 Q34 80 26 74 Z" ${f(P.cream)}/>` +
    `<rect x="58" y="94" width="74" height="12" rx="6" ${f(P.red2, 4)}/>` +
    `<g transform="rotate(-10 92 86)"><rect x="66" y="66" width="56" height="38" rx="3" ${f(P.cream, 4)}/><path d="M66 68 L94 88 L122 68" ${ln(3.5)}/><path d="M94 96 C88 90 84 96 89 100 L94 104 L99 100 C104 96 100 90 94 96 Z" fill="${P.red}"/></g>` +
    flake(95, 124, 11, P.cream, 3.5) +
    `<path d="M160 100 H176 V60 H196 V76 H176" ${f(P.mustard, 4)}/>` +
    blob(fluff(40, 150, 244, 12), P.cream) },

  bulb: { name: 'Light Bulb', w: 150, h: 200, body:
    `<path d="M75 8 V30" ${ln(5, P.green2)}/>` +
    `<rect x="52" y="28" width="46" height="36" rx="6" ${f(P.green)}/><path d="M52 40 H98 M52 52 H98" ${ln(3)}/>` +
    `<path d="M75 190 Q28 172 30 120 Q32 80 58 64 L92 64 Q118 80 120 120 Q122 172 75 190 Z" ${f(P.mustard)}/>` +
    `<path d="M48 100 Q50 84 62 76" ${ln(7, '#fbe3a1')}/>` +
    happy(75, 124, 15) + blush(75, 138, 26) + mouth(75, 138, 0.8) },
};

// ================= Santa's Stuck! — puppet parts & props =================
// All Santa parts share one viewBox (260 x 360) so they line up when stacked.
const BEARD = '#fffaf0', BOOT = '#4a3a38', BELT = '#4a2c22';
const SW_ = 260, SH_ = 360;
const mir = s => `<g transform="translate(260 0) scale(-1 1)">${s}</g>`;
const ARM = `<path d="M88 184 Q58 212 56 252" ${ln(38)}/><path d="M88 184 Q58 212 56 252" ${ln(27, P.red)}/>` +
  blob(fluff(38, 74, 254, 9), P.cream) +
  `<ellipse cx="55" cy="276" rx="17" ry="19" ${f(P.green)}/><ellipse cx="40" cy="268" rx="7" ry="10" ${f(P.green, 4)}/>`;
const legShape = (x1, x2) => `<path d="M${x1} 268 L${x2} 122" ${ln(40)}/><path d="M${x1} 268 L${x2} 122" ${ln(30, P.red2)}/>` + blob(fluff(x2 - 22, x2 + 22, 120, 10), P.cream);
const bootUp = (cx, dir) => `<ellipse cx="${cx + dir * 14}" cy="44" rx="31" ry="14" ${f('#2e2424')}/>` +
  `<rect x="${cx - 19}" y="58" width="38" height="62" rx="9" ${f(BOOT)}/>` +
  `<ellipse cx="${cx + dir * 14}" cy="56" rx="30" ry="15" ${f(BOOT)}/>` +
  `<path d="M${cx + dir * 2} 50 Q${cx + dir * 16} 46 ${cx + dir * 30} 52" ${ln(4, '#6a5a58')}/>`;
const giftBox = (col, col2, rib, deco = '') =>
  `<rect x="22" y="62" width="116" height="88" rx="6" ${f(col)}/>${deco}<rect x="14" y="46" width="132" height="26" rx="6" ${f(col2)}/>` +
  `<rect x="70" y="46" width="20" height="104" ${f(rib, 4)}/>` + bow(80, 44, 0.85, rib);
const stocking = (c, c2) => `<path d="M30 28 Q60 34 92 28" ${ln(4)}/><path d="M60 8 Q50 18 56 30" ${ln(4)}/>` +
  `<path d="M26 40 L88 40 L88 108 Q88 122 100 130 Q120 142 110 160 Q100 172 74 162 L42 148 Q26 138 26 118 Z" ${f(c)}/>` +
  `<path d="M74 162 Q100 172 110 160 Q118 146 106 134 Q92 150 74 162 Z" ${f(c2, 4)}/>` +
  `<path d="M26 118 Q26 138 42 148 L48 126 Q34 124 26 118 Z" ${f(c2, 4)}/>` +
  `<rect x="18" y="22" width="80" height="30" rx="11" ${f(P.cream)}/>` + `<path d="M30 30 Q34 26 40 30" ${ln(3, '#e8d6b6')}/>`;
const cookie = (bites) => {
  const holes = [[86, 20, 22], [96, 52, 18], [70, 8, 16]].slice(0, bites).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/>`).join('');
  return `<defs><mask id="bite${bites}"><rect width="100" height="100" fill="#fff"/>${holes}</mask></defs>` +
    `<g mask="url(#bite${bites})"><circle cx="50" cy="52" r="40" ${f('#d9a066')}/>` +
    [[34, 38], [60, 32], [48, 58], [70, 62], [30, 66], [56, 80]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="5" fill="#6a3f2a"/>`).join('') +
    `<path d="M24 46 Q28 36 36 32" ${ln(4, '#f0c890')}/></g>`;
};
export const SANTA_PARTS = ['sp_body', 'sp_armL', 'sp_head', 'sp_eyesO', 'sp_eyesC', 'sp_blush', 'sp_beard', 'sp_mouth', 'sp_stache', 'sp_hat', 'sp_pompom', 'sp_armR'];
Object.assign(STICKERS, {
  sp_body: { name: 'Santa body', w: SW_, h: SH_, nospark: true, body:
    `<rect x="84" y="290" width="38" height="42" ${f(P.red2)}/><rect x="138" y="290" width="38" height="42" ${f(P.red2)}/>` +
    `<path d="M76 326 L124 326 L124 344 Q124 354 114 354 L66 354 Q56 354 58 344 Q60 330 76 326 Z" ${f(BOOT)}/>` +
    `<path d="M136 326 L184 326 Q200 330 202 344 Q204 354 194 354 L146 354 Q136 354 136 344 Z" ${f(BOOT)}/>` +
    `<path d="M84 166 Q130 152 176 166 Q216 194 220 250 Q224 292 208 308 L52 308 Q36 292 40 250 Q44 194 84 166 Z" ${f(P.red)}/>` +
    `<path d="M70 200 Q60 230 62 262" ${ln(7, '#e58780')}/>` +
    `<rect x="119" y="176" width="22" height="128" rx="6" ${f(P.cream)}/>` +
    blob(fluff(50, 210, 304, 12), P.cream) +
    `<rect x="42" y="246" width="176" height="24" rx="5" ${f(BELT)}/>` +
    `<rect x="112" y="239" width="36" height="38" rx="6" ${f(P.mustard)}/><rect x="122" y="249" width="16" height="18" rx="3" fill="${BELT}"/>` +
    blob(fluff(88, 172, 168, 11), P.cream) },
  sp_head: { name: 'Santa head', w: SW_, h: SH_, nospark: true, body:
    blob(`<circle cx="84" cy="120" r="15"/><circle cx="80" cy="140" r="13"/><circle cx="176" cy="120" r="15"/><circle cx="180" cy="140" r="13"/>`, BEARD) +
    `<ellipse cx="80" cy="114" rx="11" ry="14" ${f(P.skin)}/><ellipse cx="180" cy="114" rx="11" ry="14" ${f(P.skin)}/>` +
    `<ellipse cx="130" cy="110" rx="50" ry="55" ${f(P.skin)}/>` +
    `<path d="M106 70 Q118 62 134 64" ${ln(6, '#fff3e8')}/>` +
    `<ellipse cx="100" cy="130" rx="11" ry="7" fill="${P.blush}" opacity=".9"/><ellipse cx="160" cy="130" rx="11" ry="7" fill="${P.blush}" opacity=".9"/>` +
    `<path d="M100 95 Q111 87 122 95" ${ln(10)}/><path d="M100 95 Q111 87 122 95" ${ln(5, BEARD)}/>` +
    `<path d="M138 95 Q149 87 160 95" ${ln(10)}/><path d="M138 95 Q149 87 160 95" ${ln(5, BEARD)}/>` },
  sp_eyesO: { name: 'Santa eyes', w: SW_, h: SH_, nospark: true, noborder: true, body: dots(130, 112, 19, 1.35) },
  sp_eyesC: { name: 'Santa eyes closed', w: SW_, h: SH_, nospark: true, noborder: true, body: happy(130, 114, 19, 1.4) },
  sp_blush: { name: 'Santa blush', w: SW_, h: SH_, nospark: true, noborder: true, body:
    [96, 164].map(x => `<ellipse cx="${x}" cy="128" rx="18" ry="11" fill="#ec7f78" opacity=".85"/><path d="M${x - 9} 124 l-4 8 M${x - 1} 123 l-4 9 M${x + 7} 124 l-4 8" ${ln(2.6, '#c9534b')}/>`).join('') +
    `<path d="M88 64 Q130 40 172 64" ${ln(5, '#ec7f78')}/>` },
  sp_beard: { name: 'Santa beard', w: SW_, h: SH_, nospark: true, body:
    blob([[90, 138, 20], [98, 164, 22], [112, 186, 22], [130, 198, 23], [148, 186, 22], [162, 164, 22], [170, 138, 20], [130, 172, 28], [112, 160, 20], [148, 160, 20]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join(''), BEARD) +
    `<path d="M112 178 Q118 186 124 180 M138 182 Q144 190 150 182 M128 200 Q132 206 136 200" ${ln(3, '#e8dcc6')}/>` },
  sp_mouth: { name: 'Santa mouth', w: SW_, h: SH_, nospark: true, noborder: true, body:
    `<ellipse cx="130" cy="160" rx="14" ry="13" ${f('#8a3a34', 3.5)}/><ellipse cx="130" cy="166" rx="8" ry="5" fill="#f08a80"/>` },
  sp_stache: { name: 'Santa moustache', w: SW_, h: SH_, nospark: true, body:
    blob(`<ellipse cx="113" cy="144" rx="21" ry="12" transform="rotate(-14 113 144)"/><ellipse cx="147" cy="144" rx="21" ry="12" transform="rotate(14 147 144)"/><circle cx="130" cy="140" r="10"/>`, BEARD) +
    `<ellipse cx="130" cy="128" rx="11" ry="9" ${f('#ec9b8f')}/><circle cx="126" cy="125" r="3" fill="#fff" opacity=".8"/>` },
  sp_hat: { name: 'Santa hat', w: SW_, h: SH_, nospark: true, body:
    `<path d="M82 92 Q86 40 136 30 Q186 22 208 54 Q188 44 168 52 Q180 70 180 92 Z" ${f(P.red)}/>` +
    `<path d="M108 60 Q122 44 144 40" ${ln(6, '#e58780')}/>` + blob(fluff(78, 182, 94, 12), P.cream) },
  sp_pompom: { name: 'Santa pompom', w: SW_, h: SH_, nospark: true, body:
    blob(`<circle cx="208" cy="54" r="15"/><circle cx="198" cy="46" r="9"/><circle cx="219" cy="46" r="9"/><circle cx="219" cy="63" r="9"/><circle cx="198" cy="63" r="9"/>`, P.cream) },
  sp_armL: { name: 'Santa arm', w: SW_, h: SH_, nospark: true, body: ARM },
  sp_armR: { name: 'Santa arm', w: SW_, h: SH_, nospark: true, body: mir(ARM) },
  // stuck in the chimney: legs upside down
  sp_legL: { name: 'Leg', w: 180, h: 280, nospark: true, body: legShape(70, 58) + bootUp(58, -1) },
  sp_legR: { name: 'Leg', w: 180, h: 280, nospark: true, body: legShape(110, 122) + bootUp(122, 1) },
  sp_hem: { name: 'Coat hem', w: 180, h: 280, nospark: true, body: `<path d="M26 252 Q90 240 154 252 L160 280 L20 280 Z" ${f(P.red)}/>` + blob(fluff(28, 152, 250, 10), P.cream) },
  chimney: { name: 'Chimney', w: 200, h: 250, body:
    `<rect x="30" y="58" width="140" height="192" ${f('#b9574a')}/>` +
    `<path d="${[82, 106, 130, 154, 178, 202, 226].map(y => `M32 ${y} H168`).join(' ')} ${[[58, 82, 0], [82, 106, 1], [106, 130, 0], [130, 154, 1], [154, 178, 0], [178, 202, 1], [202, 226, 0], [226, 250, 1]].map(([a, b, o]) => [64, 100, 136].map(x => `M${x + (o ? 18 : 0)} ${a} V${b}`).join(' ')).join(' ')}" ${ln(3, '#8a3a32')}/>` +
    `<rect x="16" y="36" width="168" height="30" rx="5" ${f('#9a463c')}/>` +
    blob(`<path d="M10 42 Q18 18 58 24 Q100 10 142 22 Q184 16 192 42 Q170 52 150 44 Q140 62 128 46 Q100 54 78 46 Q64 60 54 44 Q30 52 10 42 Z"/>`, '#fbf6ee') },
  sack: { name: 'Gift sack', w: 210, h: 210, body:
    `<rect x="86" y="18" width="46" height="44" rx="4" ${f(P.green)}/><rect x="104" y="18" width="10" height="44" fill="${P.red}"/>` +
    `<path d="M128 70 L150 6 L166 12 L146 74 Z" ${f(P.cream, 4)}/><path d="M134 54 L156 30 M140 66 L161 44" ${ln(6, P.red)}/>` +
    `<rect x="58" y="34" width="38" height="34" rx="4" ${f(P.blue)}/>` +
    `<path d="M44 200 Q6 140 44 92 Q60 72 74 70 L136 70 Q152 72 166 92 Q204 140 166 200 Z" ${f(P.brown)}/>` +
    `<path d="M70 70 Q104 88 140 70" ${ln(9, P.brown2)}/><path d="M90 76 Q78 96 86 108 M118 76 Q130 96 122 108" ${ln(5, P.red2)}/>` +
    `<rect x="120" y="130" width="34" height="30" rx="4" ${f(P.brown2, 4)}/><path d="M124 134 l26 22 M150 134 l-26 22" ${ln(2.5, '#f3dcb4')}/>` +
    `<path d="M50 150 Q48 120 62 104" ${ln(6, '#d6a57a')}/>` },
  gift_red: { name: 'Red gift', w: 160, h: 160, body: giftBox(P.red, P.red2, P.mustard) },
  gift_green: { name: 'Green gift', w: 160, h: 160, body: giftBox(P.green, P.green2, P.red, [[42, 90], [116, 96], [50, 132], [110, 136], [80, 114]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${P.cream}"/>`).join('')) },
  gift_blue: { name: 'Blue gift', w: 160, h: 160, body: giftBox(P.blue, P.blue2, P.mustard, `<path d="M22 84 H138 M22 106 H138 M22 128 H138" ${ln(7, '#fff8ec')}/>`) },
  gift_pink: { name: 'Pink gift', w: 160, h: 160, body: giftBox(P.pink, '#e49a98', P.red, [[44, 92], [112, 92], [78, 130], [44, 132], [116, 130]].map(([x, y]) => `<path d="${star(x, y, 9, 4)}" fill="#fff8ec"/>`).join('')) },
  gift_gold: { name: 'Golden gift', w: 160, h: 160, body: giftBox(P.cream, P.cream2, P.red, `<path d="M22 62 L138 150 M138 62 L22 150" ${ln(6, P.mustard)}/>`) },
  stocking_r: { name: 'Stocking', w: 120, h: 175, body: stocking(P.red, P.green) },
  stocking_g: { name: 'Stocking', w: 120, h: 175, body: stocking(P.green, P.red) },
  stocking_b: { name: 'Stocking', w: 120, h: 175, body: stocking(P.blue, P.red) },
  table: { name: 'Table', w: 240, h: 190, body:
    `<path d="M102 82 L96 172 M138 82 L144 172" ${ln(16)}/><path d="M102 82 L96 172 M138 82 L144 172" ${ln(9, P.brown2)}/>` +
    `<ellipse cx="120" cy="176" rx="46" ry="10" ${f(P.brown2)}/>` +
    `<path d="M10 66 Q120 100 230 66 L224 98 Q206 92 196 104 Q178 92 164 106 Q148 94 132 108 Q120 96 108 108 Q92 94 76 106 Q62 92 44 104 Q34 92 16 98 Z" ${f(P.cream)}/>` +
    `<ellipse cx="120" cy="64" rx="112" ry="26" ${f(P.red)}/>` + `<path d="M40 60 Q120 80 200 60" ${ln(4, '#e58780')}/>` +
    `<ellipse cx="76" cy="58" rx="46" ry="12" ${f('#fff8ec', 4)}/>` },
  cookie0: { name: 'Cookie', w: 100, h: 100, nospark: true, body: cookie(0) },
  cookie1: { name: 'Cookie', w: 100, h: 100, nospark: true, body: cookie(1) },
  cookie2: { name: 'Cookie', w: 100, h: 100, nospark: true, body: cookie(2) },
  milk: { name: 'Milk', w: 90, h: 140, nospark: true, body:
    `<path d="M16 16 L74 16 L67 132 L23 132 Z" fill="#e8f1f4"/><path d="M19 44 Q45 52 71 44 L67 128 L23 128 Z" fill="#fffdf8"/>` +
    `<path d="M50 4 L58 40" ${ln(8)}/><path d="M50 4 L58 40" ${ln(4, P.red)}/>` +
    `<path d="M16 16 L74 16 L67 132 L23 132 Z" ${ln(5)}/><path d="M26 30 L30 110" ${ln(5, '#ffffff')}/>` },
  letter: { name: 'Letter', w: 150, h: 110, body:
    `<rect x="8" y="10" width="134" height="90" rx="6" ${f('#fbf1de')}/><path d="M8 16 L75 62 L142 16" ${ln(4)}/>` +
    `<path d="M75 50 m0 16 c-16 -10 -22 -20 -14 -27 c6 -5 12 -2 14 3 c2 -5 8 -8 14 -3 c8 7 2 17 -14 27 z" ${f(P.red, 3.5)}/>` },
  fireplace: { name: 'Fireplace', w: 400, h: 300, nospark: true, body:
    `<rect x="32" y="50" width="336" height="250" ${f('#c56a58')}/>` +
    `<path d="${[80, 110, 140, 170, 200, 230, 260].map(y => `M34 ${y} H366`).join(' ')}" ${ln(3, '#9a4a3e')}/>` +
    `<path d="M96 300 L96 152 Q96 112 136 112 L264 112 Q304 112 304 152 L304 300 Z" ${f('#3a2420')}/>` +
    `<path d="M120 296 L280 296 M134 282 L266 286" ${ln(16, P.brown2)}/>` +
    `<path d="M150 282 Q140 236 170 212 Q168 236 184 240 Q178 200 204 176 Q206 214 224 222 Q226 202 240 196 Q262 236 248 282 Z" ${f('#eea25a', 4)}/>` +
    `<path d="M172 282 Q168 252 186 240 Q190 258 200 260 Q204 236 216 228 Q232 256 224 282 Z" fill="#ffd56b"/>` +
    `<rect x="10" y="20" width="380" height="34" rx="7" ${f(P.brown)}/><path d="M22 30 H378" ${ln(4, '#d6a57a')}/>` +
    blob(Array.from({ length: 14 }, (_, i) => `<circle cx="${24 + i * 27}" cy="${20 + (i % 2) * 5}" r="14"/>`).join(''), P.green) +
    [40, 106, 160, 240, 294, 360].map((x, i) => `<circle cx="${x}" cy="${22 + (i % 2) * 6}" r="6" ${f(P.red, 3)}/>`).join('') },
  window: { name: 'Window', w: 230, h: 250, nospark: true, body:
    `<rect x="30" y="26" width="170" height="190" rx="6" ${f('#3e4c6b')}/>` +
    `<circle cx="150" cy="72" r="20" fill="${P.mustard}"/><circle cx="160" cy="64" r="18" fill="#3e4c6b"/>` +
    [[60, 60], [90, 110], [70, 160], [130, 140], [170, 180], [110, 70]].map(([x, y]) => flake(x, y, 7, '#e2ebf1', 2.5)).join('') +
    `<path d="M30 170 Q80 150 120 172 Q160 156 200 168 L200 216 L30 216 Z" fill="#fbf6ee"/>` +
    `<path d="M115 26 V216 M30 121 H200" ${ln(12)}/><path d="M115 26 V216 M30 121 H200" ${ln(6, P.cream)}/>` +
    `<rect x="30" y="26" width="170" height="190" rx="6" ${ln(12, P.cream)}/><rect x="24" y="20" width="182" height="202" rx="9" ${ln(5)}/>` +
    `<rect x="16" y="214" width="198" height="18" rx="5" ${f(P.cream)}/>` +
    `<path d="M10 10 Q40 110 18 214 L50 214 Q70 110 56 10 Z" ${f(P.red)}/><path d="M220 10 Q190 110 212 214 L180 214 Q160 110 174 10 Z" ${f(P.red)}/>` +
    `<rect x="4" y="4" width="222" height="14" rx="7" ${f(P.brown2)}/>` },
  moon: { name: 'Moon', w: 170, h: 170, body:
    `<path d="M112 14 A72 72 0 1 0 156 122 A58 58 0 1 1 112 14 Z" ${f(P.mustard)}/>` + happy(70, 96, 12) + blush(70, 110, 22) },
  hand: { name: 'Hand', w: 120, h: 160, nospark: true, body:
    `<rect x="36" y="8" width="24" height="84" rx="12" ${f('#ffffff')}/>` +
    `<path d="M26 82 Q22 62 40 60 L96 64 Q108 66 106 86 L102 126 Q98 140 82 140 L46 140 Q30 138 28 122 Z" ${f('#ffffff')}/>` +
    `<path d="M60 70 Q72 60 80 70 M80 70 Q90 62 100 72" ${ln(4)}/>` +
    `<path d="M28 96 Q8 92 10 108 Q14 122 32 122" ${f('#ffffff')}/>` +
    `<rect x="36" y="134" width="56" height="20" rx="6" ${f(P.blue)}/>` },
});

// Stickers that look great standing up in the pop-up scene
export const POP_FRIENDLY = ['house', 'tree', 'snowman', 'globe', 'santa', 'reindeer', 'penguin', 'polarbear', 'gingerbread', 'sleigh', 'gifts', 'cat', 'lamp', 'candy', 'pinetrees', 'candles', 'lantern', 'poinsettia', 'fence', 'mailbox'];
// Living pop-ups: moving parts and little scenes (coordinates in each sticker's own units)
export const ANIMS = {
  snowman: { parts: [{ svg: SNOW_ARM_L, pivot: [70, 150], amp: 0.45, speed: 5, phase: 0 }, { svg: SNOW_ARM_R, pivot: [160, 150], amp: -0.45, speed: 5, phase: 0 }] },
  santa: { parts: [{ svg: SANTA_ARM, pivot: [150, 152], amp: 0.32, speed: 6.5, phase: 0, bias: 0.05 }] },
  globe: { snowglobe: { c: [115, 106], r: 80 } },
  tree: { lights: [[66, 196], [154, 194], [110, 176], [84, 150], [136, 152], [100, 110], [124, 106]], star: [110, 32] },
  candles: { flames: [[52, 92], [115, 46], [172, 78]] },
  lantern: { flames: [[85, 132]] },
  cat: { sleep: [140, 36] },
  reindeer: { run: 0 }, penguin: { run: 1.6 }, polarbear: { run: 3.2 }, sleigh: { run: 4.7 },
  house: { flames: [[115, 142], [73, 178], [157, 178]] },
  lamp: { flames: [[75, 70]] },
  fence: { lights: [[24, 109], [46, 118], [68, 109], [96, 109], [118, 118], [140, 109], [168, 109], [190, 118], [212, 109], [238, 109]] },
  gingerbread: { idle: 'dance' }, gifts: { idle: 'hop' }, mailbox: { idle: 'shake' },
  candy: { idle: 'sway' }, pinetrees: { idle: 'sway' }, poinsettia: { idle: 'sway' },
};
// Little idle motion for stickers printed on the cover (by sticker; default = gentle float)
export const COVER_IDLE = { star: 'twinkle', snowflake: 'spin', bell: 'ring', ornament: 'swing', bulb: 'twinkle', wreath: 'pulse', santa: 'wave', snowman: 'bounce', reindeer: 'bounce', penguin: 'bounce' };

// How each sticker reacts when tapped in the finished card
export const REACTIONS = {
  santa: 'wave', tree: 'glow', candles: 'glow', lantern: 'glow', fence: 'glow', pinetrees: 'snow', poinsettia: 'hearts', mailbox: 'confetti', house: 'glow', snowman: 'glow', globe: 'glow', lamp: 'wiggle', candy: 'wiggle', bell: 'ring', snowflake: 'snow', mittens: 'hearts',
  star: 'stars', ornament: 'stars', wreath: 'stars', bulb: 'stars', gifts: 'confetti', sleigh: 'confetti', cocoa: 'hearts',
};
// Charms hanging under the card (pull to trigger)
export const CHARMS = [
  { id: 'music', st: 'bell', label: 'Music' },
  { id: 'lights', st: 'bulb', label: 'Lights' },
  { id: 'snow', st: 'snowflake', label: 'Snow' },
  { id: 'sparkle', st: 'star', label: 'Sparkle' },
];

// Gold-foil touch on every sticker: gold parts become metallic foil, plus a couple of foil sparkles
const FOIL_DEF = `<linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a8752a"/><stop offset=".2" stop-color="#f6dd8a"/><stop offset=".36" stop-color="#c8963a"/><stop offset=".52" stop-color="#fff1bf"/><stop offset=".66" stop-color="#d4a548"/><stop offset=".84" stop-color="#9a6a22"/><stop offset="1" stop-color="#eccb6c"/></linearGradient>`;
const NO_FOIL_FILL = ['lantern', 'candles', 'bulb'];
const SPARKS = { // [x, y, size] in each sticker's own units; default = top-right + left
  santa: [[206, 40, 13], [24, 150, 9]], snowman: [[200, 40, 13], [26, 170, 9]], wreath: [[206, 26, 13], [22, 210, 9]],
  globe: [[206, 22, 13], [20, 60, 9]], bell: [[214, 120, 12], [22, 70, 9]], mittens: [[222, 22, 13], [20, 196, 9]],
  penguin: [[208, 150, 12], [22, 92, 9]], house: [[210, 24, 13], [22, 70, 9]], sleigh: [[228, 40, 13], [22, 70, 9]],
  tree: [[190, 34, 13], [30, 120, 9]], reindeer: [[212, 150, 12], [20, 128, 9]], gingerbread: [[196, 40, 12], [20, 190, 9]],
  gifts: [[222, 30, 13], [24, 70, 9]], candy: [[150, 40, 13], [26, 150, 9]], cocoa: [[214, 60, 12], [22, 40, 9]],
  ornament: [[166, 60, 13], [22, 210, 9]], star: [[206, 26, 13], [18, 50, 9]], snowflake: [[206, 20, 13], [20, 200, 9]],
  cat: [[190, 120, 12], [24, 80, 9]], polarbear: [[214, 150, 12], [20, 130, 9]], lamp: [[134, 110, 12], [18, 70, 9]],
  pinetrees: [[236, 40, 13], [18, 90, 9]], candles: [[212, 60, 12], [18, 80, 9]], lantern: [[156, 110, 12], [16, 140, 9]],
  poinsettia: [[214, 30, 13], [18, 160, 9]], fence: [[246, 40, 12], [14, 30, 9]], mailbox: [[190, 150, 12], [18, 110, 9]],
  bulb: [[136, 40, 12], [14, 150, 9]],
};
const spark = (x, y, s) => `<path d="M${x} ${y - s} Q${x + s * 0.2} ${y - s * 0.2} ${x + s} ${y} Q${x + s * 0.2} ${y + s * 0.2} ${x} ${y + s} Q${x - s * 0.2} ${y + s * 0.2} ${x - s} ${y} Q${x - s * 0.2} ${y - s * 0.2} ${x} ${y - s} Z" fill="url(#foil)" stroke="#7a5418" stroke-width="1.6" stroke-linejoin="round"/>`;

export function stickerSVG(id, layer) {
  const s = STICKERS[id];
  let body = layer == null ? s.body : layer === 'base' ? baseBody(id) : layer;
  if (!NO_FOIL_FILL.includes(id)) body = body.split(`fill="${P.mustard}"`).join('fill="url(#foil)"');
  const sp = s.nospark || (typeof layer === 'string' && layer !== 'base') ? '' : (SPARKS[id] || [[s.w - 16, 22, 12], [18, s.h * 0.45, 8]]).map(([x, y, z]) => spark(x, y, z)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.w} ${s.h}" width="${s.w * 4}" height="${s.h * 4}"><defs>${FOIL_DEF}</defs>${body}${sp}</svg>`;
}
// the sticker without its moving parts
function baseBody(id) { let b = STICKERS[id].body; for (const p of (ANIMS[id]?.parts || [])) b = b.split(p.svg).join(''); return b; }
// white where the art is gold foil, black everywhere else (drives the metal shader)
export function foilMaskSVG(svg) {
  return svg.replace(/(fill|stroke|stop-color)="#[0-9a-fA-F]{3,8}"/g, '$1="#000"').split('url(#foil)').join('#fff');
}
