// "Santa's Stuck!" — the interactive story that plays inside the opened pop-up card.
// Scene 1 (roof): pull Santa's boots until he drops down the chimney.
// Scene 2 (living room): drag the gifts into the stockings → feed him a cookie and milk → he hands over your letter.
// Then free play: pull his beard, knock off his hat, poke his belly, tickle him.
import * as THREE from '../vendor/three.module.js';
import { CW, CD, OPEN, SEQ_END, stickerGeo, canvasTex, alphaAt, glowTexture } from './scene3d.js';
import { getSticker } from './render2d.js';
import { tagCanvas, bubbleCanvas, letterCanvas, mantle } from './santa-render.js';
import { SP } from './art.js';

const clamp01 = v => Math.max(0, Math.min(1, v));
const eio = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const eout = t => 1 - Math.pow(1 - t, 3);
const ein = t => t * t * t;
const lerp = (a, b, t) => a + (b - a) * t;
const back = (t, c = 1.7) => 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const SANTA = { x: -0.4, z: -0.06, w: 0.6 };
const STOCKINGS = ['stocking_r', 'stocking_g', 'stocking_b'];

export class SantaStory {
  constructor(scene, { sfx = () => { }, onStage = () => { } } = {}) {
    this.scene = scene; this.sfx = sfx; this.onStage = onStage;
    scene.story = this; this.V = V;
    this.tweens = []; this.waits = [];
    this.handTex = null;
    this.bubbles = [];
    this.reset();
  }

  // ---------- lifecycle ----------
  reset() {
    this.tweens = []; this.waits = []; this.drag = null; this.auto = false; this.autoGen = (this.autoGen || 0) + 1;
    this.stage = 'roof'; this.busy = false; this.started = false; this.idleT = 0; this.lastAct = 0;
    this.scene.openK = 1;
    this.clearExtras();
    if (this.scene.card_) this.buildRoof();
  }
  // card content changed in the editor: refresh labels without restarting
  refresh() {
    if (!this.scene.card_) return;
    if (!this.built) { this.buildRoof(); return; }
    for (const s of (this.stockings || [])) if (s.tag) this.setTag(s, s.tagText);
    if (this.letter) { this.letter.material.map.dispose(); this.letter.material.map = canvasTex(letterCanvas(this.scene.card_), this.scene.renderer); }
  }
  clearExtras() {
    const sc = this.scene;
    for (const o of (this.extras || [])) { o.parent && o.parent.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map && m.userData.ownMap) m.material.map.dispose(); m.material.dispose(); } }); }
    this.extras = []; this.stockings = []; this.gifts = []; this.santa = null; this.legs = null; this.table = null; this.letter = null; this.cookie = null; this.milk = null; this.letterOpen = false;
    for (const b of this.bubbles) { b.sprite.parent && b.sprite.parent.remove(b.sprite); b.sprite.material.map.dispose(); b.sprite.material.dispose(); }
    this.bubbles = [];
    if (this.hand) this.hand.visible = false;
    this.hintG = null;
    if (sc.pops) sc.clearPops();
  }
  extra(o, parent) { (parent || this.scene.scene).add(o); this.extras.push(o); return o; }

  // ---------- helpers ----------
  get t() { return this.scene.time; }
  wait(sec) { return new Promise(r => this.waits.push({ at: this.t + sec, r })); }
  tween(dur, fn, ease = eio) { return new Promise(r => this.tweens.push({ t0: this.t, dur, fn, ease, r })); }
  worldOf(obj, local) { obj.updateWorldMatrix(true, false); return obj.localToWorld(local.clone()); }
  toScreen(world) {
    const v = world.clone().project(this.scene.camera), r = this.scene.canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }
  // pointer → point on a camera-facing plane through `through`
  pointOnPlane(cx, cy, through) {
    const ray = this.scene.rayFrom(cx, cy).ray;
    const n = new THREE.Vector3(); this.scene.camera.getWorldDirection(n);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, through);
    const out = new THREE.Vector3(); return ray.intersectPlane(plane, out) ? out : through.clone();
  }
  hitList(cx, cy, meshes, { alpha = true, accept = null } = {}) {
    const hits = this.scene.rayFrom(cx, cy).intersectObjects(meshes.filter(m => m && m.visible !== false && isVisible(m)), false);
    for (const h of hits) {
      const sc = getSticker(h.object.userData.sticker);
      if (alpha && sc && h.uv && !alphaAt(sc.cut, h.uv)) continue;
      if (accept && !accept(h)) continue;
      return h;
    }
    return null;
  }
  // a layer of a sticker stacked inside a pop-up; pivot (sticker units) becomes the rotation centre
  layer(pop, id, { parent, origin = V(), pivot = null, z = 0.001 } = {}) {
    const sc = getSticker(id), { geo, toLocal } = stickerGeo(sc, pop.userData.artW);
    const m = new THREE.Mesh(geo, this.scene.popSurface(id + ':full', sc).material({ shadowSide: THREE.DoubleSide }));
    m.castShadow = true; m.userData.sticker = id; m.userData.popGroup = pop;
    const piv = new THREE.Group(); piv.position.z = z;
    const p = pivot ? toLocal(...pivot) : V();
    geo.translate(-p.x, -p.y, 0); piv.position.x = p.x - origin.x; piv.position.y = p.y - origin.y;
    piv.add(m); (parent || pop.userData.inner).add(piv); piv.userData.mesh = m; piv.userData.p = p;
    return piv;
  }

  // ---------- speech bubbles ----------
  say(text, anchor, { dur = 2.6, size = 0.5 } = {}) {
    for (const b of this.bubbles) if (b.anchor === anchor) b.end = Math.min(b.end, this.t + 0.01);
    const tex = canvasTex(bubbleCanvas(text), this.scene.renderer);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    sp.renderOrder = 25; sp.center.set(0.5, 0); this.scene.scene.add(sp);
    this.bubbles.push({ sprite: sp, anchor, t0: this.t, end: this.t + dur, size });
  }
  tickBubbles() {
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i], a = this.t - b.t0, out = this.t - b.end;
      if (out > 0.25) { b.sprite.parent.remove(b.sprite); b.sprite.material.map.dispose(); b.sprite.material.dispose(); this.bubbles.splice(i, 1); continue; }
      const k = out > 0 ? 1 - out / 0.25 : back(clamp01(a / 0.3));
      b.sprite.position.copy(typeof b.anchor === 'function' ? b.anchor() : b.anchor);
      b.sprite.scale.set(b.size * k, b.size * 340 / 760 * k, 1);
      b.sprite.material.opacity = out > 0 ? 1 - out / 0.25 : 1;
    }
  }

  // ---------- the hint hand (also the "ghost hand" in the video) ----------
  ensureHand() {
    if (this.hand) return this.hand;
    const sc = getSticker('hand');
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(sc.cut, this.scene.renderer), transparent: true, depthTest: false, depthWrite: false }));
    const u = sc.cw / sc.sw;
    sp.center.set((sc.b + 46 * u) / sc.cut.width, 1 - (sc.b + 10 * u) / sc.cut.height);
    sp.renderOrder = 30; sp.visible = false; this.scene.scene.add(sp);
    this.handAspect = sc.cut.height / sc.cut.width;
    this.hand = sp; return sp;
  }
  // gesture = { from: fn→world, to?: fn→world } ; loops until cleared
  hint(gesture, delay = 2.5) { this.hintG = gesture; this.hintAt = this.t + delay; }
  clearHint() { this.hintG = null; if (this.hand && !this.auto) this.hand.visible = false; }
  tickHand() {
    const h = this.ensureHand();
    if (this.auto) return;
    const g = this.hintG;
    if (!g || this.t < this.hintAt || this.drag) { h.visible = false; return; }
    const a = (this.t - this.hintAt) % 1.8, p0 = g.from();
    let pos = p0, press = 0;
    if (g.to) { const p1 = g.to(); const m = clamp01((a - 0.35) / 0.9); pos = p0.clone().lerp(p1, eio(m)); press = a > 0.25 && a < 1.3 ? 1 : 0; }
    else { press = a % 0.9 < 0.2 ? 1 : 0; }
    h.visible = a < 1.55;
    this.placeHand(pos, press);
  }
  placeHand(pos, press = 0) {
    const h = this.ensureHand(), s = 0.13 * (1 - 0.12 * press);
    h.position.copy(pos); h.scale.set(s, s * this.handAspect, 1); h.material.rotation = -0.25;
  }

  // ======================= SCENE 1: ROOF =======================
  buildRoof() {
    const sc = this.scene; this.clearExtras(); this.built = true; this.stage = 'roof';
    sc.renderAct('roof');
    sc.makePop('sleigh', { x: -0.44, z: -0.36, w: 0.4, delay: 0.1 });
    sc.makePop('reindeer', { x: -0.66, z: 0.02, w: 0.27, delay: 0.3 });
    sc.makePop('gifts', { x: 0.58, z: 0.16, w: 0.24, delay: 0.42 });
    const ch = this.chimney = sc.makePop('chimney', { x: 0.14, z: -0.08, w: 0.34, delay: 0.2 });
    const chTop = ch.userData.toLocal(100, 40).y;
    const legs = sc.makePop('sp_hem', { x: 0.14, z: -0.11, w: 0.3, delay: 0.24 });
    const L = this.layer(legs, 'sp_legL', { pivot: [66, 236] }), R = this.layer(legs, 'sp_legR', { pivot: [114, 236], z: 0.0012 });
    const lu = legs.userData;
    lu.baseY = chTop - 0.02; lu.inner.position.y = lu.baseY;
    this.clip = new THREE.Plane();
    for (const m of [lu.front, L.userData.mesh, R.userData.mesh]) { m.material.clippingPlanes = [this.clip]; m.material.clipShadows = true; }
    this.legs = { pop: legs, L, R, sunk: 0, pull: 0, tugs: 0, gone: false, chTop, meshes: [lu.front, L.userData.mesh, R.userData.mesh] };
    this.onStage('roof');
  }
  legsTop() { return this.legs ? this.worldOf(this.legs.pop.userData.inner, V(0, 0.34, 0)) : V(0.14, 0.6, 0); }
  chimneyTop() { return this.worldOf(this.chimney, V(0, this.legs ? this.legs.chTop + 0.03 : 0.36, 0)); }
  tickRoof(dt) {
    const Lg = this.legs; if (!Lg) return;
    // clip the legs at the chimney's mouth (follows the chimney as the card folds)
    const ch = this.chimney; ch.updateWorldMatrix(true, false);
    const up = V(0, 1, 0).transformDirection(ch.matrixWorld);
    this.clip.setFromNormalAndCoplanarPoint(up, ch.localToWorld(V(0, Lg.chTop, 0)));
    const t = this.t, kick = Lg.gone ? 0 : 1;
    const frantic = 1 + (this.drag && this.drag.kind === 'legs' ? 1.5 : 0);
    Lg.L.rotation.z = kick * (0.1 + 0.2 * Math.sin(t * 8 * frantic));
    Lg.R.rotation.z = -kick * (0.1 + 0.2 * Math.sin(t * 8 * frantic + Math.PI));
    const inner = Lg.pop.userData.inner;
    inner.position.y = Lg.pop.userData.baseY - Lg.sunk - Lg.pull;
    inner.rotation.z = Lg.gone ? 0 : 0.05 * Math.sin(t * 2.3);
  }
  async tug() {
    const Lg = this.legs; if (!Lg || Lg.gone || this.busy) return;
    this.clearHint(); this.lastAct = this.t;
    Lg.tugs++; this.sfx('tug');
    const from = Lg.sunk + Lg.pull, to = Math.min(0.3, Lg.tugs * 0.1); Lg.pull = 0;
    if (Lg.tugs < 3) {
      this.say(Lg.tugs === 1 ? 'Oof! Keep pulling!' : 'Almost there!!', () => this.legsTop(), { dur: 1.8 });
      await this.tween(0.35, k => { Lg.sunk = lerp(from, to, k) + 0.03 * Math.sin(k * Math.PI * 3) * (1 - k); }, eout);
      this.hint({ from: () => this.legsTop(), to: () => this.legsTop().add(V(0, -0.2, 0)) }, 3);
      return;
    }
    this.busy = true;
    await this.tween(0.28, k => { Lg.sunk = lerp(from, 0.7, k); }, ein);
    Lg.gone = true; this.sfx('plop');
    const top = this.chimneyTop();
    this.scene.burst('soot', top, 16); this.scene.burst('stars', top, 6);
    await this.wait(0.5);
    this.say("I'm in! Ho ho ho!", () => this.chimneyTop().add(V(0, 0.08, 0)), { dur: 1.8 });
    await this.wait(1.7);
    await this.turnPage(() => this.buildLiving());
    this.busy = false;
    this.startGifts();
  }

  // ======================= page turn =======================
  async turnPage(build) {
    const sc = this.scene;
    // close the card all the way, then open it again on the next scene
    this.sfx('whoosh');
    await this.tween(0.8, k => { sc.openK = lerp(1, 0, k); }, x => x * x * (3 - 2 * x));
    sc.openK = 0;
    build();
    await this.wait(0.45);
    this.sfx('cardOpen');
    await this.tween(1.5, k => { sc.openK = k < 1 ? back(k, 0.9) : 1; }, x => 1 - Math.pow(1 - x, 2));
    sc.openK = 1;
  }

  // ======================= SCENE 2: LIVING ROOM =======================
  buildLiving() {
    const sc = this.scene, card = sc.card_; this.clearExtras(); this.stage = 'living';
    sc.renderAct('living');
    this.tree = sc.makePop('tree', { x: 0.64, z: -0.34, w: 0.36, delay: 0.1 });
    this.sack = sc.makePop('sack', { x: -0.7, z: 0.2, w: 0.24, delay: 0.35 });
    this.buildSanta();
    // stockings hang on the mantle (they live on the backdrop)
    const m = mantle(), n = card.gifts.length;
    this.stockings = card.gifts.map((g, i) => {
      const fx = lerp(m.x0 + 0.05, m.x1 - 0.05, n === 1 ? 0.5 : i / (n - 1)) + (n === 2 ? (i ? -0.08 : 0.08) : 0);
      const id = STOCKINGS[i % 3], s = getSticker(id), w = 0.16;
      const { geo, toLocal, gh } = stickerGeo(s, w);
      const top = toLocal(60, 10); geo.translate(-top.x, -top.y, 0);
      const mesh = new THREE.Mesh(geo, sc.popSurface(id + ':full', s).material());
      mesh.userData.sticker = id; mesh.castShadow = true;
      const piv = this.extra(new THREE.Group(), sc.flap);
      piv.position.set((fx - 0.5) * CW, m.y * CD + 0.01, 0.022); piv.add(mesh);
      return { piv, mesh, full: false, mouth: toLocal(58, 40).sub(top), h: gh };
    });
    // gifts on the floor
    this.gifts = card.gifts.map((g, i) => {
      const x = n === 1 ? 0.1 : lerp(-0.08, 0.42, i / Math.max(1, n - 1));
      const pop = sc.makePop(g.k, { x, z: 0.34 - (i % 2) * 0.06, w: 0.17, delay: 0.45 + i * 0.1 });
      pop.userData.idle = i * 1.3;
      return { pop, i, text: g.t, done: false };
    });
    this.onStage('living');
  }
  buildSanta() {
    const sc = this.scene;
    const g = sc.makePop('sp_body', { x: SANTA.x, z: SANTA.z, w: SANTA.w, delay: 0.25 });
    const neck = g.userData.toLocal(...SP.neck);
    const head = new THREE.Group(); head.position.set(neck.x, neck.y, 0.002); g.userData.inner.add(head);
    const P = {};
    P.armL = this.layer(g, 'sp_armL', { pivot: SP.armL, z: 0.0012 });
    P.head = this.layer(g, 'sp_head', { parent: head, origin: neck, z: 0.0006 });
    P.eyesO = this.layer(g, 'sp_eyesO', { parent: head, origin: neck, z: 0.0012 });
    P.eyesC = this.layer(g, 'sp_eyesC', { parent: head, origin: neck, z: 0.0013 });
    P.blush = this.layer(g, 'sp_blush', { parent: head, origin: neck, z: 0.0014 });
    P.beard = this.layer(g, 'sp_beard', { parent: head, origin: neck, pivot: SP.beard, z: 0.0020 });
    P.mouth = this.layer(g, 'sp_mouth', { parent: head, origin: neck, pivot: SP.mouth, z: 0.0026 });
    P.stache = this.layer(g, 'sp_stache', { parent: head, origin: neck, z: 0.0032 });
    const hat = new THREE.Group(); const hp = g.userData.toLocal(...SP.hat);
    hat.position.set(hp.x - neck.x, hp.y - neck.y, 0.0040); head.add(hat);
    P.hat = this.layer(g, 'sp_hat', { parent: hat, origin: hp, z: 0 });
    P.pompom = this.layer(g, 'sp_pompom', { parent: hat, origin: hp, pivot: SP.pompom, z: 0.0006 });
    P.armR = this.layer(g, 'sp_armR', { pivot: SP.armR, z: 0.0048 });
    P.eyesC.visible = false; P.blush.visible = false; P.mouth.visible = false;
    this.santa = {
      g, head, hat, P, neck, hatHome: hat.position.clone(),
      belly: 1, bellyV: 0, bellyK: 1, beard: 1, beardV: 0, beardPull: 0,
      hatOff: 0, wave: 0, cheer: 0, chew: 0, laughUntil: 0, blinkAt: 0, wiggle: 0, pat: 0, reach: 0,
      meshes: () => Object.values(P).map(p => p.userData.mesh).concat([g.userData.front]),
    };
  }
  santaPoint(sx, sy) { const S = this.santa; return this.worldOf(S.g, S.g.userData.toLocal(sx, sy)); }
  headTop() { return this.santaPoint(...SP.headTop); }
  mouthPoint() { return this.santaPoint(...SP.mouth); }
  tickSanta(dt) {
    const S = this.santa; if (!S) return;
    const t = this.t, P = S.P;
    // spring-y belly and beard
    // springs, sub-stepped so they stay stable on slow frames (video export)
    const n = Math.ceil(dt / (1 / 240)), h = dt / n, beardFree = !this.drag || this.drag.kind !== 'beard';
    for (let i = 0; i < n; i++) {
      S.bellyV += (-60 * (S.belly - S.bellyK) - 5 * S.bellyV) * h; S.belly += S.bellyV * h;
      if (beardFree) { S.beardV += (-90 * (S.beard - 1) - 6 * S.beardV) * h; S.beard += S.beardV * h; }
    }
    S.belly = Math.max(0.8, Math.min(1.35, S.belly)); S.beard = Math.max(0.75, Math.min(1.9, S.beard));
    const inner = S.g.userData.inner;
    const breathe = 1 + 0.012 * Math.sin(t * 2.2);
    inner.scale.set(S.belly * (0.96 + 0.04 * S.bellyK), breathe / Math.sqrt(Math.max(0.6, S.belly)), 1);
    inner.rotation.z = S.wiggle > 0 ? 0.12 * Math.sin(t * 30) * S.wiggle : 0.02 * Math.sin(t * 1.3);
    S.wiggle = Math.max(0, S.wiggle - dt * 1.2);
    P.beard.scale.y = Math.max(0.8, S.beard); P.beard.scale.x = 1 / Math.sqrt(Math.max(0.8, S.beard));
    S.head.rotation.z = 0.05 * Math.sin(t * 1.1) + (S.chew > 0 ? 0.04 * Math.sin(t * 14) : 0);
    // face: blink, closed eyes while laughing / chewing, mouth while chewing / laughing
    const happy = t < S.laughUntil || S.chew > 0 || this.drag?.kind === 'beard';
    if (t > S.blinkAt) S.blinkAt = t + 2.5 + Math.random() * 2.5;
    const blink = S.blinkAt - t < 0.12;
    P.eyesO.visible = !happy && !blink; P.eyesC.visible = happy || blink;
    P.mouth.visible = (S.chew > 0 && Math.sin(t * 14) > 0) || (t < S.laughUntil && Math.sin(t * 9) > -0.3) || this.drag?.kind === 'beard';
    P.mouth.scale.y = 0.8 + 0.3 * Math.abs(Math.sin(t * 9));
    P.blush.visible = S.hatOff > 0.5;
    // arms
    const wave = S.wave > 0 ? 1 : 0;
    P.armR.rotation.z = lerp(0.05 * Math.sin(t * 1.6), 2.3 + 0.35 * Math.sin(t * 12), Math.max(wave, S.cheer)) + (S.pat > 0 ? 0.3 * Math.sin(t * 16) * S.pat - 0.5 * S.pat : 0);
    P.armL.rotation.z = lerp(-0.05 * Math.sin(t * 1.6 + 1), -2.3 - 0.35 * Math.sin(t * 12 + 1), S.cheer) + lerp(0, -1.1, S.reach);
    S.wave = Math.max(0, S.wave - dt); S.cheer = Math.max(0, S.cheer - dt * 0.7); S.pat = Math.max(0, S.pat - dt * 0.8);
    // pompom sways, hat may be off
    P.pompom.rotation.z = 0.2 * Math.sin(t * 2.7) + (this.drag?.kind === 'hat' ? 0.4 * Math.sin(t * 20) : 0);
    const ho = S.hatOff;
    S.hat.position.set(S.hatHome.x - 0.24 * ho, S.hatHome.y + 0.22 * Math.sin(Math.PI * Math.min(1, ho)) * (ho < 1 ? 1 : 0) - 0.5 * ho * ho, S.hatHome.z + 0.06 * ho);
    S.hat.rotation.z = 2.2 * ho;
  }

  // ---------- gifts → stockings ----------
  startGifts() {
    this.stage = 'gifts';
    const S = this.santa;
    S.wave = 1.4; this.sfx('hoho'); S.laughUntil = this.t + 0.8;
    this.say('Phew! Help me fill the stockings?', () => this.headTop(), { dur: 3 });
    this.hintNextGift(3.2);
  }
  stockingMouth(s) { s.piv.updateWorldMatrix(true, false); return s.piv.localToWorld(s.mouth.clone()); }
  freeStocking() { return this.stockings.find(s => !s.full); }
  giftCenter(G) { return this.worldOf(G.pop, V(0, 0.07, 0)); }
  hintNextGift(delay = 2.5) {
    const G = this.gifts.find(g => !g.done), s = this.freeStocking();
    if (G && s) this.hint({ from: () => this.giftCenter(G), to: () => this.stockingMouth(s) }, delay);
  }
  pickGift(G) {
    const sc = this.scene, g = G.pop;
    g.updateWorldMatrix(true, false);
    sc.card.attach(g); g.userData.free = true; g.rotation.set(0, 0, 0);
    G.grabOff = 0;
  }
  moveGift(G, world) {
    const g = G.pop, card = this.scene.card; card.updateWorldMatrix(true, false);
    const local = card.worldToLocal(world.clone()); local.y -= 0.07;
    g.position.lerp(local, 0.6); g.rotation.z = 0.15 * Math.sin(this.t * 10);
  }
  async dropGift(G, s) {
    const sc = this.scene, g = G.pop;
    s = s || this.freeStocking(); if (!s) return this.returnGift(G);
    s.full = true; G.done = true; this.clearHint(); this.lastAct = this.t;
    // fly into the stocking (into the backdrop's space so it ends up tucked inside)
    sc.flap.attach(g); this.extras.push(g);
    const p0 = g.position.clone(), r0 = g.rotation.clone(), s0 = g.scale.x;
    s.piv.updateWorldMatrix(true, false);
    const target = s.piv.position.clone().add(s.mouth).add(V(0, -0.055, -0.006));
    this.sfx('swish');
    await this.tween(0.5, k => {
      g.position.lerpVectors(p0, target, k); g.position.z += 0.06 * Math.sin(Math.PI * k); g.position.y += 0.12 * Math.sin(Math.PI * k);
      g.rotation.set(r0.x * (1 - k), 0, lerp(r0.z, 0.25, k)); g.scale.setScalar(lerp(s0, 0.62, k));
    });
    this.sfx('drop');
    this.swing(s);
    sc.burst('stars', this.stockingMouth(s), 8);
    this.setTag(s, G.text);
    this.showTag(s);
    if (this.gifts.every(x => x.done)) {
      await this.wait(1.6);
      const S = this.santa; S.cheer = 1.6; S.laughUntil = this.t + 1.4; this.sfx('hoho');
      sc.burst('confetti', this.headTop(), 18);
      this.say('Ho ho ho! Perfect!', () => this.headTop(), { dur: 2 });
      await this.wait(2.2);
      this.startSnack();
    } else this.hintNextGift(3);
  }
  async returnGift(G) {
    const g = G.pop, d = g.userData, p0 = g.position.clone();
    this.sfx('boing');
    await this.tween(0.35, k => { g.position.lerpVectors(p0, d.base, k); g.position.y += 0.06 * Math.sin(Math.PI * k); g.rotation.z = 0; }, eout);
    this.scene.pops.attach(g); g.userData.free = false; g.position.copy(d.base);
    this.hintNextGift(2.5);
  }
  swing(s) { s.swingT = this.t; }
  setTag(s, text) {
    const sc = this.scene; s.tagText = text;
    if (!s.tag) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
      sp.center.set(0.1, 0.9); sp.renderOrder = 6; sp.userData.ownMap = true; this.extra(sp); s.tag = sp; s.tagT = -9;
    } else s.tag.material.map && s.tag.material.map.dispose();
    s.tag.material.map = canvasTex(tagCanvas(text, sc.card_.env.to), sc.renderer); s.tag.material.needsUpdate = true;
  }
  showTag(s) { s.tagT = this.t; this.sfx('chime'); }
  tickStockings() {
    for (const s of this.stockings) {
      const a = this.t - (s.swingT ?? -9);
      s.piv.rotation.z = a < 2 ? 0.25 * Math.sin(a * 11) * Math.exp(-a * 2.4) : 0.02 * Math.sin(this.t * 1.5 + s.piv.position.x * 9);
      if (!s.tag) continue;
      const b = this.t - s.tagT, big = b < 2.8 ? back(clamp01(b / 0.4)) * (b > 2.4 ? 1 - (b - 2.4) / 0.4 : 1) : 0;
      const anchor = this.stockingMouth(s);
      const small = anchor.clone().add(V(0.05, -0.02, 0.02));
      const bigPos = anchor.clone().add(V(-0.2, 0.12, 0.3));
      s.tag.position.lerpVectors(small, bigPos, Math.min(1, big));
      const w = lerp(0.12, 0.62, Math.min(1, big));
      s.tag.scale.set(w, w * 300 / 640, 1);
      s.tag.material.rotation = lerp(-0.2, 0, Math.min(1, big));
      s.tag.renderOrder = big > 0.05 ? 24 : 6; s.tag.material.depthTest = big < 0.05;
    }
  }

  // ---------- cookies & milk ----------
  async startSnack() {
    this.stage = 'snack';
    const sc = this.scene;
    const table = this.table = sc.makePop('table', { x: 0.1, z: 0.2, w: 0.4, parent: sc.card });
    table.userData.delay = null; table.userData.rise = this.t; this.extras.push(table);
    const topY = table.userData.toLocal(120, 62).y;
    const mk = (id, x, w, sx) => {
      const p = sc.makePop(id, { x: 0.1 + x, z: 0.22, w, parent: sc.card });
      this.extras.push(p); p.userData.delay = null; p.userData.rise = this.t + 0.25; p.position.y = topY - 0.01; p.userData.base.y = topY - 0.01; p.userData.home = p.position.clone();
      return p;
    };
    this.cookie = { pop: mk('cookie0', -0.075, 0.095), bites: 0, done: false };
    this.milk = { pop: mk('milk', 0.085, 0.075), done: false };
    this.sfx('pop');
    this.say('Is that… cookies?!', () => this.headTop(), { dur: 2.4 });
    this.hint({ from: () => this.worldOf(this.cookie.pop, V(0, 0.04, 0)), to: () => this.mouthPoint() }, 2.8);
  }
  tickRise() {
    for (const p of [this.table, this.cookie?.pop, this.milk?.pop].filter(Boolean)) {
      const d = p.userData; if (d.rise == null || d.free) continue;
      const k = clamp01((this.t - d.rise) / 0.55), e = k <= 0 ? 0 : eio(k) + 0.14 * Math.sin(Math.PI * k) * k;
      p.visible = k > 0.001; p.rotation.x = -(Math.PI / 2) * (1 - e);
      if (k >= 1) d.rise = null;
    }
  }
  async feed(item) {
    const S = this.santa, sc = this.scene, g = item.pop;
    item.done = true; this.clearHint(); this.lastAct = this.t; g.userData.free = true; g.userData.rise = null;
    const card = sc.card; card.updateWorldMatrix(true, false);
    const mouthL = card.worldToLocal(this.mouthPoint()).add(V(0.02, -0.03, 0.06));
    const p0 = g.position.clone();
    this.sfx('swish');
    await this.tween(0.45, k => { g.position.lerpVectors(p0, mouthL, k); g.position.y += 0.06 * Math.sin(Math.PI * k); g.rotation.set(0, 0, 0); });
    if (item === this.cookie) {
      for (let b = 1; b <= 3; b++) {
        S.chew = 1; this.sfx('chomp');
        sc.burst('crumbs', this.mouthPoint().add(V(0, -0.03, 0.05)), 7);
        await this.wait(0.42);
        if (b < 3) this.swapSticker(g, 'cookie' + b);
        else g.visible = false;
      }
      S.chew = 0; S.laughUntil = this.t + 1;
      this.say('Mmm! Best cookie ever!', () => this.headTop(), { dur: 2 });
      await this.wait(1.4);
      this.hint({ from: () => this.worldOf(this.milk.pop, V(0, 0.05, 0)), to: () => this.mouthPoint() }, 2.2);
    } else {
      await this.tween(0.4, k => { g.rotation.z = 1.1 * k; });
      for (let i = 0; i < 3; i++) { this.sfx('gulp'); await this.wait(0.34); }
      await this.tween(0.25, k => { g.scale.setScalar(1 - k); });
      g.visible = false;
      S.bellyK = 1.12; S.bellyV = 2.5; S.pat = 1.6; S.laughUntil = this.t + 1.6; this.sfx('hoho');
      this.say('Ho ho ho! So full!', () => this.headTop(), { dur: 2 });
      sc.burst('hearts', this.headTop(), 8);
      await this.wait(2.2);
      this.giveLetter();
    }
  }
  swapSticker(pop, id) {
    const sc = this.scene, s = getSticker(id);
    pop.userData.front.material.dispose(); pop.userData.front.material = sc.popSurface(id + ':full', s).material({ shadowSide: THREE.DoubleSide });
    pop.userData.front.userData.sticker = id;
  }

  // ---------- the letter ----------
  async giveLetter() {
    this.stage = 'letter';
    const sc = this.scene, S = this.santa;
    S.reach = 0;
    await this.tween(0.5, k => { S.reach = k; });
    const tex = canvasTex(letterCanvas(sc.card_), sc.renderer);
    const geo = new THREE.PlaneGeometry(1, 0.75);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    const L = this.letter = this.extra(new THREE.Mesh(geo, mat)); L.renderOrder = 28; L.userData.ownMap = true;
    const env = getSticker('letter');
    const envM = this.extra(new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(env.cut, sc.renderer), transparent: true, depthTest: false })));
    envM.renderOrder = 27; envM.userData.ownMap = true;
    const hand = this.santaPoint(...SP.hand);
    envM.position.copy(hand); envM.scale.set(0.001, 0.001, 1);
    this.say(sc.card_.env.to ? `Oh! This came for you, ${sc.card_.env.to}!` : 'Oh! This one is for you!', () => this.headTop(), { dur: 2.6 });
    this.sfx('pop');
    await this.tween(0.4, k => { envM.scale.set(0.16 * back(k), 0.16 * 110 / 150 * back(k), 1); }, x => x);
    await this.wait(0.8);
    // fly to the camera and unfold
    const cam = sc.camera, fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
    const dist = 1.15, H = 2 * dist * Math.tan(cam.fov * Math.PI / 360), Wv = H * cam.aspect;
    const sz = Math.min(H * 0.8 / 0.75, Wv * 0.9);
    const target = cam.position.clone().addScaledVector(fwd, dist);
    const p0 = envM.position.clone();
    L.visible = false; this.sfx('swish');
    await this.tween(0.55, k => { envM.position.lerpVectors(p0, target, k); const s = lerp(0.16, sz * 0.5, k); envM.scale.set(s, s * 110 / 150, 1); envM.material.rotation = 0.6 * Math.sin(Math.PI * k); });
    envM.visible = false; L.visible = true;
    L.position.copy(target); L.quaternion.copy(cam.quaternion);
    this.sfx('unfold');
    await this.tween(0.5, k => { L.scale.set(sz * lerp(0.5, 1, k), sz * lerp(0.05, 1, back(k)), 1); });
    this.letterOpen = true; S.reach = 0;
    this.hint({ from: () => L.position.clone().add(V(0, -sz * 0.25, 0)) }, 4);
  }
  async closeLetter() {
    if (!this.letterOpen) return;
    this.letterOpen = false; this.clearHint(); this.lastAct = this.t;
    const L = this.letter, s0 = L.scale.clone(), p0 = L.position.clone(), to = this.headTop().add(V(0, 0.3, 0));
    this.sfx('swish');
    await this.tween(0.5, k => { L.scale.set(s0.x * (1 - k * 0.9), s0.y * (1 - k * 0.95), 1); L.position.lerpVectors(p0, to, k); L.material.opacity = 1 - k; });
    L.visible = false;
    this.startPlay();
  }

  // ---------- free play ----------
  startPlay() {
    this.stage = 'play';
    const S = this.santa; S.wave = 1.6; this.sfx('hoho'); S.laughUntil = this.t + 0.8;
    this.say('Thanks for helping! Now… poke me!', () => this.headTop(), { dur: 3 });
    this.playHints = 0;
    this.nextPlayHint(4);
    this.onStage('play');
  }
  nextPlayHint(delay = 5) {
    const S = this.santa; if (!S) return;
    const list = [
      { from: () => this.santaPoint(...SP.pompomHit) },
      { from: () => this.santaPoint(...SP.beardPull), to: () => this.santaPoint(...SP.beardPull).add(V(0, -0.12, 0)) },
      { from: () => this.santaPoint(...SP.belly) },
    ];
    this.hint(list[(this.playHints++) % list.length], delay);
  }
  async hatOff() {
    const S = this.santa; if (S.hatBusy) return; S.hatBusy = true;
    const off = S.hatOff < 0.5;
    this.sfx(off ? 'hatoff' : 'swish');
    if (off) { this.scene.burst('stars', this.headTop().add(V(0, -0.08, 0.04)), 8); this.say('Hey! My hat!', () => this.headTop(), { dur: 1.8 }); }
    await this.tween(0.6, k => { S.hatOff = off ? k : 1 - k; }, x => x);
    if (off) this.sfx('boing'); else { S.laughUntil = this.t + 0.6; }
    S.hatBusy = false;
    if (off) { S.hatAuto = this.t + 4; }
  }
  pokeBelly() {
    const S = this.santa; S.bellyV += 3.5; S.laughUntil = this.t + 1.2; S.pat = 1; this.sfx('hoho');
    this.scene.burst('hearts', this.santaPoint(...SP.belly).add(V(0, 0, 0.05)), 6);
    this.say(['Ho ho ho!', 'Hee hee, my belly!', 'Ho ho… that jiggles!'][Math.floor(Math.random() * 3)], () => this.headTop(), { dur: 1.6 });
  }
  tickle() {
    const S = this.santa; S.wiggle = 1; S.laughUntil = this.t + 1.2; this.sfx('giggle');
    this.say('Hehe! That tickles!', () => this.headTop(), { dur: 1.6 });
  }
  waveHi() { const S = this.santa; S.wave = 1.6; this.sfx('wobble'); this.say('Hi there!', () => this.headTop(), { dur: 1.4 }); }
  releaseBeard() {
    const S = this.santa; const pulled = S.beard - 1; S.beardV = -2;
    this.sfx('boing');
    if (pulled > 0.12) this.say('Ouch! Not the beard!', () => this.headTop(), { dur: 1.6 });
  }
  sackSurprise() {
    this.sfx('jingle'); this.scene.burst('confetti', this.worldOf(this.sack, V(0, 0.2, 0)), 16);
    this.scene.reactPop(this.sack);
  }

  // ======================= input =======================
  get active() { return this.scene.seqTime >= SEQ_END - 0.4 && !this.auto; }
  pointerDown(cx, cy) {
    if (!this.active || this.busy) return false;
    this.started = true;
    const st = this.stage;
    if (st === 'roof' && this.legs && !this.legs.gone) {
      if (this.hitList(cx, cy, this.legs.meshes, { alpha: false, accept: h => this.clip.distanceToPoint(h.point) > -0.02 })) { this.drag = { kind: 'legs', y0: cy, moved: false }; this.sfx('wobble'); return true; }
      return false;
    }
    if (st === 'gifts') {
      for (const G of this.gifts) if (!G.done && this.hitList(cx, cy, [G.pop.userData.front], { alpha: false })) {
        this.pickGift(G); this.drag = { kind: 'gift', G, x0: cx, y0: cy, moved: false, through: this.giftCenter(G) }; this.sfx('pop'); return true;
      }
    }
    if (st === 'snack') {
      for (const it of [this.cookie, this.milk]) if (it && !it.done && this.hitList(cx, cy, [it.pop.userData.front], { alpha: false })) {
        if (it === this.milk && !this.cookie.done) { this.say('Cookie first, please!', () => this.headTop(), { dur: 1.4 }); return true; }
        it.pop.userData.free = true; it.pop.userData.rise = null;
        this.drag = { kind: 'snack', it, x0: cx, y0: cy, moved: false, through: this.worldOf(it.pop, V(0, 0.04, 0)) }; return true;
      }
    }
    if (st === 'letter' && this.letterOpen) { this.closeLetter(); return true; }
    if (st === 'play' && this.santa) {
      const S = this.santa, P = S.P;
      const h = this.hitList(cx, cy, [P.pompom.userData.mesh, P.hat.userData.mesh, P.beard.userData.mesh, P.stache.userData.mesh, P.armL.userData.mesh, P.armR.userData.mesh, P.head.userData.mesh, S.g.userData.front]);
      if (h) {
        const id = h.object.userData.sticker;
        this.drag = { kind: id === 'sp_beard' || id === 'sp_stache' ? 'beard' : id === 'sp_hat' || id === 'sp_pompom' ? 'hat' : 'tap', id, y0: cy, x0: cx, moved: false, point: h.point };
        this.lastAct = this.t; this.clearHint();
        return true;
      }
      const o = this.hitList(cx, cy, [this.sack?.userData.front, this.tree?.userData.front, ...this.stockings.map(s => s.mesh)].filter(Boolean));
      if (o) {
        const s = this.stockings.find(s => s.mesh === o.object);
        if (s) { this.swing(s); this.showTag(s); }
        else if (o.object === this.sack?.userData.front) this.sackSurprise();
        else { const r = this.scene.reactPop(this.tree); this.sfx(r.sound); }
        return true;
      }
    }
    return false;
  }
  pointerMove(cx, cy) {
    const d = this.drag; if (!d) return false;
    const dy = cy - d.y0, dx = cx - (d.x0 ?? cx);
    if (Math.hypot(dx, dy) > 6) d.moved = true;
    const wpp = this.worldPerPx();
    if (d.kind === 'legs') { this.legs.pull = Math.max(0, Math.min(0.12, dy * wpp * 0.6)); }
    else if (d.kind === 'gift') { this.moveGift(d.G, this.pointOnPlane(cx, cy, d.through)); }
    else if (d.kind === 'snack') {
      const g = d.it.pop, card = this.scene.card; card.updateWorldMatrix(true, false);
      const loc = card.worldToLocal(this.pointOnPlane(cx, cy, d.through)); loc.y -= 0.04; g.position.lerp(loc, 0.6); g.rotation.x = 0;
    }
    else if (d.kind === 'beard') { this.santa.beard = 1 + Math.max(0, Math.min(0.75, dy * wpp * 2.2)); }
    else if (d.kind === 'hat' && d.moved && Math.hypot(dx, dy) > 30 && !d.done) { d.done = true; this.hatOff(); }
    return true;
  }
  pointerUp(cx, cy) {
    const d = this.drag; if (!d) return false; this.drag = null;
    if (d.kind === 'legs') { if (!d.moved || cy - d.y0 > 14) this.tug(); else { this.legs.pull = 0; } }
    else if (d.kind === 'gift') {
      if (!d.moved) { this.dropGift(d.G); return true; }
      const scr = { x: cx, y: cy };
      let best = null, bd = 1e9;
      for (const s of this.stockings) if (!s.full) { const p = this.toScreen(this.stockingMouth(s)); const dd = Math.hypot(p.x - scr.x, p.y - scr.y); if (dd < bd) { bd = dd; best = s; } }
      const r = this.scene.canvas.getBoundingClientRect();
      if (best && bd < Math.max(70, r.height * 0.13)) this.dropGift(d.G, best); else this.returnGift(d.G);
    } else if (d.kind === 'snack') {
      const p = this.toScreen(this.mouthPoint()), r = this.scene.canvas.getBoundingClientRect();
      if (!d.moved || Math.hypot(p.x - cx, p.y - cy) < Math.max(80, r.height * 0.15)) this.feed(d.it);
      else this.returnSnack(d.it);
    } else if (d.kind === 'beard') {
      if (!d.moved) this.tickle(); else this.releaseBeard();
      this.nextPlayHint(6);
    } else if (d.kind === 'hat') { if (!d.done) this.hatOff(); this.nextPlayHint(6); }
    else if (d.kind === 'tap') {
      const id = d.id;
      if (id === 'sp_body') { const local = this.santa.g.worldToLocal(d.point.clone()); local.y > this.santa.g.userData.toLocal(0, SP.tickleY).y ? this.tickle() : this.pokeBelly(); }
      else if (id === 'sp_armL' || id === 'sp_armR') this.waveHi();
      else if (id === 'sp_head') { if (this.santa.hatOff > 0.5) this.hatOff(); else this.tickle(); }
      this.nextPlayHint(6);
    }
    return true;
  }
  async returnSnack(it) {
    const g = it.pop, p0 = g.position.clone(), home = g.userData.home;
    this.sfx('boing');
    await this.tween(0.3, k => g.position.lerpVectors(p0, home, k), eout);
    g.userData.free = false;
  }
  tap() { return null; }
  worldPerPx() { const sc = this.scene; return (2 * sc.camera.position.length() * Math.tan(sc.camera.fov * Math.PI / 360)) / (sc.h || 500); }

  // ======================= per-frame =======================
  tick(t, dt) {
    // waits & tweens
    for (let i = this.waits.length - 1; i >= 0; i--) if (this.t >= this.waits[i].at) { const w = this.waits[i]; this.waits.splice(i, 1); w.r(); }
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i], k = clamp01((this.t - tw.t0) / tw.dur);
      tw.fn(tw.ease(k)); if (k >= 1) { this.tweens.splice(i, 1); tw.r(); }
    }
    if (!this.built) return;
    if (this.stage === 'roof') {
      this.tickRoof(dt);
      // first prompt once the card is open
      if (!this.introDone && this.scene.seqTime >= SEQ_END - 0.3) {
        this.introDone = true;
        this.say('Little help?!', () => this.legsTop(), { dur: 2.4 });
        if (!this.auto) this.hint({ from: () => this.legsTop(), to: () => this.legsTop().add(V(0, -0.2, 0)) }, 2.6);
        this.wait(2.6).then(() => { if (this.stage === 'roof' && this.legs.tugs === 0) this.say('Pull my boots!', () => this.legsTop(), { dur: 2.4 }); });
      }
    }
    // gifts gently bob while they wait
    for (const G of (this.gifts || [])) if (!G.done && !G.pop.userData.free) G.pop.userData.inner.position.y = Math.max(0, Math.sin(t * 2.4 + G.pop.userData.idle)) * 0.012;
    this.tickSanta(dt); this.tickStockings(); this.tickRise();
    if (this.santa && this.santa.hatAuto && this.t > this.santa.hatAuto && this.santa.hatOff > 0.5 && !this.auto) { this.santa.hatAuto = 0; this.hatOff(); }
    this.tickBubbles(); this.tickHand();
  }

  // ======================= autopilot (for the video) =======================
  async autoplay() {
    const gen = this.autoGen; this.auto = true; this.clearHint();
    const alive = () => gen === this.autoGen;
    const h = this.ensureHand();
    const move = async (from, to, dur = 0.5, during) => { h.visible = true; await this.tween(dur, k => { const p = from().lerp(to(), k); this.placeHand(p, 0); during && during(p, k); }); };
    const press = async (at, dur = 0.18) => { h.visible = true; await this.tween(dur, k => this.placeHand(at(), Math.sin(Math.PI * k))); };
    const handAt = () => h.position.clone();
    // wait for the card to open
    while (alive() && this.scene.seqTime < SEQ_END + 1.2) await this.wait(0.1);
    if (!alive()) return;
    h.visible = true; this.placeHand(this.legsTop().add(V(0.2, -0.1, 0.1)));
    await this.wait(1.4);
    for (let i = 0; i < 3 && alive(); i++) {
      await move(handAt, () => this.legsTop(), 0.45);
      const top = this.legsTop();
      await this.tween(0.45, k => { this.placeHand(top.clone().add(V(0, -0.14 * k, 0)), 1); this.legs.pull = 0.1 * k; });
      await this.tug();
      await this.wait(0.55);
    }
    h.visible = false;
    while (alive() && this.stage !== 'gifts') await this.wait(0.1);
    await this.wait(2.6);
    for (const G of this.gifts) {
      if (!alive()) return;
      const s = this.freeStocking();
      await move(() => handAt().clone(), () => this.giftCenter(G), 0.6);
      await press(() => this.giftCenter(G));
      this.pickGift(G); this.sfx('pop');
      const from = this.giftCenter(G), to = this.stockingMouth(s).add(V(0, 0.02, 0.05));
      await move(() => from.clone(), () => to.clone(), 0.9, p => this.moveGift(G, p));
      this.dropGift(G, s);
      await this.wait(1.3);
    }
    while (alive() && this.stage !== 'snack') await this.wait(0.1);
    await this.wait(2.4);
    for (const it of [this.cookie, this.milk]) {
      if (!alive()) return;
      const c = this.worldOf(it.pop, V(0, 0.04, 0));
      await move(() => handAt().clone(), () => c.clone(), 0.6);
      await press(() => c.clone());
      it.pop.userData.free = true; it.pop.userData.rise = null;
      const card = this.scene.card, m = this.mouthPoint();
      await move(() => c.clone(), () => m.clone(), 0.8, p => { card.updateWorldMatrix(true, false); const l = card.worldToLocal(p.clone()); l.y -= 0.04; it.pop.position.copy(l); });
      h.visible = false;
      await this.feed(it);
      await this.wait(it === this.cookie ? 1.2 : 0.2);
    }
    while (alive() && !this.letterOpen) await this.wait(0.1);
    await this.wait(5.5);
    if (!alive()) return;
    await this.closeLetter();
    await this.wait(2.2);
    // a few playful pokes
    const S = this.santa;
    const poke = async (sx, sy, fn) => { const p = () => this.santaPoint(sx, sy).add(V(0, 0, 0.06)); await move(() => handAt().clone(), p, 0.5); await press(p); fn(); await this.wait(1.6); };
    if (!alive()) return; h.visible = true; this.placeHand(this.headTop().add(V(0.25, 0, 0.1)));
    await poke(...SP.pompomHit, () => this.hatOff());
    await poke(130, 40, () => this.hatOff());
    // beard pull
    const b0 = () => this.santaPoint(...SP.beardPull).add(V(0, 0, 0.06));
    await move(() => handAt().clone(), b0, 0.5);
    const bp = b0();
    this.drag = { kind: 'beard' };
    await this.tween(0.6, k => { this.placeHand(bp.clone().add(V(0, -0.12 * k, 0)), 1); S.beard = 1 + 0.6 * k; });
    this.drag = null; this.releaseBeard(); await this.wait(1.6);
    await poke(...SP.belly, () => this.pokeBelly());
    await poke(100, 100, () => this.tickle());
    await poke(222, 244, () => this.waveHi());
    h.visible = false;
    this.auto = false;
    this.done = true;
  }
}

function isVisible(o) { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; }
