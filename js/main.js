// Entry: links with #c= open the viewer, otherwise the card maker
import { decodeCard } from './data.js';
import { STICKERS, stickerSVG } from './stickers.js';
import './art.js';
{ const u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(stickerSVG('gift_red'));
  const l = document.querySelector('link[rel=icon]'); if (l) l.href = u;
  const bt = document.querySelector('#boot .boot-tree'); if (bt) bt.innerHTML = `<img src="${u}" alt="">`; void STICKERS; }

async function boot() {
  const app = document.getElementById('app');
  const m = location.hash.match(/^#c=(.+)$/);
  if (m) {
    try {
      const card = await decodeCard(m[1]);
      const { mountViewer } = await import('./viewer.js');
      app.innerHTML = '';
      await mountViewer(card);
      hideBoot();
      return;
    } catch (err) {
      console.error(err);
      hideBoot();
      app.innerHTML = `<div class="boot"><div class="boot-tree">🥲</div><p>This card link looks incomplete.<br>Ask the sender to copy the link again.</p><p><a href="./">Make a new card</a></p></div>`;
      return;
    }
  }
  const { startEditor } = await import('./editor.js');
  await startEditor(app);
  hideBoot();
}
function hideBoot() {
  const b = document.getElementById('boot'); if (!b) return;
  b.classList.add('done'); setTimeout(() => b.remove(), 600);
}
window.addEventListener('hashchange', () => location.reload());
boot();
