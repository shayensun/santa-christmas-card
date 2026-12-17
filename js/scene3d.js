// 3D scene: wax-sealed envelope, pop-up card in different shapes, 3D light strands,
// pull-cord charms (music / lights / snow / sparkle), and the whole opening animation.
import * as THREE from '../vendor/three.module.js';
import { PAGE_W, PAGE_H, PALETTES, SEAL_COLORS, ENV_COLORS } from './data.js';
import { CHARMS, REACTIONS, ANIMS, STICKERS } from './stickers.js';
import { renderCover, renderScene, renderBack, wrapCanvas, ribbonCanvas, bowCanvas, boxTagCanvas, renderNightBg, garlandCanvas } from './santa-render.js';
import {
  makeCanvas, renderEnvFront, renderEnvLining, renderEnvFlap, renderSeal,
  renderSceneBg, getSticker, ENV_TEX_W, ENV_TEX_H, FLAP_RATIO, STAMP, renderStampTex, starPath2D, shapeOutline, fontCSS,
} from './render2d.js';

export const CW = 1.6, CD = 1.2, T = 0.012;           // card width, depth (height), thickness
const E_W = 1.84, E_H = 1.39, FH = E_H * FLAP_RATIO;
const ENV_Y = 0.74;
// Plane for a die-cut sticker whose art is w wide; origin at the bottom of the art. toLocal maps sticker units → plane coords.
export function stickerGeo(sc, w) {
  const gw = w * sc.cut.width / sc.cw, gh = w * sc.ratio * sc.cut.height / sc.ch;
  const k = (sc.cut.height - sc.ch) / 2 / sc.cut.height;
  const geo = new THREE.PlaneGeometry(gw, gh); geo.translate(0, gh / 2 - gh * k, 0);
  const u = sc.cw / sc.sw;
  const toLocal = (sx, sy) => new THREE.Vector3(((sc.b + sx * u) / sc.cut.width - 0.5) * gw, (1 - (sc.b + sy * u) / sc.cut.height) * gh - gh * k, 0);
  return { geo, toLocal, gw, gh };
}
export const OPEN = 1.72;                        // open angle (~98°)
export const SEQ_END = 6.9;                      // length of the opening sequence (s)
export const HOLD_AT = 4.3;                      // card has landed, closed: wait for a 2nd tap

const clamp01 = v => Math.max(0, Math.min(1, v));
const seg = (s, a, b) => clamp01((s - a) / (b - a));
const eio = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const ein = t => t * t * t;
const eout = t => 1 - Math.pow(1 - t, 3);
const back = (t, c = 1.4) => 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
const lerp = (a, b, t) => a + (b - a) * t;

export function canvasTex(canvas, renderer) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
export function simpleTex(draw, w = 128, h = 128) {
  const c = makeCanvas(w, h); draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const glowTexture = () => simpleTex((x) => {
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
});
// hand-drawn snow dot and a doodled star
const flakeTexture = () => simpleTex((x) => {
  x.fillStyle = 'rgba(251,245,234,0.95)'; x.beginPath();
  for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2, k = 22 + 4 * Math.sin(i * 2.7); i ? x.lineTo(32 + Math.cos(a) * k, 32 + Math.sin(a) * k) : x.moveTo(32 + Math.cos(a) * k, 32 + Math.sin(a) * k); }
  x.fill();
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(200,190,170,${Math.random() * 0.3})`; x.fillRect(10 + Math.random() * 44, 10 + Math.random() * 44, 2, 2); }
}, 64, 64);
export const sparkTexture = () => simpleTex((x) => {
  x.fillStyle = '#f6e3a8'; starPath2D(x, 64, 66, 54, 24, 5, -Math.PI / 2); x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 4; x.setLineDash([7, 6]); starPath2D(x, 64, 66, 42, 19, 5, -Math.PI / 2); x.stroke();
  for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(120,80,20,${Math.random() * 0.25})`; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 3); }
});

// Studio-like environment so gold foil catches different light from every angle
function envCanvas() {
  const c = makeCanvas(1024, 512), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#b08a62'); g.addColorStop(0.42, '#f3dcb2'); g.addColorStop(0.5, '#fff4dc'); g.addColorStop(0.58, '#a37a52'); g.addColorStop(1, '#4a3020');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  const spot = (cx, cy, r, col, a) => { const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(0.35, `rgba(${col},${a * 0.6})`); rg.addColorStop(1, `rgba(${col},0)`); x.fillStyle = rg; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  [[120, 150, 90, '255,244,214', 1], [330, 110, 60, '255,255,255', 1], [520, 190, 110, '255,226,170', 0.9], [700, 120, 70, '255,250,235', 1], [880, 170, 100, '255,214,150', 0.9], [260, 260, 50, '255,200,150', 0.7], [610, 300, 40, '255,240,210', 0.6], [960, 90, 45, '255,255,255', 0.9]]
    .forEach(a => spot(...a));
  x.fillStyle = 'rgba(255,248,230,0.9)'; x.fillRect(0, 236, 1024, 10);
  return c;
}
// Paper that keeps its exact printed colour (emissive) + gold foil that is real metal (reflects the environment)
export class FoilSurface {
  constructor(w, h) {
    this.base = makeCanvas(w, h); this.emis = makeCanvas(w, h); this.mr = makeCanvas(w, h); this.tmp = makeCanvas(w, h);
    this.tBase = new THREE.CanvasTexture(this.base); this.tBase.colorSpace = THREE.SRGBColorSpace;
    this.tEmis = new THREE.CanvasTexture(this.emis); this.tEmis.colorSpace = THREE.SRGBColorSpace;
    this.tMr = new THREE.CanvasTexture(this.mr);
    for (const tx of [this.tBase, this.tEmis, this.tMr]) tx.anisotropy = 8;
  }
  update(color, mask) {
    const { width: w, height: h } = this.base;
    const tc = this.tmp.getContext('2d'); tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, w, h);
    tc.drawImage(color, 0, 0, w, h); tc.globalCompositeOperation = 'destination-in'; if (mask) tc.drawImage(mask, 0, 0, w, h); else tc.clearRect(0, 0, w, h);
    const bc = this.base.getContext('2d'); bc.globalCompositeOperation = 'source-over'; bc.clearRect(0, 0, w, h);
    bc.drawImage(color, 0, 0, w, h); bc.globalCompositeOperation = 'source-atop'; bc.fillStyle = '#000'; bc.fillRect(0, 0, w, h);
    bc.globalCompositeOperation = 'source-over'; bc.drawImage(this.tmp, 0, 0);
    const ec = this.emis.getContext('2d'); ec.globalCompositeOperation = 'source-over'; ec.clearRect(0, 0, w, h);
    ec.drawImage(color, 0, 0, w, h); if (mask) { ec.globalCompositeOperation = 'destination-out'; ec.drawImage(mask, 0, 0, w, h); }
    const mc = this.mr.getContext('2d'); mc.globalCompositeOperation = 'source-over'; mc.fillStyle = 'rgb(0,255,0)'; mc.fillRect(0, 0, w, h);
    if (mask) { tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, w, h); tc.drawImage(mask, 0, 0, w, h); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = 'rgb(0,58,255)'; tc.fillRect(0, 0, w, h); mc.drawImage(this.tmp, 0, 0); }
    this.tBase.needsUpdate = this.tEmis.needsUpdate = this.tMr.needsUpdate = true;
    return this;
  }
  material(extra = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({
      map: this.tBase, emissiveMap: this.tEmis, emissive: 0xffffff, emissiveIntensity: 1,
      metalnessMap: this.tMr, roughnessMap: this.tMr, metalness: 1, roughness: 1, alphaTest: 0.5, envMapIntensity: 1.5,
    }, extra));
  }
}
const zTexture = () => simpleTex((x) => { x.font = 'bold 96px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#5b3a2c'; x.strokeText('Z', 64, 68); x.fillStyle = '#b5d2e0'; x.fillText('Z', 64, 68); });

// Little burst particles for sticker taps
export const PARTICLE_TEX = {
  soot: () => simpleTex((x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 60); g.addColorStop(0, 'rgba(70,60,66,0.95)'); g.addColorStop(0.6, 'rgba(90,80,86,0.6)'); g.addColorStop(1, 'rgba(90,80,86,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
  crumb: () => simpleTex((x) => { x.fillStyle = '#b97a44'; x.strokeStyle = '#5b3a2c'; x.lineWidth = 6; x.beginPath(); x.moveTo(30, 40); x.lineTo(96, 30); x.lineTo(104, 90); x.lineTo(40, 100); x.closePath(); x.fill(); x.stroke(); }),
  heart: () => simpleTex((x) => { x.fillStyle = '#e8736b'; x.strokeStyle = '#5b3a2c'; x.lineWidth = 7; x.beginPath(); x.moveTo(64, 108); x.bezierCurveTo(-6, 60, 24, 6, 64, 38); x.bezierCurveTo(104, 6, 134, 60, 64, 108); x.closePath(); x.fill(); x.stroke(); }),
  star: () => simpleTex((x) => { x.fillStyle = '#f2c35b'; x.strokeStyle = '#5b3a2c'; x.lineWidth = 7; starPath2D(x, 64, 66, 54, 24); x.fill(); x.stroke(); }),
  flake: () => simpleTex((x) => { x.strokeStyle = '#ffffff'; x.lineWidth = 10; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(64 - Math.cos(a) * 50, 64 - Math.sin(a) * 50); x.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); x.stroke(); } }),
  confetti: () => simpleTex((x) => { const c = ['#d9605a', '#f2c35b', '#8fab74', '#a9c7d6']; for (let i = 0; i < 4; i++) { x.fillStyle = c[i]; x.fillRect((i % 2) * 64 + 10, Math.floor(i / 2) * 64 + 18, 44, 28); } }),
  note: () => simpleTex((x) => { x.fillStyle = '#5b3a2c'; x.beginPath(); x.ellipse(44, 96, 22, 16, -0.4, 0, 7); x.fill(); x.fillRect(60, 20, 9, 78); x.beginPath(); x.moveTo(60, 20); x.quadraticCurveTo(100, 30, 104, 64); x.quadraticCurveTo(90, 44, 69, 44); x.fill(); }),
};

// Irregular wax seal, split down the middle into two halves
function sealShapes(r) {
  const N = 48, pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rad = r * (1 + 0.055 * Math.sin(a * 5 + 0.7) + 0.035 * Math.sin(a * 9 + 2.1) + 0.02 * Math.sin(a * 13));
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  const M = 7, crack = [];
  for (let i = 0; i <= M; i++) crack.push([i === 0 || i === M ? 0 : (i % 2 ? 1 : -1) * r * 0.12, lerp(r * 1.1, -r * 1.1, i / M)]);
  const rArc = pts.filter(p => p[0] >= 0).sort((p, q) => -Math.atan2(p[1], p[0]) + Math.atan2(q[1], q[0]));
  const ang = p => { let a = Math.atan2(p[1], p[0]); if (a < 0) a += Math.PI * 2; return a; };
  const lArc = pts.filter(p => p[0] < 0).sort((p, q) => ang(p) - ang(q));
  const mk = arc => {
    const s = new THREE.Shape(); s.moveTo(crack[0][0], crack[0][1]);
    for (const p of arc) s.lineTo(p[0], p[1]);
    for (let i = M; i >= 0; i--) s.lineTo(crack[i][0], crack[i][1]);
    return s;
  };
  return [mk(lArc), mk(rArc)];
}

// Charm texture: sticker art + a little kraft tag with the label
function charmCanvas(stId, label) {
  const c = makeCanvas(256, 360), x = c.getContext('2d'), sc = getSticker(stId);
  if (sc) {
    const k = Math.min(236 / sc.cut.width, 236 / sc.cut.height);
    const w = sc.cut.width * k, h = sc.cut.height * k;
    x.drawImage(sc.cut, (256 - w) / 2, 10 + (236 - h) / 2, w, h);
  }
  x.save(); x.translate(128, 300); x.rotate(-0.06);
  x.fillStyle = '#f3dcb4'; x.strokeStyle = '#4a2c22'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(-74, -26); x.lineTo(60, -26); x.lineTo(82, 0); x.lineTo(60, 26); x.lineTo(-74, 26); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#4a2c22'; x.beginPath(); x.arc(62, 0, 6, 0, 7); x.fill();
  x.font = `600 34px ${fontCSS('round')}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, -8, 2);
  x.restore();
  return c;
}

const alphaCache = new WeakMap();
export function alphaAt(canvas, uv) {
  let data = alphaCache.get(canvas);
  if (!data) { data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height); alphaCache.set(canvas, data); }
  const x = Math.min(data.width - 1, Math.max(0, Math.floor(uv.x * data.width))), y = Math.min(data.height - 1, Math.max(0, Math.floor((1 - uv.y) * data.height)));
  return data.data[(y * data.width + x) * 4 + 3] > 100;
}

export class CardScene {
  constructor(canvas, opts = {}) {
    this.mode = opts.mode || 'viewer';          // 'viewer' | 'preview'
    this.demoEnvelope = !!opts.demoEnvelope;    // step 1: only the envelope part loops
    this.waitBeforeOpen = opts.waitBeforeOpen !== false; // 2 taps: open envelope, then open card
    this.canvas = canvas;
    this.fixedSize = opts.fixedSize || null;
    this.maxDt = opts.maxDt || 0.05;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: !!opts.preserve });
    r.setPixelRatio(opts.pixelRatio ?? Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.localClippingEnabled = true;

    const sc = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
    sc.add(new THREE.HemisphereLight(0xffffff, 0xd9d0c8, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.55);
    key.position.set(-1.3, 3.2, 2.6); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2, near: 0.5, far: 10 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015; key.shadow.radius = 4;
    sc.add(key);
    const fill = new THREE.DirectionalLight(0xfff6ee, 0.3); fill.position.set(2, 1.2, 2); sc.add(fill);
    const front = new THREE.DirectionalLight(0xffffff, 0.6); front.position.set(0, 1.2, 4); sc.add(front);

    const ground = this.ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.32, color: 0x2a1408, depthWrite: false }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; ground.renderOrder = -1; sc.add(ground);

    this.textures = {};
    this.canvases = {
      cover: makeCanvas(PAGE_W, PAGE_H), back: makeCanvas(PAGE_W, PAGE_H), floor: makeCanvas(PAGE_W, PAGE_H),
      cardBack: makeCanvas(800, 600), envFront: makeCanvas(ENV_TEX_W, ENV_TEX_H), envLining: makeCanvas(900, 680),
      flapOut: makeCanvas(ENV_TEX_W, Math.round(ENV_TEX_H * FLAP_RATIO)), flapIn: makeCanvas(ENV_TEX_W, Math.round(ENV_TEX_H * FLAP_RATIO)),
      seal: makeCanvas(512, 512), sealBump: makeCanvas(512, 512), bg: makeCanvas(1024, 1024),
    };
    for (const k in this.canvases) this.textures[k] = canvasTex(this.canvases[k], r);
    this.textures.sealBump.colorSpace = THREE.NoColorSpace;
    sc.background = this.textures.bg;
    { const pm = new THREE.PMREMGenerator(r); const et = new THREE.CanvasTexture(envCanvas()); et.mapping = THREE.EquirectangularReflectionMapping; et.colorSpace = THREE.SRGBColorSpace;
      this.envTex = pm.fromEquirectangular(et).texture; et.dispose(); pm.dispose(); sc.environment = this.envTex; }
    this.surf = {}; this.masks = {};
    for (const k of ['cover', 'back', 'floor']) { this.surf[k] = new FoilSurface(PAGE_W, PAGE_H); this.masks[k] = makeCanvas(PAGE_W, PAGE_H); }
    this.surf.cardBack = new FoilSurface(800, 600);

    // effect state (pulled on/off by charms)
    this.fx = { music: false, lights: false, snow: false, sparkle: false };
    this.fxK = { lights: 0, snow: 0, sparkle: 0 };
    if (opts.fx) Object.assign(this.fx, opts.fx);

    this.buildCard();
    if (this.mode === 'viewer') this.buildGiftBox();
    this.buildLights();
    this.buildCharms();
    this.buildSnow();
    this.buildSparkles();
    this.buildParticles();

    this.seqStart = null;
    this.userYaw = 0; this.dragging = false;
    this.preview = { open: 1, upright: 0, openTarget: 1, uprightTarget: 0 };
    this.theta = this.mode === 'preview' ? OPEN : 0;
    this.time = 0; this.last = performance.now();
    this.raycaster = new THREE.Raycaster();
    this.resize();
    if (!this.fixedSize && typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement || canvas);
    }
    this.running = false; this.resume();
  }

  pause() { this.running = false; cancelAnimationFrame(this.raf); }
  resume() {
    if (this.running) return;
    this.running = true; this.last = performance.now();
    const loop = () => { if (!this.running) return; this.raf = requestAnimationFrame(loop); this.tick(); };
    loop();
  }

  // ---------- build ----------
  buildCard() {
    this.paperMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.95 });
    const card = this.card = new THREE.Group(); this.scene.add(card);
    const shadowMat = () => new THREE.ShadowMaterial({ opacity: 0.24, color: 0x3a2010, depthWrite: false });

    this.baseMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.paperMat);
    this.baseMesh.castShadow = true; this.baseMesh.receiveShadow = true; card.add(this.baseMesh);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), this.surf.floor.material());
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.0008; card.add(floor);
    floor.userData.page = 'floor'; this.floorPlane = floor;
    const floorSh = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), shadowMat());
    floorSh.rotation.x = -Math.PI / 2; floorSh.position.y = 0.0014; floorSh.receiveShadow = true; card.add(floorSh);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), this.surf.cardBack.material());
    under.rotation.x = Math.PI / 2; under.position.y = -T - 0.0008; card.add(under);

    const flap = this.flap = new THREE.Group();
    flap.position.set(0, 0.003, -CD / 2); card.add(flap);
    this.flapMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.paperMat);
    this.flapMesh.castShadow = true; this.flapMesh.receiveShadow = true; flap.add(this.flapMesh);
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), this.surf.back.material());
    inside.position.set(0, CD / 2, 0.0005); flap.add(inside);
    inside.userData.page = 'back'; this.insidePlane = inside;
    const insideSh = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), shadowMat());
    insideSh.position.set(0, CD / 2, 0.0011); insideSh.receiveShadow = true; flap.add(insideSh);
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), this.surf.cover.material());
    cover.position.set(0, CD / 2, -T - 0.0012); cover.rotation.x = Math.PI; flap.add(cover);
    this.coverDeco = new THREE.Group(); cover.add(this.coverDeco);

    this.pops = new THREE.Group(); card.add(this.pops);
    this.popTex = {};
    this.runBlend = 0; this.runClock = 0;
    this.setShape('rect');
  }

  setShape(shape) {
    if (this.shape === shape) return;
    this.shape = shape;
    const toShape = (pts, map) => { const s = new THREE.Shape(); pts.forEach((p, i) => { const [x, y] = map(p); i ? s.lineTo(x, y) : s.moveTo(x, y); }); return s; };
    const back = shapeOutline(shape, false), base = shapeOutline(shape, true);
    const fg = new THREE.ExtrudeGeometry(toShape(back, ([x, y]) => [(x / PAGE_W - 0.5) * CW, (1 - y / PAGE_H) * CD]), { depth: T, bevelEnabled: false, curveSegments: 4 });
    fg.translate(0, 0, -T - 0.0004);
    const bg = new THREE.ExtrudeGeometry(toShape(base, ([x, y]) => [(x / PAGE_W - 0.5) * CW, -(-CD / 2 + y / PAGE_H * CD)]), { depth: T, bevelEnabled: false, curveSegments: 4 });
    bg.rotateX(-Math.PI / 2); bg.translate(0, -T, 0);
    this.flapMesh.geometry.dispose(); this.flapMesh.geometry = fg;
    this.baseMesh.geometry.dispose(); this.baseMesh.geometry = bg;
    this.frontZ = (x) => {
      const u = (x / CW + 0.5) * PAGE_W; let best = 0;
      for (const [px, py] of base) if (Math.abs(px - u) < PAGE_W * 0.04) best = Math.max(best, py);
      return -CD / 2 + (best || PAGE_H) / PAGE_H * CD;
    };
    this.topY = shape === 'arch' ? CD * 0.62 : CD * 0.9;
    if (this.swag) this.layoutLights();
    if (this.charms) this.layoutCharms();
  }

  // Cover stickers as separate pieces so each one can move a little
  buildCoverDeco() {
    const grp = this.coverDeco;
    if (grp.children.length) return;
    this.coverTicks = [];
    const piece = (id, w, x, yBottom, z) => {
      const sc = getSticker(id); const { geo, toLocal } = stickerGeo(sc, w);
      const m = new THREE.Mesh(geo, this.popSurface(id + ':full', sc).material());
      const piv = new THREE.Group(); piv.position.set(x, yBottom, z); piv.add(m); grp.add(piv);
      return { m, piv, toLocal };
    };
    const yB = (0.5 - 0.9) * CD;
    const legs = [piece('sp_legL', 0.24, 0.015, yB + 0.19, 0.0015), piece('sp_legR', 0.24, 0.015, yB + 0.19, 0.0016)];
    piece('chimney', 0.3, 0, yB, 0.003);
    legs.forEach((L, i) => {
      const pv = L.toLocal(i ? 114 : 66, 236); const inner = L.m; inner.geometry.translate(-pv.x, -pv.y, 0); L.m.position.set(pv.x, pv.y, 0);
      this.coverTicks.push(t => { inner.rotation.z = (i ? -1 : 1) * (0.12 + 0.16 * Math.sin(t * 9 + i * Math.PI)); });
    });
  }
  popSurface(key, layer) {
    if (!this.popTex[key]) this.popTex[key] = new FoilSurface(layer.cut.width, layer.cut.height).update(layer.cut, layer.mask);
    return this.popTex[key];
  }
  // A standing pop-up made from one sticker (art width w, in world units). Folds with the card.
  makePop(id, { x = 0, z = 0, w = 0.3, delay = 0.2, parent = this.pops } = {}) {
    const sc = getSticker(id); const { geo, toLocal, gw, gh } = stickerGeo(sc, w);
    const g = new THREE.Group(); g.position.set(x, 0.001, z);
    const inner = new THREE.Group(); g.add(inner);
    const front = new THREE.Mesh(geo, this.popSurface(id + ':full', sc).material({ shadowSide: THREE.DoubleSide }));
    front.castShadow = true; front.userData.popGroup = g; front.userData.sticker = id;
    if (!this.backTex) this.backTex = {};
    if (!this.backTex[id]) this.backTex[id] = canvasTex(sc.back, this.renderer);
    const backM = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.backTex[id], alphaTest: 0.5 }));
    backM.rotation.y = Math.PI; backM.position.z = -0.003;
    inner.add(front, backM);
    g.userData = { delay, base: new THREE.Vector3(x, 0.001, z), inner, front, flip: 1, ticks: [], it: { st: id }, toLocal, gw, gh, id, artW: w };
    parent.add(g);
    return g;
  }
  // Extra layer stacked on a pop-up (same sticker size); optional pivot in sticker units
  addLayer(g, id, { pivot = null, z = 0.0012, w = null } = {}) {
    const sc = getSticker(id); const { geo, toLocal } = stickerGeo(sc, w || g.userData.artW);
    const m = new THREE.Mesh(geo, this.popSurface(id + ':full', sc).material({ shadowSide: THREE.DoubleSide }));
    m.castShadow = true; m.userData.popGroup = g; m.userData.sticker = id;
    const piv = new THREE.Group(); piv.position.z = z;
    if (pivot) { const p = toLocal(...pivot); geo.translate(-p.x, -p.y, 0); piv.position.x = p.x; piv.position.y = p.y; }
    piv.add(m); g.userData.inner.add(piv);
    piv.userData.mesh = m;
    return piv;
  }
  clearPops() {
    for (const ch of [...this.pops.children]) { this.pops.remove(ch); ch.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); }
  }

  // The gift box the card arrives in: wrapped box + lid, ribbons, a bow and a name tag.
  buildGiftBox() {
    const box = this.box = new THREE.Group(); this.scene.add(box);
    const BW = CW + 0.14, BD = CD + 0.14, BH = 0.34, LH = 0.13;
    this.boxDims = { BW, BD, BH, LH };
    this.wrapMats = []; this.ribMats = [];
    const wrapMat = (rx, ry) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.92, transparent: true }); m.userData.rep = [rx, ry]; this.wrapMats.push(m); return m; };
    const ribMat = (len) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true }); m.userData.rep = [1, len * 2]; this.ribMats.push(m); return m; };
    this.boxMats = [];
    const add = (geo, mat, parent, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); this.boxMats.push(mat); return m; };
    // body: four walls + floor, open at the top
    const body = this.boxBody = new THREE.Group(); box.add(body);
    const inner = new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.95, transparent: true });
    for (const [w, x, z, ry] of [[BW, 0, BD / 2, 0], [BW, 0, -BD / 2, Math.PI], [BD, BW / 2, 0, Math.PI / 2], [BD, -BW / 2, 0, -Math.PI / 2]]) {
      const outer = add(new THREE.PlaneGeometry(w, BH), wrapMat(w * 1.6, BH * 1.6), body); outer.position.set(x, BH / 2, z); outer.rotation.y = ry;
      const inn = add(new THREE.PlaneGeometry(w, BH), inner, body, false); inn.position.set(x * 0.999, BH / 2, z * 0.999); inn.rotation.y = ry + Math.PI;
    }
    const floor = add(new THREE.PlaneGeometry(BW, BD), inner, body, false); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.004;
    // ribbons down the walls (they fall away when the bow is pulled)
    const rw = 0.13, ribs = this.boxRibbons = new THREE.Group(); box.add(ribs);
    for (const [x, z, ry] of [[0, BD / 2 + 0.002, 0], [0, -BD / 2 - 0.002, Math.PI], [BW / 2 + 0.002, 0, Math.PI / 2], [-BW / 2 - 0.002, 0, -Math.PI / 2]]) {
      const m = add(new THREE.PlaneGeometry(rw, BH), ribMat(BH), ribs, false); m.position.set(x, BH / 2, z); m.rotation.y = ry;
    }
    // lid
    const lid = this.lid = new THREE.Group(); lid.position.y = BH; box.add(lid);
    const LW = BW + 0.05, LD = BD + 0.05;
    const top = add(new THREE.PlaneGeometry(LW, LD), wrapMat(LW * 1.6, LD * 1.6), lid); top.rotation.x = -Math.PI / 2; top.position.y = LH;
    for (const [w, x, z, ry] of [[LW, 0, LD / 2, 0], [LW, 0, -LD / 2, Math.PI], [LD, LW / 2, 0, Math.PI / 2], [LD, -LW / 2, 0, -Math.PI / 2]]) {
      const m = add(new THREE.PlaneGeometry(w, LH), wrapMat(w * 1.6, LH * 1.6), lid); m.position.set(x, LH / 2, z); m.rotation.y = ry;
      const r2 = add(new THREE.PlaneGeometry(rw, LH), ribMat(LH), ribs, false); r2.position.set(x * 1.002, BH + LH / 2, z * 1.002); r2.rotation.y = ry;
      if (Math.abs(x) > 0) r2.position.x += Math.sign(x) * 0.001;
    }
    for (const [len, ry] of [[LD, 0], [LW, Math.PI / 2]]) {
      const m = add(new THREE.PlaneGeometry(rw, len), ribMat(len), ribs, false); m.rotation.set(-Math.PI / 2, 0, ry); m.position.y = BH + LH + 0.003;
    }
    // bow + name tag (flat pieces facing the viewer)
    this.bowMat = new THREE.MeshStandardMaterial({ roughness: 0.75, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    const bow = this.bow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62 * 340 / 512), this.bowMat);
    bow.castShadow = true; bow.position.set(0, BH + LH + 0.17, 0.08); bow.rotation.x = -0.25; box.add(bow);
    this.boxTagMat = new THREE.MeshStandardMaterial({ roughness: 0.9, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    const tag = this.boxTag = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), this.boxTagMat);
    tag.castShadow = true; tag.position.set(0.42, BH + LH + 0.02, LD / 2 + 0.04); tag.rotation.set(-0.5, 0, 0.18); box.add(tag);
  }
  updateGiftBox(card) {
    const apply = (mats, canvas) => { for (const m of mats) {
      if (m.map) m.map.dispose();
      const tx = canvasTex(canvas, this.renderer); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(...m.userData.rep);
      m.map = tx; m.needsUpdate = true;
    } };
    apply(this.wrapMats, wrapCanvas(card)); apply(this.ribMats, ribbonCanvas(card));
    if (this.bowMat.map) this.bowMat.map.dispose(); this.bowMat.map = canvasTex(bowCanvas(card), this.renderer); this.bowMat.needsUpdate = true;
    if (this.boxTagMat.map) this.boxTagMat.map.dispose(); this.boxTagMat.map = canvasTex(boxTagCanvas(card), this.renderer); this.boxTagMat.needsUpdate = true;
  }

  // Light strands: a swag along the top of the backdrop + two strands running
  // from the top corners of the backdrop down to the front corners of the base.
  buildLights() {
    const cols = [0xffe39a, 0xff7a64, 0xffe39a, 0x9cc4ff];
    const glow = glowTexture();
    const wireMat = new THREE.LineBasicMaterial({ color: 0x24452e });
    this.bulbs = [];
    const mkBulb = (parent, i) => {
      const color = new THREE.Color(cols[((i % cols.length) + cols.length) % cols.length]);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), new THREE.MeshBasicMaterial({ color }));
      bulb.scale.y = 1.3;
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
      halo.scale.set(0.16, 0.16, 1);
      parent.add(bulb, halo);
      const b = { bulb, halo, color, phase: i * 1.7 }; this.bulbs.push(b); return b;
    };
    const swag = this.swag = new THREE.Group(); this.flap.add(swag);
    this.swagWire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new Array(91).fill(0).map(() => new THREE.Vector3())), wireMat);
    this.swagWire.visible = false; swag.add(this.swagWire);
    // a drawn pine garland along the same curve
    const gTex = canvasTex(garlandCanvas(), this.renderer); gTex.wrapS = THREE.RepeatWrapping; gTex.repeat.set(2.2, 1);
    this.garland = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 90, 1), new THREE.MeshStandardMaterial({ map: gTex, transparent: true, alphaTest: 0.35, roughness: 0.9, side: THREE.DoubleSide }));
    this.garland.castShadow = true; this.garland.frustumCulled = false; swag.add(this.garland);
    this.swagBulbs = new Array(12).fill(0).map((_, i) => mkBulb(swag, i));
    this.strandGroup = new THREE.Group(); this.card.add(this.strandGroup);
    this.strands = [-1, 1].map(side => {
      const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new Array(41).fill(0).map(() => new THREE.Vector3())), wireMat);
      wire.frustumCulled = false;
      this.strandGroup.add(wire);
      return { side, wire, bulbs: new Array(11).fill(0).map((_, i) => mkBulb(this.strandGroup, i + side + 3)) };
    });
    this.layoutLights();
  }
  layoutLights() {
    const y0 = this.topY ?? CD * 0.9, xA = CW / 2 - 0.08, sag = 0.08;
    const pts = [];
    for (let i = 0; i <= 90; i++) {
      const u = i / 90, f = (u * 3) % 1;
      pts.push(new THREE.Vector3(lerp(-xA, xA, u), y0 - sag * Math.sin(Math.PI * f), 0.012));
    }
    this.swagWire.geometry.setFromPoints(pts);
    { const pos = this.garland.geometry.attributes.position, gh = 0.13; for (let i = 0; i <= 90; i++) { const p = pts[i]; pos.setXYZ(i, p.x, p.y + gh / 2, p.z + 0.004); pos.setXYZ(i + 91, p.x, p.y - gh / 2, p.z + 0.004); } pos.needsUpdate = true; this.garland.geometry.computeBoundingSphere(); }
    const curve = new THREE.CatmullRomCurve3(pts);
    this.swagBulbs.forEach((b, i) => {
      const p = curve.getPoint((i + 0.5) / this.swagBulbs.length);
      b.bulb.position.set(p.x, p.y - 0.018, p.z + 0.006); b.halo.position.set(p.x, p.y - 0.018, p.z + 0.02);
    });
  }
  updateStrands() {
    this.flap.updateMatrix();
    const y0 = this.topY ?? CD * 0.9, xA = CW / 2 - 0.08;
    for (const s of this.strands) {
      const A = new THREE.Vector3(s.side * xA, y0, 0.012).applyMatrix4(this.flap.matrix);
      const xb = s.side * (CW / 2 - 0.1);
      const B = new THREE.Vector3(xb, 0.012, this.frontZ(xb) - 0.07);
      const P = (t) => new THREE.Vector3(lerp(A.x, B.x, t) + s.side * 0.07 * Math.sin(Math.PI * t), lerp(A.y, B.y, t) - 0.16 * Math.sin(Math.PI * t) + 0.02, lerp(A.z, B.z, t));
      const arr = s.wire.geometry.attributes.position;
      for (let i = 0; i <= 40; i++) { const p = P(i / 40); arr.setXYZ(i, p.x, p.y, p.z); }
      arr.needsUpdate = true;
      s.bulbs.forEach((b, i) => {
        const p = P((i + 0.6) / (s.bulbs.length + 0.2));
        b.bulb.position.set(p.x, p.y - 0.016, p.z); b.halo.position.set(p.x, p.y - 0.016, p.z + 0.01);
      });
    }
  }

  // Pull-cord charms hanging from the front edge of the base
  buildCharms() {
    const g = this.charmGroup = new THREE.Group(); this.card.add(g);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xf3e3c8 });
    this.charms = CHARMS.map((c, i) => {
      const grp = new THREE.Group(); g.add(grp);
      const cord = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -0.3, 0)]), lineMat);
      cord.frustumCulled = false;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd9b15a, roughness: 0.4 }));
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.1 }));
      sprite.center.set(0.5, 1); sprite.scale.set(0.2, 0.2 * 360 / 256, 1);
      sprite.userData.charm = i;
      grp.add(cord, knot, sprite);
      return { ...c, grp, cord, sprite, len: [0.2, 0.28, 0.24, 0.17][i], p: 0, v: 0, ang: 0, angV: 0, dragging: false, auto: 0 };
    });
    this.layoutCharms();
  }
  layoutCharms() {
    const us = [0.2, 0.4, 0.6, 0.8];
    this.charms.forEach((c, i) => {
      const x = (us[i] - 0.5) * CW;
      c.grp.position.set(x, -T, this.frontZ(x) - 0.03);
    });
  }
  refreshCharmTextures() {
    for (const c of this.charms) {
      if (c.sprite.material.map) continue;
      c.sprite.material.map = canvasTex(charmCanvas(c.st, c.label), this.renderer); c.sprite.material.needsUpdate = true;
    }
  }

  buildSnow() {
    const N = this.mode === 'preview' ? 260 : 520;
    const pos = new Float32Array(N * 3); this.snowVel = [];
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 6; pos[i * 3 + 1] = Math.random() * 4 - 0.8; pos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.4;
      this.snowVel.push({ v: 0.12 + Math.random() * 0.2, ph: Math.random() * 6.28, a: 0.05 + Math.random() * 0.12 });
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snow = new THREE.Points(geo, new THREE.PointsMaterial({ map: flakeTexture(), size: 0.04, transparent: true, depthWrite: false, opacity: 0 }));
    this.scene.add(this.snow);
  }

  buildSparkles() {
    const g = this.sparkles = new THREE.Group(); this.scene.add(g);
    const tex = sparkTexture();
    const r = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 30; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
      const side = i % 2 ? 1 : -1;
      s.position.set(side * r(0.5, 1.3), r(-0.3, 1.55), r(-0.7, 0.7));
      s.userData = { base: r(0.05, 0.12), ph: r(0, 6.28), sp: r(1.5, 3.5) };
      g.add(s);
    }
  }

  buildParticles() {
    const tex = {}; for (const k in PARTICLE_TEX) tex[k] = PARTICLE_TEX[k]();
    this.particleTex = tex;
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffe7a8, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    this.flash.renderOrder = 9; this.scene.add(this.flash); this.flashT = -9;
    this.particles = [];
    for (let i = 0; i < 70; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.heart, transparent: true, depthWrite: false, depthTest: false }));
      s.visible = false; s.renderOrder = 10; this.scene.add(s);
      this.particles.push({ s, life: 0, v: new THREE.Vector3() });
    }
  }
  burst(kind, at, n = 12) {
    const kinds = { hearts: ['heart'], stars: ['star'], snow: ['flake'], confetti: ['confetti', 'star'], notes: ['note', 'star'], soot: ['soot'], crumbs: ['crumb'] }[kind] || ['heart'];
    let made = 0;
    for (const p of this.particles) {
      if (p.life > 0) continue;
      p.s.material.map = this.particleTex[kinds[made % kinds.length]]; p.s.material.needsUpdate = true;
      p.s.position.copy(at); p.s.visible = true; p.life = 1;
      const a = Math.random() * Math.PI * 2, sp = 0.35 + Math.random() * 0.45;
      p.v.set(Math.cos(a) * sp * 0.6, 0.6 + Math.random() * 0.7, Math.sin(a) * sp * 0.3);
      if (kind === 'snow') p.v.set((Math.random() - 0.5) * 0.5, 0.3 + Math.random() * 0.5, (Math.random() - 0.5) * 0.3);
      if (kind === 'soot') { p.v.set((Math.random() - 0.5) * 0.7, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 0.4); }
      if (kind === 'crumbs') { p.v.set((Math.random() - 0.5) * 0.5, 0.1 + Math.random() * 0.4, 0.1 + Math.random() * 0.3); }
      p.size = kind === 'soot' ? 0.12 + Math.random() * 0.1 : kind === 'crumbs' ? 0.025 + Math.random() * 0.02 : 0.07 + Math.random() * 0.05; p.spin = (Math.random() - 0.5) * 6;
      if (++made >= n) break;
    }
  }
  // Make one pop-up react (tap, or automatically in the video)
  reactPop(g) {
    const st = g.userData.it.st, re = REACTIONS[st] || 'hop';
    g.userData.anim = { type: re === 'glow' ? 'glow' : ['wave', 'wiggle', 'ring'].includes(re) ? 'wiggle' : 'hop', t0: this.time };
    const top = new THREE.Vector3(); g.getWorldPosition(top); top.y += 0.22;
    if (re === 'glow') {
      this.flash.position.copy(top); this.flashT = this.time;
      this.burst('stars', top, 10); if (st === 'globe') this.burst('snow', top, 10);
    } else {
      this.burst(re === 'ring' ? 'notes' : re === 'snow' ? 'snow' : re === 'confetti' ? 'confetti' : re === 'stars' ? 'stars' : 'hearts', top, 12);
    }
    return { st, sound: re === 'glow' || re === 'snow' ? 'chime' : re === 'ring' ? 'jingle' : re === 'wiggle' || re === 'wave' ? 'wobble' : 'boing' };
  }
  autoReact(n) { const gs = this.pops.children.filter(g => g.userData.front); if (gs.length) { const r = this.reactPop(gs[n % gs.length]); this.onTap && this.onTap(r); } }

  // pointer → world ray
  rayFrom(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera); return this.raycaster;
  }
  tapAt(clientX, clientY) { return this.story ? this.story.tap(clientX, clientY) : null; }

  // ---------- data ----------
  async setCard(card) {
    this.card_ = card;
    const c = this.canvases, t = this.textures;
    this.setShape('round');
    renderCover(c.cover.getContext('2d'), card); renderCover(this.masks.cover.getContext('2d'), card, { mask: true });
    this.surf.cover.update(c.cover, null);
    this.renderAct(this.act || 'roof');
    renderBack(c.cardBack.getContext('2d'), card); this.surf.cardBack.update(c.cardBack, null);
    this.paperMat.color.set(PALETTES[card.pal].paper);
    if (this.box) this.updateGiftBox(card);
    this.buildCoverDeco();
    this.refreshCharmTextures();
    this.drawBg();
    this.onCardChange && this.onCardChange(card);
  }
  // Paint the inside of the card for one scene ('roof' | 'living')
  renderAct(act) {
    this.act = act; const c = this.canvases, card = this.card_; if (!card) return;
    for (const p of ['back', 'floor']) {
      renderScene(c[p].getContext('2d'), card, act, p);
      renderScene(this.masks[p].getContext('2d'), card, act, p, { mask: true });
      this.surf[p].update(c[p], this.masks[p]);
    }
  }
  updatePages(card) { return this.setCard(card); }
  drawBg() {
    if (!this.card_) return;
    const a = this.aspect || 1, c = this.canvases.bg;
    c.width = a >= 1 ? 1024 : Math.round(1024 * a); c.height = a >= 1 ? Math.round(1024 / a) : 1024;
    renderNightBg(c.getContext('2d'), this.card_);
    this.textures.bg.dispose(); this.textures.bg.needsUpdate = true;
  }

  resize() {
    let w, h;
    if (this.fixedSize) [w, h] = this.fixedSize;
    else { const el = this.canvas.parentElement || this.canvas; w = el.clientWidth || 300; h = el.clientHeight || 300; }
    if (w < 2 || h < 2 || (w === this.w && h === this.h)) return;
    this.w = w; this.h = h; this.aspect = w / h;
    this.renderer.setSize(w, h, false);
    if (!this.fixedSize) { this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px'; }
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.drawBg();
  }

  // ---------- controls ----------
  play(at = 0) { this.seqStart = this.time - at; this.openReleased = false; this.holding = false; this.autoFxDone = false; this.cardSfxDone = false; this.onEnvelope && this.onEnvelope(); }
  continueOpen() { this.openReleased = true; this.holding = false; }
  resetSeq() {
    this.seqStart = null; this.userYaw = 0; this.holding = false; this.openReleased = false; this.autoFxDone = false;
    Object.assign(this.fx, { music: false, lights: false, snow: false, sparkle: false });
  }
  get seqTime() { return this.seqStart == null ? -1 : this.time - this.seqStart; }
  get isOpened() { return this.mode === 'preview' ? this.preview.open > 0.9 : this.seqTime >= SEQ_END - 0.6; }
  setPreviewView(view) { this.preview.openTarget = view === 'cover' ? 0 : 1; this.preview.uprightTarget = view === 'cover' ? 1 : 0; }
  dragBy(dx, dy = 0) {
    this.userYaw = Math.max(-0.75, Math.min(0.75, this.userYaw + dx * 0.006));
    this.userPitch = Math.max(-0.45, Math.min(0.5, (this.userPitch || 0) + dy * 0.005));
  }

  pickCharm(clientX, clientY) {
    if (!this.charmShow) return -1;
    if (!this.isOpened || !this.charmGroup.visible) return -1;
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.charms.map(c => c.sprite), false);
    return hits.length ? hits[0].object.userData.charm : -1;
  }
  pullStart(i) { const c = this.charms[i]; c.dragging = true; c.v = 0; }
  pullMove(i, dyPx) {
    const c = this.charms[i]; const worldPerPx = (2 * this.camera.position.length() * Math.tan(this.camera.fov * Math.PI / 360)) / (this.h || 500);
    c.p = Math.max(0, Math.min(0.2, dyPx * worldPerPx * 0.8));
  }
  pullEnd(i, force) { const c = this.charms[i]; c.dragging = false; if (force || c.p > 0.035) this.triggerCharm(i); c.angV += (Math.random() - 0.5) * 3; }
  autoPull(i) { this.charms[i].auto = 0.28; }
  toggleFx(id) { this.fx[id] = !this.fx[id]; this.onCharm && this.onCharm(id, this.fx[id]); return this.fx[id]; }
  triggerCharm(i) {
    const id = this.charms[i].id;
    this.fx[id] = !this.fx[id];
    this.onCharm && this.onCharm(id, this.fx[id]);
  }

  // ---------- animation ----------
  frameCamera(target, dir, halfW, halfH) {
    const cam = this.camera, f = Math.tan(cam.fov * Math.PI / 360);
    const dist = Math.max(halfH / f, halfW / (f * cam.aspect));
    cam.position.copy(dir).normalize().multiplyScalar(dist).add(target);
    cam.lookAt(target);
  }

  tick() {
    const now = performance.now();
    const dt = Math.min(this.maxDt, (now - this.last) / 1000); this.last = now; this.time += dt;
    const t = this.time;
    if (this.mode === 'viewer') this.animateViewer(t);
    else this.animatePreview(t, dt);
    this.animateCharms(t, dt);
    const fullyOpen = this.theta >= OPEN * 0.985;
    if (fullyOpen && this.openSince == null) this.openSince = t;
    if (!fullyOpen) this.openSince = null;
    const want = fullyOpen && t - this.openSince > 0.9 ? 1 : 0;
    this.runBlend += (want - this.runBlend) * Math.min(1, dt * (want ? 1.2 : 4));
    this.runClock += dt * this.runBlend;
    for (const g of this.pops.children) if (g.userData.ticks && g.visible) for (const f of g.userData.ticks) f(t, dt);
    if (this.story) this.story.tick(t, dt);
    if (this.coverTicks) for (const f of this.coverTicks) f(t);
    if (this.scene.environmentRotation) this.scene.environmentRotation.y = t * 0.25;
    this.animateFx(t, dt);
    this.renderer.render(this.scene, this.camera);
  }

  applyTheta(theta) {
    this.theta = theta;
    this.flap.rotation.x = Math.PI / 2 - theta;
    const prog = theta / OPEN;
    for (const g of this.pops.children) {
      const d = g.userData; if (d.delay == null) continue;
      const pp = clamp01((prog - d.delay) / 0.5);
      const e = pp <= 0 ? 0 : eio(pp) + 0.14 * Math.sin(Math.PI * pp) * pp;
      g.visible = pp > 0.001;
      g.rotation.x = -(Math.PI / 2) * (1 - e);
      g.scale.y = Math.max(0.001, 0.25 + 0.75 * Math.min(1.05, e));
      if (d.tab) d.tab.visible = pp > 0.001 && !(d.run != null && this.runBlend > 0.05);
      g.position.copy(d.base); g.rotation.z = 0; g.rotation.y = 0;
      if (d.run != null && this.runBlend > 0.001) {
        // run laps around the card
        const k = this.runBlend, a = d.run + this.runClock * 0.42;
        const rx = CW / 2 + 0.3, rz = CD / 2 + 0.26;
        const tx = Math.cos(a) * rx, tz = 0.04 + Math.sin(a) * rz;
        g.position.set(lerp(d.base.x, tx, k), d.base.y + (-0.022 + 0.03 * Math.abs(Math.sin(this.time * 9 + d.run))) * k, lerp(d.base.z, tz, k));
        g.rotation.y = -this.card.rotation.y * k;
        let sx = -Math.sin(a) * 2.5; sx = Math.max(-1, Math.min(1, sx)); if (Math.abs(sx) < 0.15) sx = 0.15 * Math.sign(sx || 1);
        d.inner.scale.x = lerp(d.flip, sx, k);
      } else if (d.inner) d.inner.scale.x = d.flip;
      if (d.anim) {
        const a = this.time - d.anim.t0;
        if (a > 1.2) d.anim = null;
        else if (d.anim.type === 'hop') {
          const hop = a < 0.45 ? Math.sin(Math.PI * a / 0.45) : 0.25 * Math.sin(Math.PI * (a - 0.45) / 0.3) * (a < 0.75 ? 1 : 0);
          g.position.y += 0.1 * Math.max(0, hop);
          g.scale.y *= 1 + 0.12 * Math.sin(a * 16) * Math.exp(-a * 4);
        } else if (d.anim.type === 'glow') {
          g.position.y += 0.05 * Math.max(0, Math.sin(Math.PI * Math.min(1, a / 0.4)));
          d.front.material.emissiveIntensity = 1 + 0.9 * Math.exp(-a * 2.4) * (1 + 0.25 * Math.sin(a * 20));
          if (a > 1.15) d.front.material.emissiveIntensity = 1;
        } else {
          g.rotation.z = 0.28 * Math.sin(a * 17) * Math.exp(-a * 3.2);
        }
      }
    }
    this.swag.visible = theta > 1.0;
    this.strandGroup.visible = false;
    if (this.strandGroup.visible) this.updateStrands();
  }

  animatePreview(t, dt) {
    const p = this.preview, k = 1 - Math.exp(-dt * 4);
    p.open += (p.openTarget - p.open) * k; p.upright += (p.uprightTarget - p.upright) * k;
    this.applyTheta(OPEN * eio(clamp01(p.open)));
    const up = eio(clamp01(p.upright));
    const card = this.card;
    card.rotation.x = up * Math.PI / 2 * 0.92;
    card.position.set(0, up * 0.62, 0);
    if (!this.dragging) { this.userYaw *= 1 - dt * 0.8; this.userPitch = (this.userPitch || 0) * (1 - dt * 0.8); }
    card.rotation.y = this.userYaw + Math.sin(t * 0.6) * 0.1;
    card.rotation.x += (this.userPitch || 0);
    this.charmShow = 0;
    const target = new THREE.Vector3(0, lerp(0.44, 0.62, up), lerp(-0.05, 0, up));
    const dir = new THREE.Vector3(0, lerp(0.42, 0.12, up), 1);
    this.frameCamera(target, dir, lerp(1.04, 1.12, up), lerp(1.06, 0.78, up));
    this.ground.material.opacity = 0.32 * (1 - up);
  }

  animateViewer(t) {
    let s = this.seqTime;
    if (this.demoEnvelope && s > 2.9) { this.seqStart = null; s = -1; }
    // wait on the closed card until the 2nd tap
    if (this.waitBeforeOpen && !this.openReleased && s > HOLD_AT) {
      this.seqStart = this.time - HOLD_AT; s = HOLD_AT;
      if (!this.holding) { this.holding = true; this.onHold && this.onHold(); }
    }
    if (s > HOLD_AT + 0.02 && !this.cardSfxDone) { this.cardSfxDone = true; this.onCardOpen && this.onCardOpen(); }
    // everything switches on as the card opens
    if (s >= 6.2 && !this.autoFxDone) {
      this.autoFxDone = true;
      Object.assign(this.fx, { music: true, lights: true, snow: true, sparkle: true });
      this.onAutoFx && this.onAutoFx();
    }
    const { BH, LH } = this.boxDims;
    const pUntie = seg(s, 0, 0.7), pRib = seg(s, 0.12, 0.85);
    const pLid = seg(s, 0.55, 1.6), pRise = eio(seg(s, 1.15, 2.4));
    const pBoxOut = ein(seg(s, 2.2, 3.2)), pFly = eio(seg(s, 2.4, 4.3));
    const pOpen = seg(s, 4.3, 6.3);
    // waiting: the box wiggles now and then, as if something inside wants out
    const box = this.box, idle = s < 0 ? 1 : 0;
    const wig = idle * Math.max(0, Math.sin(t * 2.2)) ** 8;
    box.visible = pBoxOut < 1;
    box.position.set(0, -1.2 * pBoxOut + 0.03 * wig, -0.6 * pBoxOut);
    box.rotation.set(-0.2 * pBoxOut, 0, 0.035 * Math.sin(t * 22) * wig);
    for (const m of this.boxMats) m.opacity = 1 - clamp01(pBoxOut / 0.55);
    // the bow unties and floats away, ribbons slip off
    const bow = this.bow;
    bow.visible = pUntie < 1;
    bow.scale.set(1 - 0.7 * pUntie + 0.04 * Math.sin(t * 3) * idle, 1 - 0.5 * pUntie, 1);
    bow.position.y = BH + LH + 0.17 + 0.5 * eout(pUntie); bow.rotation.z = 2.4 * pUntie; this.bowMat.opacity = 1 - pUntie;
    this.boxRibbons.position.y = -0.25 * ein(pRib); this.boxRibbons.visible = pRib < 1;
    this.boxRibbons.traverse(o => { if (o.material) o.material.opacity = Math.min(o.material.opacity, 1 - pRib); });
    this.boxTag.visible = pRib < 1; this.boxTagMat.opacity = 1 - pRib;
    this.boxTag.rotation.z = 0.18 + 0.12 * Math.sin(t * 1.7) * idle + 1.2 * ein(pRib); this.boxTag.position.y = BH + LH + 0.02 - 0.5 * ein(pRib);
    // the lid pops off and tumbles away
    const lid = this.lid, lp = eout(pLid);
    lid.visible = pLid < 1;
    lid.position.set(-0.9 * lp, BH + 1.3 * Math.sin(Math.PI * Math.min(1, pLid * 0.9)) + (pLid > 0 ? 0.02 : 0), -1.1 * lp);
    lid.rotation.set(-1.3 * lp, 0.4 * lp, 0.7 * lp);

    const card = this.card;
    const inY = 0.06, upY = BH + 0.5;
    const yRise = lerp(inY, upY, pRise);
    card.position.set(0, lerp(yRise, 0, pFly), 0.25 * Math.sin(Math.PI * pFly));
    card.rotation.set(0.35 * Math.sin(Math.PI * pRise) * (1 - pFly), 0.3 * Math.sin(Math.PI * pFly), 0.08 * Math.sin(Math.PI * pFly));
    card.visible = s >= 0.7;
    const opened = seg(s, 6.3, 7.2);
    if (!this.dragging) { this.userYaw *= 0.985; this.userPitch = (this.userPitch || 0) * 0.985; }
    card.rotation.y = (this.userYaw + Math.sin(t * 0.55) * 0.06) * opened;
    card.rotation.x += (this.userPitch || 0) * opened;
    card.position.y += Math.sin(t * 0.9) * 0.008 * opened;
    if (this.holding) card.position.y += 0.025 * Math.abs(Math.sin(t * 3.2));
    void idle;
    const theta = OPEN * (pOpen <= 0 ? 0 : (pOpen < 1 ? back(eio(pOpen) * 0.999 + 0.001, 0.5) : 1)) * (this.openK ?? 1);
    this.applyTheta(theta);
    this.charmShow = 0;

    const tA = new THREE.Vector3(0, 0.22 + 0.25 * pRise, 0.05);
    const tC = new THREE.Vector3(0, 0.44, -0.05);
    const dA = new THREE.Vector3(0, 0.95 - 0.35 * pRise, 1), dC = new THREE.Vector3(0, 0.42, 1);
    const cf = eio(seg(s, 2.45, 4.3));
    const zin = eio(seg(s, 6.0, 7.4));
    tC.y -= 0.04 * zin; dC.y -= 0.08 * zin;
    this.frameCamera(tA.lerp(tC, cf), dA.lerp(dC, cf), lerp(1.2, lerp(1.02, this.aspect < 0.8 ? 0.8 : 0.86, zin), cf), lerp(0.95, lerp(1.06, 0.9, zin), cf));
    this.ground.material.opacity = 0.3;
  }

  animateCharms(t, dt) {
    const show = this.charmShow || 0;
    this.charmGroup.visible = show > 0.01;
    if (!this.charmGroup.visible) return;
    this.charms.forEach((c, i) => {
      if (c.dragging) { /* p follows the pointer */ }
      else if (c.auto > 0) { c.auto -= dt; c.p += (0.14 - c.p) * Math.min(1, dt * 18); if (c.auto <= 0) this.pullEnd(i, true); }
      else {
        // sub-steps keep the spring stable even when frames are slow (video export)
        const n = Math.ceil(dt / (1 / 240)), h = dt / n;
        for (let k = 0; k < n; k++) { const acc = -110 * c.p - 7 * c.v; c.v += acc * h; c.p += c.v * h; }
      }
      { const n = Math.ceil(dt / (1 / 240)), h = dt / n; for (let k = 0; k < n; k++) { const a = -16 * c.ang - 1.4 * c.angV; c.angV += a * h; c.ang += c.angV * h; } }
      c.p = Math.max(-0.08, Math.min(0.25, c.p)); c.ang = Math.max(-1.2, Math.min(1.2, c.ang));
      const len = c.len * show + c.p;
      c.grp.rotation.z = c.ang * 0.25 + Math.sin(t * 1.3 + i * 1.7) * 0.05;
      c.grp.rotation.x = Math.sin(t * 0.9 + i) * 0.04;
      const pos = c.cord.geometry.attributes.position; pos.setXYZ(1, 0, -len, 0); pos.needsUpdate = true;
      c.sprite.position.set(0, -len + 0.01, 0);
      const sc = 0.23 * (0.4 + 0.6 * show);
      c.sprite.scale.set(sc, sc * 360 / 256, 1);
    });
  }

  animateFx(t, dt) {
    if (this.flash) { const a = t - this.flashT; this.flash.material.opacity = a < 1 ? 0.9 * Math.exp(-a * 3) : 0; this.flash.scale.setScalar(0.3 + 0.9 * Math.min(1, a * 3)); this.flash.visible = a < 1; }
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt * 0.9;
      p.v.y -= dt * 1.1;
      p.s.position.addScaledVector(p.v, dt);
      const k = Math.max(0, p.life);
      p.s.material.opacity = Math.min(1, k * 2.5);
      p.s.scale.setScalar(p.size * (0.6 + 0.6 * Math.min(1, (1 - k) * 6)));
      p.s.material.rotation += p.spin * dt;
      if (p.life <= 0) p.s.visible = false;
    }
    const k = 1 - Math.exp(-dt * 3);
    for (const key of ['lights', 'snow', 'sparkle']) this.fxK[key] += ((this.fx[key] ? 1 : 0) - this.fxK[key]) * k;
    const L = this.fxK.lights;
    for (const b of this.bulbs) {
      const f = 0.55 + 0.45 * Math.sin(t * 2.4 + b.phase);
      b.bulb.material.color.copy(b.color).multiplyScalar(0.32 + (0.45 + 0.75 * f - 0.32) * L);
      b.halo.material.opacity = 0.9 * f * L;
    }
    this.snow.material.opacity = 0.9 * this.fxK.snow;
    this.snow.visible = this.fxK.snow > 0.01;
    if (this.snow.visible) {
      const p = this.snow.geometry.attributes.position, arr = p.array;
      for (let i = 0; i < this.snowVel.length; i++) {
        const v = this.snowVel[i];
        arr[i * 3 + 1] -= v.v * dt;
        arr[i * 3] += Math.sin(t * 0.8 + v.ph) * v.a * dt;
        if (arr[i * 3 + 1] < -0.8) { arr[i * 3 + 1] = 3.2; arr[i * 3] = (Math.random() - 0.5) * 6; }
      }
      p.needsUpdate = true;
    }
    const S = this.fxK.sparkle;
    this.sparkles.visible = S > 0.01;
    if (this.sparkles.visible) for (const s of this.sparkles.children) {
      const u = s.userData, tw = Math.max(0, Math.sin(t * u.sp + u.ph));
      s.material.opacity = tw * S; s.scale.setScalar(u.base * (0.5 + tw));
      s.material.rotation = t * 0.5 + u.ph;
    }
  }

  dispose() {
    try { this._dispose(); } catch (e) { console.warn('dispose', e); }
  }
  _dispose() {
    this.pause();
    if (this.ro) this.ro.disconnect();
    this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
    for (const k in this.textures) this.textures[k].dispose();
    const surfs = [...Object.values(this.popTex || {}), ...Object.values(this.surf || {}), this.stampSurf].filter(Boolean);
    for (const s of surfs) for (const tx of [s.tBase, s.tEmis, s.tMr]) tx && tx.dispose();
    for (const k in (this.backTex || {})) this.backTex[k].dispose();
    if (this.envTex) this.envTex.dispose();
    this.renderer.dispose();
  }
}
