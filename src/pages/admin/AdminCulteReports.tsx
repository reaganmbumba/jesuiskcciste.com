import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Download, ExternalLink, FileText, Images, Mail, MailOpen, MapPin, Search, Trash2, Users } from 'lucide-react';
import { Button, buttonClass } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { StatCard } from '@/components/ui/Misc';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import {
  ACTIVITY_IDS, buildReportPdf, deleteReport, reportPdfUrl, listReports, markRead, photoUrls, REPORT_LABELS, reportErrorText, reportFileName, reportsCsv, reportToForm, urlToPhoto,
  downloadUrl, loadReportLogo, type CulteReport,
} from '@/features/report/culteReports';
import { useAsync } from '@/hooks/useAsync';
import { downloadCsv } from '@/utils/csv';
import { cn } from '@/utils/format';

const L = REPORT_LABELS.fr;
const nf = (n: number) => n.toLocaleString('fr-FR');
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const when = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Rapports des cultes envoyés depuis /compte-rendu. */
export default function AdminCulteReports() {
  const { notify } = useToast();
  const list = useAsync(() => listReports(), []);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<CulteReport | null>(null);
  const [toDelete, setToDelete] = useState<CulteReport | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});

  const all = useMemo(() => (list.data ?? []).map((r) => ({ ...r, isRead: readIds[r.id] ?? r.isRead })), [list.data, readIds]);
  const rows = useMemo(() => {
    const s = plain(q.trim());
    return s ? all.filter((r) => plain(`${r.province} ${r.place} ${r.senderName} ${r.senderRole}`).includes(s)) : all;
  }, [all, q]);

  if (list.error) return <ErrorState error={new Error(reportErrorText(list.error))} onRetry={list.reload} />;
  if (list.loading) return <Skeleton className="h-64 rounded-2xl" />;

  const youth = all.reduce((t, r) => t + r.youth, 0);
  const photos = all.reduce((t, r) => t + r.photoPaths.length, 0);
  const unread = all.filter((r) => !r.isRead).length;

  const openReport = (r: CulteReport) => {
    setOpen(r);
    if (!r.isRead) {
      setReadIds((o) => ({ ...o, [r.id]: true }));
      markRead(r.id).catch(() => { /* lecture seule : on garde l'affichage */ });
    }
  };
  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try { await deleteReport(toDelete); notify('Rapport supprimé.'); setToDelete(null); setOpen(null); await list.reload(); }
    catch (e) { notify(reportErrorText(e), 'error'); } finally { setDeleting(false); }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="mb-1 font-display text-2xl font-semibold text-night">Comptes rendus des cultes</h1>
          <p className="text-sm text-ink/60">Rapports envoyés depuis <Link to="/compte-rendu" target="_blank" className="inline-flex items-center gap-1 font-semibold text-gold-700">/compte-rendu <ExternalLink className="h-3.5 w-3.5" aria-hidden /></Link>. Seule l’administration les voit, photos comprises.</p>
        </div>
        <Button size="sm" variant="outline" icon={<Download className="h-4 w-4" />} disabled={!all.length} onClick={() => downloadCsv(`comptes-rendus-cultes-${new Date().toISOString().slice(0, 10)}.csv`, reportsCsv(all))}>Excel de tous les rapports</Button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<FileText className="h-5 w-5" />} label="Rapports reçus" value={nf(all.length)} hint={unread ? <span className="text-xs font-semibold text-red-600">{unread} non lu{unread > 1 ? 's' : ''}</span> : undefined} />
        <StatCard icon={<Users className="h-5 w-5" />} label="Jeunes présents (total)" value={nf(youth)} />
        <StatCard icon={<MapPin className="h-5 w-5" />} label="Villes / provinces" value={nf(new Set(all.map((r) => plain(r.province))).size)} />
        <StatCard icon={<Images className="h-5 w-5" />} label="Photos" value={nf(photos)} />
      </div>

      {!all.length ? (
        <EmptyState title="Aucun rapport pour l’instant" description="Envoyez le lien jesuiskcciste.com/compte-rendu aux responsables : chaque rapport apparaîtra ici avec ses photos." />
      ) : (
        <>
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
            <Input aria-label="Rechercher" placeholder="Rechercher une ville, une paroisse, un nom…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((r) => (
              <button key={r.id} type="button" onClick={() => openReport(r)}
                className={cn('rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md', r.isRead ? 'border-night/[0.08]' : 'border-[#b8452a]/50 ring-2 ring-[#b8452a]/10')}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-night">{r.place}</p>
                    <p className="truncate text-sm text-ink/60">{r.province}</p>
                  </div>
                  {!r.isRead && <span className="shrink-0 rounded-full bg-[#b8452a] px-2 py-0.5 text-[11px] font-bold text-white">Nouveau</span>}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/65">
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" aria-hidden /><b className="text-night">{nf(r.youth)}</b> jeunes</span>
                  <span className="inline-flex items-center gap-1"><CalendarCheck className="h-3.5 w-3.5" aria-hidden />{r.activities.length} activité{r.activities.length > 1 ? 's' : ''}</span>
                  <span className="inline-flex items-center gap-1"><Images className="h-3.5 w-3.5" aria-hidden />{r.photoPaths.length} photo{r.photoPaths.length > 1 ? 's' : ''}</span>
                </div>
                <p className="mt-2 truncate text-xs text-ink/50">{r.senderName} · {r.senderRole} · {when(r.createdAt)}</p>
              </button>
            ))}
          </div>
        </>
      )}

      {open && <ReportModal report={open} onClose={() => setOpen(null)} onDelete={() => setToDelete(open)} onToggleRead={() => {
        const v = !(readIds[open.id] ?? open.isRead);
        setReadIds((o) => ({ ...o, [open.id]: v }));
        markRead(open.id, v).catch((e) => notify(reportErrorText(e), 'error'));
      }} isRead={readIds[open.id] ?? open.isRead} />}

      <ConfirmDialog open={!!toDelete} danger loading={deleting} title="Supprimer ce rapport ?" confirmLabel="Supprimer"
        message={<>Le rapport de <b>{toDelete?.place}</b> et ses photos seront supprimés définitivement.</>}
        onConfirm={() => void remove()} onCancel={() => setToDelete(null)} />
    </>
  );
}

function ReportModal({ report: r, onClose, onDelete, onToggleRead, isRead }: { report: CulteReport; onClose: () => void; onDelete: () => void; onToggleRead: () => void; isRead: boolean }) {
  const { notify } = useToast();
  const [urls, setUrls] = useState<string[] | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null | undefined>(undefined);
  const [big, setBig] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrls(null);
    setPdfUrl(undefined);
    photoUrls(r).then((u) => alive && setUrls(u)).catch(() => alive && setUrls([]));
    reportPdfUrl(r).then((u) => alive && setPdfUrl(u)).catch(() => alive && setPdfUrl(null));
    return () => { alive = false; };
  }, [r]);

  const pdf = async () => {
    setBusy(true);
    try {
      const ph = await Promise.all((urls ?? []).map((u) => urlToPhoto(u)));
      const doc = buildReportPdf(reportToForm(r), ph, { locale: 'fr', logo: await loadReportLogo(), date: new Date(r.createdAt) });
      const url = URL.createObjectURL(doc.output('blob'));
      downloadUrl(url, reportFileName(r));
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) { notify(reportErrorText(e), 'error'); } finally { setBusy(false); }
  };

  const Item = ({ label, value }: { label: string; value: string }) => (
    <div className="grid grid-cols-[9.5rem_minmax(0,1fr)] gap-3 border-b border-night/[0.06] py-2 text-sm last:border-0">
      <dt className="font-semibold text-ink/60">{label}</dt>
      <dd className={cn('whitespace-pre-wrap', value.trim() ? 'text-night' : 'text-ink/35')}>{value.trim() || '—'}</dd>
    </div>
  );

  return (
    <Modal open onClose={onClose} size="lg" title={r.place}
      footer={<div className="flex w-full flex-wrap justify-between gap-2">
        <Button variant="ghost" size="sm" icon={<Trash2 className="h-4 w-4" />} className="text-red-700" onClick={onDelete}>Supprimer</Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" icon={isRead ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />} onClick={onToggleRead}>{isRead ? 'Marquer non lu' : 'Marquer lu'}</Button>
          {pdfUrl ? (
            <a href={pdfUrl} target="_blank" rel="noreferrer" className={buttonClass('gold', 'sm')}><FileText className="h-4 w-4" aria-hidden />Ouvrir le PDF</a>
          ) : (
            <Button variant="gold" size="sm" loading={busy || pdfUrl === undefined} disabled={urls === null} icon={<Download className="h-4 w-4" />} onClick={() => void pdf()}>Télécharger le PDF</Button>
          )}
        </div>
      </div>}>
      <p className="mb-3 text-sm text-ink/60">{r.province} · reçu le {new Date(r.createdAt).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</p>
      <div className="mb-4 flex items-baseline gap-2 rounded-2xl bg-[#b8452a]/[0.07] px-4 py-3">
        <span className="font-display text-3xl font-semibold text-[#b8452a]">{nf(r.youth)}</span><span className="text-sm text-ink/70">jeunes présents</span>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {ACTIVITY_IDS.map((id) => {
          const on = r.activities.includes(id);
          return <span key={id} className={cn('rounded-full px-3 py-1 text-xs font-semibold', on ? 'bg-emerald-600 text-white' : 'bg-night/[0.05] text-ink/40 line-through')}>{L.activity[id]}</span>;
        })}
      </div>
      <dl>
        <Item label={L.fields.otherActivities} value={r.otherActivities} />
        <Item label={L.fields.quizWinner} value={r.quizWinner} />
        <Item label={L.fields.wentWell} value={r.wentWell} />
        <Item label={L.fields.difficulties} value={r.difficulties} />
        <Item label={L.fields.suggestions} value={r.suggestions} />
        <Item label="Envoyé par" value={`${r.senderName} – ${r.senderRole}`} />
        <Item label={L.fields.senderPhone} value={r.senderPhone} />
      </dl>
      <h3 className="mb-2 mt-5 text-sm font-semibold text-night">Photos ({r.photoPaths.length})</h3>
      {urls === null ? <Skeleton className="h-28 rounded-xl" /> : urls.length ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {urls.map((u, i) => (
            <button key={u} type="button" onClick={() => setBig(u)} className="relative aspect-square overflow-hidden rounded-xl bg-night/5">
              <img src={u} alt={`Photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
              <span className="absolute bottom-1 left-1 rounded-full bg-black/60 px-1.5 text-[11px] font-bold text-white">{i + 1}</span>
            </button>
          ))}
        </div>
      ) : <p className="text-sm text-ink/50">Aucune photo.</p>}
      {big && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/85 p-4" onClick={() => setBig(null)} role="presentation">
          <img src={big} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
          <a href={big} download target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="absolute bottom-6 rounded-full bg-white px-4 py-2 text-sm font-semibold text-night">Ouvrir / enregistrer la photo</a>
        </div>
      )}
    </Modal>
  );
}
