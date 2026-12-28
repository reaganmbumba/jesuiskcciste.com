import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, Eye, Gift, MessageCircle, Mic, Square, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Form';
import { ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { formatDate, formatTime } from '@/utils/format';
import { GIFT_OCCASIONS, GIFT_TIERS, findOccasion, findVerse, triOf, verseLabel, type GiftBoxData, type Locale3 } from '@/content/coffrets';
import { GiftBoxExperience } from '@/features/coffrets/GiftBoxExperience';
import { audioKind, createGiftBox, deleteGiftBox, giftShareMessage, giftUrl, listGiftBoxes, setGiftBoxPaid, type GiftBoxRow } from '@/features/coffrets/coffrets';

const LANGS: { id: Locale3; label: string }[] = [{ id: 'fr', label: 'Français' }, { id: 'en', label: 'English' }, { id: 'pt', label: 'Português' }];
const MAX_RECORD_S = 60;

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
  if (/gift_boxes|open_gift_box|schema cache|does not exist|Bucket not found/i.test(m)) return 'La base des coffrets n’est pas encore installée : collez le fichier SQL des coffrets dans Supabase (SQL Editor), puis réessayez.';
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

/** Enregistreur de vocal (60 s au plus) ; à défaut, on choisit un fichier (vocal WhatsApp, mp3…). */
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

function NewBoxForm({ onCreated }: { onCreated: (id: string, r: { recipient: string; sender: string; occasion: string; lang: Locale3 }) => void }) {
  const { notify } = useToast();
  const [occasion, setOccasion] = useState(GIFT_OCCASIONS[0].id);
  const [lang, setLang] = useState<Locale3>('fr');
  const occ = findOccasion(occasion);
  const [recipient, setRecipient] = useState('');
  const [sender, setSender] = useState('');
  const [verseRef, setVerseRef] = useState(occ.verses[0]);
  const [wishes, setWishes] = useState<string[]>(() => occ.wishes.slice(0, 3).map((w) => triOf(w, 'fr')));
  const [word, setWord] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [audio, setAudio] = useState<(Blob & { name?: string }) | null>(null);
  const [tier, setTier] = useState<'simple' | 'complet' | 'video'>('complet');
  const [client, setClient] = useState('');
  const [paid, setPaid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const photoUrl = useObjectUrl(photo);
  const audioUrl = useObjectUrl(audio);
  const [touched, setTouched] = useState(false);

  // Nouvelle occasion ou nouvelle langue : verset et vœux proposés de nouveau (sauf s’ils ont été modifiés).
  useEffect(() => {
    setVerseRef(occ.verses[0]);
    if (!touched) setWishes(occ.wishes.slice(0, 3).map((w) => triOf(w, lang)));
  }, [occasion, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const data: GiftBoxData = { id: 'apercu', occasion, recipient: recipient.trim() || 'Maman Marie', sender: sender.trim(), lang, verseRef, wishes: wishes.map((w) => w.trim()).filter(Boolean), word: word.trim(), photoUrl, audioUrl };

  const submit = async () => {
    if (!recipient.trim()) { notify('Écrivez le nom de la personne qui reçoit le coffret.', 'error'); return; }
    setBusy(true);
    try {
      const id = await createGiftBox({ occasion, recipient, sender, lang, verseRef, wishes, word, tier, client, paid, photo, audio });
      onCreated(id, { recipient: recipient.trim(), sender: sender.trim(), occasion, lang });
      setRecipient(''); setSender(''); setWord(''); setPhoto(null); setAudio(null); setClient(''); setPaid(false); setTouched(false);
      setWishes(occ.wishes.slice(0, 3).map((w) => triOf(w, lang)));
    } catch (e) {
      notify(errText(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-6">
      <CardBody className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-night">Nouveau coffret</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Occasion"><Select value={occasion} onChange={(e) => setOccasion(e.target.value)}>{GIFT_OCCASIONS.map((o) => <option key={o.id} value={o.id}>{o.label[0]}</option>)}</Select></F>
          <F label="Langue du coffret" hint="Les textes du coffret et le message WhatsApp seront dans cette langue."><Select value={lang} onChange={(e) => setLang(e.target.value as Locale3)}>{LANGS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></F>
          <F label="Pour (la personne qui reçoit)" required><Input value={recipient} maxLength={60} onChange={(e) => setRecipient(e.target.value)} placeholder="Maman Marie" /></F>
          <F label="De la part de"><Input value={sender} maxLength={60} onChange={(e) => setSender(e.target.value)} placeholder="Ta fille Esther" /></F>
        </div>

        <F label="Verset">
          <div className="space-y-2">
            {occ.verses.map((ref) => {
              const v = findVerse(ref);
              if (!v) return null;
              return (
                <label key={ref} className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm ${verseRef === ref ? 'border-gold-500 bg-gold-50' : 'border-ink/10'}`}>
                  <input type="radio" name="verset" checked={verseRef === ref} onChange={() => setVerseRef(ref)} className="mt-1" />
                  <span><b>{verseLabel(v, lang)}</b> — <i>{triOf(v.text, lang)}</i></span>
                </label>
              );
            })}
          </div>
        </F>

        <F label="Les 3 vœux cachés" hint="Écrivez-les dans la langue que vous voulez (français, lingala, kikongo…). Touchez une proposition pour la mettre dans une case vide.">
          <div className="space-y-2">
            {wishes.map((w, n) => (
              <Textarea key={n} rows={2} maxLength={200} value={w} placeholder={`Vœu n° ${n + 1}`} onChange={(e) => { setTouched(true); setWishes((all) => all.map((x, k) => (k === n ? e.target.value : x))); }} />
            ))}
            <div className="flex flex-wrap gap-1.5">
              {occ.wishes.map((s) => {
                const text = triOf(s, lang);
                return (
                  <button key={text} type="button" onClick={() => { setTouched(true); setWishes((all) => { const k = all.findIndex((x) => !x.trim()); const at = k >= 0 ? k : all.length - 1; return all.map((x, j) => (j === at ? text : x)); }); }}
                    className="rounded-full border border-gold-400/60 px-3 py-1 text-left text-xs text-ink/80 hover:bg-gold-50">+ {text}</button>
                );
              })}
            </div>
          </div>
        </F>

        <F label="Mot personnel" hint="Le petit mot de celui qui offre (600 caractères au plus)."><Textarea rows={4} maxLength={600} value={word} onChange={(e) => setWord(e.target.value)} /></F>

        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Photo de la personne" hint="Elle n’est visible que par ceux qui ont le lien.">
            <div className="flex items-center gap-3">
              {photoUrl && <img src={photoUrl} alt="" className="h-16 w-16 rounded-full object-cover" />}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} className="text-sm" />
            </div>
          </F>
          <F label="Vocal de celui qui offre" hint="Choisissez le vocal reçu sur WhatsApp, ou enregistrez-le ici (60 s au plus).">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input type="file" accept="audio/*,.opus,.ogg,.m4a,.mp3,.amr,.aac,.wav,.webm" onChange={(e) => { const f = e.target.files?.[0] ?? null; if (f && !audioKind(f)) { notify('Format audio non pris en charge.', 'error'); return; } setAudio(f); }} className="max-w-full text-sm" />
                <VoiceRecorder onDone={setAudio} />
              </div>
              {audioUrl && <div className="flex items-center gap-2"><audio controls src={audioUrl} className="h-10 w-full max-w-xs" /><Button type="button" variant="ghost" size="sm" onClick={() => setAudio(null)}>Retirer</Button></div>}
            </div>
          </F>
        </div>

        <div className="grid gap-4 rounded-xl bg-mist p-4 sm:grid-cols-3">
          <F label="Formule"><Select value={tier} onChange={(e) => setTier(e.target.value as typeof tier)}>{GIFT_TIERS.map((t) => <option key={t.id} value={t.id}>{t.label[0]} ({t.price})</option>)}</Select></F>
          <F label="Client (privé)" hint="Nom, téléphone… jamais montré dans le coffret."><Input value={client} maxLength={160} onChange={(e) => setClient(e.target.value)} /></F>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold text-ink"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} /> Déjà payé</label>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setPreview(true)} icon={<Eye className="h-4 w-4" />}>Voir l’aperçu</Button>
          <Button type="button" variant="gold" loading={busy} onClick={() => void submit()} icon={<Gift className="h-4 w-4" />}>Créer le coffret</Button>
        </div>
      </CardBody>
      {preview && <GiftBoxExperience box={data} onClose={() => setPreview(false)} />}
    </Card>
  );
}

function Created({ id, info, onClose }: { id: string; info: { recipient: string; sender: string; occasion: string; lang: Locale3 }; onClose: () => void }) {
  const { notify } = useToast();
  const url = giftUrl(id, info.lang);
  const msg = giftShareMessage({ id, ...info });
  return (
    <Card className="mb-6 border-2 border-gold-400">
      <CardBody className="space-y-3">
        <p className="font-display text-lg font-semibold text-night"><Check className="mr-1 inline h-5 w-5 text-green-600" />Coffret prêt pour {info.recipient}</p>
        <p className="break-all rounded-lg bg-mist p-2 font-mono text-sm">{url}</p>
        <div className="flex flex-wrap gap-2">
          <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-night"><MessageCircle className="h-4 w-4" /> Envoyer sur WhatsApp</a>
          <Button type="button" variant="outline" size="sm" onClick={() => copyText(msg, notify)} icon={<Copy className="h-4 w-4" />}>Copier le message</Button>
          <a href={`/coffret/${id}?lang=${info.lang}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-gold-700"><ExternalLink className="h-4 w-4" /> Ouvrir</a>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>Fermer</Button>
        </div>
        <p className="text-xs text-ink/55">Attention : ouvrir le lien vous-même compte comme une ouverture. Préférez « Voir l’aperçu » avant de créer.</p>
      </CardBody>
    </Card>
  );
}

function BoxRow({ r, onChanged, onDelete }: { r: GiftBoxRow; onChanged: () => void; onDelete: (r: GiftBoxRow) => void }) {
  const { notify } = useToast();
  const msg = giftShareMessage({ id: r.id, recipient: r.recipient, sender: r.sender, occasion: r.occasion, lang: r.lang });
  const togglePaid = async () => {
    try { await setGiftBoxPaid(r.id, !r.paid); onChanged(); } catch (e) { notify(errText(e), 'error'); }
  };
  return (
    <li className="rounded-xl border border-ink/10 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-night">{r.recipient}</span>
        <Badge>{findOccasion(r.occasion).label[0]}</Badge>
        <Badge>{GIFT_TIERS.find((t) => t.id === r.tier)?.label[0] ?? r.tier}</Badge>
        <button type="button" onClick={() => void togglePaid()} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.paid ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>{r.paid ? 'Payé' : 'Pas encore payé'}</button>
      </div>
      <p className="mt-1 text-xs text-ink/60">
        Créé le {formatDate(r.created_at)}{r.sender ? ` · de la part de ${r.sender}` : ''}{r.client ? ` · client : ${r.client}` : ''}
      </p>
      <p className="mt-0.5 text-xs text-ink/60">
        {r.first_opened_at ? `Ouvert ${r.opened_count} fois, la première le ${formatDate(r.first_opened_at)} à ${formatTime(r.first_opened_at)}` : 'Pas encore ouvert'}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-night"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>
        <Button type="button" variant="outline" size="sm" onClick={() => copyText(giftUrl(r.id, r.lang), notify)} icon={<Copy className="h-3.5 w-3.5" />}>Lien</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onDelete(r)} icon={<Trash2 className="h-3.5 w-3.5" />}>Supprimer</Button>
      </div>
    </li>
  );
}

export default function AdminCoffrets() {
  const { notify } = useToast();
  const [version, setVersion] = useState(0);
  const rows = useAsync(() => listGiftBoxes(), [version]);
  const [created, setCreated] = useState<{ id: string; info: { recipient: string; sender: string; occasion: string; lang: Locale3 } } | null>(null);
  const [toDelete, setToDelete] = useState<GiftBoxRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const stats = useMemo(() => {
    const list = rows.data ?? [];
    return { total: list.length, paid: list.filter((r) => r.paid).length, opened: list.filter((r) => r.first_opened_at).length };
  }, [rows.data]);

  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try { await deleteGiftBox(toDelete); notify('Coffret supprimé, avec sa photo et son vocal.'); setVersion((v) => v + 1); } catch (e) { notify(errText(e), 'error'); }
    finally { setDeleting(false); setToDelete(null); }
  };

  return (
    <>
      <h1 className="mb-1 font-display text-2xl font-semibold text-night">Coffrets de l’alliance</h1>
      <p className="mb-4 text-sm text-ink/60">
        Préparez un coffret pour un client puis envoyez-lui le lien. Présentation et prix : <Link to="/coffret" className="font-semibold text-gold-700">/coffret</Link> · exemple : <Link to="/coffret/exemple" className="font-semibold text-gold-700">/coffret/exemple</Link>.
      </p>
      {created && <Created id={created.id} info={created.info} onClose={() => setCreated(null)} />}
      <NewBoxForm onCreated={(id, info) => { setCreated({ id, info }); setVersion((v) => v + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />

      <h2 className="mb-2 font-display text-lg font-semibold text-night">Coffrets créés</h2>
      {rows.loading ? <Skeleton className="h-24" /> : rows.error ? <ErrorState error={new Error(errText(rows.error))} /> : !rows.data?.length ? (
        <EmptyState title="Aucun coffret pour le moment" description="Le premier coffret créé apparaîtra ici." />
      ) : (
        <>
          <p className="mb-2 text-sm text-ink/60">{stats.total} coffret(s) · {stats.paid} payé(s) · {stats.opened} ouvert(s)</p>
          <ul className="space-y-2">{rows.data.map((r) => <BoxRow key={r.id} r={r} onChanged={() => setVersion((v) => v + 1)} onDelete={setToDelete} />)}</ul>
        </>
      )}
      <ConfirmDialog open={!!toDelete} danger loading={deleting} title="Supprimer ce coffret ?" confirmLabel="Supprimer"
        message={<>Le lien du coffret pour <b>{toDelete?.recipient}</b> ne marchera plus, et sa photo et son vocal seront effacés.</>}
        onConfirm={() => void remove()} onCancel={() => setToDelete(null)} />
    </>
  );
}
