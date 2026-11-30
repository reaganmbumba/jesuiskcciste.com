/**
 * Fonctions ajoutées à la régie (côté Node) :
 * - relais vidéo du site pour l'invité à distance (pas de restriction de navigateur ici) ;
 * - commentaires du direct YouTube (lus comme la page « chat » de YouTube, sans clé) ;
 * - clips : les 60 dernières secondes en MP4, et en vertical pour les Shorts.
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const SITE = 'https://jesuiskcciste.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

/* ---------- relais du site ---------- */
async function relay(p, body) {
  if (!['guest', 'watch', 'answer'].includes(p)) return { ok: false, error: 'chemin' };
  try {
    const r = await fetch(`${SITE}/api/live/${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: data.error === 'not-configured' ? 'le relais vidéo du site n\'est pas activé' : (data.detail || data.error || `erreur ${r.status}`) };
    return { ok: true, data };
  } catch (e) { return { ok: false, error: 'pas d\'internet (' + e.message + ')' }; }
}

/* ---------- commentaires YouTube ---------- */
/** Identifiant de la vidéo (11 caractères) à partir d'un lien YouTube (même règle que le site). */
function youtubeVideoId(input) {
  const s = String(input || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let u; try { u = new URL(s); } catch { return null; }
  if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(u.hostname)) return null;
  const v = u.searchParams.get('v'); if (v && /^[\w-]{11}$/.test(v)) return v;
  if (u.hostname.endsWith('youtu.be')) { const id = u.pathname.slice(1, 12); return /^[\w-]{11}$/.test(id) ? id : null; }
  const m = /\/(?:live|embed|shorts)\/([\w-]{11})/.exec(u.pathname); if (m) return m[1];
  return null;
}
/** Lien de chaîne (@nom) → vidéo en direct en ce moment. */
async function liveOfChannel(input) {
  let s = String(input || '').trim();
  if (/^@[\w.-]+$/.test(s)) s = 'https://www.youtube.com/' + s;
  let u; try { u = new URL(s); } catch { return null; }
  if (!/(^|\.)youtube\.com$/.test(u.hostname) || !/^\/(@[\w.-]+|channel\/[\w-]+|c\/[\w.-]+)/.test(u.pathname)) return null;
  const base = 'https://www.youtube.com' + u.pathname.match(/^\/(@[\w.-]+|channel\/[\w-]+|c\/[\w.-]+)/)[0];
  const html = await (await fetch(base + '/live', { headers: { 'User-Agent': UA, 'Accept-Language': 'fr', Cookie: 'CONSENT=YES+1; SOCS=CAI' } })).text();
  const m = /<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/.exec(html) || /"liveStreamabilityRenderer":\{"videoId":"([\w-]{11})"/.exec(html);
  return m ? m[1] : null;
}
/** Extrait l'objet JSON qui suit « marker » dans une page (accolades équilibrées). */
function jsonAfter(html, marker) {
  const i = html.indexOf(marker); if (i < 0) return null;
  const a = html.indexOf('{', i); if (a < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let j = a; j < html.length; j++) {
    const c = html[j];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}') { depth--; if (depth === 0) { try { return JSON.parse(html.slice(a, j + 1)); } catch { return null; } } }
  }
  return null;
}
function nextCont(conts) {
  const c = (conts || [])[0] || {};
  const d = c.invalidationContinuationData || c.timedContinuationData || c.reloadContinuationData || c.liveChatReplayContinuationData;
  return d ? { token: d.continuation, wait: Math.min(Math.max(Number(d.timeoutMs) || 4000, 1500), 10000) } : null;
}
/** Messages lisibles d'une liste d'actions du chat. */
function chatMessages(actions) {
  const out = [];
  for (const a of actions || []) {
    const it = a.addChatItemAction?.item; if (!it) continue;
    const r = it.liveChatTextMessageRenderer || it.liveChatPaidMessageRenderer; if (!r) continue;
    const text = (r.message?.runs || []).map((x) => x.text ?? (x.emoji?.isCustomEmoji ? '' : (x.emoji?.emojiId || ''))).join('').trim();
    const photos = r.authorPhoto?.thumbnails || [];
    out.push({ id: r.id, author: r.authorName?.simpleText || '', text, photo: photos[photos.length - 1]?.url || '', amount: r.purchaseAmountText?.simpleText || '' });
  }
  return out.filter((m) => m.text || m.amount);
}

class YtChat {
  constructor(send) { this.send = send; this.run = 0; }
  stop() { this.run++; clearTimeout(this.t); }
  async start(input) {
    this.stop(); const run = this.run;
    let id = youtubeVideoId(input);
    if (!id) { try { id = await liveOfChannel(input); } catch {} }
    if (!id) return { ok: false, error: 'Lien non reconnu. Collez le lien du direct YouTube (ou l\'adresse @ de la chaîne pendant le direct).' };
    let html;
    try { html = await (await fetch(`https://www.youtube.com/live_chat?is_popout=1&v=${id}`, { headers: { 'User-Agent': UA, 'Accept-Language': 'fr', Cookie: 'CONSENT=YES+1; SOCS=CAI' } })).text(); }
    catch (e) { return { ok: false, error: 'YouTube injoignable : ' + e.message }; }
    const key = (/"INNERTUBE_API_KEY":"([^"]+)"/.exec(html) || [])[1];
    const ver = (/"INNERTUBE_CONTEXT_CLIENT_VERSION":"([^"]+)"/.exec(html) || /"clientVersion":"([\d.]+)"/.exec(html) || [])[1] || '2.20241101.00.00';
    const data = jsonAfter(html, 'ytInitialData');
    const lc = data?.contents?.liveChatRenderer;
    let cont = nextCont(lc?.continuations);
    if (!key || !cont) return { ok: false, error: 'Pas de commentaires pour cette vidéo : le direct a-t-il commencé, et le chat est-il ouvert ?' };
    this.send({ videoId: id, messages: chatMessages(lc.actions) });
    const poll = async () => {
      if (run !== this.run) return;
      try {
        const r = await fetch(`https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=${key}&prettyPrint=false`, {
          method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/json' },
          body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: ver, hl: 'fr' } }, continuation: cont.token }),
        });
        const j = await r.json();
        const c = j?.continuationContents?.liveChatContinuation;
        if (c) { const msgs = chatMessages(c.actions); if (msgs.length) this.send({ messages: msgs }); cont = nextCont(c.continuations) || cont; }
        else if (r.status >= 400) this.send({ error: 'YouTube a refusé la lecture du chat (' + r.status + ').' });
      } catch (e) { this.send({ error: 'Lecture du chat interrompue : ' + e.message }); }
      if (run === this.run) this.t = setTimeout(poll, cont.wait);
    };
    this.t = setTimeout(poll, 1500);
    return { ok: true, videoId: id };
  }
}

/* ---------- clips ---------- */
function ff(ffmpeg, args) {
  return new Promise((ok, ko) => {
    const p = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { windowsHide: true });
    let err = ''; p.stderr.on('data', (d) => { err += d; });
    p.on('error', ko); p.on('close', (c) => (c === 0 ? ok() : ko(new Error(err.trim().split('\n').pop() || 'ffmpeg ' + c))));
  });
}
const stamp = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}h${z(d.getMinutes())}m${z(d.getSeconds())}`; };
/**
 * segments : morceaux WebM autonomes (dans l'ordre), seconds : durée du clip (depuis la fin), size : [largeur, hauteur],
 * vertical : 'flou' (image entière sur fond flou) | 'centre' (recadrée au centre) | '' (pas de Short).
 */
async function saveClip(ffmpeg, dir, segments, seconds, vertical, x264, size) {
  fs.mkdirSync(dir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kcc-clip-'));
  try {
    const ins = segments.map((b, i) => { const f = path.join(tmp, `s${i}.webm`); fs.writeFileSync(f, Buffer.from(b)); return f; });
    const all = path.join(tmp, 'tout.mp4');
    const n = ins.length;
    const [w, h] = size && size[0] > 0 ? [Math.round(size[0] / 2) * 2, Math.round(size[1] / 2) * 2] : [1280, 720];
    const graph = ins.map((_, i) => `[${i}:v]scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2,fps=30,setsar=1[v${i}];[${i}:a]aresample=48000[a${i}]`).join(';') + ';' + ins.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${n}:v=1:a=1[v][a]`;
    await ff(ffmpeg, [...ins.flatMap((f) => ['-i', f]), '-filter_complex', graph, '-map', '[v]', '-map', '[a]', '-c:v', x264, '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', all]);
    const name = `Clip_${stamp()}`;
    const out = path.join(dir, name + '.mp4');
    await ff(ffmpeg, ['-sseof', String(-Math.max(5, seconds)), '-i', all, '-c:v', x264, '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]);
    let short = '';
    if (vertical) {
      short = path.join(dir, name + '_Short_vertical.mp4');
      const vf = vertical === 'centre'
        ? '[0:v]crop=ih*9/16:ih,scale=1080:1920,setsar=1[o]'
        : '[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=24:2,eq=brightness=-0.12[bg];[0:v]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2,setsar=1[o]';
      await ff(ffmpeg, ['-i', out, '-filter_complex', vf, '-map', '[o]', '-map', '0:a?', '-c:v', x264, '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', short]);
    }
    return { ok: true, file: out, short };
  } catch (e) { return { ok: false, error: e.message }; }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

function register(ipcMain, { ffmpeg, clipDir, send }) {
  const chat = new YtChat((d) => send('yt-chat', d));
  ipcMain.handle('relay', (_e, p, body) => relay(String(p), body));
  ipcMain.handle('yt-chat-start', (_e, input) => chat.start(input));
  ipcMain.handle('yt-chat-stop', () => { chat.stop(); return true; });
  ipcMain.handle('clip-save', (_e, o) => saveClip(ffmpeg, clipDir(), o.segments || [], Math.min(180, Number(o.seconds) || 60), ['flou', 'centre'].includes(o.vertical) ? o.vertical : '', 'libx264', [Number(o.width) || 1280, Number(o.height) || 720]));
}

module.exports = { register, youtubeVideoId, jsonAfter, chatMessages, nextCont, saveClip };
