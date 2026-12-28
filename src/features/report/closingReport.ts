import { jsPDF } from 'jspdf';
import type { Locale } from '@/i18n';

/**
 * Compte rendu de la partie culturelle du culte de clôture 2026 (/compte-rendu).
 * Le responsable remplit la fiche sur son téléphone ; le site fabrique un
 * rapport PDF (fiche + photos en annexe) et l'envoie par WhatsApp, avec les
 * photos jointes à part. Rien n'est stocké sur un serveur.
 */

export type ActivityId = 'chorale' | 'quiz' | 'sketch' | 'temoignages' | 'fraternel';
export const ACTIVITY_IDS: ActivityId[] = ['chorale', 'quiz', 'sketch', 'temoignages', 'fraternel'];

export interface ReportPhoto {
  id: string;
  /** JPEG redimensionné (data URL). */
  dataUrl: string;
  width: number;
  height: number;
  caption: string;
}

export interface ClosingReport {
  city: string;
  parish: string;
  date: string; // AAAA-MM-JJ
  startTime: string;
  endTime: string;
  boys: string;
  girls: string;
  elders: string;
  activities: Record<ActivityId, { done: boolean; note: string }>;
  hymns: string;
  quizWinner: string;
  summary: string;
  difficulties: string;
  suggestions: string;
  leaderName: string;
  leaderRole: string;
  leaderPhone: string;
  /** Signature dessinée au doigt (PNG data URL), facultative. */
  signature: string;
}

export const emptyReport = (): ClosingReport => ({
  city: '', parish: '', date: '2026-12-30', startTime: '', endTime: '',
  boys: '', girls: '', elders: '',
  activities: Object.fromEntries(ACTIVITY_IDS.map((id) => [id, { done: false, note: '' }])) as ClosingReport['activities'],
  hymns: '', quizWinner: '', summary: '', difficulties: '', suggestions: '',
  leaderName: '', leaderRole: '', leaderPhone: '', signature: '',
});

const num = (s: string) => {
  const n = parseInt(s.replace(/\D/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
};
export const youthTotal = (r: ClosingReport) => num(r.boys) + num(r.girls);

/** Champs obligatoires manquants (clés de L.fields). */
export function missingFields(r: ClosingReport): (keyof typeof FR.fields)[] {
  const out: (keyof typeof FR.fields)[] = [];
  if (r.city.trim().length < 2) out.push('city');
  if (r.parish.trim().length < 2) out.push('parish');
  if (!r.date) out.push('date');
  if (youthTotal(r) < 1) out.push('youth');
  if (!ACTIVITY_IDS.some((id) => r.activities[id].done)) out.push('activities');
  if (r.leaderName.trim().length < 2) out.push('leaderName');
  if (r.leaderRole.trim().length < 2) out.push('leaderRole');
  return out;
}

/* ------------------------------------------------------------------ */
/* Textes du rapport (FR / EN / PT)                                     */
/* ------------------------------------------------------------------ */

const FR = {
  church: 'ÉGLISE BON NOUVEAU MESSAGE (KCC)',
  youth: 'JEUNESSE EBNM · COMITÉ NATIONAL',
  office: 'Conseillerie chargée de la Culture, des Jeux éducatifs et des Loisirs',
  title: 'COMPTE RENDU DE LA PARTIE CULTURELLE',
  subtitle: 'Culte de clôture de l’année 2026',
  s1: 'Identification', s2: 'Participation', s3: 'Activités réalisées', s4: 'Déroulement', s5: 'Bilan', s6: 'Responsable',
  fields: {
    city: 'Ville / Province', parish: 'Lieu du culte (paroisse)', date: 'Date du culte', time: 'Heure',
    youth: 'Nombre de jeunes présents', boys: 'Garçons', girls: 'Filles', elders: 'Aînés et invités',
    activities: 'Activités réalisées', hymns: 'Cantiques chantés', quizWinner: 'Équipe gagnante du quiz',
    summary: 'Résumé du déroulement', difficulties: 'Difficultés rencontrées', suggestions: 'Suggestions pour 2027',
    leaderName: 'Nom du responsable', leaderRole: 'Fonction', leaderPhone: 'Téléphone',
  },
  activity: {
    chorale: 'La chorale des jeunes', quiz: 'Le quiz biblique et l’histoire du KCC', sketch: 'Le sketch ou la poésie',
    temoignages: 'Les témoignages', fraternel: 'Le moment fraternel et les jeux',
  } as Record<ActivityId, string>,
  colActivity: 'Activité', colDone: 'Réalisée', colNote: 'Observations', yes: 'Oui', no: 'Non',
  total: 'Total', none: '—', done: 'Fait à', on: 'le', signature: 'Signature',
  annex: 'ANNEXE · PHOTOS DU CULTE', photo: 'Photo',
  page: 'Page', of: 'sur', generated: 'Rapport établi le', site: 'jesuiskcciste.com',
  months: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  days: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
};
type Labels = typeof FR;

const EN: Labels = {
  church: 'GOOD NEW MESSAGE CHURCH (KCC)',
  youth: 'EBNM YOUTH · NATIONAL COMMITTEE',
  office: 'Office for Culture, Educational Games and Leisure',
  title: 'REPORT ON THE CULTURAL PROGRAMME',
  subtitle: 'Closing service of the year 2026',
  s1: 'Identification', s2: 'Attendance', s3: 'Activities held', s4: 'Proceedings', s5: 'Review', s6: 'Person in charge',
  fields: {
    city: 'City / Province', parish: 'Place of the service (parish)', date: 'Date of the service', time: 'Time',
    youth: 'Number of young people present', boys: 'Boys', girls: 'Girls', elders: 'Elders and guests',
    activities: 'Activities held', hymns: 'Hymns sung', quizWinner: 'Quiz winning team',
    summary: 'Summary of the proceedings', difficulties: 'Difficulties encountered', suggestions: 'Suggestions for 2027',
    leaderName: 'Name of the person in charge', leaderRole: 'Position', leaderPhone: 'Phone',
  },
  activity: {
    chorale: 'The youth choir', quiz: 'The Bible and KCC history quiz', sketch: 'The sketch or the poem',
    temoignages: 'The testimonies', fraternel: 'The fellowship time and games',
  },
  colActivity: 'Activity', colDone: 'Held', colNote: 'Remarks', yes: 'Yes', no: 'No',
  total: 'Total', none: '—', done: 'Done at', on: 'on', signature: 'Signature',
  annex: 'APPENDIX · PHOTOS OF THE SERVICE', photo: 'Photo',
  page: 'Page', of: 'of', generated: 'Report drawn up on', site: 'jesuiskcciste.com',
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

const PT: Labels = {
  church: 'IGREJA BOA NOVA MENSAGEM (KCC)',
  youth: 'JUVENTUDE EBNM · COMITÉ NACIONAL',
  office: 'Conselho encarregado da Cultura, dos Jogos educativos e do Lazer',
  title: 'RELATÓRIO DA PARTE CULTURAL',
  subtitle: 'Culto de encerramento do ano 2026',
  s1: 'Identificação', s2: 'Participação', s3: 'Atividades realizadas', s4: 'Desenrolar', s5: 'Balanço', s6: 'Responsável',
  fields: {
    city: 'Cidade / Província', parish: 'Local do culto (paróquia)', date: 'Data do culto', time: 'Hora',
    youth: 'Número de jovens presentes', boys: 'Rapazes', girls: 'Moças', elders: 'Anciãos e convidados',
    activities: 'Atividades realizadas', hymns: 'Cânticos cantados', quizWinner: 'Equipa vencedora do quiz',
    summary: 'Resumo do desenrolar', difficulties: 'Dificuldades encontradas', suggestions: 'Sugestões para 2027',
    leaderName: 'Nome do responsável', leaderRole: 'Função', leaderPhone: 'Telefone',
  },
  activity: {
    chorale: 'O coro dos jovens', quiz: 'O quiz bíblico e a história do KCC', sketch: 'O sketch ou a poesia',
    temoignages: 'Os testemunhos', fraternel: 'O momento fraterno e os jogos',
  },
  colActivity: 'Atividade', colDone: 'Realizada', colNote: 'Observações', yes: 'Sim', no: 'Não',
  total: 'Total', none: '—', done: 'Feito em', on: 'a', signature: 'Assinatura',
  annex: 'ANEXO · FOTOS DO CULTO', photo: 'Foto',
  page: 'Página', of: 'de', generated: 'Relatório feito a', site: 'jesuiskcciste.com',
  months: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  days: ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
};

export const REPORT_LABELS: Record<Locale, Labels> = { fr: FR, en: EN, pt: PT };

export function longDate(iso: string, locale: Locale): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const L = REPORT_LABELS[locale];
  const day = L.days[d.getUTCDay()];
  const month = L.months[d.getUTCMonth()];
  if (locale === 'en') return `${day} ${d.getUTCDate()} ${month} ${m[1]}`;
  if (locale === 'pt') return `${day}, ${d.getUTCDate()} de ${month} de ${m[1]}`;
  return `${day} ${d.getUTCDate() === 1 ? '1er' : d.getUTCDate()} ${month} ${m[1]}`;
}

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'paroisse';
export const reportFileName = (r: ClosingReport) => `compte-rendu-culte-cloture-2026-${slug(r.parish || r.city)}.pdf`;
export const photoFileName = (r: ClosingReport, i: number) => `photo-${String(i + 1).padStart(2, '0')}-${slug(r.parish || r.city)}.jpg`;

/* ------------------------------------------------------------------ */
/* Fabrication du PDF                                                   */
/* ------------------------------------------------------------------ */

const NIGHT: [number, number, number] = [16, 27, 51];
const GOLD: [number, number, number] = [184, 145, 58];
const INK: [number, number, number] = [32, 41, 56];
const MUTED: [number, number, number] = [110, 116, 128];
const LINE: [number, number, number] = [214, 208, 194];
const SOFT: [number, number, number] = [247, 243, 233];

const PAGE_W = 210;
const PAGE_H = 297;
const M = 16; // marge
const W = PAGE_W - 2 * M;
const BOTTOM = PAGE_H - 20;

export interface BuildOptions {
  locale: Locale;
  /** Logo KCC (PNG data URL). */
  logo?: string | null;
  /** Date d'établissement (tests). */
  now?: Date;
}

export function buildReportPdf(r: ClosingReport, photos: ReportPhoto[], opts: BuildOptions): jsPDF {
  const L = REPORT_LABELS[opts.locale];
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  doc.setProperties({ title: `${L.title} · ${r.parish}`, subject: L.subtitle, creator: 'jesuiskcciste.com' });
  let y = 0;

  const color = (c: [number, number, number]) => doc.setTextColor(c[0], c[1], c[2]);
  const font = (style: 'normal' | 'bold' | 'italic' | 'bolditalic', size: number) => { doc.setFont('helvetica', style); doc.setFontSize(size); };
  const lineH = (size: number) => size * 0.3528 * 1.38;

  const header = (compact: boolean) => {
    if (opts.logo) doc.addImage(opts.logo, 'PNG', M, 12, compact ? 13 : 19, compact ? 13 : 19);
    const cx = PAGE_W / 2 + (opts.logo ? 6 : 0);
    color(NIGHT); font('bold', compact ? 10 : 12.5);
    doc.text(L.church, cx, compact ? 17 : 17.5, { align: 'center' });
    font('bold', compact ? 8 : 9); color(GOLD);
    doc.text(L.youth, cx, compact ? 21.5 : 23, { align: 'center' });
    font('normal', compact ? 7.5 : 8.5); color(MUTED);
    doc.text(L.office, cx, compact ? 25.5 : 27.6, { align: 'center' });
    y = compact ? 30 : 34;
    doc.setDrawColor(...GOLD); doc.setLineWidth(0.8); doc.line(M, y, PAGE_W - M, y);
    doc.setDrawColor(...NIGHT); doc.setLineWidth(0.25); doc.line(M, y + 1.2, PAGE_W - M, y + 1.2);
    y += 7;
  };

  const newPage = () => { doc.addPage(); header(true); };
  const ensure = (h: number) => { if (y + h > BOTTOM) newPage(); };

  const section = (n: number, title: string) => {
    ensure(18);
    y += 2;
    doc.setFillColor(...NIGHT); doc.roundedRect(M, y, 7, 7, 1.2, 1.2, 'F');
    color([255, 255, 255]); font('bold', 9.5); doc.text(String(n), M + 3.5, y + 4.9, { align: 'center' });
    color(NIGHT); font('bold', 11); doc.text(title.toUpperCase(), M + 10, y + 5);
    doc.setDrawColor(...LINE); doc.setLineWidth(0.3);
    doc.line(M + 10 + doc.getTextWidth(title.toUpperCase()) + 3, y + 3.6, PAGE_W - M, y + 3.6);
    y += 10;
  };

  /** Ligne de tableau « libellé | valeur », hauteur selon le texte. */
  const LAB = 58;
  const row = (label: string, value: string) => {
    const size = 9.5;
    font('normal', size);
    const lines = doc.splitTextToSize(value.trim() || L.none, W - LAB - 6) as string[];
    font('bold', 9);
    const labLines = doc.splitTextToSize(label, LAB - 6) as string[];
    const h = Math.max(lines.length * lineH(size), labLines.length * lineH(9)) + 4.6;
    if (y + h > BOTTOM) newPage();
    doc.setDrawColor(...LINE); doc.setLineWidth(0.25);
    doc.setFillColor(...SOFT); doc.rect(M, y, LAB, h, 'F');
    doc.line(M, y, PAGE_W - M, y);
    doc.line(M, y + h, PAGE_W - M, y + h);
    doc.line(M, y, M, y + h); doc.line(M + LAB, y, M + LAB, y + h); doc.line(PAGE_W - M, y, PAGE_W - M, y + h);
    color(NIGHT); font('bold', 9); doc.text(labLines, M + 3, y + 3 + lineH(9) * 0.75);
    color(value.trim() ? INK : MUTED); font('normal', size); doc.text(lines, M + LAB + 3, y + 3 + lineH(size) * 0.75);
    y += h;
  };
  const rowHeight = (label: string, value: string) => {
    font('normal', 9.5);
    const n1 = (doc.splitTextToSize(value.trim() || L.none, W - LAB - 6) as string[]).length;
    font('bold', 9);
    const n2 = (doc.splitTextToSize(label, LAB - 6) as string[]).length;
    return Math.max(n1 * lineH(9.5), n2 * lineH(9)) + 4.6;
  };
  const rows = (items: [string, string][]) => items.forEach(([a, b]) => row(a, b));
  /** Garde une rubrique entière sur la même page quand elle tient sur une page. */
  const keep = (items: [string, string][], extra = 0) => {
    const h = 14 + extra + items.reduce((t, [a, b]) => t + rowHeight(a, b), 0);
    if (h < BOTTOM - 40 && y + h > BOTTOM) newPage();
  };

  // ---------- Page 1 ----------
  header(false);
  color(NIGHT); font('bold', 17); doc.text(L.title, PAGE_W / 2, y + 4, { align: 'center' });
  font('italic', 11); color(GOLD); doc.text(`${L.subtitle} · ${longDate(r.date, opts.locale)}`, PAGE_W / 2, y + 11, { align: 'center' });
  y += 18;

  section(1, L.s1);
  const time = [r.startTime, r.endTime].filter(Boolean).join(' – ');
  rows([
    [L.fields.city, r.city], [L.fields.parish, r.parish],
    [L.fields.date, longDate(r.date, opts.locale)], ...(time ? [[L.fields.time, time] as [string, string]] : []),
  ]);
  y += 4;

  // Participation : trois cases chiffrées
  section(2, L.s2);
  ensure(24);
  const boxes: [string, string, boolean][] = [
    [L.fields.boys, String(num(r.boys)), false], [L.fields.girls, String(num(r.girls)), false],
    [`${L.total} · ${L.fields.youth.toLowerCase()}`, String(youthTotal(r)), true], [L.fields.elders, r.elders.trim() ? String(num(r.elders)) : L.none, false],
  ];
  const gap = 3;
  const bw = (W - gap * 3) / 4;
  boxes.forEach(([lab, val, strong], i) => {
    const x = M + i * (bw + gap);
    if (strong) doc.setFillColor(...NIGHT); else doc.setFillColor(...SOFT);
    doc.setDrawColor(...(strong ? NIGHT : LINE)); doc.setLineWidth(0.25);
    doc.roundedRect(x, y, bw, 21, 2, 2, 'FD');
    color(strong ? [232, 205, 140] : GOLD); font('bold', 18); doc.text(val, x + bw / 2, y + 10.5, { align: 'center' });
    color(strong ? [255, 255, 255] : MUTED); font('normal', 7.5);
    doc.text(doc.splitTextToSize(lab, bw - 4) as string[], x + bw / 2, y + 15.5, { align: 'center' });
  });
  y += 26;

  // Activités : tableau trois colonnes
  section(3, L.s3);
  const c1 = 72;
  const c2 = 22;
  const head = () => {
    doc.setFillColor(...NIGHT); doc.rect(M, y, W, 7.5, 'F');
    color([255, 255, 255]); font('bold', 8.5);
    doc.text(L.colActivity, M + 3, y + 5); doc.text(L.colDone, M + c1 + c2 / 2, y + 5, { align: 'center' }); doc.text(L.colNote, M + c1 + c2 + 3, y + 5);
    y += 7.5;
  };
  ensure(20); head();
  ACTIVITY_IDS.forEach((id, i) => {
    const a = r.activities[id];
    font('normal', 9);
    const note = doc.splitTextToSize(a.note.trim() || L.none, W - c1 - c2 - 6) as string[];
    const h = Math.max(note.length * lineH(9), lineH(9.5)) + 4.6;
    if (y + h > BOTTOM) { newPage(); head(); }
    if (i % 2 === 1) { doc.setFillColor(...SOFT); doc.rect(M, y, W, h, 'F'); }
    doc.setDrawColor(...LINE); doc.setLineWidth(0.25);
    doc.line(M, y + h, PAGE_W - M, y + h); doc.line(M, y, M, y + h); doc.line(PAGE_W - M, y, PAGE_W - M, y + h);
    doc.line(M + c1, y, M + c1, y + h); doc.line(M + c1 + c2, y, M + c1 + c2, y + h);
    color(NIGHT); font('bold', 9); doc.text(`${i + 1}. ${L.activity[id]}`, M + 3, y + 3 + lineH(9) * 0.75);
    // pastille Oui / Non
    const px = M + c1 + c2 / 2;
    const py = y + h / 2;
    if (a.done) { doc.setFillColor(...GOLD); doc.roundedRect(px - 7.5, py - 2.9, 15, 5.8, 2.9, 2.9, 'F'); color([255, 255, 255]); }
    else { doc.setDrawColor(...LINE); doc.roundedRect(px - 7.5, py - 2.9, 15, 5.8, 2.9, 2.9, 'S'); color(MUTED); }
    font('bold', 8); doc.text(a.done ? L.yes : L.no, px, py + 1.1, { align: 'center' });
    color(a.note.trim() ? INK : MUTED); font('normal', 9); doc.text(note, M + c1 + c2 + 3, y + 3 + lineH(9) * 0.75);
    y += h;
  });
  y += 4;

  const s4: [string, string][] = [[L.fields.hymns, r.hymns], [L.fields.quizWinner, r.quizWinner], [L.fields.summary, r.summary]];
  keep(s4);
  section(4, L.s4);
  rows([[L.fields.hymns, r.hymns], [L.fields.quizWinner, r.quizWinner], [L.fields.summary, r.summary]]);
  y += 4;

  keep([[L.fields.difficulties, r.difficulties], [L.fields.suggestions, r.suggestions]]);
  section(5, L.s5);
  rows([[L.fields.difficulties, r.difficulties], [L.fields.suggestions, r.suggestions]]);
  y += 4;

  const s6: [string, string][] = [[L.fields.leaderName, r.leaderName], [L.fields.leaderRole, r.leaderRole], ...(r.leaderPhone.trim() ? [[L.fields.leaderPhone, r.leaderPhone] as [string, string]] : [])];
  keep(s6, 42);
  section(6, L.s6);
  rows(s6);

  // Bloc « Fait à …, le … » + signature, à droite
  ensure(40);
  y += 7;
  const bw2 = 88;
  const bx = PAGE_W - M - bw2 / 2;
  color(INK); font('italic', 9.5);
  const place = doc.splitTextToSize(`${L.done} ${r.city.trim() || '…'}, ${L.on} ${longDate(r.date, opts.locale)}`, bw2) as string[];
  doc.text(place, bx, y, { align: 'center' });
  y += (place.length - 1) * lineH(9.5);
  font('bold', 9.5); color(NIGHT);
  doc.text(doc.splitTextToSize(r.leaderRole.trim() || L.fields.leaderRole, bw2) as string[], bx, y + 5.5, { align: 'center' });
  if (r.signature) {
    try { doc.addImage(r.signature, 'PNG', bx - 25, y + 8, 50, 16); } catch { /* signature illisible */ }
  }
  font('bold', 10); color(NIGHT);
  const leader = r.leaderName.trim();
  doc.text(leader, bx, y + 29, { align: 'center' });
  doc.setDrawColor(...NIGHT); doc.setLineWidth(0.3);
  const lw = Math.min(doc.getTextWidth(leader || 'x'.repeat(20)) + 4, bw2);
  doc.line(bx - lw / 2, y + 30.2, bx + lw / 2, y + 30.2);
  y += 34;

  // ---------- Annexe photos : 2 par 2 (4 par page) ----------
  if (photos.length) {
    doc.addPage(); header(true);
    const annexTitle = () => {
      color(NIGHT); font('bold', 13); doc.text(L.annex, PAGE_W / 2, y + 3, { align: 'center' });
      font('italic', 9); color(GOLD); doc.text(`${r.parish} · ${longDate(r.date, opts.locale)}`, PAGE_W / 2, y + 8.5, { align: 'center' });
      y += 14;
    };
    annexTitle();
    const cg = 6;
    const cw = (W - cg) / 2;
    const ch = (BOTTOM - y - cg) / 2;
    const top = y;
    photos.forEach((p, i) => {
      const k = i % 4;
      if (i > 0 && k === 0) { doc.addPage(); header(true); annexTitle(); }
      const x = M + (k % 2) * (cw + cg);
      const cy = top + Math.floor(k / 2) * (ch + cg);
      const capH = 10;
      const boxH = ch - capH;
      doc.setFillColor(...SOFT); doc.setDrawColor(...LINE); doc.setLineWidth(0.25);
      doc.roundedRect(x, cy, cw, ch, 2, 2, 'FD');
      const pad = 2.5;
      const s = Math.min((cw - 2 * pad) / p.width, (boxH - 2 * pad) / p.height);
      const iw = p.width * s;
      const ih = p.height * s;
      doc.addImage(p.dataUrl, 'JPEG', x + (cw - iw) / 2, cy + pad + (boxH - 2 * pad - ih) / 2, iw, ih, undefined, 'FAST');
      color(GOLD); font('bold', 8.5);
      const tag = `${L.photo} ${i + 1}`;
      doc.text(tag, x + 3, cy + boxH + 5.6);
      const tw = doc.getTextWidth(tag);
      color(INK); font('normal', 8.5);
      const cap = doc.splitTextToSize(p.caption.trim(), cw - tw - 9) as string[];
      if (cap[0]) doc.text(cap.length > 1 ? `${cap[0].replace(/\s+\S*$/, '')}…` : cap[0], x + 3 + tw + 3, cy + boxH + 5.6);
    });
  }

  // ---------- Pieds de page ----------
  const pages = doc.getNumberOfPages();
  const stamp = opts.now ?? new Date();
  const genDate = longDate(`${stamp.getFullYear()}-${String(stamp.getMonth() + 1).padStart(2, '0')}-${String(stamp.getDate()).padStart(2, '0')}`, opts.locale);
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.line(M, PAGE_H - 13, PAGE_W - M, PAGE_H - 13);
    font('normal', 7.5); color(MUTED);
    doc.text(`${L.generated} ${genDate} · ${L.site}`, M, PAGE_H - 8.5);
    doc.text(`${L.page} ${p} ${L.of} ${pages}`, PAGE_W - M, PAGE_H - 8.5, { align: 'right' });
  }
  return doc;
}

/* ------------------------------------------------------------------ */
/* Photos : redimensionnées dans le navigateur                          */
/* ------------------------------------------------------------------ */

export async function compressPhoto(file: File, max = 1600, quality = 0.82): Promise<Omit<ReportPhoto, 'id' | 'caption'>> {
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

export function dataUrlToFile(dataUrl: string, name: string): File {
  const [head, b64] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'application/octet-stream';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], name, { type: mime });
}

/** Message WhatsApp qui accompagne le rapport. */
export function reportMessage(r: ClosingReport, locale: Locale, photoCount: number): string {
  const L = REPORT_LABELS[locale];
  const acts = ACTIVITY_IDS.filter((id) => r.activities[id].done).map((id) => L.activity[id]).join(', ');
  const lines = locale === 'en'
    ? [`*${L.title}*`, L.subtitle, '', `${L.fields.parish}: ${r.parish} (${r.city})`, `${L.fields.youth}: ${youthTotal(r)}`, `${L.fields.activities}: ${acts}`, `${L.fields.leaderName}: ${r.leaderName}, ${r.leaderRole}`, '', `The PDF report and ${photoCount} photo(s) are attached.`]
    : locale === 'pt'
      ? [`*${L.title}*`, L.subtitle, '', `${L.fields.parish}: ${r.parish} (${r.city})`, `${L.fields.youth}: ${youthTotal(r)}`, `${L.fields.activities}: ${acts}`, `${L.fields.leaderName}: ${r.leaderName}, ${r.leaderRole}`, '', `O relatório em PDF e ${photoCount} foto(s) seguem em anexo.`]
      : [`*${L.title}*`, L.subtitle, '', `${L.fields.parish} : ${r.parish} (${r.city})`, `${L.fields.youth} : ${youthTotal(r)}`, `${L.fields.activities} : ${acts}`, `${L.fields.leaderName} : ${r.leaderName}, ${r.leaderRole}`, '', `Le rapport PDF et ${photoCount} photo(s) sont joints.`];
  return lines.join('\n');
}
