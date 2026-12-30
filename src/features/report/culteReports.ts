import { jsPDF } from 'jspdf';
import { isDemoMode } from '@/config/env';
import { supabase } from '@/lib/supabase';
import type { Locale } from '@/i18n';

/**
 * Comptes rendus des cultes (/compte-rendu, table `culte_reports`, bucket
 * privé `culte-reports`). Le responsable remplit la fiche et ajoute ses
 * photos ; le rapport est enregistré dans la base et l'administration le lit
 * dans /admin/comptes-rendus. Le site fabrique aussi un PDF propre (fiche +
 * photos en annexe), à envoyer par WhatsApp si on le souhaite.
 */

export type ActivityId = 'chorale' | 'quiz' | 'sketch' | 'temoignages' | 'fraternel';
export const ACTIVITY_IDS: ActivityId[] = ['chorale', 'quiz', 'sketch', 'temoignages', 'fraternel'];
export const CULTE_ID = 'cloture-2026';
export const MAX_PHOTOS = 10;
export const BUCKET = 'culte-reports';
/** Numéro WhatsApp de la Conseillerie (celui du formulaire de Reagan). */
export const RECEIVER_WA = '243840238592';

export interface ReportForm {
  province: string;
  place: string;
  youth: string;
  activities: ActivityId[];
  otherActivities: string;
  quizWinner: string;
  wentWell: string;
  difficulties: string;
  suggestions: string;
  senderName: string;
  senderRole: string;
  senderPhone: string;
}

export interface CulteReport extends Omit<ReportForm, 'youth'> {
  id: string;
  culte: string;
  youth: number;
  photoPaths: string[];
  locale: Locale;
  isRead: boolean;
  createdAt: string;
}

/** Photo prête à être envoyée / mise dans le PDF (JPEG redimensionné). */
export interface ReportPhoto { id: string; dataUrl: string; width: number; height: number }

export const emptyForm = (): ReportForm => ({
  province: '', place: '', youth: '', activities: [], otherActivities: '', quizWinner: '',
  wentWell: '', difficulties: '', suggestions: '', senderName: '', senderRole: '', senderPhone: '',
});

export const youthCount = (s: string) => { const n = parseInt(s.replace(/\D/g, ''), 10); return Number.isFinite(n) ? n : 0; };

export type MissingKey = 'province' | 'place' | 'senderName' | 'senderRole';
export function missingFields(f: ReportForm): MissingKey[] {
  const out: MissingKey[] = [];
  if (f.province.trim().length < 2) out.push('province');
  if (f.place.trim().length < 2) out.push('place');
  if (f.senderName.trim().length < 2) out.push('senderName');
  if (f.senderRole.trim().length < 2) out.push('senderRole');
  return out;
}

/* ------------------------------------------------------------------ */
/* Textes (FR / EN / PT)                                                */
/* ------------------------------------------------------------------ */

const FR = {
  youthOrg: 'JEBNM · Conseillerie de la Culture, des Jeux éducatifs et des Loisirs',
  church: 'ÉGLISE BON NOUVEAU MESSAGE (KCC)',
  title: 'COMPTE RENDU DU CULTE DE CLÔTURE 2026',
  s1: 'Où s’est tenu le culte', s2: 'Participation', s3: 'Activités réalisées', s4: 'Appréciation', s5: 'Envoyé par',
  fields: {
    province: 'Province / ville', place: 'Paroisse(s) et lieu', youth: 'Jeunes présents',
    otherActivities: 'Autres activités', quizWinner: 'Équipe gagnante du quiz',
    wentWell: 'Ce qui a bien marché', difficulties: 'Difficultés rencontrées', suggestions: 'Suggestions pour 2027',
    senderName: 'Nom', senderRole: 'Fonction', senderPhone: 'Téléphone',
  },
  activity: { chorale: 'Chorale des jeunes', quiz: 'Quiz biblique', sketch: 'Sketch ou poésie', temoignages: 'Témoignages', fraternel: 'Moment fraternel' } as Record<ActivityId, string>,
  colActivity: 'Activité', colDone: 'Réalisée', yes: 'Oui', no: 'Non', none: '—',
  youthBig: 'jeunes présents', photos: 'PHOTOS DU CULTE', photo: 'Photo',
  page: 'Page', of: 'sur', made: 'Établi le', at: 'à', site: 'jesuiskcciste.com',
  noneChecked: 'Aucune cochée', sentBy: 'Envoyé par', photosAttached: 'photo(s) jointe(s)',
};
type Labels = typeof FR;

const EN: Labels = {
  youthOrg: 'EBNM Youth · Office for Culture, Educational Games and Leisure',
  church: 'GOOD NEW MESSAGE CHURCH (KCC)',
  title: 'REPORT ON THE 2026 CLOSING SERVICE',
  s1: 'Where the service was held', s2: 'Attendance', s3: 'Activities held', s4: 'Assessment', s5: 'Sent by',
  fields: {
    province: 'Province / city', place: 'Parish(es) and venue', youth: 'Young people present',
    otherActivities: 'Other activities', quizWinner: 'Quiz winning team',
    wentWell: 'What went well', difficulties: 'Difficulties encountered', suggestions: 'Suggestions for 2027',
    senderName: 'Name', senderRole: 'Position', senderPhone: 'Phone',
  },
  activity: { chorale: 'Youth choir', quiz: 'Bible quiz', sketch: 'Sketch or poem', temoignages: 'Testimonies', fraternel: 'Fellowship time' },
  colActivity: 'Activity', colDone: 'Held', yes: 'Yes', no: 'No', none: '—',
  youthBig: 'young people present', photos: 'PHOTOS OF THE SERVICE', photo: 'Photo',
  page: 'Page', of: 'of', made: 'Drawn up on', at: 'at', site: 'jesuiskcciste.com',
  noneChecked: 'None ticked', sentBy: 'Sent by', photosAttached: 'photo(s) attached',
};

const PT: Labels = {
  youthOrg: 'JEBNM · Conselho da Cultura, dos Jogos educativos e do Lazer',
  church: 'IGREJA BOA NOVA MENSAGEM (KCC)',
  title: 'RELATÓRIO DO CULTO DE ENCERRAMENTO 2026',
  s1: 'Onde se realizou o culto', s2: 'Participação', s3: 'Atividades realizadas', s4: 'Apreciação', s5: 'Enviado por',
  fields: {
    province: 'Província / cidade', place: 'Paróquia(s) e local', youth: 'Jovens presentes',
    otherActivities: 'Outras atividades', quizWinner: 'Equipa vencedora do quiz',
    wentWell: 'O que correu bem', difficulties: 'Dificuldades encontradas', suggestions: 'Sugestões para 2027',
    senderName: 'Nome', senderRole: 'Função', senderPhone: 'Telefone',
  },
  activity: { chorale: 'Coro dos jovens', quiz: 'Quiz bíblico', sketch: 'Sketch ou poesia', temoignages: 'Testemunhos', fraternel: 'Momento fraterno' },
  colActivity: 'Atividade', colDone: 'Realizada', yes: 'Sim', no: 'Não', none: '—',
  youthBig: 'jovens presentes', photos: 'FOTOS DO CULTO', photo: 'Foto',
  page: 'Página', of: 'de', made: 'Feito a', at: 'às', site: 'jesuiskcciste.com',
  noneChecked: 'Nenhuma marcada', sentBy: 'Enviado por', photosAttached: 'foto(s) em anexo',
};

export const REPORT_LABELS: Record<Locale, Labels> = { fr: FR, en: EN, pt: PT };

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'rapport';
export const reportFileName = (r: Pick<ReportForm, 'province' | 'place'>) => `compte-rendu-culte-cloture-2026-${slug(r.place || r.province)}.pdf`;
export const photoFileName = (r: Pick<ReportForm, 'province' | 'place'>, i: number) => `photo-${String(i + 1).padStart(2, '0')}-${slug(r.place || r.province)}.jpg`;

function stamp(d: Date, locale: Locale) {
  const L = REPORT_LABELS[locale];
  const tag = locale === 'pt' ? 'pt-PT' : locale === 'en' ? 'en-GB' : 'fr-FR';
  return `${d.toLocaleDateString(tag, { day: 'numeric', month: 'long', year: 'numeric' })} ${L.at} ${d.toLocaleTimeString(tag, { hour: '2-digit', minute: '2-digit' })}`;
}

/** Message WhatsApp qui accompagne le rapport. */
export function reportMessage(f: ReportForm, locale: Locale, photoCount: number): string {
  const L = REPORT_LABELS[locale];
  const F = L.fields;
  const acts = f.activities.map((a) => L.activity[a]).join(', ') || L.noneChecked;
  const sep = locale === 'fr' ? ' :' : ':';
  const lines = [`*${L.title}*`, L.youthOrg, '', `*${F.province}${sep}* ${f.province}`, `*${F.place}${sep}* ${f.place}`, `*${F.youth}${sep}* ${youthCount(f.youth)}`, `*${L.s3}${sep}* ${acts}`];
  if (f.otherActivities.trim()) lines.push(`*${F.otherActivities}${sep}* ${f.otherActivities.trim()}`);
  if (f.quizWinner.trim()) lines.push(`*${F.quizWinner}${sep}* ${f.quizWinner.trim()}`);
  for (const k of ['wentWell', 'difficulties', 'suggestions'] as const) if (f[k].trim()) lines.push('', `*${F[k]}${sep}*`, f[k].trim());
  if (photoCount) lines.push('', `*${L.photo}s${sep}* ${photoCount} ${L.photosAttached}`);
  lines.push('', `*${L.sentBy}${sep}* ${f.senderName.trim()} – ${f.senderRole.trim()}`);
  return lines.join('\n');
}

/* ------------------------------------------------------------------ */
/* PDF                                                                  */
/* ------------------------------------------------------------------ */

const RED: [number, number, number] = [184, 69, 42];
const RED_DARK: [number, number, number] = [143, 51, 32];
const INK: [number, number, number] = [27, 26, 23];
const MUTED: [number, number, number] = [107, 98, 91];
const LINE: [number, number, number] = [226, 216, 207];
const SOFT: [number, number, number] = [250, 246, 242];
const GREEN: [number, number, number] = [30, 150, 80];

const PAGE_W = 210;
const PAGE_H = 297;
const M = 16;
const W = PAGE_W - 2 * M;
const BOTTOM = PAGE_H - 17;

export interface BuildOptions { locale: Locale; logo?: string | null; date?: Date }

export function buildReportPdf(f: ReportForm, photos: Pick<ReportPhoto, 'dataUrl' | 'width' | 'height'>[], opts: BuildOptions): jsPDF {
  const L = REPORT_LABELS[opts.locale];
  const F = L.fields;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({ title: `${L.title} · ${f.place}`, creator: 'jesuiskcciste.com' });
  const when = opts.date ?? new Date();
  let y = 0;

  const color = (c: [number, number, number]) => doc.setTextColor(c[0], c[1], c[2]);
  const font = (style: 'normal' | 'bold' | 'italic', size: number) => { doc.setFont('helvetica', style); doc.setFontSize(size); };
  const lineH = (size: number) => size * 0.3528 * 1.38;

  const band = (compact: boolean) => {
    const h = compact ? 22 : 38;
    doc.setFillColor(...RED); doc.rect(0, 0, PAGE_W, h, 'F');
    doc.setFillColor(...RED_DARK); doc.triangle(PAGE_W - 70, 0, PAGE_W, 0, PAGE_W, h, 'F');
    const lx = M;
    if (opts.logo) {
      const s = compact ? 13 : 20;
      doc.setFillColor(255, 255, 255); doc.circle(lx + s / 2, h / 2, s / 2 + 1.2, 'F');
      doc.addImage(opts.logo, 'PNG', lx, h / 2 - s / 2, s, s);
    }
    const tx = opts.logo ? lx + (compact ? 18 : 26) : lx;
    color([255, 255, 255]);
    if (compact) {
      font('bold', 10.5); doc.text(L.title, tx, 10.5);
      font('normal', 7.5); doc.text(L.youthOrg, tx, 15.5);
    } else {
      font('bold', 8.5); doc.text(L.church, tx, 12);
      font('bold', 16.5); doc.text(L.title, tx, 21);
      font('normal', 8.8); doc.text(L.youthOrg, tx, 27.2);
      font('italic', 8.2); doc.text(`${L.made} ${stamp(when, opts.locale)}`, tx, 32.4);
    }
    y = h + 9;
  };
  const newPage = () => { doc.addPage(); band(true); };
  const ensure = (h: number) => { if (y + h > BOTTOM) newPage(); };

  const section = (n: number, title: string, need = 22) => {
    ensure(need);
    doc.setFillColor(...RED); doc.circle(M + 3.6, y + 3.4, 3.6, 'F');
    color([255, 255, 255]); font('bold', 9.5); doc.text(String(n), M + 3.6, y + 4.9, { align: 'center' });
    color(INK); font('bold', 12); doc.text(title, M + 10, y + 5);
    doc.setDrawColor(...LINE); doc.setLineWidth(0.3);
    doc.line(M + 10 + doc.getTextWidth(title) + 3, y + 3.6, PAGE_W - M, y + 3.6);
    y += 10;
  };

  const LAB = 56;
  const measure = (label: string, value: string) => {
    font('normal', 10);
    const v = doc.splitTextToSize(value.trim() || L.none, W - LAB - 6) as string[];
    font('bold', 9.5);
    const l = doc.splitTextToSize(label, LAB - 6) as string[];
    return { v, l, h: Math.max(v.length * lineH(10), l.length * lineH(9.5)) + 5 };
  };
  const row = (label: string, value: string) => {
    const { v, l, h } = measure(label, value);
    if (y + h > BOTTOM) newPage();
    doc.setFillColor(...SOFT); doc.rect(M, y, LAB, h, 'F');
    doc.setDrawColor(...LINE); doc.setLineWidth(0.25);
    doc.rect(M, y, W, h, 'S'); doc.line(M + LAB, y, M + LAB, y + h);
    color(INK); font('bold', 9.5); doc.text(l, M + 3, y + 3.2 + lineH(9.5) * 0.75);
    color(value.trim() ? INK : MUTED); font('normal', 10); doc.text(v, M + LAB + 3, y + 3.2 + lineH(10) * 0.75);
    y += h;
  };
  const block = (items: [string, string][]) => items.reduce((t, [a, b]) => t + measure(a, b).h, 0);

  band(false);

  // 1 · Lieu
  const s1: [string, string][] = [[F.province, f.province], [F.place, f.place]];
  section(1, L.s1, 12 + block(s1));
  s1.forEach(([a, b]) => row(a, b));
  y += 4;

  // 2 · Participation : un grand chiffre
  section(2, L.s2, 34);
  doc.setFillColor(...SOFT); doc.setDrawColor(...LINE); doc.setLineWidth(0.25);
  doc.roundedRect(M, y, W, 20, 3, 3, 'FD');
  doc.setFillColor(...RED); doc.roundedRect(M, y, 4, 20, 2, 2, 'F'); doc.rect(M + 2, y, 2, 20, 'F');
  const n = String(youthCount(f.youth));
  color(RED); font('bold', 26); doc.text(n, M + 12, y + 13.5);
  const nw = doc.getTextWidth(n);
  color(MUTED); font('normal', 11); doc.text(L.youthBig, M + 15 + nw, y + 13);
  y += 24;

  // 3 · Activités
  const extra: [string, string][] = [];
  if (f.otherActivities.trim()) extra.push([F.otherActivities, f.otherActivities]);
  if (f.quizWinner.trim()) extra.push([F.quizWinner, f.quizWinner]);
  const rowH = 8.6;
  section(3, L.s3, 12 + 8 + rowH * ACTIVITY_IDS.length);
  const c2 = 30;
  doc.setFillColor(...INK); doc.rect(M, y, W, 8, 'F');
  color([255, 255, 255]); font('bold', 9);
  doc.text(L.colActivity, M + 3, y + 5.4); doc.text(L.colDone, PAGE_W - M - c2 / 2, y + 5.4, { align: 'center' });
  y += 8;
  ACTIVITY_IDS.forEach((id, i) => {
    const done = f.activities.includes(id);
    if (i % 2 === 1) { doc.setFillColor(...SOFT); doc.rect(M, y, W, rowH, 'F'); }
    doc.setDrawColor(...LINE); doc.setLineWidth(0.25);
    doc.line(M, y + rowH, PAGE_W - M, y + rowH); doc.line(M, y, M, y + rowH); doc.line(PAGE_W - M, y, PAGE_W - M, y + rowH);
    doc.line(PAGE_W - M - c2, y, PAGE_W - M - c2, y + rowH);
    color(INK); font(done ? 'bold' : 'normal', 10); doc.text(`${i + 1}. ${L.activity[id]}`, M + 3, y + 5.7);
    const px = PAGE_W - M - c2 / 2;
    const py = y + rowH / 2;
    if (done) { doc.setFillColor(...GREEN); doc.roundedRect(px - 8, py - 3, 16, 6, 3, 3, 'F'); color([255, 255, 255]); }
    else { doc.setDrawColor(...LINE); doc.roundedRect(px - 8, py - 3, 16, 6, 3, 3, 'S'); color(MUTED); }
    font('bold', 8.5); doc.text(done ? L.yes : L.no, px, py + 1.1, { align: 'center' });
    y += rowH;
  });
  if (extra.length) { y += 3; extra.forEach(([a, b]) => row(a, b)); }
  y += 4;

  // 4 · Appréciation : paragraphes
  const texts = (['wentWell', 'difficulties', 'suggestions'] as const).map((k) => [F[k], f[k].trim()] as const);
  section(4, L.s4, 30);
  texts.forEach(([title, value]) => {
    font('normal', 10);
    const lines = doc.splitTextToSize(value || L.none, W - 8) as string[];
    ensure(12 + Math.min(lines.length, 3) * lineH(10));
    doc.setFillColor(...RED); doc.rect(M, y, 1.4, 5.2, 'F');
    color(RED); font('bold', 10.5); doc.text(title, M + 4, y + 4);
    y += 7;
    color(value ? INK : MUTED); font('normal', 10);
    lines.forEach((l) => { ensure(lineH(10) + 1); doc.text(l, M + 4, y + 2.6); y += lineH(10); });
    y += 3;
  });

  // 5 · Envoyé par
  const s5: [string, string][] = [[F.senderName, f.senderName], [F.senderRole, f.senderRole], ...(f.senderPhone.trim() ? [[F.senderPhone, f.senderPhone] as [string, string]] : [])];
  section(5, L.s5, 12 + block(s5));
  s5.forEach(([a, b]) => row(a, b));

  // Annexe photos : 2 × 2 par page, chaque photo centrée dans sa case
  if (photos.length) {
    newPage();
    color(INK); font('bold', 13); doc.text(`${L.photos} (${photos.length})`, PAGE_W / 2, y + 1, { align: 'center' });
    font('italic', 9.5); color(RED); doc.text(`${f.place} · ${f.province}`, PAGE_W / 2, y + 7, { align: 'center' });
    y += 13;
    const top = y;
    const gap = 6;
    const cw = (W - gap) / 2;
    const ch = (BOTTOM - top - gap) / 2;
    photos.forEach((p, i) => {
      const k = i % 4;
      if (i > 0 && k === 0) { newPage(); }
      const t = i < 4 ? top : y;
      const x = M + (k % 2) * (cw + gap);
      const cy = t + Math.floor(k / 2) * (ch + gap);
      const cap = 8;
      const boxH = ch - cap;
      doc.setFillColor(...SOFT); doc.setDrawColor(...LINE); doc.setLineWidth(0.25);
      doc.roundedRect(x, cy, cw, ch, 2.5, 2.5, 'FD');
      const pad = 2.5;
      const s = Math.min((cw - 2 * pad) / p.width, (boxH - 2 * pad) / p.height);
      const iw = p.width * s;
      const ih = p.height * s;
      doc.addImage(p.dataUrl, 'JPEG', x + (cw - iw) / 2, cy + pad + (boxH - 2 * pad - ih) / 2, iw, ih, undefined, 'FAST');
      color(RED); font('bold', 9); doc.text(`${L.photo} ${i + 1}`, x + cw / 2, cy + boxH + 5, { align: 'center' });
    });
  }

  // Pieds de page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.line(M, PAGE_H - 13, PAGE_W - M, PAGE_H - 13);
    font('normal', 7.5); color(MUTED);
    doc.text(`${L.youthOrg} · ${L.site}`, M, PAGE_H - 8.5);
    doc.text(`${L.page} ${p} ${L.of} ${pages}`, PAGE_W - M, PAGE_H - 8.5, { align: 'right' });
  }
  return doc;
}

/* ------------------------------------------------------------------ */
/* Photos                                                               */
/* ------------------------------------------------------------------ */

export async function compressPhoto(file: Blob, max = 1600, quality = 0.82): Promise<Omit<ReportPhoto, 'id'>> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('image'));
      i.src = url;
    });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * s));
    const height = Math.max(1, Math.round(img.naturalHeight * s));
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return { dataUrl: canvas.toDataURL('image/jpeg', quality), width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'application/octet-stream';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/* ------------------------------------------------------------------ */
/* Base de données                                                      */
/* ------------------------------------------------------------------ */

const db = () => { if (!supabase) throw new Error('Supabase non configuré'); return supabase; };
let demoReports: (CulteReport & { photoData: string[]; pdfUrl: string | null })[] = [];

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
  const r = (Math.random() * 16) | 0;
  return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
}));

/** Enregistre le rapport et ses photos. Renvoie l'identifiant du rapport. */
export const pdfPath = (id: string) => `${id}/rapport.pdf`;

/**
 * Enregistre le rapport, ses photos et son PDF (fait à l'envoi, en français,
 * pour l'administration). Renvoie l'identifiant du rapport. Si le PDF ne peut
 * pas être déposé, le rapport part quand même (l'administration le refait).
 */
export async function submitReport(f: ReportForm, photos: ReportPhoto[], locale: Locale, onProgress?: (done: number, total: number) => void, pdf?: Blob | null): Promise<string> {
  const id = uuid();
  const paths = photos.slice(0, MAX_PHOTOS).map((_, i) => `${id}/${String(i + 1).padStart(2, '0')}.jpg`);
  const row = {
    id, culte: CULTE_ID, province: f.province.trim(), place: f.place.trim(), youth: youthCount(f.youth),
    activities: f.activities, other_activities: f.otherActivities, quiz_winner: f.quizWinner,
    went_well: f.wentWell, difficulties: f.difficulties, suggestions: f.suggestions,
    sender_name: f.senderName.trim(), sender_role: f.senderRole.trim(), sender_phone: f.senderPhone,
    photo_paths: paths, locale,
  };
  if (isDemoMode) {
    demoReports = [{ ...f, id, culte: CULTE_ID, youth: row.youth, photoPaths: paths, photoData: photos.map((p) => p.dataUrl), pdfUrl: pdf ? URL.createObjectURL(pdf) : null, locale, isRead: false, createdAt: new Date().toISOString() }, ...demoReports];
    onProgress?.(photos.length, photos.length);
    return id;
  }
  const done: string[] = [];
  for (let i = 0; i < paths.length; i++) {
    const { error } = await db().storage.from(BUCKET).upload(paths[i], dataUrlToBlob(photos[i].dataUrl), { contentType: 'image/jpeg', upsert: false });
    if (error) throw new Error(reportErrorText(error));
    done.push(paths[i]);
    onProgress?.(i + 1, paths.length);
  }
  if (pdf) {
    const { error: e } = await db().storage.from(BUCKET).upload(pdfPath(id), pdf, { contentType: 'application/pdf', upsert: false });
    if (e) console.warn('PDF du rapport non déposé', e.message);
  }
  const { error } = await db().from('culte_reports').insert({ ...row, photo_paths: done });
  if (error) throw new Error(reportErrorText(error));
  return id;
}

const fromRow = (r: Record<string, unknown>): CulteReport => ({
  id: String(r.id), culte: String(r.culte ?? CULTE_ID), province: String(r.province ?? ''), place: String(r.place ?? ''),
  youth: Number(r.youth) || 0, activities: (r.activities as ActivityId[] | null) ?? [], otherActivities: String(r.other_activities ?? ''),
  quizWinner: String(r.quiz_winner ?? ''), wentWell: String(r.went_well ?? ''), difficulties: String(r.difficulties ?? ''),
  suggestions: String(r.suggestions ?? ''), senderName: String(r.sender_name ?? ''), senderRole: String(r.sender_role ?? ''),
  senderPhone: String(r.sender_phone ?? ''), photoPaths: (r.photo_paths as string[] | null) ?? [], locale: (r.locale as Locale) ?? 'fr',
  isRead: !!r.is_read, createdAt: String(r.created_at ?? ''),
});

export async function listReports(): Promise<CulteReport[]> {
  if (isDemoMode) return demoReports.map(({ photoData: _p, pdfUrl: _u, ...r }) => r);
  const { data, error } = await db().from('culte_reports').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) throw error;
  return (data ?? []).map((r) => fromRow(r as Record<string, unknown>));
}

/** Liens signés (1 h) vers les photos d'un rapport, pour l'administration. */
export async function photoUrls(r: CulteReport): Promise<string[]> {
  if (!r.photoPaths.length) return [];
  if (isDemoMode) return demoReports.find((d) => d.id === r.id)?.photoData ?? [];
  const { data, error } = await db().storage.from(BUCKET).createSignedUrls(r.photoPaths, 3600);
  if (error) throw error;
  return (data ?? []).map((d) => d.signedUrl ?? '').filter(Boolean);
}

/** Lien signé (1 h) vers le PDF fait à l'envoi, ou null s'il n'existe pas. */
export async function reportPdfUrl(r: CulteReport): Promise<string | null> {
  if (isDemoMode) return demoReports.find((d) => d.id === r.id)?.pdfUrl ?? null;
  const { data, error } = await db().storage.from(BUCKET).createSignedUrl(pdfPath(r.id), 3600);
  return error || !data?.signedUrl ? null : data.signedUrl;
}

export async function markRead(id: string, isRead = true): Promise<void> {
  if (isDemoMode) { demoReports = demoReports.map((r) => (r.id === id ? { ...r, isRead } : r)); return; }
  const { error } = await db().from('culte_reports').update({ is_read: isRead }).eq('id', id);
  if (error) throw error;
}

export async function deleteReport(r: CulteReport): Promise<void> {
  if (isDemoMode) { demoReports = demoReports.filter((d) => d.id !== r.id); return; }
  await db().storage.from(BUCKET).remove([...r.photoPaths, pdfPath(r.id)]);
  const { error } = await db().from('culte_reports').delete().eq('id', r.id);
  if (error) throw error;
}

export function reportErrorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : '';
  const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : '';
  if (/row-level security|permission denied/i.test(msg) || code === '42501') return 'Accès refusé. Vérifiez que le fichier « comptes-rendus-a-coller-dans-supabase.sql » a été collé dans Supabase.';
  if (/schema cache|does not exist|bucket not found/i.test(msg) || code === '42P01' || code === 'PGRST205')
    return 'Les comptes rendus ne sont pas encore installés dans Supabase : collez le fichier « comptes-rendus-a-coller-dans-supabase.sql » dans le SQL Editor, cliquez sur Run, puis réessayez.';
  return msg || 'L’envoi a échoué. Réessayez.';
}

/** Rapport de la base → formulaire (pour refaire le PDF côté administration). */
export const reportToForm = (r: CulteReport): ReportForm => ({ ...r, youth: String(r.youth) });

export async function urlToPhoto(url: string): Promise<Omit<ReportPhoto, 'id'>> {
  if (url.startsWith('data:')) {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    return { dataUrl: url, width: img.naturalWidth, height: img.naturalHeight };
  }
  const blob = await (await fetch(url)).blob();
  return compressPhoto(blob);
}

export const reportsCsv = (rows: CulteReport[]) => rows.map((r) => ({
  Date: r.createdAt.slice(0, 16).replace('T', ' '),
  'Province / ville': r.province,
  'Paroisse(s) et lieu': r.place,
  'Jeunes présents': r.youth,
  Activités: r.activities.map((a) => FR.activity[a]).join(', '),
  'Autres activités': r.otherActivities,
  'Gagnant du quiz': r.quizWinner,
  'Ce qui a bien marché': r.wentWell,
  Difficultés: r.difficulties,
  Suggestions: r.suggestions,
  Nom: r.senderName,
  Fonction: r.senderRole,
  Téléphone: r.senderPhone,
  Photos: r.photoPaths.length,
}));

/* ------------------------------------------------------------------ */
/* Outils navigateur                                                    */
/* ------------------------------------------------------------------ */

let logoCache: string | null | undefined;
export async function loadReportLogo(): Promise<string | null> {
  if (logoCache !== undefined) return logoCache;
  try {
    const blob = await (await fetch('/images/logo-kcc.png')).blob();
    logoCache = await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  } catch { logoCache = null; }
  return logoCache;
}

export function downloadUrl(url: string, name: string) {
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}
