import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import {
  AlertCircle, Camera, Check, CheckCircle2, Download, Eraser, Eye, FileText, ImagePlus, Images, Loader2, MessageCircle, PenLine, RotateCcw, Send, Trash2, X,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Form';
import {
  ACTIVITY_IDS, buildReportPdf, compressPhoto, dataUrlToFile, emptyReport, missingFields, photoFileName, REPORT_LABELS, reportFileName, reportMessage, youthTotal,
  type ActivityId, type ClosingReport, type ReportPhoto,
} from '@/features/report/closingReport';
import { WA_PARISHES } from '@/features/census/whatsappCensus';
import { defaultSiteSettings } from '@/config/site';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/format';

const DRAFT_KEY = 'kcc-compte-rendu-cloture-2026';
const MAX_PHOTOS = 12;
/** Numéro WhatsApp qui reçoit les comptes rendus (contact officiel du site). */
const RECEIVER_WA = defaultSiteSettings.contact.phone.replace(/\D/g, '');

function readDraft(): ClosingReport {
  const base = emptyReport();
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return base;
    const v = JSON.parse(raw) as Partial<ClosingReport>;
    return { ...base, ...v, activities: { ...base.activities, ...(v.activities ?? {}) } };
  } catch { return base; }
}

let logoCache: string | null | undefined;
async function loadLogo(): Promise<string | null> {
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

function download(url: string, name: string) {
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}

/** Compte rendu de la partie culturelle du culte de clôture 2026 : fiche + photos → PDF. */
export default function ClosingReportPage() {
  const { tx, locale } = useI18n();
  const L = REPORT_LABELS[locale];
  const [r, setR] = useState<ClosingReport>(() => readDraft());
  const [photos, setPhotos] = useState<ReportPhoto[]>([]);
  const [adding, setAdding] = useState(0);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ file: File; url: string } | null>(null);
  const [shared, setShared] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(r)); } catch { /* stockage plein */ }
  }, [r]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);

  const set = <K extends keyof ClosingReport>(k: K, v: ClosingReport[K]) => { setR((o) => ({ ...o, [k]: v })); setResult(null); };
  const setAct = (id: ActivityId, v: Partial<ClosingReport['activities'][ActivityId]>) => {
    setR((o) => ({ ...o, activities: { ...o.activities, [id]: { ...o.activities[id], ...v } } }));
    setResult(null);
  };

  const missing = missingFields(r);
  const err = (k: (typeof missing)[number]) => (tried && missing.includes(k) ? tx('À remplir', 'Required', 'Obrigatório') : undefined);
  const steps = 7;
  const filled = steps - missing.length;
  const progress = Math.round((filled / steps) * 100);
  const parishList = useMemo(() => WA_PARISHES.map((p) => p.value), []);

  const addFiles = async (list: FileList | File[] | null) => {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith('image/'));
    const room = MAX_PHOTOS - photos.length;
    if (!files.length || room <= 0) return;
    const take = files.slice(0, room);
    setAdding(take.length);
    for (const f of take) {
      try {
        const p = await compressPhoto(f);
        setPhotos((o) => (o.length >= MAX_PHOTOS ? o : [...o, { ...p, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, caption: '' }]));
      } catch { setError(tx('Une photo n’a pas pu être lue.', 'A photo could not be read.', 'Uma foto não pôde ser lida.')); }
      setAdding((n) => n - 1);
    }
    setResult(null);
  };
  const movePhoto = (i: number, d: -1 | 1) => setPhotos((o) => {
    const j = i + d;
    if (j < 0 || j >= o.length) return o;
    const c = [...o]; [c[i], c[j]] = [c[j], c[i]]; return c;
  });

  const generate = async () => {
    setTried(true);
    setError('');
    if (missing.length) {
      setError(tx('Il manque quelques informations (en rouge).', 'A few details are missing (in red).', 'Faltam algumas informações (a vermelho).'));
      document.querySelector('[aria-invalid="true"], [data-missing="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setBusy(true);
    try {
      const doc = buildReportPdf(r, photos, { locale, logo: await loadLogo() });
      const blob = doc.output('blob');
      const file = new File([blob], reportFileName(r), { type: 'application/pdf' });
      setResult({ file, url: URL.createObjectURL(blob) });
      setShared(false);
      setTimeout(() => document.getElementById('rapport-pret')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    } catch {
      setError(tx('Le rapport n’a pas pu être créé. Réessayez.', 'The report could not be created. Try again.', 'O relatório não pôde ser criado. Tente de novo.'));
    } finally { setBusy(false); }
  };

  const photoFiles = () => photos.map((p, i) => dataUrlToFile(p.dataUrl, photoFileName(r, i)));
  const message = () => reportMessage(r, locale, photos.length);

  const shareAll = async () => {
    if (!result) return;
    const files = [result.file, ...photoFiles()];
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    try {
      if (nav.share && nav.canShare?.({ files })) {
        await nav.share({ files, title: L.title, text: message() });
        setShared(true);
        return;
      }
      if (nav.share && nav.canShare?.({ files: [result.file] })) {
        await nav.share({ files: [result.file], title: L.title, text: message() });
        setShared(true);
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
    }
    // Ordinateur : on télécharge tout, puis on ouvre WhatsApp avec le message.
    download(result.url, result.file.name);
    photos.forEach((p, i) => setTimeout(() => download(p.dataUrl, photoFileName(r, i)), 300 * (i + 1)));
    window.open(`https://wa.me/${RECEIVER_WA}?text=${encodeURIComponent(message())}`, '_blank', 'noopener');
    setShared(true);
  };

  const restart = () => {
    if (!window.confirm(tx('Effacer cette fiche et recommencer ?', 'Clear this form and start again?', 'Apagar esta ficha e recomeçar?'))) return;
    setR(emptyReport()); setPhotos([]); setResult(null); setTried(false); setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <PageHeader
        eyebrow={tx('Jeunesse EBNM · Culte de clôture 2026', 'EBNM Youth · Closing service 2026', 'Juventude EBNM · Culto de encerramento 2026')}
        title={tx('Compte rendu de la partie culturelle', 'Report on the cultural programme', 'Relatório da parte cultural')}
        description={tx(
          'Remplissez la fiche sur votre téléphone, ajoutez vos photos : le site prépare un rapport PDF propre, prêt à envoyer par WhatsApp avec les photos jointes. À envoyer au plus tard le dimanche 3 janvier 2027.',
          'Fill in the form on your phone and add your photos: the site prepares a clean PDF report, ready to send on WhatsApp with the photos attached. To be sent by Sunday 3 January 2027 at the latest.',
          'Preencha a ficha no seu telefone e junte as suas fotos: o site prepara um relatório PDF limpo, pronto a enviar pelo WhatsApp com as fotos em anexo. A enviar o mais tardar no domingo, 3 de janeiro de 2027.')}
        share={false} />

      <section className="container-page py-8 sm:py-12">
        <div className="mx-auto max-w-2xl space-y-5">
          {/* Barre de progression */}
          <div className="sticky top-20 z-20 rounded-2xl border border-night/[0.08] bg-white/95 px-4 py-3 shadow-soft backdrop-blur">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-night">{progress === 100 ? tx('Fiche complète', 'Form complete', 'Ficha completa') : tx('Votre fiche', 'Your form', 'A sua ficha')}</span>
              <span className="tabular-nums text-ink/60">{progress} % · <Images className="inline h-3.5 w-3.5" aria-hidden /> {photos.length}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-night/[0.06]">
              <div className={cn('h-full rounded-full transition-all duration-500', progress === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-gold-300 to-gold-500')} style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] text-ink/50">{tx('Votre fiche est gardée sur ce téléphone pendant que vous écrivez.', 'Your form is kept on this phone while you write.', 'A sua ficha fica guardada neste telefone enquanto escreve.')}</p>
          </div>

          <Block n={1} title={L.s1}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={L.fields.city} required error={err('city')}>
                {(f) => <Input {...f} value={r.city} onChange={(e) => set('city', e.target.value)} maxLength={80} placeholder={tx('Ex. : Muanda, Kongo-Central', 'E.g. Muanda, Kongo-Central', 'Ex.: Luanda')} />}
              </Field>
              <Field label={L.fields.parish} required error={err('parish')} hint={tx('Tapez quelques lettres pour choisir dans la liste', 'Type a few letters to pick from the list', 'Escreva algumas letras para escolher na lista')}>
                {(f) => <Input {...f} list="cr-paroisses" value={r.parish} onChange={(e) => set('parish', e.target.value)} maxLength={100} placeholder={tx('Ex. : Pika Pende', 'E.g. Pika Pende', 'Ex.: Pika Pende')} />}
              </Field>
              <datalist id="cr-paroisses">{parishList.map((p) => <option key={p} value={p} />)}</datalist>
              <Field label={L.fields.date} required error={err('date')}>
                {(f) => <Input {...f} type="date" value={r.date} onChange={(e) => set('date', e.target.value)} />}
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={tx('Début', 'Start', 'Início')}>
                  {(f) => <Input {...f} type="time" value={r.startTime} onChange={(e) => set('startTime', e.target.value)} />}
                </Field>
                <Field label={tx('Fin', 'End', 'Fim')}>
                  {(f) => <Input {...f} type="time" value={r.endTime} onChange={(e) => set('endTime', e.target.value)} />}
                </Field>
              </div>
            </div>
          </Block>

          <Block n={2} title={L.s2}>
            <div className="grid grid-cols-3 gap-3">
              <Counter label={L.fields.boys} value={r.boys} onChange={(v) => set('boys', v)} invalid={!!err('youth')} />
              <Counter label={L.fields.girls} value={r.girls} onChange={(v) => set('girls', v)} invalid={!!err('youth')} />
              <Counter label={L.fields.elders} value={r.elders} onChange={(v) => set('elders', v)} />
            </div>
            <p className={cn('mt-3 rounded-2xl px-4 py-2.5 text-sm', err('youth') ? 'bg-red-50 text-red-700' : 'bg-night text-white')} data-missing={!!err('youth')}>
              {err('youth')
                ? tx('Indiquez le nombre de garçons et de filles.', 'Enter the number of boys and girls.', 'Indique o número de rapazes e moças.')
                : <>{L.fields.youth} : <b className="text-gold-300 tabular-nums">{youthTotal(r)}</b></>}
            </p>
          </Block>

          <Block n={3} title={L.s3} hint={tx('Touchez chaque activité réalisée. Deux ou trois suffisent.', 'Tap each activity held. Two or three are enough.', 'Toque em cada atividade realizada. Duas ou três bastam.')}>
            <div className="space-y-2.5" data-missing={!!err('activities')}>
              {ACTIVITY_IDS.map((id, i) => {
                const a = r.activities[id];
                return (
                  <div key={id} className={cn('rounded-2xl border-2 transition', a.done ? 'border-gold-400 bg-gold-50/60' : err('activities') ? 'border-red-300' : 'border-night/10')}>
                    <button type="button" aria-pressed={a.done} onClick={() => setAct(id, { done: !a.done })} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                      <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold transition', a.done ? 'bg-gold-500 text-white' : 'bg-night/[0.06] text-ink/60')}>
                        {a.done ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
                      </span>
                      <span className="flex-1 text-[15px] font-semibold text-night">{L.activity[id]}</span>
                      <span className={cn('text-xs font-semibold', a.done ? 'text-gold-700' : 'text-ink/40')}>{a.done ? L.yes : L.no}</span>
                    </button>
                    {a.done && (
                      <div className="px-4 pb-3">
                        <input value={a.note} onChange={(e) => setAct(id, { note: e.target.value })} maxLength={160}
                          placeholder={tx('Observation courte (facultatif)', 'Short remark (optional)', 'Observação curta (facultativo)')}
                          aria-label={`${L.colNote} · ${L.activity[id]}`}
                          className="w-full rounded-xl border border-night/12 bg-white px-3 py-2 text-sm focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/20" />
                      </div>
                    )}
                  </div>
                );
              })}
              {err('activities') && <p className="text-sm text-red-600" role="alert">{tx('Choisissez au moins une activité.', 'Choose at least one activity.', 'Escolha pelo menos uma atividade.')}</p>}
            </div>
          </Block>

          <Block n={4} title={L.s4}>
            <div className="space-y-4">
              <Field label={L.fields.hymns}>
                {(f) => <Input {...f} value={r.hymns} onChange={(e) => set('hymns', e.target.value)} maxLength={200} placeholder={tx('Ex. : Yawhe libanga ; Natiki na maboko', 'E.g. Yawhe libanga; Natiki na maboko', 'Ex.: Yawhe libanga; Natiki na maboko')} />}
              </Field>
              {r.activities.quiz.done && (
                <Field label={L.fields.quizWinner}>
                  {(f) => <Input {...f} value={r.quizWinner} onChange={(e) => set('quizWinner', e.target.value)} maxLength={120} placeholder={tx('Ex. : Équipe Josué (18 points)', 'E.g. Team Joshua (18 points)', 'Ex.: Equipa Josué (18 pontos)')} />}
                </Field>
              )}
              <Field label={L.fields.summary} hint={tx('Quelques phrases suffisent.', 'A few sentences are enough.', 'Algumas frases bastam.')}>
                {(f) => <Textarea {...f} value={r.summary} onChange={(e) => set('summary', e.target.value)} maxLength={1200} rows={4} />}
              </Field>
            </div>
          </Block>

          <Block n={5} title={L.s5}>
            <div className="space-y-4">
              <Field label={L.fields.difficulties}>
                {(f) => <Textarea {...f} value={r.difficulties} onChange={(e) => set('difficulties', e.target.value)} maxLength={600} rows={3} className="min-h-[84px]" />}
              </Field>
              <Field label={L.fields.suggestions}>
                {(f) => <Textarea {...f} value={r.suggestions} onChange={(e) => set('suggestions', e.target.value)} maxLength={600} rows={3} className="min-h-[84px]" />}
              </Field>
            </div>
          </Block>

          <Block n={6} title={tx('Photos du culte', 'Photos of the service', 'Fotos do culto')} hint={tx(`Jusqu’à ${MAX_PHOTOS} photos. Elles sont mises en annexe du PDF et envoyées aussi à part.`, `Up to ${MAX_PHOTOS} photos. They go in the PDF appendix and are also sent separately.`, `Até ${MAX_PHOTOS} fotos. Vão no anexo do PDF e são também enviadas à parte.`)}>
            <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />
            <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />
            {photos.length < MAX_PHOTOS && (
              <div
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); void addFiles(e.dataTransfer.files); }}
                className={cn('rounded-3xl border-2 border-dashed p-5 text-center transition', drag ? 'border-gold-500 bg-gold-50' : 'border-night/15 bg-mist/60')}>
                <ImagePlus className="mx-auto h-9 w-9 text-gold-600" aria-hidden />
                <p className="mt-2 text-sm font-semibold text-night">{tx('Ajoutez les photos de votre culte', 'Add the photos of your service', 'Junte as fotos do seu culto')}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <Button type="button" variant="primary" size="sm" icon={<Images className="h-4 w-4" />} onClick={() => fileInput.current?.click()}>{tx('Choisir dans la galerie', 'Choose from gallery', 'Escolher na galeria')}</Button>
                  <Button type="button" variant="outline" size="sm" icon={<Camera className="h-4 w-4" />} onClick={() => cameraInput.current?.click()}>{tx('Prendre une photo', 'Take a photo', 'Tirar uma foto')}</Button>
                </div>
              </div>
            )}
            {adding > 0 && <p className="mt-3 flex items-center gap-2 text-sm text-ink/60"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />{tx('Préparation des photos…', 'Preparing photos…', 'A preparar as fotos…')}</p>}
            {photos.length > 0 && (
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p, i) => (
                  <li key={p.id} className="overflow-hidden rounded-2xl border border-night/[0.08] bg-white shadow-sm">
                    <div className="relative aspect-[4/3] bg-night/[0.04]">
                      <img src={p.dataUrl} alt="" className="h-full w-full object-cover" />
                      <span className="absolute left-2 top-2 rounded-full bg-night/80 px-2 py-0.5 text-[11px] font-bold text-gold-300">{L.photo} {i + 1}</span>
                      <button type="button" onClick={() => { setPhotos((o) => o.filter((x) => x.id !== p.id)); setResult(null); }} aria-label={tx('Retirer la photo', 'Remove photo', 'Retirar a foto')}
                        className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-red-600 shadow"><Trash2 className="h-4 w-4" aria-hidden /></button>
                      <div className="absolute bottom-2 right-2 flex gap-1">
                        <button type="button" disabled={i === 0} onClick={() => movePhoto(i, -1)} className="h-7 rounded-full bg-white/90 px-2 text-xs font-bold text-night shadow disabled:opacity-40" aria-label={tx('Avancer', 'Move earlier', 'Avançar')}>←</button>
                        <button type="button" disabled={i === photos.length - 1} onClick={() => movePhoto(i, 1)} className="h-7 rounded-full bg-white/90 px-2 text-xs font-bold text-night shadow disabled:opacity-40" aria-label={tx('Reculer', 'Move later', 'Recuar')}>→</button>
                      </div>
                    </div>
                    <input value={p.caption} maxLength={70} onChange={(e) => { const v = e.target.value; setPhotos((o) => o.map((x) => (x.id === p.id ? { ...x, caption: v } : x))); setResult(null); }}
                      placeholder={tx('Légende (facultatif)', 'Caption (optional)', 'Legenda (facultativo)')} aria-label={`${tx('Légende', 'Caption', 'Legenda')} ${i + 1}`}
                      className="w-full border-t border-night/[0.06] px-3 py-2 text-xs focus:bg-gold-50/50 focus:outline-none" />
                  </li>
                ))}
              </ul>
            )}
          </Block>

          <Block n={7} title={L.s6}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={L.fields.leaderName} required error={err('leaderName')}>
                {(f) => <Input {...f} value={r.leaderName} onChange={(e) => set('leaderName', e.target.value)} maxLength={80} autoComplete="name" placeholder={tx('Ex. : Disciple KHONDE Jonathan', 'E.g. Disciple KHONDE Jonathan', 'Ex.: Discípulo KHONDE Jonathan')} />}
              </Field>
              <Field label={L.fields.leaderRole} required error={err('leaderRole')}>
                {(f) => <Input {...f} value={r.leaderRole} onChange={(e) => set('leaderRole', e.target.value)} maxLength={90} placeholder={tx('Ex. : Président JEBNM ville', 'E.g. JEBNM city president', 'Ex.: Presidente JEBNM cidade')} />}
              </Field>
              <Field label={L.fields.leaderPhone} className="sm:col-span-2">
                {(f) => <Input {...f} type="tel" value={r.leaderPhone} onChange={(e) => set('leaderPhone', e.target.value)} maxLength={30} autoComplete="tel" placeholder="+243 …" />}
              </Field>
            </div>
            <SignaturePad value={r.signature} onChange={(v) => set('signature', v)} label={tx('Signature (facultatif) : signez avec le doigt', 'Signature (optional): sign with your finger', 'Assinatura (facultativo): assine com o dedo')} clearLabel={tx('Effacer', 'Clear', 'Apagar')} />
          </Block>

          <Button type="button" variant="gold" size="lg" className="w-full" loading={busy} icon={<FileText className="h-4 w-4" />} onClick={() => void generate()}>
            {result ? tx('Refaire le rapport PDF', 'Rebuild the PDF report', 'Refazer o relatório PDF') : tx('Créer le rapport PDF', 'Create the PDF report', 'Criar o relatório PDF')}
          </Button>

          {error && <p className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert"><AlertCircle className="h-4 w-4 shrink-0" aria-hidden />{error}</p>}

          {result ? (
            <div id="rapport-pret" className="scroll-mt-40 overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-soft">
              <div className="flex items-center gap-3 bg-emerald-50 px-5 py-4">
                <CheckCircle2 className="h-9 w-9 shrink-0 text-emerald-600" aria-hidden />
                <div>
                  <h2 className="font-display text-xl font-semibold text-night">{shared ? tx('Merci, rapport envoyé !', 'Thank you, report sent!', 'Obrigado, relatório enviado!') : tx('Votre rapport est prêt', 'Your report is ready', 'O seu relatório está pronto')}</h2>
                  <p className="text-sm text-ink/65"><FileText className="mr-1 inline h-3.5 w-3.5" aria-hidden />{result.file.name} · {(result.file.size / 1024 / 1024).toFixed(1)} Mo{photos.length ? ` · ${photos.length} ${tx('photo(s)', 'photo(s)', 'foto(s)')}` : ''}</p>
                </div>
              </div>
              <div className="space-y-3 p-5">
                <Button type="button" variant="gold" size="lg" className="w-full" icon={<Send className="h-4 w-4" />} onClick={() => void shareAll()}>
                  {tx('Envoyer par WhatsApp (PDF + photos)', 'Send on WhatsApp (PDF + photos)', 'Enviar pelo WhatsApp (PDF + fotos)')}
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" icon={<Eye className="h-4 w-4" />} onClick={() => window.open(result.url, '_blank', 'noopener')}>{tx('Voir le PDF', 'View PDF', 'Ver o PDF')}</Button>
                  <Button type="button" variant="outline" icon={<Download className="h-4 w-4" />} onClick={() => download(result.url, result.file.name)}>{tx('Télécharger', 'Download', 'Descarregar')}</Button>
                </div>
                {photos.length > 0 && (
                  <Button type="button" variant="ghost" className="w-full" icon={<Images className="h-4 w-4" />} onClick={() => photos.forEach((p, i) => setTimeout(() => download(p.dataUrl, photoFileName(r, i)), 250 * i))}>
                    {tx('Télécharger les photos à part', 'Download the photos separately', 'Descarregar as fotos à parte')}
                  </Button>
                )}
                <p className="text-center text-xs text-ink/55">
                  {tx('Envoyez le rapport à la Conseillerie (Culture, Jeux éducatifs et Loisirs) ou dans le groupe des responsables.', 'Send the report to the Office (Culture, Educational Games and Leisure) or to the leaders’ group.', 'Envie o relatório ao Conselho (Cultura, Jogos educativos e Lazer) ou ao grupo dos responsáveis.')}{' '}
                  <a href={`https://wa.me/${RECEIVER_WA}?text=${encodeURIComponent(message())}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-gold-700 underline-offset-4 hover:underline">
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden />{defaultSiteSettings.contact.phone}
                  </a>
                </p>
              </div>
            </div>
          ) : null}

          <button type="button" onClick={restart} className="mx-auto flex items-center gap-1.5 text-sm text-ink/50 hover:text-night">
            <RotateCcw className="h-4 w-4" aria-hidden />{tx('Effacer et recommencer une nouvelle fiche', 'Clear and start a new form', 'Apagar e começar uma nova ficha')}
          </button>
        </div>

      </section>
    </>
  );
}

function Block({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-night/[0.08] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-night font-display text-sm font-semibold text-gold-300">{n}</span>
        <div>
          <h2 className="font-display text-lg font-semibold leading-8 text-night">{title}</h2>
          {hint && <p className="text-sm text-ink/60">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Counter({ label, value, onChange, invalid }: { label: string; value: string; onChange: (v: string) => void; invalid?: boolean }) {
  const n = parseInt(value, 10) || 0;
  const step = (d: number) => onChange(String(Math.max(0, n + d)));
  return (
    <div className={cn('rounded-2xl border bg-mist/50 p-2.5 text-center', invalid ? 'border-red-300' : 'border-night/10')}>
      <p className="truncate text-xs font-semibold text-ink/65">{label}</p>
      <input inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder="0" aria-label={label}
        className="mt-1 w-full bg-transparent text-center font-display text-3xl font-semibold tabular-nums text-night placeholder:text-ink/25 focus:outline-none" />
      <div className="mt-1 grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => step(-1)} className="h-8 rounded-xl bg-white text-lg font-bold text-night shadow-sm active:scale-95" aria-label={`${label} −1`}>−</button>
        <button type="button" onClick={() => step(1)} className="h-8 rounded-xl bg-white text-lg font-bold text-night shadow-sm active:scale-95" aria-label={`${label} +1`}>+</button>
      </div>
    </div>
  );
}

function SignaturePad({ value, onChange, label, clearLabel }: { value: string; onChange: (v: string) => void; label: string; clearLabel: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (value) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height);
      img.src = value;
    }
  }, []);

  const pos = (e: RPointerEvent<HTMLCanvasElement>) => {
    const c = ref.current!;
    const b = c.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * c.width, y: ((e.clientY - b.top) / b.height) * c.height };
  };
  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    e.preventDefault();
    ref.current!.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = pos(e);
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#101B33';
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
  };
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const p = pos(e);
    ctx.lineTo(p.x, p.y); ctx.stroke();
    dirty.current = true;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (dirty.current && ref.current) onChange(ref.current.toDataURL('image/png'));
  };
  const clear = () => {
    const c = ref.current;
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
    dirty.current = false;
    onChange('');
  };

  return (
    <div className="mt-4">
      <div className="mb-1.5 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-sm font-medium text-ink"><PenLine className="h-4 w-4 text-gold-600" aria-hidden />{label}</p>
        {value && <button type="button" onClick={clear} className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"><Eraser className="h-3.5 w-3.5" aria-hidden />{clearLabel}</button>}
      </div>
      <div className="relative select-none overflow-hidden rounded-2xl border border-dashed border-night/20 bg-mist/40">
        <canvas ref={ref} width={750} height={240} className="block h-32 w-full touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} />
        {!value && <X className="pointer-events-none absolute bottom-6 left-4 h-4 w-4 text-ink/25" aria-hidden />}
        <div className="pointer-events-none absolute inset-x-8 bottom-6 border-b border-night/15" />
      </div>
    </div>
  );
}
