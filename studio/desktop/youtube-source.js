/**
 * Source « YouTube » de la régie : une vidéo ou un direct YouTube joué dans une fenêtre cachée,
 * dont l'image et le son sont passés à la régie par une liaison WebRTC locale (sans internet entre les deux).
 * La fenêtre cachée charge la page YouTube normale ; preload-youtube.js y capture la vidéo.
 */
const path = require('node:path');
const { BrowserWindow, session } = require('electron');
const { youtubeVideoId } = require('./extras');

const wins = new Map(); // id de la source -> fenêtre

function register(ipcMain, { send }) {
  let cookies = false;
  ipcMain.handle('ytsrc-open', async (_e, srcId, input) => {
    if (!cookies) { // page de consentement de YouTube évitée (comme pour la lecture du chat)
      cookies = true;
      const ses = session.fromPartition('persist:youtube-source');
      for (const c of [{ name: 'CONSENT', value: 'YES+1' }, { name: 'SOCS', value: 'CAI' }]) await ses.cookies.set({ url: 'https://www.youtube.com', domain: '.youtube.com', path: '/', secure: true, ...c }).catch(() => {});
    }
    srcId = String(srcId).slice(0, 40);
    const test = process.env.KCC_TEST_YT_PAGE; // essais hors ligne : une page locale avec une vidéo
    const vid = youtubeVideoId(input);
    if (!vid && !test) return { ok: false, error: 'Lien YouTube non reconnu. Collez le lien de la vidéo ou du direct (youtube.com/watch?v=… ou youtu.be/…).' };
    close(srcId);
    const w = new BrowserWindow({
      show: false, width: 1920, height: 1080, title: 'YouTube (régie)',
      webPreferences: { preload: path.join(__dirname, 'preload-youtube.js'), partition: 'persist:youtube-source', backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required', contextIsolation: true, sandbox: false },
    });
    w.webContents.setAudioMuted(true); // le son passe par la régie (table de mixage), pas par les haut-parleurs
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    wins.set(srcId, w);
    w.on('closed', () => { if (wins.get(srcId) === w) wins.delete(srcId); send('ytsrc', { id: srcId, type: 'closed' }); });
    w.webContents.on('did-fail-load', (_ev, code, desc) => send('ytsrc', { id: srcId, type: 'error', error: 'YouTube injoignable (' + desc + ')' }));
    w.loadURL(test || `https://www.youtube.com/watch?v=${vid}`, { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' });
    return { ok: true, videoId: vid || 'essai' };
  });
  // signalisation WebRTC : fenêtre YouTube ⇄ régie
  ipcMain.on('ytsrc-from-page', (e, m) => {
    for (const [id, w] of wins) if (w.webContents === e.sender) send('ytsrc', { ...m, id });
  });
  ipcMain.handle('ytsrc-to-page', (_e, id, m) => { const w = wins.get(String(id)); if (w && !w.isDestroyed()) w.webContents.send('ytsrc-to-page', m); return !!w; });
  ipcMain.handle('ytsrc-close', (_e, id) => { close(String(id)); return true; });
}
function close(id) { const w = wins.get(id); wins.delete(id); if (w && !w.isDestroyed()) w.destroy(); }
function closeAll() { for (const id of [...wins.keys()]) close(id); }

module.exports = { register, closeAll };
