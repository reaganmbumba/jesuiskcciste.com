import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Camera, Check, CheckCircle2, Download, ImagePlus, Loader2, Minus, Plus, RotateCcw, Send, X } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import {
  ACTIVITY_IDS, buildReportPdf, compressPhoto, dataUrlToBlob, emptyForm, MAX_PHOTOS, missingFields, photoFileName, RECEIVER_WA, REPORT_LABELS,
  reportFileName, reportMessage, submitReport, loadReportLogo, downloadUrl, youthCount, type ActivityId, type MissingKey, type ReportForm, type ReportPhoto,
} from '@/features/report/culteReports';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/format';

const DRAFT_KEY = 'kcc-compte-rendu-culte-2026';

function readDraft(): ReportForm {
  const base = emptyForm();
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? { ...base, ...(JSON.parse(raw) as Partial<ReportForm>) } : base;
  } catch { return base; }
}

/** Compte rendu du culte de clôture 2026 : fiche + photos, enregistré pour l'administration. */
export default function CulteReportPage() {
  const { tx, locale } = useI18n();
  const L = REPORT_LABELS[locale];
  const F = L.fields;
  usePageMeta({
    title: tx('Compte rendu du culte de clôture 2026', 'Report on the 2026 closing service', 'Relatório do culto de encerramento 2026'),
    image: '/images/compte-rendu/apercu-compte-rendu-logo-kcc.jpg',
    description: tx('Remplissez le formulaire en 3 minutes et ajoutez vos photos : votre rapport arrive à la Conseillerie.', 'Fill in the form in 3 minutes and add your photos: your report reaches the Office.', 'Preencha o formulário em 3 minutos e junte as suas fotos: o seu relatório chega ao Conselho.'),
  });

  const [f, setF] = useState<ReportForm>(() => readDraft());
  const [photos, setPhotos] = useState<ReportPhoto[]>([]);
  const [adding, setAdding] = useState(0);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState<{ done: number; total: number } | null>(null);
  const [sent, setSent] = useState<{ form: ReportForm; photos: ReportPhoto[]; pdf: File; files: File[] } | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  // Plein écran : la page du site derrière ne défile plus.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
  useEffect(() => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(f)); } catch { /* stockage plein */ } }, [f]);

  const set = <K extends keyof ReportForm>(k: K, v: ReportForm[K]) => setF((o) => ({ ...o, [k]: v }));
  const toggleAct = (id: ActivityId) => setF((o) => ({ ...o, activities: o.activities.includes(id) ? o.activities.filter((a) => a !== id) : ACTIVITY_IDS.filter((a) => a === id || o.activities.includes(a)) }));

  const missing = missingFields(f);
  const bad = (k: MissingKey) => tried && missing.includes(k);
  const youth = youthCount(f.youth);
  const steps = [
    f.province.trim().length > 1 && f.place.trim().length > 1,
    youth > 0,
    f.activities.length > 0 || !!f.otherActivities.trim(),
    !!(f.wentWell.trim() || f.difficulties.trim() || f.suggestions.trim()),
    f.senderName.trim().length > 1 && f.senderRole.trim().length > 1,
    photos.length > 0,
  ];
  const progress = Math.round((steps.filter(Boolean).length / steps.length) * 100);

  const addFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []).filter((x) => x.type.startsWith('image/'));
    const room = MAX_PHOTOS - photos.length;
    if (!files.length) return;
    if (room <= 0) { setError(tx(`${MAX_PHOTOS} photos au maximum.`, `${MAX_PHOTOS} photos at most.`, `${MAX_PHOTOS} fotos no máximo.`)); return; }
    const take = files.slice(0, room);
    if (files.length > room) setError(tx(`${MAX_PHOTOS} photos au maximum : les dernières n’ont pas été ajoutées.`, `${MAX_PHOTOS} photos at most: the last ones were not added.`, `${MAX_PHOTOS} fotos no máximo: as últimas não foram juntadas.`));
    setAdding(take.length);
    for (const file of take) {
      try {
        const p = await compressPhoto(file);
        setPhotos((o) => (o.length >= MAX_PHOTOS ? o : [...o, { ...p, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}` }]));
      } catch { setError(tx('Une photo n’a pas pu être lue.', 'A photo could not be read.', 'Uma foto não pôde ser lida.')); }
      setAdding((n) => n - 1);
    }
  };

  const send = async () => {
    setTried(true);
    setError('');
    if (missing.length) {
      setError(tx('Merci de remplir les champs marqués d’une étoile.', 'Please fill in the fields marked with a star.', 'Preencha os campos marcados com uma estrela.'));
      document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (adding > 0) return;
    setSending({ done: 0, total: photos.length });
    try {
      // Le PDF (en français, avec les photos) est fait tout de suite et part avec le rapport.
      let pdf: Blob | null = null;
      try { pdf = buildReportPdf(f, photos, { locale: 'fr', logo: await loadReportLogo() }).output('blob'); } catch { pdf = null; }
      await submitReport(f, photos, locale, (done, total) => setSending({ done, total }), pdf);
      // PDF prêt d'avance (dans la langue du responsable) : le partage WhatsApp s'ouvre d'un seul geste.
      const mine = locale === 'fr' && pdf ? pdf : buildReportPdf(f, photos, { locale, logo: await loadReportLogo() }).output('blob');
      const pdfFile = new File([mine], reportFileName(f), { type: 'application/pdf' });
      const files = [pdfFile, ...photos.map((p, i) => new File([dataUrlToBlob(p.dataUrl)], photoFileName(f, i), { type: 'image/jpeg' }))];
      setSent({ form: f, photos, pdf: pdfFile, files });
      setF(emptyForm()); setPhotos([]); setTried(false);
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* rien */ }
      document.getElementById('cr-plein-ecran')?.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError(e instanceof Error ? e.message : tx('L’envoi a échoué. Réessayez.', 'Sending failed. Try again.', 'O envio falhou. Tente de novo.'));
    } finally { setSending(null); }
  };

  const downloadPdf = () => {
    if (!sent) return;
    const url = URL.createObjectURL(sent.pdf);
    downloadUrl(url, sent.pdf.name);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  const shareWhatsapp = () => {
    if (!sent) return;
    const text = reportMessage(sent.form, locale, sent.photos.length);
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    for (const set of [sent.files, [sent.pdf]]) {
      if (nav.share && nav.canShare?.({ files: set })) {
        nav.share({ files: set, title: L.title, text }).catch(() => { /* annulé */ });
        return;
      }
    }
    downloadPdf();
    window.open(`https://wa.me/${RECEIVER_WA}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <div id="cr-plein-ecran" className="fixed inset-0 z-[55] h-[100dvh] w-screen overflow-y-auto overscroll-contain bg-[#fbf8f5] pb-16">
      {/* Bandeau */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#b8452a] to-[#8f3320] px-5 pb-20 pt-9 text-white">
        <div className="pointer-events-none absolute -right-16 -top-12 h-56 w-56 animate-[spin_18s_linear_infinite] rounded-full border-[28px] border-white/10" aria-hidden />
        <Link to="/" aria-label={tx('Fermer et revenir au site', 'Close and go back to the site', 'Fechar e voltar ao site')}
          className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"><X className="h-5 w-5" aria-hidden /></Link>
        <div className="relative mx-auto max-w-2xl pr-10">
          <p className="text-[13px] font-semibold opacity-90">{L.youthOrg}</p>
          <h1 className="mt-2 text-[2rem] font-extrabold leading-[1.08] sm:text-[2.6rem]">{tx('Compte rendu du culte de clôture 2026', 'Report on the 2026 closing service', 'Relatório do culto de encerramento 2026')}</h1>
          <p className="mt-3 max-w-xl text-[15px] opacity-90">
            {tx('Remplissez ce formulaire en 3 minutes, ajoutez vos photos, puis appuyez sur le bouton vert : votre rapport arrive directement à la Conseillerie.',
              'Fill in this form in 3 minutes, add your photos, then press the green button: your report goes straight to the Office.',
              'Preencha este formulário em 3 minutos, junte as suas fotos e carregue no botão verde: o seu relatório chega diretamente ao Conselho.')}
          </p>
          <p className="mt-2 text-[13px] font-semibold text-white/85">{tx('À envoyer au plus tard le dimanche 3 janvier 2027.', 'To be sent by Sunday 3 January 2027 at the latest.', 'A enviar o mais tardar no domingo, 3 de janeiro de 2027.')}</p>
        </div>
      </header>

      <main className="relative mx-auto -mt-12 max-w-2xl px-3.5">
        {sent ? (
          <div className="rounded-[20px] border border-[#e6ddd5] bg-white p-6 text-center shadow-sm">
            <CheckCircle2 className="mx-auto h-14 w-14 text-[#1f9d55]" aria-hidden />
            <h2 className="mt-3 text-2xl font-extrabold text-[#1b1a17]">{tx('Merci, votre rapport est bien arrivé !', 'Thank you, your report has arrived!', 'Obrigado, o seu relatório chegou!')}</h2>
            <p className="mt-2 text-[15px] text-[#6b625b]">
              {sent.form.place} · {sent.form.province} · {youthCount(sent.form.youth)} {L.youthBig}{sent.photos.length ? ` · ${sent.photos.length} ${tx('photo(s)', 'photo(s)', 'foto(s)')}` : ''}
            </p>
            <p className="mt-1 text-sm text-[#6b625b]">{tx('Votre rapport est arrivé à la Conseillerie en PDF, avec vos photos. Vous pouvez aussi garder ce PDF ou l’envoyer sur WhatsApp.', 'Your report reached the Office as a PDF, with your photos. You can also keep this PDF or send it on WhatsApp.', 'O seu relatório chegou ao Conselho em PDF, com as suas fotos. Também pode guardar este PDF ou enviá-lo pelo WhatsApp.')}</p>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <button type="button" onClick={downloadPdf} className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border-2 border-[#b8452a] px-5 font-bold text-[#b8452a] transition hover:bg-[#b8452a]/5 disabled:opacity-50">
                <Download className="h-4 w-4" aria-hidden />{tx('Télécharger le PDF', 'Download the PDF', 'Descarregar o PDF')}
              </button>
              <button type="button" onClick={shareWhatsapp} className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#25d366] px-5 font-bold text-white transition hover:brightness-95 disabled:opacity-50">
                <Send className="h-4 w-4" aria-hidden />{tx('Envoyer le PDF par WhatsApp', 'Send the PDF on WhatsApp', 'Enviar o PDF pelo WhatsApp')}
              </button>
            </div>
            <button type="button" onClick={() => setSent(null)} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6b625b] hover:text-[#1b1a17]">
              <RotateCcw className="h-4 w-4" aria-hidden />{tx('Envoyer le rapport d’un autre culte', 'Send the report of another service', 'Enviar o relatório de outro culto')}
            </button>
          </div>
        ) : (
          <>
            <div className="sticky top-2 z-20 mb-3.5 rounded-2xl border border-[#e6ddd5] bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur">
              <div className="flex justify-between text-xs font-semibold text-[#6b625b]"><span>{tx('Votre rapport', 'Your report', 'O seu relatório')}</span><span className="tabular-nums">{progress} %</span></div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#efe7e0]"><div className="h-full rounded-full bg-gradient-to-r from-[#b8452a] to-[#25d366] transition-all duration-500" style={{ width: `${progress}%` }} /></div>
            </div>

            <Step n={1} ok={steps[0]} title={tx('Où s’est tenu le culte ?', 'Where was the service held?', 'Onde se realizou o culto?')}>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label={F.province} required invalid={bad('province')} value={f.province} onChange={(v) => set('province', v)} max={120} placeholder={tx('Ex. Kongo Central, Muanda', 'E.g. Kongo Central, Muanda', 'Ex. Luanda')} />
                <TextField label={F.place} required invalid={bad('place')} value={f.place} onChange={(v) => set('place', v)} max={160} placeholder={tx('Ex. Paroisse Pika-Pende', 'E.g. Pika-Pende parish', 'Ex. Paróquia Pika-Pende')} />
              </div>
            </Step>

            <Step n={2} ok={steps[1]} title={tx('Combien de jeunes étaient présents ?', 'How many young people were present?', 'Quantos jovens estavam presentes?')}>
              <div className="flex items-center gap-2.5">
                <button type="button" onClick={() => set('youth', String(Math.max(0, youth - 1)))} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border-[1.5px] border-[#e6ddd5] bg-white active:scale-95" aria-label="−1"><Minus className="h-5 w-5" aria-hidden /></button>
                <input inputMode="numeric" value={f.youth} onChange={(e) => set('youth', e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="0" aria-label={F.youth}
                  className="h-12 w-full rounded-xl border-[1.5px] border-[#e6ddd5] bg-white text-center text-2xl font-extrabold tabular-nums focus:border-[#b8452a] focus:outline-none focus:ring-4 focus:ring-[#b8452a]/20" />
                <button type="button" onClick={() => set('youth', String(youth + 1))} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border-[1.5px] border-[#e6ddd5] bg-white active:scale-95" aria-label="+1"><Plus className="h-5 w-5" aria-hidden /></button>
              </div>
              <p className="mt-1.5 text-[13px] text-[#6b625b]">{tx('Tapez le nombre ou utilisez les boutons.', 'Type the number or use the buttons.', 'Escreva o número ou use os botões.')}</p>
            </Step>

            <Step n={3} ok={steps[2]} title={tx('Quelles activités avez-vous réalisées ?', 'Which activities did you hold?', 'Que atividades realizaram?')}>
              <div className="flex flex-wrap gap-2">
                {ACTIVITY_IDS.map((id) => {
                  const on = f.activities.includes(id);
                  return (
                    <button key={id} type="button" aria-pressed={on} onClick={() => toggleAct(id)}
                      className={cn('inline-flex min-h-[44px] items-center gap-2 rounded-full border-[1.5px] px-4 text-sm font-semibold transition', on ? 'border-[#b8452a] bg-[#b8452a] text-white' : 'border-[#e6ddd5] bg-white text-[#1b1a17] hover:border-[#b8452a]/50')}>
                      <span className={cn('grid h-4 w-4 place-items-center rounded-full border-2', on ? 'border-white bg-white text-[#b8452a]' : 'border-[#b9aea5]')}>{on && <Check className="h-3 w-3" strokeWidth={4} aria-hidden />}</span>
                      {L.activity[id]}
                    </button>
                  );
                })}
              </div>
              <TextArea label={tx('Autres activités réalisées (hors liste)', 'Other activities held (not listed)', 'Outras atividades realizadas (fora da lista)')} value={f.otherActivities} onChange={(v) => set('otherActivities', v)} max={1000} placeholder={tx('Ex. Match de football, remise de cadeaux aux enfants…', 'E.g. Football match, gifts for the children…', 'Ex. Jogo de futebol, entrega de presentes às crianças…')} />
              <TextField label={tx('Équipe gagnante du quiz (si quiz)', 'Quiz winning team (if quiz)', 'Equipa vencedora do quiz (se houve quiz)')} value={f.quizWinner} onChange={(v) => set('quizWinner', v)} max={160} placeholder={tx('Ex. Section 08 Mars', 'E.g. Section 08 Mars', 'Ex. Secção 08 Mars')} />
            </Step>

            <Step n={4} ok={steps[3]} title={tx('Votre appréciation', 'Your assessment', 'A sua apreciação')}>
              <TextArea label={F.wentWell} value={f.wentWell} onChange={(v) => set('wentWell', v)} max={2000} />
              <TextArea label={F.difficulties} value={f.difficulties} onChange={(v) => set('difficulties', v)} max={2000} />
              <TextArea label={F.suggestions} value={f.suggestions} onChange={(v) => set('suggestions', v)} max={2000} />
            </Step>

            <Step n={5} ok={steps[4]} title={tx('Qui envoie ce rapport ?', 'Who is sending this report?', 'Quem envia este relatório?')}>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label={F.senderName} required invalid={bad('senderName')} value={f.senderName} onChange={(v) => set('senderName', v)} max={100} autoComplete="name" />
                <TextField label={F.senderRole} required invalid={bad('senderRole')} value={f.senderRole} onChange={(v) => set('senderRole', v)} max={120} placeholder={tx('Ex. Président urbain JEBNM', 'E.g. JEBNM city president', 'Ex. Presidente urbano JEBNM')} />
              </div>
              <TextField label={`${F.senderPhone} (${tx('facultatif', 'optional', 'facultativo')})`} type="tel" value={f.senderPhone} onChange={(v) => set('senderPhone', v)} max={40} autoComplete="tel" placeholder="+243 …" />
            </Step>

            <Step n={6} ok={steps[5]} title={tx('Ajoutez vos photos', 'Add your photos', 'Junte as suas fotos')}>
              <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />
              <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />
              {photos.length < MAX_PHOTOS && (
                <div className="rounded-2xl border-2 border-dashed border-[#b8452a]/50 bg-[#b8452a]/[0.05] px-4 py-5 text-center">
                  <ImagePlus className="mx-auto h-9 w-9 text-[#b8452a]" aria-hidden />
                  <p className="mt-1.5 text-base font-bold text-[#b8452a]">{tx('Appuyez pour choisir des photos', 'Tap to choose photos', 'Toque para escolher fotos')}</p>
                  <p className="text-[13px] text-[#6b625b]">{tx(`Vous pouvez en sélectionner plusieurs à la fois (5 conseillées, ${MAX_PHOTOS} au maximum).`, `You can pick several at once (5 recommended, ${MAX_PHOTOS} at most).`, `Pode escolher várias de uma vez (5 aconselhadas, ${MAX_PHOTOS} no máximo).`)}</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#b8452a] px-5 text-sm font-bold text-white"><ImagePlus className="h-4 w-4" aria-hidden />{tx('Galerie', 'Gallery', 'Galeria')}</button>
                    <button type="button" onClick={() => cameraInput.current?.click()} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-[1.5px] border-[#b8452a] px-5 text-sm font-bold text-[#b8452a]"><Camera className="h-4 w-4" aria-hidden />{tx('Appareil photo', 'Camera', 'Câmara')}</button>
                  </div>
                </div>
              )}
              {adding > 0 && <p className="mt-3 flex items-center gap-2 text-sm text-[#6b625b]"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />{tx('Préparation des photos…', 'Preparing photos…', 'A preparar as fotos…')}</p>}
              {photos.length > 0 ? (
                <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {photos.map((p, i) => (
                    <li key={p.id} className="relative aspect-square overflow-hidden rounded-xl">
                      <img src={p.dataUrl} alt={`${L.photo} ${i + 1}`} className="h-full w-full object-cover" />
                      <span className="absolute bottom-1 left-1 rounded-full bg-black/60 px-1.5 text-[11px] font-bold text-white">{i + 1}</span>
                      <button type="button" onClick={() => setPhotos((o) => o.filter((x) => x.id !== p.id))} aria-label={tx('Retirer la photo', 'Remove photo', 'Retirar a foto')}
                        className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white"><X className="h-4 w-4" aria-hidden /></button>
                    </li>
                  ))}
                </ul>
              ) : adding === 0 && <p className="mt-2 text-center text-[13px] text-[#6b625b]">{tx('Aucune photo choisie.', 'No photo chosen.', 'Nenhuma foto escolhida.')}</p>}
            </Step>

            {error && <p className="mb-3 flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert"><AlertCircle className="h-4 w-4 shrink-0" aria-hidden />{error}</p>}

            <button type="button" onClick={() => void send()} disabled={!!sending || adding > 0}
              className={cn('flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-full px-6 text-[17px] font-extrabold text-white shadow-[0_12px_30px_-12px_rgba(37,211,102,.8)] transition disabled:opacity-70',
                missing.length ? 'bg-[#25d366]/60' : 'bg-[#25d366] hover:brightness-95')}>
              {sending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
              {sending
                ? (sending.total ? tx(`Envoi des photos ${sending.done}/${sending.total}…`, `Sending photos ${sending.done}/${sending.total}…`, `A enviar as fotos ${sending.done}/${sending.total}…`) : tx('Envoi…', 'Sending…', 'A enviar…'))
                : `${tx('Envoyer le rapport', 'Send the report', 'Enviar o relatório')}${photos.length ? ` (${photos.length} ${tx('photo', 'photo', 'foto')}${photos.length > 1 ? 's' : ''})` : ''}`}
            </button>
            <p className="mt-2 text-center text-xs text-[#6b625b]">{tx('Votre rapport et vos photos ne sont visibles que par la Conseillerie.', 'Your report and photos are only visible to the Office.', 'O seu relatório e as suas fotos só são visíveis para o Conselho.')}</p>
          </>
        )}
      </main>
    </div>
  );
}

function Step({ n, ok, title, children }: { n: number; ok: boolean; title: string; children: ReactNode }) {
  return (
    <section className="mb-3.5 rounded-[18px] border border-[#e6ddd5] bg-white px-4 py-[18px] shadow-[0_1px_2px_rgba(0,0,0,.03)]">
      <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold text-[#1b1a17]">
        <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-[15px] text-white transition', ok ? 'scale-105 bg-[#25d366]' : 'bg-[#b8452a]')}>{ok ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> : n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

const inputCls = 'w-full rounded-xl border-[1.5px] border-[#e6ddd5] bg-white px-3 py-3 text-base text-[#1b1a17] placeholder:text-[#b9aea5] transition focus:border-[#b8452a] focus:outline-none focus:ring-4 focus:ring-[#b8452a]/20 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-100';

function TextField({ label, value, onChange, required, invalid, max, placeholder, type = 'text', autoComplete }: { label: string; value: string; onChange: (v: string) => void; required?: boolean; invalid?: boolean; max: number; placeholder?: string; type?: string; autoComplete?: string }) {
  return (
    <label className="mt-2.5 block first:mt-0">
      <span className="mb-1 block text-sm font-semibold text-[#1b1a17]">{label} {required && <i className="not-italic text-[#b8452a]">*</i>}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} placeholder={placeholder} autoComplete={autoComplete} aria-invalid={invalid || undefined} className={inputCls} />
    </label>
  );
}

function TextArea({ label, value, onChange, max, placeholder }: { label: string; value: string; onChange: (v: string) => void; max: number; placeholder?: string }) {
  return (
    <label className="mt-2.5 block">
      <span className="mb-1 block text-sm font-semibold text-[#1b1a17]">{label}</span>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} placeholder={placeholder} rows={3} className={cn(inputCls, 'min-h-[80px] resize-y')} />
    </label>
  );
}
