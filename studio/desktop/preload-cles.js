// Fenêtre « récupérer la clé de flux » : cherche la clé sur la page YouTube Studio ou Facebook une fois connecté.
const { ipcRenderer } = require('electron');

const YT = /\b([a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4})\b/i;
const FB = /\b(FB-\d{6,}-\d+-[A-Za-z0-9_-]{8,}(?:\?[\w=&.-]+)?)/;
let done = false;
const PLATFORM = (process.argv.find((a) => a.startsWith('--kcc-platform=')) || '').split('=')[1] === 'facebook' ? 'facebook' : 'youtube';

function bar(text, ok) {
  let b = document.getElementById('kcc-cle-bar');
  if (!b) { b = document.createElement('div'); b.id = 'kcc-cle-bar'; b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;padding:10px 16px;font:600 14px Segoe UI,Arial,sans-serif;color:#fff;text-align:center;box-shadow:0 -2px 10px rgba(0,0,0,.3)'; document.documentElement.append(b); }
  b.style.background = ok ? '#1f8f4e' : '#0b1f5c'; b.textContent = text;
}
function scan() {
  if (done) return;
  const re = PLATFORM === 'youtube' ? YT : FB, platform = PLATFORM;
  const texts = [...document.querySelectorAll('input, textarea')].map((i) => i.value || '');
  texts.push(document.body ? document.body.innerText : '');
  for (const t of texts) {
    const m = re.exec(t);
    if (m) { done = true; bar('✓ Clé de flux trouvée : la régie la remplit. Cette fenêtre va se fermer.', true); ipcRenderer.send('key-found', { platform, key: m[1] }); return; }
  }
  bar(platform === 'youtube'
    ? 'La régie : connectez-vous à votre chaîne. Dès que la page « Diffusion » de YouTube Studio s\'affiche, la régie lit la clé de flux toute seule.'
    : 'La régie : connectez-vous, choisissez « Logiciel de diffusion » et « clé de flux permanente » : la régie lit la clé toute seule.');
}
setInterval(scan, 1000);
