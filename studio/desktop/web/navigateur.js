/* Je suis KCCiste Studio — version « navigateur » (un seul fichier HTML, sans installation).
 * Remplace le pont de l'application (window.kcc) par ce que le navigateur sait faire :
 * enregistrement téléchargé dans « Téléchargements », partage d'écran, liens ouverts dans un onglet.
 * Ce qui demande le logiciel (envoi RTMP vers YouTube, téléphones caméras sur le Wi-Fi,
 * télécommande, clips, source YouTube) affiche un message clair.
 */
'use strict';
(() => {
  const SANS = 'Disponible dans le logiciel installé (KCC-Studio-Setup.exe) ou sur jesuiskcciste.com/studio pour le direct.';
  let chunks = [], recName = '';
  const stamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ').replace(':', 'h');
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  let lock = null;
  window.kcc = {
    web: true,
    info: async () => ({ version: 'navigateur', recDir: 'Les enregistrements arrivent dans le dossier « Téléchargements » du PC.', addresses: [], qrs: {}, port: 0, remote: {} }),
    onServerLog() {}, onLiveExit() {}, onLiveStats() {}, onLiveLog() {},
    encoders: async () => ['libx264'],
    openUrl: (u) => window.open(u, '_blank', 'noopener'),
    openFolder: () => toast('Ouvrez le dossier « Téléchargements » du PC.', '', 5000),
    openClips: () => {},
    liveStart: async () => ({ ok: false, error: 'Le direct vers YouTube ne part pas d\'un simple fichier HTML. ' + SANS }),
    liveChunk() {}, liveStop: async () => {},
    recStart: async () => { chunks = []; recName = `Je suis KCCiste ${stamp()}.webm`; return recName; },
    recChunk: (buf) => { chunks.push(buf); },
    recStop: async () => { const b = new Blob(chunks, { type: 'video/webm' }); chunks = []; if (b.size) download(b, recName); return b.size ? recName : ''; },
    keepAwake: async (on) => { try { if (on && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); else if (lock) { await lock.release(); lock = null; } } catch {} },
  };
})();
