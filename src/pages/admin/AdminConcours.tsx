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
import { groupDigest, KIND_LABEL, lastGroupSent, listEntryRegs, markGroupSent, listSent, markSent, pendingMessages } from '@/features/concours/messages';
import {
  deleteRegistration, listRegistrations, setRegistrationPaid, type ArtistRegistration,
  addVoiceAdmin, autoTick, drawMessage, getAutoOn, listDraw, myUrl, setAutoOn, type DrawRow, getPrivateSetting, setPrivateSetting, closeGroupNow, createGroup, deleteGroup, isWaiting, singerMessage, singerUrl, deleteVote, groupShareMessage, groupUrl, listGroupsAdmin, listVotesAdmin,
  REGISTRATION, type AdminGroup, type AdminVote,
} from '@/features/concours/voices';

const MAX_RECORD_S = 120;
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
  if (/voice_|artist_registr|register_artist|schema cache|does not exist|Bucket not found/i.test(m)) return 'La base du concours n’est pas encore installée : collez le fichier SQL du concours dans Supabase (SQL Editor), puis réessayez.';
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

interface VoiceDraft { regId: string; name: string; parish: string; song: string; audio: (Blob & { name?: string }) | null }
const emptyVoice = (): VoiceDraft => ({ regId: '', name: '', parish: '', song: '', audio: null });

function VoiceFields({ n, value, regs, onChange }: { n: number; value: VoiceDraft; regs: ArtistRegistration[]; onChange: (v: VoiceDraft) => void }) {
  const { notify } = useToast();
  const url = useObjectUrl(value.audio);
  return (
    <div className="space-y-3 rounded-xl border border-night/10 p-4">
      <p className="font-display text-base font-semibold text-night">Chanteur {n}</p>
      {regs.length > 0 && (
        <F label="Choisir parmi les inscrits" hint="Remplit le nom, la paroisse et le chant.">
          <Select value={value.regId} onChange={(e) => { const r = regs.find((x) => x.id === e.target.value); onChange(r ? { ...value, regId: r.id, name: r.artistName, parish: r.parish, song: r.song } : { ...value, regId: '' }); }}>
            <option value="">—</option>
            {regs.map((r) => <option key={r.id} value={r.id}>{r.artistName} · {r.parish}{(REGISTRATION.fee || REGISTRATION.matchFee) && !r.paid ? ' (pas encore payé)' : ''}</option>)}
          </Select>
        </F>
      )}
      <F label="Nom" required><Input value={value.name} maxLength={60} onChange={(e) => onChange({ ...value, name: e.target.value })} /></F>
      <F label="Paroisse" required>
        <Select value={value.parish} onChange={(e) => onChange({ ...value, parish: e.target.value })}>
          <option value="">Choisir dans la liste officielle…</option>
          {PARISHES.map((p) => <option key={p.n} value={p.value}>{p.value}</option>)}
        </Select>
      </F>
      <F label="Titre du chant"><Input value={value.song} maxLength={80} onChange={(e) => onChange({ ...value, song: e.target.value })} /></F>
      <F label="Vocal (facultatif)" hint="Laissez vide : le chanteur enregistre lui-même sa voix sur le site avec son lien personnel. Sinon, un vocal reçu (mp3, opus, m4a…) ou enregistré ici.">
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

/** Champ date-heure lu à l’heure de Kinshasa (UTC+1). */
const fromKinshasaInput = (v: string) => new Date(`${v}:00+01:00`);
const fmtKin = (iso: string) => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Africa/Kinshasa', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function NewGroupForm({ regs, onCreated }: { regs: ArtistRegistration[]; onCreated: () => void }) {
  const { notify } = useToast();
  const [pool, setPool] = useState('Groupe A');
  const [label, setLabel] = useState('Groupe A · Duel 1');
  const [voices, setVoices] = useState<VoiceDraft[]>(() => [emptyVoice(), emptyVoice()]);
  const [opens, setOpens] = useState('2027-01-11T20:00');
  const [hours, setHours] = useState(24);
  const [busy, setBusy] = useState(false);
  const setVoice = (i: number, v: VoiceDraft) => setVoices((all) => all.map((x, k) => (k === i ? v : x)));

  const submit = async () => {
    if (!label.trim()) return notify('Écrivez le nom du duel (ex. Groupe A · Duel 1).', 'error');
    for (const [i, x] of voices.entries()) {
      if (!x.name.trim()) return notify(`Écrivez le nom du chanteur ${i + 1}.`, 'error');
      if (!x.parish) return notify(`Choisissez la paroisse du chanteur ${i + 1}.`, 'error');
    }
    setBusy(true);
    try {
      await createGroup({ label, pool, voices: voices.map((v) => ({ singerName: v.name, parish: v.parish, song: v.song, audio: v.audio })), opensAt: fromKinshasaInput(opens), hours });
      notify(voices.every((v) => v.audio) ? 'Duel créé avec les vocaux.' : 'Duel créé. Envoyez à chaque chanteur son lien personnel (bouton « Message au chanteur »).');
      setVoices(voices.map(() => emptyVoice()));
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
        <p className="text-sm text-ink/65">Comme au football : dans un groupe de 4, chacun affronte les 3 autres, soit 6 duels. Victoire 3 points, égalité 1 point ; le classement du groupe se fait tout seul sur /concours. Le nom et la paroisse des chanteurs sont visibles par tous. Chaque chanteur reçoit un lien personnel pour enregistrer sa voix (2 minutes au plus) ; personne ne peut écouter avant que les 2 voix soient là, puis le vote s’ouvre tout seul.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Groupe" hint="Même nom pour les 6 duels du groupe (ex. Groupe A). Vide pour les huitièmes, quarts, demi-finales et finale."><Input value={pool} maxLength={40} onChange={(e) => setPool(e.target.value)} /></F>
          <F label="Nom du duel" required hint="Ex. : Groupe A · Duel 3, Quart de finale 2, Finale."><Input value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} /></F>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {voices.map((v, i) => <VoiceFields key={i} n={i + 1} value={v} regs={regs} onChange={(x) => setVoice(i, x)} />)}
        </div>
        <div className="flex flex-wrap gap-2">
          {voices.length < 4 && <Button size="sm" variant="outline" onClick={() => setVoices([...voices, emptyVoice()])}>+ Ajouter un chanteur</Button>}
          {voices.length > 2 && <Button size="sm" variant="ghost" onClick={() => setVoices(voices.slice(0, -1))}>Retirer le dernier chanteur</Button>}
        </div>
        <div className="grid gap-4 rounded-xl bg-mist p-4 sm:grid-cols-2">
          <F label="Début du vote (heure de Kinshasa)" hint="Seulement si vous ajoutez tous les vocaux. Sinon, le vote s’ouvre tout seul quand la dernière voix est enregistrée."><Input type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)} /></F>
          <F label="Durée du vote">
            <Select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
              {[3, 6, 12, 24, 36, 48, 72].map((h) => <option key={h} value={h}>{h} heures</option>)}
            </Select>
          </F>
        </div>
        <Button variant="gold" loading={busy} onClick={() => void submit()} icon={<Mic2 className="h-4 w-4" />}>Créer le duel</Button>
      </CardBody>
    </Card>
  );
}

function VotesList({ group }: { group: AdminGroup }) {
  const { notify } = useToast();
  const votes = useAsync(() => listVotesAdmin(group.id), [group.id]);
  const [confirm, setConfirm] = useState<AdminVote | null>(null);
  if (votes.loading) return <Skeleton className="h-16" />;
  if (votes.error) return <p className="text-sm text-red-600">{errText(votes.error)}</p>;
  const list = votes.data ?? [];
  if (!list.length) return <p className="text-sm text-ink/60">Aucun vote.</p>;
  const counts = group.entries.map((e) => ({ e, n: list.filter((v) => v.slot === e.slot).length })).sort((a, b) => b.n - a.n);
  return (
    <>
      <ol className="space-y-1 text-sm">
        {counts.map(({ e, n }, i) => <li key={e.slot}><b>{i + 1}.</b> {e.singerName} ({e.parish}) : <b>{n}</b></li>)}
      </ol>
      <ul className="max-h-72 divide-y divide-night/5 overflow-y-auto rounded-xl border border-night/10 text-sm">
        {list.map((v) => (
          <li key={v.id} className="flex items-center gap-2 px-3 py-1.5">
            <Badge tone="gold">{group.entries.find((e) => e.slot === v.slot)?.singerName ?? v.slot}</Badge>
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

function GroupRow({ group, onChange, abroad }: { group: AdminGroup; onChange: () => void; abroad: string }) {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<'delete' | 'close' | null>(null);
  const now = Date.now();
  const recorded = group.entries.filter((e) => e.audioPath).length;
  const waiting = isWaiting(group) || recorded < group.entries.length;
  const lost = waiting && now >= new Date(group.recordUntil).getTime();
  const status = lost ? 'Forfait' : waiting ? `Voix : ${recorded}/${group.entries.length}` : now < new Date(group.opensAt).getTime() ? 'À venir' : now >= new Date(group.closesAt).getTime() ? 'Terminé' : 'Vote ouvert';
  const [adding, setAdding] = useState<number | null>(null);
  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-semibold text-night">{group.label}</p>
            {group.pool && <p className="text-xs font-semibold text-gold-700">{group.pool}</p>}
            <ul className="mt-1 space-y-2 text-sm text-ink/75">{group.entries.map((e) => (
              <li key={e.slot} className="rounded-xl bg-mist px-3 py-2">
                <span>{e.audioPath ? '✅' : '⏳'} <b className="text-night">{e.singerName}</b> ({e.parish}) · {e.audioPath ? 'voix enregistrée' : 'pas encore enregistrée'}</span>
                {!e.audioPath && (
                  <span className="mt-1.5 flex flex-wrap items-center gap-2">
                    {e.recordToken && <Button size="sm" variant="outline" icon={<MessageCircle className="h-4 w-4" />} onClick={() => copyText(singerMessage(group, e, group.entries.filter((o) => o.slot !== e.slot).map((o) => o.singerName), abroad), notify)}>Message au chanteur</Button>}
                    {e.recordToken && <Button size="sm" variant="ghost" icon={<Copy className="h-4 w-4" />} onClick={() => copyText(singerUrl(group.id, e.recordToken!), notify)}>Son lien</Button>}
                    <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-gold-700">{adding === e.slot ? 'Envoi…' : 'Ajouter son vocal moi-même'}
                      <input type="file" accept="audio/*,.opus,.ogg,.m4a,.mp3,.amr,.aac,.wav,.webm" className="hidden" disabled={adding !== null} onChange={async (ev) => {
                        const f = ev.target.files?.[0]; if (!f) return;
                        setAdding(e.slot);
                        try { await addVoiceAdmin(group, e.slot, f); notify('Vocal ajouté.'); onChange(); } catch (err) { notify(errText(err), 'error'); }
                        setAdding(null);
                      }} />
                    </label>
                  </span>
                )}
              </li>
            ))}</ul>
            <p className="mt-1 text-xs text-ink/55">{lost ? `Délai de 24 h dépassé le ${fmtKin(group.recordUntil)} : ${recorded ? 'le chanteur qui a enregistré gagne par forfait (3 points).' : 'aucune voix, duel perdu pour les deux.'} Vous pouvez encore ajouter un vocal vous-même pour ouvrir le vote.` : waiting ? `Délai pour enregistrer : jusqu’au ${fmtKin(group.recordUntil)}. Le vote (${group.voteHours} h) s’ouvrira tout seul quand les ${group.entries.length} voix seront enregistrées.` : `Vote : ${fmtKin(group.opensAt)} → ${fmtKin(group.closesAt)}`}</p>
          </div>
          <Badge tone={status === 'Vote ouvert' ? 'green' : status === 'Terminé' ? 'neutral' : status === 'Forfait' ? 'red' : 'gold'}>{status}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/concours/${group.id}`} target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-night/12 px-4 text-sm font-semibold text-night hover:border-gold-400"><ExternalLink className="h-4 w-4" /> Ouvrir</Link>
          <Button size="sm" variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => copyText(groupUrl(group.id), notify)}>Lien</Button>
          <Button size="sm" variant="outline" icon={<MessageCircle className="h-4 w-4" />} onClick={() => copyText(groupShareMessage({ id: group.id, label: group.label, closesAt: group.closesAt, singers: group.entries }), notify)}>Message WhatsApp</Button>
          <Button size="sm" variant="ghost" icon={<Users className="h-4 w-4" />} onClick={() => setOpen(!open)}>{open ? 'Cacher les votes' : 'Voir les votes'}</Button>
          {status === 'Vote ouvert' && <Button size="sm" variant="ghost" icon={<StopCircle className="h-4 w-4" />} onClick={() => setConfirm('close')}>Fermer le vote</Button>}
          <Button size="sm" variant="ghost" className="text-red-600" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm('delete')}>Supprimer</Button>
        </div>
        {open && <VotesList group={group} />}
      </CardBody>
      <ConfirmDialog open={!!confirm} onCancel={() => setConfirm(null)}
        title={confirm === 'delete' ? 'Supprimer ce duel ?' : 'Fermer le vote maintenant ?'}
        message={confirm === 'delete' ? 'Le duel, ses vocaux et tous ses votes seront effacés.' : 'Plus personne ne pourra voter ; le résultat compte pour le classement.'}
        confirmLabel={confirm === 'delete' ? 'Supprimer' : 'Fermer le vote'} danger
        onConfirm={async () => {
          try {
            if (confirm === 'delete') await deleteGroup(group); else await closeGroupNow(group.id);
            notify(confirm === 'delete' ? 'Duel supprimé.' : 'Vote fermé.');
            onChange();
          } catch (e) { notify(errText(e), 'error'); }
          setConfirm(null);
        }} />
    </Card>
  );
}

function Registrations({ regs }: { regs: ReturnType<typeof useAsync<ArtistRegistration[]>> }) {
  const { notify } = useToast();
  const [confirm, setConfirm] = useState<ArtistRegistration | null>(null);
  const [filter, setFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const list = regs.data ?? [];
  const shown = list.filter((r) => filter === 'all' || (filter === 'paid') === r.paid);
  const paid = list.filter((r) => r.paid).length;
  const csv = () => ['Nom;WhatsApp;Paroisse;Chant;Payé;Date;Photo', ...list.map((r) => [r.artistName, r.whatsapp, r.parish, r.song, r.paid ? 'oui' : 'non', fmtKin(r.createdAt), r.photoUrl].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';'))].join('\n');
  return (
    <Card className="mb-6">
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex-1 font-display text-lg font-semibold text-night">Inscrits ({list.length}){REGISTRATION.fee || REGISTRATION.matchFee ? ` · à jour : ${paid}` : ''}</h2>
          <a href="/concours/inscription" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-night/12 px-4 text-sm font-semibold text-night hover:border-gold-400"><ExternalLink className="h-4 w-4" /> Page d’inscription</a>
          <Button size="sm" variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => copyText(csv(), notify)}>Copier la liste (Excel)</Button>
        </div>
        {(REGISTRATION.fee || REGISTRATION.matchFee) && <div className="flex gap-2 text-sm">
          {(['all', 'unpaid', 'paid'] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 ${filter === f ? 'bg-night text-white' : 'bg-mist text-night'}`}>{f === 'all' ? 'Tous' : f === 'paid' ? 'Payé' : 'Pas encore payé'}</button>
          ))}
        </div>}
        {regs.loading ? <Skeleton className="h-20" /> : regs.error ? <p className="text-sm text-red-600">{errText(regs.error)}</p> : shown.length === 0 ? <p className="text-sm text-ink/60">Aucune inscription.</p> : (
          <ul className="divide-y divide-night/5 rounded-xl border border-night/10 text-sm">
            {shown.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                {r.photoUrl ? <a href={r.photoUrl} target="_blank" rel="noreferrer" className="shrink-0"><img src={r.photoUrl} alt={`Photo de ${r.artistName}`} loading="lazy" className="h-11 w-11 rounded-full object-cover" /></a>
                  : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-night/5 text-[10px] text-ink/50">sans photo</span>}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-night">{r.artistName} <span className="font-normal text-ink/60">· {r.parish}</span></p>
                  <p className="text-xs text-ink/55">{formatWhatsapp(r.whatsapp)}{r.song ? ` · ${r.song}` : ''} · {fmtKin(r.createdAt)}</p>
                </div>
                {(REGISTRATION.fee || REGISTRATION.matchFee) && <label className="flex items-center gap-1.5 text-xs font-semibold"><input type="checkbox" checked={r.paid} onChange={async (e) => { try { await setRegistrationPaid(r.id, e.target.checked); await regs.reload(); } catch (err) { notify(errText(err), 'error'); } }} /> {REGISTRATION.matchFee ? `Participation payée (${REGISTRATION.matchFee} par duel)` : 'Inscription payée'}</label>}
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

/** Paiement pour les chanteurs hors RDC : gardé dans la base, jamais affiché sur le site. */
function AbroadPayment({ value, onSaved }: { value: string; onSaved: () => void }) {
  const { notify } = useToast();
  const [text, setText] = useState(value);
  const [busy, setBusy] = useState(false);
  useEffect(() => setText(value), [value]);
  return (
    <Card className="mb-6">
      <CardBody className="space-y-2">
        <h2 className="font-display text-lg font-semibold text-night">Paiement pour les chanteurs hors RDC (privé)</h2>
        <p className="text-sm text-ink/65">Ce texte n’apparaît jamais sur le site. Il remplace Orange Money dans le « Message au chanteur » quand la paroisse du chanteur est hors de la RDC (Angola…).</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} className="w-full rounded-2xl border border-night/15 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none" placeholder="Ex. : Angola : nom, téléphone, IBAN…" />
        <Button size="sm" variant="outline" loading={busy} disabled={text === value} onClick={async () => { setBusy(true); try { await setPrivateSetting('paiement_etranger', text.trim()); notify('Enregistré.'); onSaved(); } catch (e) { notify(errText(e), 'error'); } setBusy(false); }}>Enregistrer</Button>
      </CardBody>
    </Card>
  );
}

/** Message pour les groupes WhatsApp : les nouveautés depuis le dernier envoi, en un seul texte. */
function GroupNewsPanel({ groups }: { groups: AdminGroup[] }) {
  const { notify } = useToast();
  const data = useAsync(async () => ({ draw: await listDraw(), since: await lastGroupSent().catch(() => 0) }), []);
  const [lang, setLang] = useState<'fr' | 'en' | 'pt'>('fr');
  const text = data.data ? groupDigest(data.data.draw, groups, data.data.since, lang) : null;
  const sent = async () => { try { await markGroupSent(); notify('Marqué envoyé.'); await data.reload(); } catch (e) { notify(errText(e), 'error'); } };
  return (
    <Card className="mb-6">
      <CardBody className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-night">Message pour les groupes WhatsApp</h2>
        <p className="text-sm text-ink/65">Toutes les nouveautés depuis le dernier message envoyé{data.data?.since ? ` (${fmtKin(new Date(data.data.since).toISOString())})` : ''}, en un seul texte : nouveaux inscrits, groupes complets, duels, votes, résultats. Rien de privé dedans.</p>
        <div className="flex gap-2">{(['fr', 'en', 'pt'] as const).map((l) => <Button key={l} size="sm" variant={lang === l ? 'gold' : 'outline'} onClick={() => setLang(l)}>{l.toUpperCase()}</Button>)}</div>
        {data.loading ? <Skeleton className="h-20" /> : !text ? <p className="text-sm text-ink/55">Rien de nouveau depuis le dernier message.</p> : (
          <>
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-2xl bg-mist p-3 font-sans text-sm text-night">{text}</pre>
            <div className="flex flex-wrap gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"><MessageCircle className="h-4 w-4" /> Partager sur WhatsApp</a>
              <Button size="sm" variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => copyText(text, notify)}>Copier</Button>
              <Button size="sm" variant="ghost" onClick={() => void sent()}>Marquer envoyé (dans toutes les langues)</Button>
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}

/** Messages WhatsApp à envoyer maintenant, au rythme du concours. */
function MessagesPanel({ abroad, groups }: { abroad: string; groups: AdminGroup[] }) {
  const { notify } = useToast();
  const data = useAsync(async () => {
    const [draw, regs, sent] = await Promise.all([listDraw(), listEntryRegs(), listSent()]);
    return { draw, regs, sent };
  }, []);
  const [done, setDone] = useState<Set<string>>(new Set());
  const items = data.data ? pendingMessages(data.data.draw, groups, data.data.regs, data.data.sent, abroad).filter((m) => !done.has(m.key)) : [];
  const mark = async (key: string) => {
    setDone((s) => new Set(s).add(key));
    try { await markSent(key); } catch (e) { notify(errText(e), 'error'); }
  };
  return (
    <Card className="mb-6">
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-night">Messages à envoyer maintenant ({items.length})</h2>
          <Button size="sm" variant="ghost" onClick={() => void data.reload()}>Actualiser</Button>
        </div>
        <p className="text-sm text-ink/65">Le texte est prêt, dans la langue du chanteur (d’après son numéro). Touchez « WhatsApp », puis « Envoyer » dans WhatsApp : le message est alors marqué « envoyé ». Les numéros restent privés.</p>
        {data.loading ? <Skeleton className="h-20" /> : items.length === 0 ? <p className="text-sm text-ink/55">Rien à envoyer pour le moment.</p> : (
          <ul className="divide-y divide-night/5">
            {items.slice(0, 60).map((m) => (
              <li key={m.key} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="min-w-0 flex-1"><Badge tone={m.kind === 'rappel' ? 'red' : m.kind === 'bienvenue' ? 'neutral' : 'gold'}>{KIND_LABEL[m.kind]}</Badge> <b className="ml-1">{m.singer.singerName}</b> <span className="text-ink/55">({m.singer.pool})</span></span>
                <a href={m.link} target="_blank" rel="noreferrer" onClick={() => void mark(m.key)} className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
                <Button size="sm" variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => copyText(m.text, notify)}>Copier</Button>
                <button type="button" onClick={() => void mark(m.key)} className="text-xs font-semibold text-ink/55 hover:underline">Déjà envoyé</button>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

/** Concours automatique : marche/arrêt, tirage et lien personnel de chaque chanteur. */
function AutoPanel({ abroad, onChange }: { abroad: string; onChange: () => void }) {
  const { notify } = useToast();
  const on = useAsync(() => getAutoOn(), []);
  const draw = useAsync(() => listDraw(), []);
  const [busy, setBusy] = useState(false);
  const rows: DrawRow[] = draw.data ?? [];
  const pools = [...new Set(rows.map((r) => r.pool))];
  const toggle = async () => {
    setBusy(true);
    try { await setAutoOn(!on.data); await on.reload(); await draw.reload(); onChange(); notify(on.data ? 'Concours automatique arrêté.' : 'Concours automatique remis en marche.'); }
    catch (e) { notify(errText(e), 'error'); }
    setBusy(false);
  };
  return (
    <Card className="mb-6">
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-night">Concours automatique</h2>
          {on.data !== undefined && <Badge tone={on.data ? 'green' : 'red'}>{on.data ? 'En marche' : 'Arrêté'}</Badge>}
        </div>
        <p className="text-sm text-ink/65">Chaque inscrit reçoit son groupe tout de suite (3 groupes ouverts à la fois, en évitant la même paroisse et le même lieu). Le 9 janvier à 8 h (Kinshasa), les groupes sont fermés : un groupe de 1 ou 2 chanteurs est réparti dans les autres. S’il y a trop de qualifiés pour un tableau de 2, 4, 8, 16 ou 32, les 1ers passent d’abord, puis les meilleurs 2es. Ensuite, chaque duel est créé tout seul à son jour (groupes du 11 au 19 janvier, 16es le 21 s’il y a 16 groupes ou plus, 8es le 23, quarts le 25, demies le 27, 3e place le 28, finale le 29), et les 2 premiers de chaque groupe passent tout seuls. Égalité dans un duel à élimination : le chanteur qui a le meilleur classement de groupe passe. Vous pouvez toujours ajouter un vocal ou arrêter un vote ci-dessous. Si vous supprimez un duel automatique, il est recréé avec un nouveau délai de 24 heures.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" loading={busy} onClick={() => void toggle()}>{on.data ? 'Arrêter le concours automatique' : 'Remettre en marche'}</Button>
          <Button size="sm" variant="ghost" onClick={async () => { await autoTick(); await draw.reload(); onChange(); notify('Vérifié.'); }}>Vérifier maintenant</Button>
        </div>
        {rows.length === 0 ? <p className="text-sm text-ink/55">Le tirage n’est pas encore fait.</p> : (
          <div className="space-y-3">
            <p className="text-sm text-ink/70">Les groupes et le lien personnel de chaque chanteur (le message de bienvenue est dans « Messages à envoyer »).</p>
            {pools.map((p) => (
              <div key={p}>
                <h3 className="text-sm font-semibold text-night">{p}</h3>
                <ul className="mt-1 divide-y divide-night/5">
                  {rows.filter((r) => r.pool === p).map((r) => (
                    <li key={r.regId} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                      <span className="min-w-0 flex-1"><b>{r.singerName}</b> <span className="text-ink/55">({r.parish})</span>{!r.paid && <span className="ml-1 text-xs text-gold-700">· pas encore payé</span>}</span>
                      <Button size="sm" variant="outline" icon={<Copy className="h-4 w-4" />} onClick={() => copyText(drawMessage(r, abroad), notify)}>Message</Button>
                      {r.whatsapp && <a href={`${whatsappLink(r.whatsapp)}?text=${encodeURIComponent(drawMessage(r, abroad))}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-emerald-600 px-3 py-1 text-xs font-semibold text-emerald-700"><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
                      <a href={myUrl(r.singerKey)} target="_blank" rel="noreferrer" className="text-xs font-semibold text-gold-700 hover:underline">Son espace</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

export default function AdminConcours() {
  const groups = useAsync(() => listGroupsAdmin(), []);
  const regs = useAsync(() => listRegistrations(), []);
  const abroad = useAsync(() => getPrivateSetting('paiement_etranger').catch(() => ''), []);
  const list = useMemo(() => groups.data ?? [], [groups.data]);
  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-night">La Belle Voix KCC (concours de chant)</h1>
        <p className="mt-1 text-sm text-ink/65">
          Créez chaque duel (1 contre 1), puis envoyez le lien dans le groupe WhatsApp. Le public écoute les 2 chanteurs, puis vote avec son nom et sa paroisse (affichés publiquement). Le classement de chaque groupe se calcule tout seul.{' '}
          <Link to="/concours/exemple" target="_blank" className="font-semibold text-gold-700 hover:underline">Voir le duel d’exemple</Link>
        </p>
      </div>
      <Registrations regs={regs} />
      <AbroadPayment value={abroad.data ?? ''} onSaved={() => void abroad.reload()} />
      <GroupNewsPanel groups={list} />
      <MessagesPanel abroad={abroad.data ?? ''} groups={list} />
      <AutoPanel abroad={abroad.data ?? ''} onChange={() => void groups.reload()} />
      <NewGroupForm regs={regs.data ?? []} onCreated={() => void groups.reload()} />
      <h2 className="mb-3 font-display text-lg font-semibold text-night">Duels ({list.length})</h2>
      {groups.loading ? <Skeleton className="h-32" /> : groups.error ? <ErrorState error={new Error(errText(groups.error))} onRetry={() => void groups.reload()} /> : list.length === 0 ? (
        <EmptyState title="Aucun groupe pour le moment" description="Le premier groupe créé apparaîtra ici." />
      ) : (
        <div className="space-y-3">{list.map((g) => <GroupRow key={g.id} group={g} abroad={abroad.data ?? ''} onChange={() => void groups.reload()} />)}</div>
      )}
    </div>
  );
}
