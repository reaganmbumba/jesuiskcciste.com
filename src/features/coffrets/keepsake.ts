import { findOccasion, findVerse, midName, triOf, verseLabel, type GiftBoxData, type Locale3 } from '@/content/coffrets';

/** Image souvenir du coffret et petits outils de dessin partagés avec la vidéo du statut. */

const mid = midName;

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(-2).map((w) => w[0]?.toUpperCase() ?? '').join('');

export const SERIF = '"Fraunces Variable", Georgia, serif';
export const SANS = '"Plus Jakarta Sans Variable", system-ui, sans-serif';

export async function loadImage(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    await img.decode();
    return img;
  } catch {
    return null;
  }
}

export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Fond dessiné à la main pour l’image souvenir (1080 × 1350, sans les textes qui changent),
 * par ex. '/images/coffret/fond-souvenir.png'. Vide : fond dessiné par le site.
 * Zones laissées libres : titre y 90-150, photo ronde centre (540, 330) rayon 184,
 * « Paix à toi » y 545-625, nom y 640-720, verset y 760-1100, signature y 1110-1170, pied y 1220-1270.
 */
export const KEEPSAKE_BACKGROUND = '';

/** Image souvenir 1080 × 1350 (statut WhatsApp, Facebook). */
export async function drawKeepsake(canvas: HTMLCanvasElement, box: GiftBoxData, l: Locale3) {
  const W = 1080; const H = 1350;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  try { await document.fonts?.ready; } catch { /* polices du système */ }
  const serif = '"Fraunces Variable", Georgia, serif';
  const sans = '"Plus Jakarta Sans Variable", system-ui, sans-serif';
  const custom = KEEPSAKE_BACKGROUND ? await loadImage(KEEPSAKE_BACKGROUND) : null;
  const gold = ctx.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, '#F3E3BB'); gold.addColorStop(0.5, '#C49643'); gold.addColorStop(1, '#E5C680');
  if (custom) {
    ctx.drawImage(custom, 0, 0, W, H);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0E1830'); bg.addColorStop(1, '#1D2C52');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.2 + Math.random() * 0.6;
      ctx.fillStyle = '#F3E3BB';
      ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 2.4 + 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = gold; ctx.lineWidth = 6; ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.lineWidth = 2; ctx.strokeRect(54, 54, W - 108, H - 108);
  }

  const occ = findOccasion(box.occasion);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E5C680';
  ctx.font = `600 34px ${sans}`;
  ctx.fillText(triOf(occ.headline, l).toUpperCase(), W / 2, 125);

  // Photo dans un cadre doré.
  const cx = W / 2; const cy = 330; const R = 170;
  ctx.beginPath(); ctx.arc(cx, cy, R + 14, 0, Math.PI * 2); ctx.fillStyle = gold; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = '#1D2C52'; ctx.fill();
  let drew = false;
  if (box.photoUrl) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = box.photoUrl;
      await img.decode();
      const s = Math.max((R * 2) / img.naturalWidth, (R * 2) / img.naturalHeight) || 1;
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(img, cx - (img.naturalWidth * s) / 2, cy - (img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
      ctx.restore();
      drew = true;
    } catch { /* photo illisible : initiales */ }
  }
  if (!drew) {
    ctx.fillStyle = '#F3E3BB'; ctx.font = `600 150px ${serif}`; ctx.textBaseline = 'middle';
    ctx.fillText(initials(box.recipient) || '♥', cx, cy + 8); ctx.textBaseline = 'alphabetic';
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 76px ${serif}`;
  const hello = triOf(['Paix à toi,', 'Peace be with you,', 'Paz para ti,'], l);
  ctx.fillText(hello, W / 2, 610);
  ctx.fillStyle = '#F3E3BB';
  let size = 84;
  ctx.font = `600 ${size}px ${serif}`;
  while (ctx.measureText(`${box.recipient} !`).width > W - 180 && size > 44) { size -= 4; ctx.font = `600 ${size}px ${serif}`; }
  ctx.fillText(l === 'fr' ? `${box.recipient} !` : `${box.recipient}!`, W / 2, 700);

  const verse = findVerse(box.verseRef);
  let y = 800;
  if (verse) {
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.font = `italic 400 36px ${serif}`;
    let lines = wrapLines(ctx, `« ${triOf(verse.text, l)} »`, W - 220);
    if (lines.length > 6) { lines = lines.slice(0, 6); lines[5] = `${lines[5].replace(/[\s,;:.!?»]*$/, '')}… »`; }
    for (const line of lines) { ctx.fillText(line, W / 2, y); y += 48; }
    ctx.fillStyle = '#E5C680'; ctx.font = `600 32px ${sans}`;
    ctx.fillText(verseLabel(verse, l), W / 2, y + 10);
    y += 60;
  }
  if (box.sender) {
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = `400 34px ${sans}`;
    ctx.fillText(triOf([`Avec amour, ${mid(box.sender)}`, `With love, ${mid(box.sender)}`, `Com amor, ${mid(box.sender)}`], l), W / 2, Math.min(y + 30, H - 160));
  }
  ctx.fillStyle = '#E5C680'; ctx.font = `700 30px ${sans}`;
  ctx.fillText('Je suis KCCiste · jesuiskcciste.com', W / 2, H - 92);
}
