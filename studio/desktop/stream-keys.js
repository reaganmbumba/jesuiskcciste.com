/**
 * « Se connecter et récupérer la clé » (onglet Diffusion) : ouvre YouTube Studio ou Facebook Live Producer
 * dans une fenêtre de la régie ; la personne se connecte elle-même, et preload-cles.js lit la clé de flux
 * affichée sur la page. La clé reste sur ce PC (rangée dans les réglages de la régie, comme si on l'avait collée).
 */
const path = require('node:path');
const { BrowserWindow } = require('electron');

const PAGES = {
  youtube: 'https://www.youtube.com/live_dashboard', // redirige vers YouTube Studio › Diffusion de la chaîne connectée
  facebook: 'https://www.facebook.com/live/producer/',
};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
let open = null;

function register(ipcMain, { send, parent }) {
  ipcMain.handle('key-fetch', (_e, platform) => {
    if (!PAGES[platform]) return { ok: false };
    if (open && !open.isDestroyed()) open.destroy();
    const w = new BrowserWindow({
      parent: parent(), width: 1100, height: 800, title: platform === 'youtube' ? 'YouTube Studio : clé de flux' : 'Facebook : clé de flux',
      autoHideMenuBar: true,
      webPreferences: { preload: path.join(__dirname, 'preload-cles.js'), partition: 'persist:comptes', contextIsolation: true, sandbox: false, additionalArguments: ['--kcc-platform=' + platform] },
    });
    open = w;
    w.webContents.setUserAgent(UA);
    w.webContents.setWindowOpenHandler(({ url }) => { w.loadURL(url); return { action: 'deny' }; });
    w.on('closed', () => { if (open === w) open = null; });
    w.loadURL(process.env.KCC_TEST_KEY_PAGE || PAGES[platform]);
    return { ok: true };
  });
  ipcMain.on('key-found', (e, m) => {
    if (!open || e.sender !== open.webContents) return;
    const key = String(m.key || '').trim();
    if (!/^[\w?=&.-]{8,300}$/.test(key)) return;
    send('stream-key', { platform: m.platform, key });
    const w = open; open = null; setTimeout(() => { if (!w.isDestroyed()) w.close(); }, 1200);
  });
}
module.exports = { register };
