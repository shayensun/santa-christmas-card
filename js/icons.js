// UI icons in the soft sticker style (envelope, shapes, cover, message, pop-up, send, video, wreath, snowman)
const O = '#5b3a2c';
const f = (fill, w = 5) => `fill="${fill}" stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const ln = (w = 5, c = O) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const C = { red: '#d9605a', red2: '#c44f4a', cream: '#fbf1de', pink: '#f2a9a5', blue: '#b5d2e0', yellow: '#f5cf6b', green: '#9bb57c', gold: '#e8b84a', brown: '#8a5a3c' };
const heart = (cx, cy, s) => `<path d="M${cx} ${cy + 15 * s} C${cx - 26 * s} ${cy - 2 * s} ${cx - 20 * s} ${cy - 22 * s} ${cx} ${cy - 10 * s} C${cx + 20 * s} ${cy - 22 * s} ${cx + 26 * s} ${cy - 2 * s} ${cx} ${cy + 15 * s} Z" ${f(C.red, 4)}/><path d="M${cx - 10 * s} ${cy - 6 * s} q3 -4 8 -3" ${ln(3, '#fff')} opacity=".7"/>`;
function flake(cx, cy, r, color, w) {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, mx = cx + Math.cos(a) * r * 0.55, my = cy + Math.sin(a) * r * 0.55;
    d += `M${cx} ${cy} L${x.toFixed(1)} ${y.toFixed(1)} `;
    for (const b of [a + 0.8, a - 0.8]) d += `M${mx.toFixed(1)} ${my.toFixed(1)} L${(mx + Math.cos(b) * r * 0.3).toFixed(1)} ${(my + Math.sin(b) * r * 0.3).toFixed(1)} `;
  }
  return `<path d="${d}" ${ln(w, color)}/>`;
}

const ICONS = {
  envelope: `<rect x="10" y="22" width="100" height="76" rx="12" ${f(C.cream)}/><path d="M12 30 L60 64 L108 30" ${ln()}/><path d="M14 94 L48 62 M106 94 L72 62" ${ln(3.5, C.pink)}/>` + heart(60, 62, 0.75),
  shape: `<circle cx="70" cy="40" r="28" ${f(C.pink)}/><rect x="10" y="46" width="56" height="56" rx="12" ${f(C.blue)}/><path d="M78 52 L112 104 L46 104 Z" ${f(C.yellow)}/>`,
  cover: `<path d="M30 14 L102 10 Q108 10 108 16 L108 98 L30 102 Z" ${f(C.cream)}/><rect x="14" y="16" width="84" height="94" rx="6" ${f(C.red)}/><path d="M14 22 Q14 16 20 16" ${ln(3)}/>` +
    flake(56, 63, 24, C.cream, 6) + `<path d="M28 34 V28 H34 M84 28 H90 V34 M28 92 V98 H34 M84 98 H90 V92" ${ln(4.5, C.gold)}/>`,
  message: `<path d="M24 20 H96 Q114 20 114 40 V68 Q114 88 96 88 H48 L22 108 L30 86 Q8 82 8 64 V40 Q8 20 24 20 Z" ${f(C.blue)}/>` +
    [36, 60, 84].map(x => `<circle cx="${x}" cy="54" r="7" fill="${O}"/>`).join(''),
  pop: `<path d="M8 50 L56 46 L60 112 L12 104 Z" ${f(C.pink)}/><path d="M112 50 L64 46 L60 112 L108 104 Z" ${f(C.pink)}/><path d="M16 56 L54 53 L58 104 L20 98 Z M104 56 L66 53 L62 104 L100 98 Z" fill="${C.cream}"/>` +
    `<rect x="54" y="84" width="12" height="18" ${f(C.brown, 4)}/>` +
    `<path d="M60 34 L90 70 Q60 80 30 70 Z" ${f(C.green)}/><path d="M60 22 L84 50 Q60 58 36 50 Z" ${f(C.green)}/>` +
    `<circle cx="48" cy="66" r="4.5" ${f(C.red, 2.5)}/><circle cx="72" cy="64" r="4.5" ${f(C.yellow, 2.5)}/><circle cx="60" cy="46" r="4.5" ${f(C.red, 2.5)}/>` +
    `<path d="M60 4 L64 13 L74 14 L66 20 L68 30 L60 25 L52 30 L54 20 L46 14 L56 13 Z" ${f(C.yellow, 3.5)}/>`,
  send: `<path d="M8 50 L112 12 L78 98 L58 70 Z" ${f(C.cream)}/><path d="M8 50 L58 70 L112 12 Z" ${f(C.blue)}/><path d="M58 70 L62 94 L78 98" ${f('#9fbfd0', 4)}/>` +
    `<path d="M50 86 Q28 92 22 104 Q18 116 32 114 Q42 110 34 100 Q26 92 10 100" ${ln(3.5)} stroke-dasharray="5 6"/>`,
  video: `<rect x="8" y="20" width="104" height="80" rx="16" ${f(C.red)}/><path d="M48 40 L80 60 L48 80 Z" ${f(C.cream, 4.5)}/><path d="M20 38 Q22 30 32 28" ${ln(4, '#fff')} opacity=".7"/>`,
  holiday: (() => {
    let ring = '';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ring += `<circle cx="${(60 + Math.cos(a) * 36).toFixed(1)}" cy="${(56 + Math.sin(a) * 36).toFixed(1)}" r="15"/>`; }
    const berries = [0, 2, 4, 6, 8, 10].map(i => { const a = i / 12 * Math.PI * 2 - Math.PI / 2; return `<circle cx="${(60 + Math.cos(a) * 38).toFixed(1)}" cy="${(56 + Math.sin(a) * 38).toFixed(1)}" r="5.5" ${f(C.red, 3)}/>`; }).join('');
    return `<mask id="h"><rect width="120" height="120" fill="#fff"/><circle cx="60" cy="56" r="19" fill="#000"/></mask>` +
      `<g mask="url(#h)"><g fill="${O}" stroke="${O}" stroke-width="10">${ring}</g><g fill="${C.green}">${ring}</g></g><circle cx="60" cy="56" r="19" ${ln()}/>` + berries +
      `<path d="M60 96 Q38 80 34 94 Q34 106 60 96 Q82 80 86 94 Q86 106 60 96 Z" ${f(C.pink, 4)}/><path d="M56 98 L46 116 L54 114 Z M64 98 L74 116 L66 114 Z" ${f(C.pink, 3.5)}/><circle cx="60" cy="96" r="6" ${f(C.pink, 3.5)}/>`;
  })(),
  snowman: `<path d="M34 76 L12 64 M16 66 L10 60 M16 66 L12 72 M86 76 L108 64 M104 66 L110 60 M104 66 L108 72" ${ln(4, C.brown)}/>` +
    `<ellipse cx="60" cy="96" rx="30" ry="22" ${f(C.cream)}/><circle cx="60" cy="90" r="3.5" fill="${C.gold}"/><circle cx="60" cy="104" r="3.5" fill="${C.gold}"/>` +
    `<circle cx="60" cy="52" r="26" ${f(C.cream)}/>` +
    `<path d="M36 46 Q36 22 60 22 Q84 22 84 46 Z" ${f('#f3e6cf')}/><path d="M46 26 V46 M53 23 V46 M60 22 V46 M67 23 V46 M74 26 V46" ${ln(2, '#d9c6a3')}/>` +
    `<path d="M36 34 Q60 20 84 34 L84 46 Q60 36 36 46 Z" ${f(C.blue, 4)}/><circle cx="60" cy="14" r="8" ${f(C.cream, 4)}/>` +
    `<path d="M48 56 q4 -4 8 0 M64 56 q4 -4 8 0" ${ln(3)}/><ellipse cx="44" cy="62" rx="5" ry="3.5" fill="${C.pink}"/><ellipse cx="76" cy="62" rx="5" ry="3.5" fill="${C.pink}"/>` +
    `<path d="M58 60 L66 63 L58 66 Z" fill="#f0a34a" stroke="${O}" stroke-width="2"/><path d="M54 68 Q60 74 66 68 Z" fill="#c9534b" stroke="${O}" stroke-width="2"/>` +
    `<path d="M36 74 Q60 84 84 74 L84 82 Q60 92 36 82 Z" ${f(C.red, 4)}/><path d="M70 82 L74 102 L82 100 L78 80 Z" ${f(C.red, 3.5)}/>`,
};

export function iconURL(name) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240">${ICONS[name]}</svg>`);
}
export function icon(name, cls = '') { return `<img class="ico ${cls}" src="${iconURL(name)}" alt="" draggable="false">`; }
