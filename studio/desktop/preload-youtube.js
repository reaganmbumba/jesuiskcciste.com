// Fenêtre cachée « YouTube » de la régie : capture la vidéo de la page et l'envoie à la régie (WebRTC local).
const { ipcRenderer, webFrame } = require('electron');

let pc = null, current = null, sent = 0;
const toRegie = (m) => ipcRenderer.send('ytsrc-from-page', m);

// lecteur YouTube : meilleure qualité, lecture, pas de sous-titres (dans le monde de la page)
function tunePlayer() {
  webFrame.executeJavaScript(`(() => { const p = document.getElementById('movie_player'); if (!p) return;
    try { p.setPlaybackQualityRange && p.setPlaybackQualityRange('hd1080', 'hd1080'); p.unloadModule && p.unloadModule('captions'); p.playVideo && p.playVideo(); } catch (e) {} })()`).catch(() => {});
}

async function connect(video) {
  if (pc) { try { pc.close(); } catch {} pc = null; }
  current = video;
  const stream = video.captureStream ? video.captureStream() : null;
  if (!stream) { toRegie({ type: 'error', error: 'Capture de la vidéo impossible.' }); return; }
  for (const t of stream.getVideoTracks()) t.contentHint = 'detail'; // garder la définition
  pc = new RTCPeerConnection({ iceServers: [] });
  const add = () => { for (const t of stream.getTracks()) if (!pc.getSenders().some((s) => s.track === t)) pc.addTrack(t, stream); };
  add();
  stream.onaddtrack = () => { add(); negotiate(); };
  pc.onicecandidate = (e) => { if (e.candidate) toRegie({ type: 'ice', candidate: e.candidate.toJSON() }); };
  for (const s of pc.getSenders()) if (s.track && s.track.kind === 'video') { const p = s.getParameters(); (p.encodings || []).forEach((x) => { x.maxBitrate = 14_000_000; }); p.degradationPreference = 'maintain-resolution'; s.setParameters(p).catch(() => {}); }
  await negotiate();
}
async function negotiate() {
  if (!pc) return;
  await pc.setLocalDescription(await pc.createOffer());
  toRegie({ type: 'offer', sdp: pc.localDescription.sdp, title: document.title.replace(/ - YouTube$/, '') });
}
ipcRenderer.on('ytsrc-to-page', async (_e, m) => {
  if (!pc) return;
  if (m.type === 'answer') await pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {});
  else if (m.type === 'ice') await pc.addIceCandidate(m.candidate).catch(() => {});
  else if (m.type === 'play') { current?.play().catch(() => {}); }
  else if (m.type === 'pause') current?.pause();
  else if (m.type === 'restart') { if (current) { current.currentTime = 0; current.play().catch(() => {}); } }
});

// la page change parfois d'élément vidéo (publicité, direct relancé) : on suit
setInterval(() => {
  const v = document.querySelector('video.html5-main-video') || document.querySelector('video');
  if (v && v !== current && v.readyState >= 2) connect(v);
  if (v && v.paused && !v.ended && Date.now() - sent > 4000) { sent = Date.now(); tunePlayer(); }
  if (current) toRegie({ type: 'state', paused: current.paused, time: current.currentTime, duration: Number.isFinite(current.duration) ? current.duration : 0 });
}, 1000);
window.addEventListener('DOMContentLoaded', () => setTimeout(tunePlayer, 1500));
