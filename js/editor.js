// Card maker: one simple page. Left: fill in the card. Right: the real card, playable.
import { defaultCard, normalizeCard, encodeCard, PALETTES, ENV_COLORS, SEAL_COLORS, EMBLEMS, GIFTS, MAX_GIFTS } from './data.js';
import { stickerSVG } from './stickers.js';
import { loadStickers } from './render2d.js';
import { ensureFonts } from './santa-render.js';
import { CardScene } from './scene3d.js';
import { musicBox } from './music.js';
import { bindSceneInput, charmHandler, autoFxHandler, bindPaperSounds, mountCharms, escapeHTML, makeStory } from './viewer.js';
import { recordCard, recordingSupported } from './recorder.js';
import { icon } from './icons.js';

const DRAFT_KEY = 'santa-card-draft-v1';
const KOFI = 'https://ko-fi.com/shayenwishyouamagicday';
const svgURL = id => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(stickerSVG(id));
const IDEAS = ['A big warm hug', 'Hot cocoa date ☕', 'Concert tickets 🎫', 'Movie night on me 🍿', 'A weekend trip ✈', 'Dinner, my treat 🍜', 'Endless good vibes ✨'];

export async function startEditor(app) {
  await loadStickers();
  let card = loadDraft() || defaultCard();
  app.innerHTML = `
  <div class="sx">
    <header class="top">
      <div class="brand">${icon('holiday', 'brand-ico')}<b>Santa's Stuck!</b><span class="tag-sub">a pop-up card you can play with</span></div>
      <button class="btn ghost small" data-act="new" title="Start a new card">↺ Start over</button>
    </header>
    <main class="sx-main">
      <aside class="panel sx-panel" id="panel"></aside>
      <section class="stage sx-stage">
        <div class="v3d" id="v3d"><canvas></canvas><div class="v-hint" id="vhint">👆 Tap the wax seal to try your card</div>
          <button class="btn small sx-restart" data-act="restart">↺ Restart preview</button></div>
      </section>
    </main>
  </div>`;
  const $ = s => app.querySelector(s);
  await ensureFonts(card);

  // ---------- live card ----------
  const scene = new CardScene($('#v3d canvas'), { mode: 'viewer' });
  await scene.setCard(card);
  const story = makeStory(scene);
  window.__editorScene = scene; window.__story = story;
  scene.onCharm = (id, on) => charmHandler()(id, on);
  scene.onAutoFx = autoFxHandler();
  bindPaperSounds(scene);
  scene.onHold = () => { const h = $('#vhint'); h.textContent = '💌 Tap the card to open it'; h.classList.remove('gone'); };
  bindSceneInput(scene, $('#v3d'), {
    onStart: () => { musicBox.ensure(); scene.play(); $('#vhint').classList.add('gone'); },
    onContinue: () => $('#vhint').classList.add('gone'),
  });
  mountCharms($('#v3d'), scene);
  const restart = () => { musicBox.stop(); scene.resetSeq(); story.reset(); const h = $('#vhint'); h.textContent = '👆 Tap the wax seal to try your card'; h.classList.remove('gone'); };

  let tm = null, giftKey = gk(card);
  const changed = () => {
    save();
    clearTimeout(tm);
    tm = setTimeout(async () => {
      await ensureFonts(card);
      await scene.setCard(card);
      if (gk(card) !== giftKey) { giftKey = gk(card); restart(); } else story.refresh();
    }, 220);
  };
  function save() { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(card)); } catch { } }

  // ---------- form ----------
  const sw = (attr, entries, cur) => `<div class="swatches">${entries.map(([k, v]) => `<button class="sw ${k === cur ? 'on' : ''}" data-${attr}="${k}" title="${v.name}" style="background:${v.c}"></button>`).join('')}</div>`;
  function render() {
    const P = $('#panel'), e = card.env;
    P.innerHTML = `
      <section class="sec"><h3><span class="num">1</span> Who's it for?</h3>
        <div class="two">
          <label class="field"><span>To <em>*</em></span><input type="text" data-env="to" maxlength="24" placeholder="Their name" value="${attr(e.to)}"></label>
          <label class="field"><span>From</span><input type="text" data-env="from" maxlength="24" placeholder="Your name" value="${attr(e.from)}"></label>
        </div>
      </section>
      <section class="sec"><h3><span class="num">2</span> Your letter <small>Santa hands it over at the end</small></h3>
        <label class="field"><span>Message <em>*</em></span><textarea data-f="msg" rows="4" maxlength="280" placeholder="Write something warm…">${escapeHTML(card.msg)}</textarea></label>
        <label class="field"><span>Signed</span><input type="text" data-f="sign" maxlength="40" placeholder="— With love" value="${attr(card.sign)}"></label>
      </section>
      <section class="sec"><h3><span class="num">3</span> Gifts for the stockings <small>your friend drops them in</small></h3>
        <div class="gifts">${card.gifts.map((g, i) => `
          <div class="gift-row">
            <div class="gift-pick">${GIFTS.map(k => `<button class="gp ${k === g.k ? 'on' : ''}" data-gift="${i}" data-k="${k}" title="Pick this box"><img src="${svgURL(k)}" alt=""></button>`).join('')}</div>
            <div class="gift-line"><input type="text" data-tag="${i}" maxlength="40" placeholder="What's inside? e.g. ${IDEAS[i % IDEAS.length]}" value="${attr(g.t)}">
              ${card.gifts.length > 1 ? `<button class="x" data-rm="${i}" title="Remove this gift">✕</button>` : ''}</div>
          </div>`).join('')}
        </div>
        ${card.gifts.length < MAX_GIFTS ? `<button class="btn small" data-act="addgift">＋ Add a gift</button>` : ''}
      </section>
      <section class="sec"><h3><span class="num">4</span> Colors & envelope</h3>
        <h4>Card colors</h4><div class="swatches">${Object.entries(PALETTES).map(([k, p]) => `<button class="sw ${k === card.pal ? 'on' : ''}" data-pal="${k}" title="${p.name}" style="background:linear-gradient(135deg,${p.main} 50%,${p.accent} 50%)"></button>`).join('')}</div>
        <h4>Envelope</h4>${sw('envc', Object.entries(ENV_COLORS), e.color)}
        <h4>Wax seal</h4>${sw('seal', Object.entries(SEAL_COLORS), e.seal)}
        <div class="chips">${Object.entries(EMBLEMS).map(([k, v]) => `<button class="chip ${k === e.emblem ? 'on' : ''}" data-emb="${k}">${v}</button>`).join('')}</div>
        <label class="field ${e.emblem === 'char' ? '' : 'hidden'}" id="chField"><span>Letter on the seal</span><input type="text" data-env="ch" maxlength="2" value="${attr(e.ch)}"></label>
      </section>
      <section class="sec send"><h3><span class="num">5</span> Send it</h3>
        <button class="btn primary wide" data-act="link">${icon('send', 'btn-ico')} Copy share link</button>
        <div class="linkbox hidden" id="linkbox"><input readonly id="linkInput"><a class="btn small" id="linkOpen" target="_blank" rel="noopener">Open</a></div>
        <div class="vid-row"><div class="chips" id="aspects"><button class="chip on" data-asp="portrait">9:16</button><button class="chip" data-asp="landscape">16:9</button></div>
          <button class="btn" data-act="video">${icon('video', 'btn-ico')} Export video</button></div>
        <p class="note">The video plays the whole story by itself: the envelope, pulling Santa down the chimney, the gifts, the snacks and your letter.</p>
        <a class="btn kofi wide" href="${KOFI}" target="_blank" rel="noopener">☕ Buy me a coffee</a>
      </section>`;
  }
  render();
  const P = $('#panel');
  P.addEventListener('input', e => {
    const t = e.target, d = t.dataset;
    if (d.env) card.env[d.env] = t.value;
    else if (d.f) card[d.f] = t.value;
    else if (d.tag != null) card.gifts[+d.tag].t = t.value;
    else return;
    changed();
  });
  P.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.gift != null) { card.gifts[+d.gift].k = d.k; mark(b); changed(); }
    else if (d.rm != null) { card.gifts.splice(+d.rm, 1); render(); changed(); }
    else if (d.act === 'addgift') { const used = card.gifts.map(g => g.k); card.gifts.push({ k: GIFTS.find(k => !used.includes(k)) || 'gift_red', t: '' }); render(); changed(); }
    else if (d.pal) { card.pal = d.pal; mark(b); changed(); }
    else if (d.envc) { card.env.color = d.envc; mark(b); changed(); }
    else if (d.seal) { card.env.seal = d.seal; mark(b); changed(); }
    else if (d.emb) { card.env.emblem = d.emb; mark(b); $('#chField').classList.toggle('hidden', d.emb !== 'char'); changed(); }
    else if (d.asp) { P.querySelectorAll('[data-asp]').forEach(x => x.classList.toggle('on', x === b)); }
    else if (d.act === 'link') shareLink();
    else if (d.act === 'video') exportVideo(P.querySelector('[data-asp].on')?.dataset.asp || 'portrait');
  });
  function mark(b) { b.parentElement.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); }
  app.addEventListener('click', e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'restart') restart();
    if (a === 'new') confirmNew();
  });

  function check() {
    if (!card.env.to.trim()) { toast('✏️ Write who the card is for first'); P.querySelector('[data-env=to]').focus(); return false; }
    if (!card.msg.trim()) { toast('✏️ Write your letter first'); P.querySelector('[data-f=msg]').focus(); return false; }
    return true;
  }
  async function shareLink() {
    if (!check()) return;
    const url = location.origin + location.pathname + '#c=' + await encodeCard(card);
    $('#linkbox').classList.remove('hidden'); $('#linkInput').value = url; $('#linkOpen').href = url;
    try { await navigator.clipboard.writeText(url); toast('🔗 Link copied — send it to ' + (card.env.to || 'them') + '!'); }
    catch { $('#linkInput').select(); toast('Select the link and copy it'); }
  }
  async function exportVideo(asp) {
    if (!check()) return;
    if (!recordingSupported()) { toast('This browser can\'t record video — try the latest Chrome, Edge or Safari'); return; }
    const [w, h] = { portrait: [720, 1280], landscape: [1280, 720] }[asp];
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal"><h2>${icon('video', 'h-ico')} Recording…</h2><p>Stay on this page until it finishes — the whole story takes a little over a minute.</p>
      <div class="rec-stage" style="aspect-ratio:${w}/${h};width:${h > w ? 'min(100%,250px)' : '100%'}"></div>
      <div class="progress"><i></i></div><div class="actions"><button class="btn" data-m="close">Cancel</button></div></div>`;
    document.body.appendChild(bg);
    const ctrl = new AbortController();
    bg.addEventListener('click', e => { if (e.target.closest('[data-m=close]')) { ctrl.abort(); bg.remove(); } });
    musicBox.stop(); scene.pause();
    let res = null;
    try {
      res = await recordCard(JSON.parse(JSON.stringify(card)), { width: w, height: h, container: bg.querySelector('.rec-stage'), signal: ctrl.signal, onProgress: p => { const i = bg.querySelector('.progress i'); if (i) i.style.width = (p * 100).toFixed(1) + '%'; } });
    } catch (err) {
      console.error(err); scene.resume();
      if (bg.isConnected) {
        bg.querySelector('h2').textContent = '😕 The video could not be recorded';
        bg.querySelector('p').textContent = 'Please try the latest Chrome, Edge or Safari on a computer, and keep this tab open while it records. (' + (err && err.message || err) + ')';
        bg.querySelector('.progress')?.remove();
        bg.querySelector('.actions').innerHTML = '<button class="btn" data-m="close">Close</button>';
      }
      return;
    }
    scene.resume();
    if (!res || !bg.isConnected) return;
    if (!res.blob.size) { bg.querySelector('h2').textContent = '😕 The recording came out empty'; bg.querySelector('p').textContent = 'Please try again in the latest Chrome, Edge or Safari.'; return; }
    const url = URL.createObjectURL(res.blob);
    const name = `Santa card${card.env.to ? ' for ' + card.env.to.replace(/[^\p{L}\p{N} _-]/gu, '') : ''}.${res.ext}`;
    bg.querySelector('h2').textContent = '✅ Your video is downloading!';
    bg.querySelector('p').textContent = 'It was saved to your Downloads folder. If it didn\'t start, use the button below.' + (res.ext === 'mp4' ? '' : ' (This browser saves WebM — the latest Chrome or Safari saves MP4.)');
    bg.querySelector('.rec-stage').innerHTML = `<video src="${url}" controls playsinline autoplay loop muted></video>`;
    bg.querySelector('.progress')?.remove();
    bg.querySelector('.actions').innerHTML = `<button class="btn" data-m="close">Close</button><a class="btn primary" href="${url}" download="${attr(name)}">⬇ Download again</a>`;
    const a = document.createElement('a'); a.href = url; a.download = name; a.style.display = 'none';
    document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
  }
  function confirmNew() {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal"><h2>Start a new card?</h2><p>Your current card will be replaced.</p><div class="actions"><button class="btn" data-m="close">Keep editing</button><button class="btn primary" data-m="ok">Start over</button></div></div>`;
    document.body.appendChild(bg);
    bg.addEventListener('click', async e => {
      const a = e.target.closest('[data-m]')?.dataset.m; if (!a) return; bg.remove();
      if (a === 'ok') { card = defaultCard(); save(); render(); await scene.setCard(card); giftKey = gk(card); restart(); }
    });
  }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))));
}

// ---------- helpers ----------
const gk = c => c.gifts.map(g => g.k).join(',');
function attr(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
function loadDraft() { try { const s = JSON.parse(localStorage.getItem(DRAFT_KEY)); return s ? normalizeCard(s) : null; } catch { return null; } }
export function toast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}
