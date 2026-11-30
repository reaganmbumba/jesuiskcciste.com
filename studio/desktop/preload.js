// Pont entre la fenêtre de la régie et Node (ffmpeg, fichiers, serveur local).
const { contextBridge, ipcRenderer, webUtils } = require('electron');

const on = (ch) => (fn) => { const h = (_e, d) => fn(d); ipcRenderer.on(ch, h); return () => ipcRenderer.off(ch, h); };

contextBridge.exposeInMainWorld('kcc', {
  info: () => ipcRenderer.invoke('info'),
  qr: (text) => ipcRenderer.invoke('qr', text),
  pathFor: (file) => { try { return webUtils.getPathForFile(file) || ''; } catch { return ''; } },
  encoders: () => ipcRenderer.invoke('encoders'),
  screens: () => ipcRenderer.invoke('screens'),
  liveStart: (opts) => ipcRenderer.invoke('live-start', opts),
  liveChunk: (buf) => ipcRenderer.send('live-chunk', buf),
  liveStop: () => ipcRenderer.invoke('live-stop'),
  recStart: () => ipcRenderer.invoke('rec-start'),
  recChunk: (buf) => ipcRenderer.send('rec-chunk', buf),
  recStop: () => ipcRenderer.invoke('rec-stop'),
  openFolder: (p) => ipcRenderer.invoke('open-folder', p),
  openUrl: (u) => ipcRenderer.invoke('open-url', u),
  onLiveStats: on('live-stats'),
  onLiveLog: on('live-log'),
  onLiveExit: on('live-exit'),
  onServerLog: on('server-log'),
  relay: (p, body) => ipcRenderer.invoke('relay', p, body),
  ytChatStart: (input) => ipcRenderer.invoke('yt-chat-start', input),
  ytChatStop: () => ipcRenderer.invoke('yt-chat-stop'),
  onYtChat: on('yt-chat'),
  clipSave: (o) => ipcRenderer.invoke('clip-save', o),
  openClips: () => ipcRenderer.invoke('open-clips'),
  ytSrcOpen: (id, url) => ipcRenderer.invoke('ytsrc-open', id, url),
  ytSrcSend: (id, m) => ipcRenderer.invoke('ytsrc-to-page', id, m),
  ytSrcClose: (id) => ipcRenderer.invoke('ytsrc-close', id),
  onYtSrc: on('ytsrc'),
  keyFetch: (platform) => ipcRenderer.invoke('key-fetch', platform),
  onStreamKey: on('stream-key'),
  keepAwake: (on) => ipcRenderer.invoke('keep-awake', !!on),
});
