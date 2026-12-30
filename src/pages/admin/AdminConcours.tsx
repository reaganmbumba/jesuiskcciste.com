import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, MessageCircle, Mic, Mic2, Square, StopCircle, Trash2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Form';
import { ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { DUEL_PARISHES } from '@/features/games/duel';
import { audioKind } from '@/features/coffrets/coffrets';
import { formatWhatsapp, whatsappLink } from '@/lib/whatsappNumber';
import {
  deleteRegistration, listRegistrations, setRegistrationPaid, type ArtistRegistration,
  closeDuelNow, createDuel, deleteDuel, deleteVote, duelShareMessage, duelUrl, listDuels, listVotesAdmin,
  type AdminVote, type ArtistDuel,
} from '@/features/concours/artistDuels';

const MAX_RECORD_S = 300;
const PARISHES = [...DUEL_PARISHES].sort((a, b) => a.value.localeCompare(b.value, 'fr'));

function F({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-ink">{label}{required && <span className="text-red-600"> *</span>}</p>
      {children}
      {hint && <p className="mt-1 text-xs text-ink/55">{hint}</p>}
    </div>
  );
}

const errText = (e: unknown) => {
  const m = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e);
  if (/artist_duel|artist_registr|register_artist|schema cache|does not exist|Bucket not found/i.test(m)) return 'La base du concours n’est pas encore installée : collez le fichier SQL du concours dans Supabase (SQL Editor), puis réessayez.';
  return m;
};

function useObjectUrl(blob: Blob | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) { setUrl(null); return; }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

function copyText(text: string, notify: (m: string) => void) {
  void navigator.clipboard?.writeText(text).then(() => notify('Copié.')).catch(() => notify(text));
}

/** Enregistreur (5 min au plus) ; à défaut, on choisit le vocal reçu sur WhatsApp. */
function VoiceRecorder({ onDone }: { onDone: (b: Blob) => void }) {
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [secs, setSecs] = useState(0);
  const timer = useRef<number>();
  const { notify } = useToast();
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported?.(t));
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        window.clearInterval(timer.current);
        setRec(null);
        onDone(new Blob(chunks, { type: (r.mimeType || 'audio/webm').split(';')[0] }));
      };
      r.start();
      setRec(r); setSecs(0);
      timer.current = window.setInterval(() => setSecs((s) => { if (s + 1 >= MAX_RECORD_S) r.stop(); return s + 1; }), 1000);
    } catch {
      notify('Micro inaccessible : autorisez le micro, ou choisissez un fichier audio.', 'error');
    }
  };
  useEffect(() => () => window.clearInterval(timer.current), []);
  return rec ? (
    <Button type="button" variant="danger" size="sm" onClick={() => rec.stop()} icon={<Square className="h-4 w-4" />}>Arrêter ({secs} s)</Button>
  ) : (
    <Button type="button" variant="outline" size="sm" onClick={() => void start()} icon={<Mic className="h-4 w-4" />}>Enregistrer ici</Button>
  );
}

interface ArtistDraft { name: string; parish: string; song: string; audio: (Blob & { name?: string }) | null }
const emptyArtist = (): ArtistDraft => ({ name: '', parish: '', song: '', audio: null });

function ArtistFields({ n, value, onChange }: { n: 1 | 2; value: ArtistDraft; onChange: (v: ArtistDraft) => void }) {
  const { notify } = useToast();
  const url = useObjectUrl(value.audio);
  return (
    <div className="space-y-3 rounded-xl border border-night/10 p-4">
      <p className="font-display text-base font-semibold text-night">Artiste {n} {n === 1 ? '(chante en premier)' : '(chante en second)'}</p>
      <F label="Nom de l’artiste" required><Input value={value.name} maxLength={60} onChange={(e) => onChange({ ...value, name: e.target.value })} /></F>
      <F label="Paroisse" required>
        <Select value={value.parish} onChange={(e) => onChange({ ...value, parish: e.target.value })}>
          <option value="">Choisir dans la liste officielle…</option>
          {PARISHES.map((p) => <option key={p.n} value={p.value}>{p.value}</option>)}
        </Select>
      </F>
      <F label="Titre du chant"><Input value={value.song} maxLength={80} onChange={(e) => onChange({ ...value, song: e.target.value })} /></F>
      <F label="Vocal" required hint="Choisissez le vocal reçu sur WhatsApp (mp3, opus, m4a…), ou enregistrez-le ici (5 min au plus).">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input type="file" accept="audio/*,.opus,.ogg,.m4a,.mp3,.amr,.aac,.wav,.webm" onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f && !audioKind(f)) { notify('Format audio non pris en charge.', 'error'); return; } onChange({ ...value, audio: f }); }} className="max-w-full text-sm" />
            <VoiceRecorder onDone={(b) => onChange({ ...value, audio: b })} />
          </div>
          {url && <div className="flex items-center gap-2"><audio controls src={url} className="h-10 w-full max-w-xs" /><Button type="button" variant="ghost" size="sm" onClick={() => onChange({ ...value, audio: null })}>Retirer</Button></div>}
        </div>
      </F>
    </div>
  );
}

/** « 2027-01-08T20:00 » pour le champ date-heure, à l’heure de Kinshasa (UTC+1). */
function kinshasaInputValue(d: Date) {
  const k = new Date(d.getTime() + 3600_000);
  return k.toISOString().slice(0, 16);
}
const fromKinshasaInput = (v: string) => new Date(`${v}:00+01:00`);
const fmtKin = (iso: string) => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Africa/Kinshasa', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function NewDuelForm({ onCreated }: { onCreated: () => void }) {
  const { notify } = useToast();
  const [label, setLabel] = useState('Groupe 1 · Duel n° 1');
  const [a, setA] = useState<ArtistDraft>(emptyArtist);
  const [b, setB] = useState<ArtistDraft>(emptyArtist);
  const [opens, setOpens] = useState(() => kinshasaInputValue(new Date()));
  const [hours, setHours] = useState(24);
  const [block, setBlock] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    for (const [n, x] of [[1, a], [2, b]] as const) {
      if (!x.name.trim()) return notify(`Écrivez le nom de l’artiste ${n}.`, 'error');
      if (!x.parish) return notify(`Choisissez la paroisse de l’artiste ${n}.`, 'error');
      if (!x.audio) return notify(`Ajoutez le vocal de l’artiste ${n}.`, 'error');
    }
    if (!label.trim()) return notify('Écrivez le nom du duel (ex. Groupe 1 · Duel n° 1).', 'error');
    setBusy(true);
    try {
      await createDuel({ label, a: { ...a, audio: a.audio! }, b: { ...b, audio: b.audio! }, opensAt: fromKinshasaInput(opens), hours, blockOwnParishes: block });
      notify('Duel créé. Copiez le message WhatsApp ci-dessous.');
      setA(emptyArtist()); setB(emptyArtist());
      setLabel((l) => l.replace(/(\d+)\s*$/, (m) => String(Number(m) + 1)));
      onCreated();
    } catch (e) {
      notify(errText(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-6">
      <CardBody className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-night">Nouveau duel</h2>
        <F label="Nom du duel" required hint="Ex. : Groupe 3 · Duel n° 2, Quart de finale n° 1, Finale."><Input value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} /></F>
        <div className="grid gap-4 md:grid-cols-2">
          <ArtistFields n={1} value={a} onChange={setA} />
          <ArtistFields n={2} value={b} onChange={setB} />
        </div>
        <div className="grid gap-4 rounded-xl bg-mist p-4 sm:grid-cols-3">
          <F label="Début du vote (heure de Kinshasa)"><Input type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} /></F>
          <F label="Durée du vote">
            <Select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
              {[6, 12, 24, 36, 48, 72].map((h) => <option key={h} value={h}>{h} heures</option>)}
            </Select>
          </F>
          <label className="flex items-start gap-2 self-end pb-1 text-sm text-ink">
            <input type="checkbox" className="mt-1" checked={block} onChange={(e) => setBlock(e.target.checked)} />
            <span><b>Les deux paroisses en duel ne votent pas</b><br /><span className="text-xs text-ink/60">Seules les autres paroisses choisissent.</span></span>
          </label>
        </div>
        <Button variant="gold" loading={busy} onClick={() => void submit()} icon={<Mic2 className="h-4 w-4" />}>Créer le duel</Button>
      </CardBody>
    </Card>
  );
}

function VotesList({ duel }: { duel: ArtistDuel }) {
  const { notify } = useToast();
  const votes = useAsync(() => listVotesAdmin(duel.id), [duel.id]);
  const [confirm, setConfirm] = useState<AdminVote | null>(null);
  if (votes.loading) return <Skeleton className="h-16" />;
  if (votes.error) return <p className="text-sm text-red-600">{errText(votes.error)}</p>;
  const list = votes.data ?? [];
  if (!list.length) return <p className="text-sm text-ink/60">Aucun vote.</p>;
  return (
    <>
      <ul className="max-h-72 divide-y divide-night/5 overflow-y-auto rounded-xl border border-night/10 text-sm">
        {list.map((v) => (
          <li key={v.id} className="flex items-center gap-2 px-3 py-1.5">
            <Badge tone={v.choice === 'a' ? 'neutral' : 'gold'}>{v.choice === 'a' ? duel.a.name : duel.b.name}</Badge>
            <span className="flex-1"><b>{v.voterName}</b> · {v.voterParish}</span>
            <span className="text-xs text-ink/50">{fmtKin(v.createdAt)}</span>
            <button type="button" onClick={() => setConfirm(v)} className="text-red-600" aria-label="Retirer ce vote"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      <ConfirmDialog open={!!confirm} onCancel={() => setConfirm(null)} title="Retirer ce vote ?" message={confirm ? `${confirm.voterName} (${confirm.voterParish})` : ''} confirmLabel="Retirer" danger
        onConfirm={async () => { if (!confirm) return; try { await deleteVote(confirm.id); notify('Vote retiré.'); await votes.reload(); } catch (e) { notify(errText(e), 'error'); } setConfirm(null); }} />
    </>
  );
}

function DuelRow({ duel, onChange }: { duel: ArtistDuel; onChange: () => void }) {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<'delete' | 'close' | null>(null);
  const now = Date.now();
  const status = now < new Date(duel.opensAt).getTime() ? 'À venir' : now >= new Date(duel.closesAt).getTime() ? 'Fermé' : 'Vote ouvert';
  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-semibold text-night">{duel.label}</p>
            <p className="text-sm text-ink/75">{duel.a.name} ({duel.a.parish}) contre {duel.b.name} ({duel.b.parish})</p>
            <p className="text-xs text-ink/55">Vote : {fmtKin(duel.opensAt)} → {fmtKin(duel.closesAt)}{duel.blockOwnParishes ? ' · les 2 paroisses ne votent pas' : ''}</p>
          </div>
          <Badge tone={status === 'Vote ouvert' ? 'green' : status === 'Fermé' ? 'neutral' : 'gold'}>{status}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/concours/${duel.id}`} target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-night/12 px-4 text-sm font-semibold text-night hover:border-gold-400"><ExternalLink className="h-4 w-4" /> Ouvrir</Link>
          <Button size="sm" variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => copyText(duelUrl(duel.id), notify)}>Lien</Button>
          <Button size="sm" variant="outline" icon={<MessageCircle className="h-4 w-4" />} onClick={() => copyText(duelShareMessage(duel), notify)}>Message WhatsApp</Button>
          <Button size="sm" variant="ghost" icon={<Users className="h-4 w-4" />} onClick={() => setOpen(!open)}>{open ? 'Cacher les votes' : 'Voir les votes'}</Button>
          {status === 'Vote ouvert' && <Button size="sm" variant="ghost" icon={<StopCircle className="h-4 w-4" />} onClick={() => setConfirm('close')}>Fermer le vote</Button>}
          <Button size="sm" variant="ghost" className="text-red-600" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm('delete')}>Supprimer</Button>
        </div>
        {open && <VotesList duel={duel} />}
      </CardBody>
      <ConfirmDialog open={!!confirm} onCancel={() => setConfirm(null)}
        title={confirm === 'delete' ? 'Supprimer ce duel ?' : 'Fermer le vote maintenant ?'}
        message={confirm === 'delete' ? 'Le duel, ses deux vocaux et tous ses votes seront effacés.' : 'Plus personne ne pourra voter ; le résultat reste affiché.'}
        confirmLabel={confirm === 'delete' ? 'Supprimer' : 'Fermer'} danger
        onConfirm={async () => {
          try {
            if (confirm === 'delete') await deleteDuel(duel); else await closeDuelNow(duel.id);
            notify(confirm === 'delete' ? 'Duel supprimé.' : 'Vote fermé.');
            onChange();
          } catch (e) { notify(errText(e), 'error'); }
          setConfirm(null);
        }} />
    </Card>
  );
}

function Registrations() {
  const { notify } = useToast();
  const regs = useAsync(() => listRegistrations(), []);
  const [confirm, setConfirm] = useState<ArtistRegistration | null>(null);
  const [filter, setFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const list = regs.data ?? [];
  const shown = list.filter((r) => filter === 'all' || (filter === 'paid') === r.paid);
  const paid = list.filter((r) => r.paid).length;
  const csv = () => ['Nom;WhatsApp;Paroisse;Chant;Payé;Date', ...list.map((r) => [r.artistName, r.whatsapp, r.parish, r.song, r.paid ? 'oui' : 'non', fmtKin(r.createdAt)].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';'))].join('\n');
  return (
    <Card className="mb-6">
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex-1 font-display text-lg font-semibold text-night">Inscrits ({list.length}) · inscription payée : {paid}</h2>
          <a href="/concours/inscription" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-night/12 px-4 text-sm font-semibold text-night hover:border-gold-400"><ExternalLink className="h-4 w-4" /> Page d’inscription</a>
          <Button size="sm" variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => copyText(csv(), notify)}>Copier la liste (Excel)</Button>
        </div>
        <div className="flex gap-2 text-sm">
          {(['all', 'unpaid', 'paid'] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 ${filter === f ? 'bg-night text-white' : 'bg-mist text-night'}`}>{f === 'all' ? 'Tous' : f === 'paid' ? 'Payé' : 'Pas encore payé'}</button>
          ))}
        </div>
        {regs.loading ? <Skeleton className="h-20" /> : regs.error ? <p className="text-sm text-red-600">{errText(regs.error)}</p> : shown.length === 0 ? <p className="text-sm text-ink/60">Aucune inscription.</p> : (
          <ul className="divide-y divide-night/5 rounded-xl border border-night/10 text-sm">
            {shown.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-night">{r.artistName} <span className="font-normal text-ink/60">· {r.parish}</span></p>
                  <p className="text-xs text-ink/55">{formatWhatsapp(r.whatsapp)}{r.song ? ` · ${r.song}` : ''} · {fmtKin(r.createdAt)}</p>
                </div>
                <label className="flex items-center gap-1.5 text-xs font-semibold"><input type="checkbox" checked={r.paid} onChange={async (e) => { try { await setRegistrationPaid(r.id, e.target.checked); await regs.reload(); } catch (err) { notify(errText(err), 'error'); } }} /> Inscription payée</label>
                <a href={whatsappLink(r.whatsapp)} target="_blank" rel="noreferrer" className="text-emerald-700" aria-label="Écrire sur WhatsApp"><MessageCircle className="h-4 w-4" /></a>
                <button type="button" onClick={() => setConfirm(r)} className="text-red-600" aria-label="Supprimer l’inscription"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
      <ConfirmDialog open={!!confirm} onCancel={() => setConfirm(null)} title="Supprimer cette inscription ?" message={confirm ? `${confirm.artistName} (${confirm.parish})` : ''} confirmLabel="Supprimer" danger
        onConfirm={async () => { if (!confirm) return; try { await deleteRegistration(confirm.id); notify('Inscription supprimée.'); await regs.reload(); } catch (e) { notify(errText(e), 'error'); } setConfirm(null); }} />
    </Card>
  );
}

export default function AdminConcours() {
  const duels = useAsync(() => listDuels(), []);
  const list = useMemo(() => duels.data ?? [], [duels.data]);
  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-night">Concours des artistes</h1>
        <p className="mt-1 text-sm text-ink/65">
          Créez un duel avec les deux vocaux, puis envoyez le lien dans le groupe. Le public écoute l’artiste 1, puis l’artiste 2, puis vote avec son nom et sa paroisse (affichés publiquement).{' '}
          <Link to="/concours/exemple" target="_blank" className="font-semibold text-gold-700 hover:underline">Voir le duel d’exemple</Link>
        </p>
      </div>
      <Registrations />
      <NewDuelForm onCreated={() => void duels.reload()} />
      <h2 className="mb-3 font-display text-lg font-semibold text-night">Duels ({list.length})</h2>
      {duels.loading ? <Skeleton className="h-32" /> : duels.error ? <ErrorState error={new Error(errText(duels.error))} onRetry={() => void duels.reload()} /> : list.length === 0 ? (
        <EmptyState title="Aucun duel pour le moment" description="Le premier duel créé apparaîtra ici." />
      ) : (
        <div className="space-y-3">{list.map((d) => <DuelRow key={d.id} duel={d} onChange={() => void duels.reload()} />)}</div>
      )}
    </div>
  );
}
