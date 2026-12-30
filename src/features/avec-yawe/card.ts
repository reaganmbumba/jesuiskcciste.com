import { AVEC_YAWE_YEAR, TOPIC_VERSES, type Tri } from '@/content/annee-avec-yawe';
import { SANS, SERIF } from '@/features/coffrets/keepsake';

export type L = 0 | 1 | 2;
export interface AvecYaweCard { name: string; parish: string; blessing: string; promise: string; verse: string }

const tri = (t: Tri, l: L) => t[l];

/** Coupe aux espaces ordinaires seulement : l’espace insécable garde « et » collés au texte. */
function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const w of text.split(/[ \t\n]+/).filter(Boolean)) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Mulberry32 : mêmes étoiles pour le même nom (la carte ne « saute » pas à chaque dessin). */
function seeded(seedText: string) {
  let a = [...seedText].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 2027);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Écrit un texte centré sur plusieurs lignes en réduisant la police si besoin ; renvoie le bas du bloc. */
function block(ctx: CanvasRenderingContext2D, text: string, y: number, opts: { font: (px: number) => string; size: number; min: number; maxLines: number; width: number; lh: number; color: string }) {
  let size = opts.size;
  let lines: string[] = [];
  for (; size >= opts.min; size -= 2) {
    ctx.font = opts.font(size);
    lines = wrapLines(ctx, text, opts.width);
    if (lines.length <= opts.maxLines) break;
  }
  if (lines.length > opts.maxLines) {
    lines = lines.slice(0, opts.maxLines);
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[\s.,;:!?]*$/, '')}…`;
  }
  ctx.fillStyle = opts.color;
  const lh = size * opts.lh;
  lines.forEach((line, i) => ctx.fillText(line, 540, y + size + i * lh));
  return y + size + (lines.length - 1) * lh + size * 0.35;
}

/** Carte verticale 1080 × 1920 (statut WhatsApp). */
export async function drawAvecYaweCard(canvas: HTMLCanvasElement, card: AvecYaweCard, l: L) {
  const W = 1080; const H = 1920;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  try { await document.fonts?.ready; } catch { /* polices du système */ }
  const rnd = seeded(card.name || 'kcc');

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#060C1A'); bg.addColorStop(0.55, '#13223F'); bg.addColorStop(1, '#0A1226');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // Lueur dorée derrière « 2027 ».
  const glow = ctx.createRadialGradient(W / 2, 430, 20, W / 2, 430, 520);
  glow.addColorStop(0, 'rgba(229,198,128,.38)'); glow.addColorStop(1, 'rgba(229,198,128,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, 1000);
  for (let i = 0; i < 140; i++) {
    ctx.globalAlpha = 0.15 + rnd() * 0.65;
    ctx.fillStyle = rnd() > 0.8 ? '#A9C1EA' : '#F3E3BB';
    ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, rnd() * 2.6 + 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  const gold = ctx.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, '#F3E3BB'); gold.addColorStop(0.5, '#C49643'); gold.addColorStop(1, '#E5C680');
  ctx.strokeStyle = gold; ctx.lineWidth = 6; ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.lineWidth = 2; ctx.strokeRect(60, 60, W - 120, H - 120);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#E5C680';
  ctx.font = `700 30px ${SANS}`;
  ctx.fillText(tri(['JE SUIS KCCISTE · MON ENGAGEMENT', 'JE SUIS KCCISTE · MY COMMITMENT', 'JE SUIS KCCISTE · O MEU COMPROMISSO'], l), W / 2, 150);

  // « 2027 » doré en relief.
  ctx.font = `600 250px ${SERIF}`;
  ctx.fillStyle = '#7F5E26'; ctx.fillText(String(AVEC_YAWE_YEAR), W / 2 + 6, 440 + 8);
  const g2 = ctx.createLinearGradient(0, 240, 0, 450);
  g2.addColorStop(0, '#FCF8EE'); g2.addColorStop(0.45, '#E5C680'); g2.addColorStop(1, '#A67B30');
  ctx.fillStyle = g2; ctx.fillText(String(AVEC_YAWE_YEAR), W / 2, 440);
  ctx.font = `italic 400 92px ${SERIF}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(tri(['avec Yawe', 'with Yawe', 'com Yawe'], l), W / 2, 560);

  // Nom et paroisse.
  let y = 640;
  ctx.fillStyle = 'rgba(255,255,255,.65)';
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText(tri(['Moi,', 'I,', 'Eu,'], l), W / 2, y + 30);
  y = block(ctx, card.name, y + 46, { font: (px) => `600 ${px}px ${SERIF}`, size: 76, min: 48, maxLines: 2, width: 880, lh: 1.1, color: '#F3E3BB' });
  if (card.parish) {
    y = block(ctx, card.parish, y + 6, { font: (px) => `500 ${px}px ${SANS}`, size: 32, min: 24, maxLines: 1, width: 860, lh: 1.2, color: 'rgba(255,255,255,.7)' });
  }

  // Séparateur.
  const sep = (yy: number) => {
    ctx.strokeStyle = 'rgba(229,198,128,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(380, yy); ctx.lineTo(700, yy); ctx.stroke();
    ctx.fillStyle = '#E5C680'; ctx.beginPath(); ctx.arc(540, yy, 6, 0, Math.PI * 2); ctx.fill();
  };
  y += 44; sep(y); y += 40;

  if (card.blessing) {
    ctx.fillStyle = '#E5C680'; ctx.font = `700 28px ${SANS}`;
    ctx.fillText(tri(['EN 2026, L’ÉTERNEL A FAIT POUR MOI', 'IN 2026, THE ETERNAL DID THIS FOR ME', 'EM 2026, O ETERNO FEZ POR MIM'], l), W / 2, y + 28);
    y = block(ctx, card.blessing, y + 44, { font: (px) => `400 ${px}px ${SANS}`, size: 42, min: 30, maxLines: 3, width: 860, lh: 1.32, color: '#FFFFFF' });
    y += 40;
  }

  ctx.fillStyle = '#E5C680'; ctx.font = `700 28px ${SANS}`;
  ctx.fillText(tri([`POUR ${AVEC_YAWE_YEAR}, JE DIS À L’ÉTERNEL`, `FOR ${AVEC_YAWE_YEAR}, I SAY TO THE ETERNAL`, `PARA ${AVEC_YAWE_YEAR}, DIGO AO ETERNO`], l), W / 2, y + 28);
  y = block(ctx, l === 1 ? `“${card.promise}”` : `«\u00A0${card.promise}\u00A0»`, y + 48, { font: (px) => `italic 500 ${px}px ${SERIF}`, size: 58, min: 38, maxLines: 4, width: 880, lh: 1.25, color: '#FFFFFF' });

  // Verset en bas, au-dessus du pied.
  const v = TOPIC_VERSES[card.verse] ?? TOPIC_VERSES.psa103;
  ctx.font = `italic 400 34px ${SERIF}`;
  const vLines = wrapLines(ctx, v.text[l], 860).slice(0, 4);
  const vBottom = 1700 - vLines.length * 46;
  // Verset au milieu de l’espace libre sous l’engagement.
  const vTop = Math.min(y + Math.max(80, (vBottom - y) / 2), vBottom);
  sep(vTop - 34);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  vLines.forEach((line, i) => ctx.fillText(line, W / 2, vTop + 34 + i * 46));
  ctx.fillStyle = '#E5C680'; ctx.font = `600 28px ${SANS}`;
  ctx.fillText(v.ref[l], W / 2, vTop + 34 + vLines.length * 46 + 12);

  // Pied : invitation.
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = `500 27px ${SANS}`;
  ctx.fillText(tri(['Écris toi aussi ton engagement :', 'Write your commitment too:', 'Escreve também o teu compromisso:'], l), W / 2, 1780);
  ctx.fillStyle = '#F3E3BB'; ctx.font = `700 32px ${SANS}`;
  ctx.fillText('jesuiskcciste.com/2027-avec-yawe', W / 2, 1826);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92));
}
