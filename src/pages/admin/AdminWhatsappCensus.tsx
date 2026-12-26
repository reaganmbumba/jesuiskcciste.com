import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Copy, Download, ExternalLink, Search, Trash2, UserRound, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Form';
import { StatCard } from '@/components/ui/Misc';
import { ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { Tabs } from '@/features/administration/CrudTable';
import { deleteWaEntry, formatWhatsapp, listWaCensus, summarizeWa, waErrorText, waParishCsv, waPeopleCsv, waSummaryText, type WaEntry } from '@/features/census/whatsappCensus';
import { useAsync } from '@/hooks/useAsync';
import { downloadCsv } from '@/utils/csv';
import { formatDate } from '@/utils/format';

const nf = (n: number) => n.toLocaleString('fr-FR');
const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);
const today = () => new Date().toISOString().slice(0, 10);
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function AdminWhatsappCensus() {
  const { notify } = useToast();
  const list = useAsync(() => listWaCensus(), []);
  const [tab, setTab] = useState<'paroisses' | 'noms'>('paroisses');
  const [parish, setParish] = useState('');
  const [q, setQ] = useState('');
  const [toDelete, setToDelete] = useState<WaEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const all = useMemo(() => list.data ?? [], [list.data]);
  const sum = useMemo(() => summarizeWa(all), [all]);
  const rows = useMemo(() => {
    const byParish = parish ? all.filter((r) => r.parish === parish) : all;
    const s = plain(q.trim());
    return s ? byParish.filter((r) => plain(`${r.name} ${r.parish} ${r.whatsapp ?? ''}`).includes(s)) : byParish;
  }, [all, parish, q]);

  if (list.error) return <ErrorState error={new Error(waErrorText(list.error))} onRetry={list.reload} />;
  if (list.loading) return <Skeleton className="h-64 rounded-2xl" />;

  const max = Math.max(1, ...sum.parishes.map((p) => p.total));

  const copyText = async () => {
    try { await navigator.clipboard.writeText(waSummaryText(sum)); notify('Texte copié : collez-le dans le groupe WhatsApp.'); } catch { notify('Copie impossible sur cet appareil.', 'error'); }
  };
  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try { await deleteWaEntry(toDelete.id); notify('Inscription supprimée.'); setToDelete(null); await list.reload(); } catch (e) { notify(waErrorText(e), 'error'); } finally { setDeleting(false); }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="mb-1 font-display text-2xl font-semibold text-night">Recensement du groupe WhatsApp</h1>
          <p className="text-sm text-ink/60">Inscriptions envoyées depuis <Link to="/recensement-whatsapp" target="_blank" className="inline-flex items-center gap-1 font-semibold text-gold-700">/recensement-whatsapp <ExternalLink className="h-3.5 w-3.5" aria-hidden /></Link>. Le public ne voit que le total.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="gold" icon={<Copy className="h-4 w-4" />} disabled={!all.length} onClick={() => void copyText()}>Copier les chiffres pour WhatsApp</Button>
          <Button size="sm" variant="outline" icon={<Download className="h-4 w-4" />} disabled={!all.length} onClick={() => downloadCsv(`recensement-whatsapp-paroisses-${today()}.csv`, waParishCsv(sum))}>Excel par paroisse</Button>
          <Button size="sm" variant="outline" icon={<Download className="h-4 w-4" />} disabled={!all.length} onClick={() => downloadCsv(`recensement-whatsapp-noms-${today()}.csv`, waPeopleCsv(all))}>Excel des noms</Button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<Users className="h-5 w-5" />} label="Personnes recensées" value={nf(sum.total)} />
        <StatCard icon={<UserRound className="h-5 w-5" />} label="Hommes" value={nf(sum.men)} hint={<span className="text-xs text-ink/50">{pct(sum.men, sum.total)} %</span>} />
        <StatCard icon={<UserRound className="h-5 w-5" />} label="Femmes" value={nf(sum.women)} hint={<span className="text-xs text-ink/50">{pct(sum.women, sum.total)} %</span>} />
        <StatCard icon={<Building2 className="h-5 w-5" />} label="Paroisses" value={nf(sum.parishes.length)} />
      </div>

      <Tabs tabs={[{ key: 'paroisses', label: `Par paroisse (${sum.parishes.length})` }, { key: 'noms', label: `Noms (${all.length})` }]} value={tab} onChange={setTab} />

      {!all.length ? (
        <EmptyState title="Personne n’est encore recensé" description="Partagez le lien jesuiskcciste.com/recensement-whatsapp dans le groupe WhatsApp." />
      ) : tab === 'paroisses' ? (
        <Card><CardBody>
          <div className="mb-3 flex flex-wrap gap-4 text-xs text-ink/60"><span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-night-600" />Hommes</span><span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-gold-500" />Femmes</span></div>
          <ol className="space-y-3">
            {sum.parishes.map((p, i) => (
              <li key={p.parish} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_auto]">
                <button type="button" className="truncate text-left font-medium text-night hover:text-gold-700" title={p.parish} onClick={() => { setParish(p.parish); setTab('noms'); }}>{i + 1}. {p.parish}</button>
                <span className="order-3 col-span-2 flex h-3.5 overflow-hidden rounded-full bg-mist sm:order-none sm:col-span-1" style={{ width: '100%' }}>
                  <span className="h-full bg-night-600" style={{ width: `${(p.men / max) * 100}%` }} title={`${p.men} hommes`} />
                  <span className="h-full bg-gold-500" style={{ width: `${(p.women / max) * 100}%` }} title={`${p.women} femmes`} />
                </span>
                <span className="text-right tabular-nums"><b>{nf(p.total)}</b> <span className="text-xs text-ink/55">{p.men} H · {p.women} F</span></span>
              </li>
            ))}
          </ol>
        </CardBody></Card>
      ) : (
        <>
          <Card className="mb-4"><CardBody className="grid gap-3 sm:grid-cols-2">
            <Select aria-label="Paroisse" value={parish} onChange={(e) => setParish(e.target.value)}>
              <option value="">Toutes les paroisses ({sum.parishes.length})</option>
              {sum.parishes.map((p) => <option key={p.parish} value={p.parish}>{p.parish} ({p.total})</option>)}
            </Select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
              <Input aria-label="Rechercher" placeholder="Rechercher un nom ou un numéro…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
            </div>
          </CardBody></Card>
          <Card><CardBody className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <thead><tr className="border-b border-night/10 text-left text-xs uppercase tracking-wide text-ink/50"><th className="py-2 pr-3">Nom</th><th className="py-2 pr-3">Sexe</th><th className="py-2 pr-3">WhatsApp</th><th className="py-2 pr-3">Paroisse</th><th className="py-2 pr-3">Date</th><th className="py-2" /></tr></thead>
              <tbody>
                {rows.slice(0, 500).map((r) => (
                  <tr key={r.id} className="border-b border-night/[0.05]">
                    <td className="py-2 pr-3 font-medium text-night">{r.name}</td>
                    <td className="py-2 pr-3">{r.sex === 'M' ? 'Homme' : 'Femme'}</td>
                    <td className="whitespace-nowrap py-2 pr-3 tabular-nums">{r.whatsapp ? <a href={`https://wa.me/${r.whatsapp.slice(1)}`} target="_blank" rel="noreferrer" className="font-medium text-emerald-700 hover:underline">{formatWhatsapp(r.whatsapp)}</a> : <span className="text-ink/40">—</span>}</td>
                    <td className="py-2 pr-3 text-ink/75">{r.parish}</td>
                    <td className="py-2 pr-3 text-xs text-ink/55">{formatDate(r.createdAt)}</td>
                    <td className="py-2 text-right"><button type="button" onClick={() => setToDelete(r)} className="inline-flex items-center gap-1 text-xs text-red-700 hover:text-red-900"><Trash2 className="h-3.5 w-3.5" aria-hidden />Supprimer</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > 500 && <p className="mt-3 text-sm text-ink/60">Seuls les 500 premiers noms s’affichent : choisissez une paroisse ou téléchargez le fichier Excel.</p>}
            {!rows.length && <EmptyState title="Aucun nom pour ce filtre" />}
          </CardBody></Card>
        </>
      )}

      <ConfirmDialog open={!!toDelete} title="Supprimer cette inscription ?" danger loading={deleting} confirmLabel="Supprimer" onCancel={() => setToDelete(null)} onConfirm={() => void remove()}
        message={toDelete && <><b>{toDelete.name}</b> ({toDelete.parish}) sera retiré des chiffres. Utile pour un doublon ou une erreur.</>} />
    </>
  );
}
