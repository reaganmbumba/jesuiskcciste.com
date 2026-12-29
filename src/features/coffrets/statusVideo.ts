import { findOccasion, findVerse, midName, triOf, verseLabel, type GiftBoxData, type Locale3 } from '@/content/coffrets';
import { SANS, SERIF, drawKeepsake, initials, loadImage, wrapLines } from './keepsake';

/**
 * Vidéo verticale du coffret pour le statut WhatsApp (720 × 1280), faite sur le téléphone :
 * titre → « Paix à toi » + photo → verset → 3 vœux → mot personnel → image souvenir,
 * avec la musique douce et le vocal de celui qui offre. MP4 quand le navigateur le sait, sinon WebM.
 */

export const GIFT_MUSIC = '/audio/coffret-musique.mp3';
const W = 720;
const H = 1280;
const MAX_SECONDS = 58;

export interface StatusVideo { blob: Blob; ext: 'mp4' | 'webm'; seconds: number }

export function canMakeStatusVideo(): boolean {
  return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function' && typeof AudioContext !== 'undefined';
}

function pickMime(): { mime: string; ext: 'mp4' | 'webm' } | null {
  const list: [string, 'mp4' | 'webm'][] = [
    ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'mp4'], ['video/mp4;codecs=avc1,mp4a', 'mp4'], ['video/mp4', 'mp4'],
    ['video/webm;codecs=vp9,opus', 'webm'], ['video/webm;codecs=vp8,opus', 'webm'], ['video/webm', 'webm'],
  ];
  for (const [mime, ext] of list) if (MediaRecorder.isTypeSupported?.(mime)) return { mime, ext };
  return null;
}

async function decode(ac: AudioContext, url: string | null): Promise<AudioBuffer | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await ac.decodeAudioData(await res.arrayBuffer());
  } catch {
    return null; // format que le navigateur ne lit pas (amr…) : la vidéo garde la musique
  }
}

type Scene = { d: number; draw: (ctx: CanvasRenderingContext2D, t: number, k: number) => void };

const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

/** Prépare la vidéo (dure le temps de la vidéo). `audioContext` doit être créé pendant le toucher. */
export async function makeStatusVideo(box: GiftBoxData, l: Locale3, ac: AudioContext, onProgress: (p: number) => void): Promise<StatusVideo> {
  const fmt = pickMime();
  if (!fmt) throw new Error('unsupported');
  const tt = (fr: string, en: string, pt: string) => triOf([fr, en, pt], l);
  try { await document.fonts?.ready; } catch { /* polices du système */ }

  const [photo, music, voice] = await Promise.all([loadImage(box.photoUrl), decode(ac, GIFT_MUSIC), decode(ac, box.audioUrl)]);
  const keepCanvas = document.createElement('canvas');
  await drawKeepsake(keepCanvas, box, l);

  const occ = findOccasion(box.occasion);
  const verse = findVerse(box.verseRef) ?? findVerse(occ.verses[0]);
  const stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2 + 0.5, p: Math.random() * 6 }));

  const background = (ctx: CanvasRenderingContext2D, time: number) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#060C1A'); g.addColorStop(1, '#1C3157');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#F3E3BB';
    for (const s of stars) {
      ctx.globalAlpha = 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(time * 1.5 + s.p));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const text = (ctx: CanvasRenderingContext2D, s: string, y: number, font: string, color: string) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(s, W / 2, y);
  };
  const lines = (ctx: CanvasRenderingContext2D, s: string, y: number, font: string, color: string, lh: number, max = 9) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center';
    let ls = wrapLines(ctx, s, W - 130);
    if (ls.length > max) { ls = ls.slice(0, max); ls[max - 1] = `${ls[max - 1]}…`; }
    ls.forEach((line, i) => ctx.fillText(line, W / 2, y + i * lh));
    return y + ls.length * lh;
  };
  const card = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  };

  const scenes: Scene[] = [
    { d: 3.5, draw: (ctx, t) => {
      const k = ease(t / 0.8);
      ctx.globalAlpha = k;
      text(ctx, tt('UN COFFRET POUR TOI', 'A GIFT BOX FOR YOU', 'UM COFRE PARA TI'), 300, `600 30px ${SANS}`, '#E5C680');
      text(ctx, box.recipient, 380, `600 64px ${SERIF}`, '#F7EDD3');
      // Coffret qui s’ouvre.
      const open = ease((t - 1.6) / 0.9);
      ctx.save(); ctx.translate(W / 2, 760 + Math.sin(t * 3) * 6);
      const lid = ctx.createLinearGradient(0, -150, 0, -90);
      lid.addColorStop(0, '#EFDBA8'); lid.addColorStop(1, '#C49643');
      card(ctx, -190, -70, 380, 260, 18, '#13223F');
      ctx.strokeStyle = '#E5C680'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-190, -70, 380, 260, 18); ctx.stroke();
      ctx.fillStyle = '#E5C680'; ctx.fillRect(-24, -70, 48, 260);
      ctx.save(); ctx.translate(0, -open * 260); ctx.rotate(-open * 0.5); ctx.globalAlpha = k * (1 - open);
      ctx.fillStyle = lid; ctx.beginPath(); ctx.roundRect(-205, -140, 410, 76, 14); ctx.fill();
      ctx.restore();
      ctx.globalAlpha = k;
      ctx.beginPath(); ctx.arc(0, 60, 52, 0, Math.PI * 2); ctx.fillStyle = '#0E1830'; ctx.fill(); ctx.strokeStyle = '#EFDBA8'; ctx.stroke();
      ctx.font = `600 38px ${SERIF}`; ctx.fillStyle = '#EFDBA8'; ctx.textAlign = 'center'; ctx.fillText(initials(box.recipient) || '♥', 0, 74);
      if (open > 0) { ctx.globalAlpha = open * 0.6; const g = ctx.createRadialGradient(0, -80, 10, 0, -80, 300); g.addColorStop(0, '#F7EDD3'); g.addColorStop(1, 'rgba(247,237,211,0)'); ctx.fillStyle = g; ctx.fillRect(-320, -400, 640, 640); }
      ctx.restore();
      ctx.globalAlpha = 1;
    } },
    { d: 5, draw: (ctx, t) => {
      const k = ease(t / 0.8);
      ctx.globalAlpha = k;
      const cx = W / 2; const cy = 470; const R = 200 * (0.85 + 0.15 * k);
      const gold = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      gold.addColorStop(0, '#F7EDD3'); gold.addColorStop(0.5, '#C49643'); gold.addColorStop(1, '#E5C680');
      ctx.beginPath(); ctx.arc(cx, cy, R + 12, 0, Math.PI * 2); ctx.fillStyle = gold; ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
      if (photo) {
        const s = Math.max((R * 2) / photo.naturalWidth, (R * 2) / photo.naturalHeight);
        ctx.drawImage(photo, cx - (photo.naturalWidth * s) / 2, cy - (photo.naturalHeight * s) / 2, photo.naturalWidth * s, photo.naturalHeight * s);
      } else { ctx.fillStyle = '#13223F'; ctx.fillRect(cx - R, cy - R, R * 2, R * 2); text(ctx, initials(box.recipient) || '♥', cy + 40, `600 120px ${SERIF}`, '#EFDBA8'); }
      ctx.restore();
      text(ctx, tt('Paix à toi,', 'Peace be with you,', 'Paz para ti,'), 800, `600 58px ${SERIF}`, '#FFFFFF');
      text(ctx, l === 'fr' ? `${box.recipient} !` : `${box.recipient}!`, 880, `600 62px ${SERIF}`, '#EFDBA8');
      text(ctx, triOf(occ.headline, l), 970, `600 32px ${SANS}`, '#E5C680');
      ctx.globalAlpha = 1;
    } },
  ];
  if (verse) scenes.push({ d: 7, draw: (ctx, t) => {
    const k = ease(t / 0.8);
    ctx.globalAlpha = k;
    text(ctx, tt('L’ÉTERNEL A UNE PAROLE POUR TOI', 'THE ETERNAL HAS A WORD FOR YOU', 'O ETERNO TEM UMA PALAVRA PARA TI'), 260, `600 26px ${SANS}`, '#E5C680');
    card(ctx, 50, 320 + (1 - k) * 40, W - 100, 640, 34, '#FCF8EE');
    const end = lines(ctx, `« ${triOf(verse.text, l)} »`, 420 + (1 - k) * 40, `italic 400 38px ${SERIF}`, '#0E1830', 56, 9);
    text(ctx, verseLabel(verse, l).toUpperCase(), end + 30, `700 28px ${SANS}`, '#7F5E26');
    ctx.globalAlpha = 1;
  } });
  if (box.wishes.length) scenes.push({ d: 2 + box.wishes.length * 2, draw: (ctx, t) => {
    text(ctx, tt('MES VŒUX POUR TOI', 'MY WISHES FOR YOU', 'OS MEUS VOTOS PARA TI'), 230, `600 30px ${SANS}`, '#E5C680');
    box.wishes.forEach((w, i) => {
      const k = ease((t - 0.6 - i * 1.6) / 0.7);
      if (k <= 0) return;
      ctx.globalAlpha = k;
      const y = 300 + i * 300 + (1 - k) * 50;
      card(ctx, 60, y, W - 120, 250, 28, '#FFFFFF');
      ctx.save(); ctx.beginPath(); ctx.arc(W / 2, y, 30, 0, Math.PI * 2); ctx.fillStyle = '#E5C680'; ctx.fill(); ctx.restore();
      text(ctx, String(i + 1), y + 11, `700 30px ${SANS}`, '#0E1830');
      ctx.font = `600 32px ${SANS}`;
      const ls = wrapLines(ctx, w, W - 200).slice(0, 4);
      const top = y + 125 - ((ls.length - 1) * 44) / 2 + 10;
      ls.forEach((line, j) => text(ctx, line, top + j * 44, `600 32px ${SANS}`, '#0E1830'));
      ctx.globalAlpha = 1;
    });
  } });
  if (box.word) scenes.push({ d: 6, draw: (ctx, t) => {
    const k = ease(t / 0.8);
    ctx.globalAlpha = k;
    card(ctx, 50, 260, W - 100, 760, 34, '#FCF8EE');
    text(ctx, tt('UN MOT POUR TOI', 'A WORD FOR YOU', 'UMA PALAVRA PARA TI'), 340, `700 26px ${SANS}`, '#7F5E26');
    const end = lines(ctx, box.word, 420, `400 36px ${SERIF}`, '#0E1830', 52, 10);
    if (box.sender) text(ctx, box.sender, end + 40, `italic 400 36px ${SERIF}`, '#7F5E26');
    ctx.globalAlpha = 1;
  } });
  scenes.push({ d: 5, draw: (ctx, t) => {
    const k = ease(t / 0.8);
    ctx.globalAlpha = k;
    const w = W - 80; const h = (w * 1350) / 1080;
    ctx.drawImage(keepCanvas, 40, 120 + (1 - k) * 30, w, h);
    text(ctx, tt('Offre un coffret : jesuiskcciste.com/coffret', 'Give a gift box: jesuiskcciste.com/coffret', 'Oferece um cofre: jesuiskcciste.com/coffret'), 120 + h + 70, `600 28px ${SANS}`, '#E5C680');
    ctx.globalAlpha = 1;
  } });

  // Le vocal joue pendant la vidéo : si elle est plus longue, la dernière image reste à l’écran.
  const base = scenes.reduce((a, s) => a + s.d, 0);
  const voiceStart = 1.2;
  const total = Math.min(MAX_SECONDS, Math.max(base, voice ? voiceStart + voice.duration + 1 : 0));
  scenes[scenes.length - 1].d += Math.max(0, total - base);

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const dest = ac.createMediaStreamDestination();
  const now = ac.currentTime + 0.25;
  if (music) {
    const src = ac.createBufferSource(); src.buffer = music; src.loop = true;
    const g = ac.createGain();
    const low = voice ? 0.12 : 0.5;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.5, now + 1);
    if (voice) { g.gain.linearRampToValueAtTime(low, now + voiceStart); g.gain.setValueAtTime(low, now + voiceStart + voice.duration); g.gain.linearRampToValueAtTime(0.5, now + voiceStart + voice.duration + 0.8); }
    g.gain.setValueAtTime(g.gain.value, now + total - 1.5); g.gain.linearRampToValueAtTime(0, now + total);
    src.connect(g).connect(dest); src.start(now); src.stop(now + total + 0.2);
  }
  if (voice) {
    const src = ac.createBufferSource(); src.buffer = voice;
    src.connect(dest); src.start(now + voiceStart);
  }

  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const rec = new MediaRecorder(stream, { mimeType: fmt.mime, videoBitsPerSecond: 3_000_000, audioBitsPerSecond: 128_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });

  const frame = (time: number) => {
    background(ctx, time);
    let acc = 0;
    for (const s of scenes) {
      if (time < acc + s.d || s === scenes[scenes.length - 1]) { s.draw(ctx, time - acc, 0); break; }
      acc += s.d;
    }
  };
  frame(0);
  // Attendre le début de l’audio pour que l’image et le son partent ensemble.
  while (ac.currentTime < now) await new Promise((r) => setTimeout(r, 10));
  rec.start(500);
  await new Promise<void>((resolve) => {
    const tick = () => {
      const time = ac.currentTime - now;
      frame(time);
      onProgress(Math.min(1, time / total));
      if (time >= total) { resolve(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  return { blob: new Blob(chunks, { type: fmt.mime.split(';')[0] }), ext: fmt.ext, seconds: Math.round(total) };
}

export const statusShareText = (box: GiftBoxData, l: Locale3) =>
  triOf([`Merci ${midName(box.sender) || ''} pour ce coffret !`.replace('  ', ' '), `Thank you ${midName(box.sender) || ''} for this gift box!`.replace('  ', ' '), `Obrigado ${midName(box.sender) || ''} por este cofre!`.replace('  ', ' ')], l)
  + '\nJe suis KCCiste · https://jesuiskcciste.com/coffret';
