import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Lock, Mic, Mic2, RotateCcw, Send, Square } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useI18n } from '@/i18n';
import { duelLabel, EXAMPLE_GROUP_ID, getGroup, getSinger, MAX_RECORD_SECONDS, RECORD_HOURS, REGISTRATION, resetExample, submitVoice, type SingerView } from '@/features/concours/voices';

const short = (parish: string) => parish.replace(/^(Paroisse|Section autonome)\s+(de\s+|du\s+|des\s+|d[’']\s*)?/i, '').replace(/\s*\(.*\)$/, '');
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** /concours/<duel>/chanter/<jeton> : le chanteur enregistre sa voix sur le site, 2 minutes au plus. */
export default function SingerRecordPage() {
  const { id = '', token = '' } = useParams();
  const { tx, locale } = useI18n();
  const { notify } = useToast();
  const [view, setView] = useState<SingerView | null | 'missing' | 'error'>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState('');
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [secs, setSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number>();

  usePageMeta({
    title: tx('🎤 La Belle Voix KCC · Enregistrer ma voix', '🎤 La Belle Voix KCC · Record my voice', '🎤 La Belle Voix KCC · Gravar a minha voz'),
    description: tx('Lien personnel du chanteur : ne le partagez pas.', 'Singer’s personal link: do not share it.', 'Link pessoal do cantor: não o partilhe.'),
  });

  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);
  const load = () => {
    getGroup(id).then((g) => setUntil(g?.recordUntil ? new Date(g.recordUntil).getTime() : null)).catch(() => undefined);
    return getSinger(id, token).then((v) => setView(v ?? 'missing')).catch(() => setView('error'));
  };
  useEffect(() => { void load(); }, [id, token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!blob) { setUrl(''); return; } const u = URL.createObjectURL(blob); setUrl(u); return () => URL.revokeObjectURL(u); }, [blob]);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported?.(t));
      const r = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 96000 } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        window.clearInterval(timer.current);
        setRec(null);
        setBlob(new Blob(chunks, { type: (r.mimeType || 'audio/webm').split(';')[0] }));
      };
      setBlob(null);
      r.start(1000);
      setRec(r); setSecs(0);
      const t0 = Date.now();
      timer.current = window.setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000);
        setSecs(s);
        if (s >= MAX_RECORD_SECONDS && r.state === 'recording') r.stop();
      }, 250);
    } catch {
      notify(tx('Micro inaccessible : autorisez le micro pour ce site, puis réessayez.', 'Microphone not available: allow the microphone for this site, then try again.', 'Microfone inacessível: autorize o microfone para este site e tente de novo.'), 'error');
    }
  };

  const send = async () => {
    if (!blob) return;
    setBusy(true);
    try {
      const r = await submitVoice(id, token, blob);
      if (r === 'ok' || r === 'already') { setBlob(null); await load(); notify(tx('Votre voix est enregistrée. Merci !', 'Your voice is saved. Thank you!', 'A sua voz foi gravada. Obrigado!')); }
      else if (r === 'late') { await load(); notify(tx('Le délai de 24 heures est dépassé.', 'The 24-hour deadline has passed.', 'O prazo de 24 horas foi ultrapassado.'), 'error'); }
      else notify(tx('Ce lien n’est plus valable.', 'This link is no longer valid.', 'Este link já não é válido.'), 'error');
    } catch {
      notify(tx('L’envoi a échoué. Vérifiez votre connexion et réessayez.', 'Sending failed. Check your connection and try again.', 'O envio falhou. Verifique a sua ligação e tente de novo.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (view === null) return <div className="mx-auto max-w-md space-y-3 px-4 py-16"><Skeleton className="h-10" /><Skeleton className="h-48" /></div>;
  if (view === 'missing' || view === 'error') {
    return (
      <div className="mx-auto max-w-sm px-4 py-16 text-center">
        <Mic2 className="mx-auto h-12 w-12 text-gold-500" aria-hidden />
        <h1 className="mt-4 font-display text-2xl font-semibold text-night">{view === 'missing' ? tx('Lien introuvable', 'Link not found', 'Link não encontrado') : tx('Page indisponible pour le moment', 'Page unavailable right now', 'Página indisponível por agora')}</h1>
        <p className="mt-2 text-sm text-ink/65">{view === 'missing' ? tx('Vérifiez que le lien reçu sur WhatsApp est complet.', 'Check that the link you received on WhatsApp is complete.', 'Verifique se o link recebido no WhatsApp está completo.') : tx('Vérifiez votre connexion internet puis réessayez.', 'Check your internet connection and try again.', 'Verifique a sua ligação à internet e tente de novo.')}</p>
      </div>
    );
  }

  const left = MAX_RECORD_SECONDS - secs;
  const late = !view.recorded && until !== null && now >= until && id !== EXAMPLE_GROUP_ID;
  const hLeft = until !== null ? Math.max(0, until - now) : 0;
  const fmtH = (ms: number) => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
  const allDone = view.recorded && view.others.every((o) => o.recorded);
  return (
    <div className="bg-mist pb-16">
      <header className="relative overflow-hidden bg-night-900 px-4 pb-8 pt-8 text-white">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold/25 blur-[90px]" aria-hidden />
        <div className="relative mx-auto max-w-xl">
          <p className="eyebrow text-gold-300">La Belle Voix KCC · {duelLabel(view.label, locale)}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight">{tx(`${view.singerName}, enregistrez votre voix`, `${view.singerName}, record your voice`, `${view.singerName}, grave a sua voz`)}</h1>
          <p className="mt-2 text-sm text-white/80">{short(view.parish)}{view.others.length ? tx(` · face à ${view.others.map((o) => `${o.singerName} (${short(o.parish)})`).join(', ')}`, ` · against ${view.others.map((o) => `${o.singerName} (${short(o.parish)})`).join(', ')}`, ` · contra ${view.others.map((o) => `${o.singerName} (${short(o.parish)})`).join(', ')}`) : ''}</p>
          {id === EXAMPLE_GROUP_ID && <p className="mt-3 inline-block rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold uppercase tracking-wide">{tx('Exemple : rien n’est envoyé', 'Example: nothing is sent', 'Exemplo: nada é enviado')}</p>}
          <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-xs text-white/85">{tx('Lien personnel : ne le donnez à personne.', 'Personal link: do not give it to anyone.', 'Link pessoal: não o dê a ninguém.')}</p>
        </div>
      </header>

      <div className="mx-auto max-w-xl space-y-5 px-4 pt-6">
        {late ? (
          <section className="rounded-3xl bg-white p-6 text-center shadow-soft">
            <Clock className="mx-auto h-12 w-12 text-rose-600" aria-hidden />
            <h2 className="mt-3 font-display text-2xl font-semibold text-night">{tx('Le délai est dépassé', 'The deadline has passed', 'O prazo foi ultrapassado')}</h2>
            <p className="mt-2 text-sm text-ink/70">{tx(`La voix devait être enregistrée dans les ${RECORD_HOURS} heures. Ce duel est perdu par forfait.`, `The voice had to be recorded within ${RECORD_HOURS} hours. This duel is lost by forfeit.`, `A voz devia ser gravada em ${RECORD_HOURS} horas. Este duelo está perdido por falta de comparência.`)}</p>
          </section>
        ) : view.recorded ? (
          <section className="rounded-3xl bg-white p-6 text-center shadow-soft">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden />
            <h2 className="mt-3 font-display text-2xl font-semibold text-night">{tx('Votre voix est enregistrée', 'Your voice is saved', 'A sua voz está gravada')}</h2>
            <p className="mt-2 text-sm text-ink/70">{allDone
              ? tx('Les 2 voix sont là : le vote est ouvert.', 'Both voices are in: voting is open.', 'As 2 vozes estão gravadas: a votação está aberta.')
              : tx(`Le vote s’ouvrira tout seul dès que l’autre chanteur aura enregistré, pour ${view.voteHours} heures.`, `Voting will open by itself as soon as the other singer has recorded, for ${view.voteHours} hours.`, `A votação abrirá sozinha assim que o outro cantor gravar, durante ${view.voteHours} horas.`)}</p>
            <Link to={`/concours/${id}`} className="mt-5 inline-block font-semibold text-gold-700 hover:underline">{tx('Voir la page du duel', 'See the duel page', 'Ver a página do duelo')}</Link>
            {id !== EXAMPLE_GROUP_ID && <Link to={`/concours/moi/${token}`} className="mt-2 block font-semibold text-gold-700 hover:underline">{tx('Tous mes duels', 'All my duels', 'Todos os meus duelos')}</Link>}
            {id === EXAMPLE_GROUP_ID && (
              <button type="button" onClick={() => { resetExample(); void load(); }} className="mx-auto mt-3 flex items-center gap-2 text-sm font-semibold text-gold-700 hover:underline"><RotateCcw className="h-4 w-4" aria-hidden /> {tx('Recommencer l’exemple', 'Restart the example', 'Recomeçar o exemplo')}</button>
            )}
          </section>
        ) : (
          <section className="rounded-3xl bg-white p-5 shadow-soft">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Mic className="h-5 w-5 text-gold-600" aria-hidden /> {tx('Mon enregistrement', 'My recording', 'A minha gravação')}</h2>
            <ul className="mt-2 space-y-1 text-sm text-ink/75">
              <li>• {tx('2 minutes au plus : l’enregistrement s’arrête tout seul.', '2 minutes at most: the recording stops by itself.', '2 minutos no máximo: a gravação para sozinha.')}</li>
              <li>• {tx('Sans musique, dans un endroit calme.', 'Without music, in a quiet place.', 'Sem música, num lugar calmo.')}</li>
              <li className="font-semibold text-rose-700">• {tx(`Dans les ${RECORD_HOURS} heures, sinon vous perdez le duel par forfait.`, `Within ${RECORD_HOURS} hours, otherwise you lose the duel by forfeit.`, `Dentro de ${RECORD_HOURS} horas, senão perde o duelo por falta de comparência.`)}{until !== null && hLeft > 0 && tx(` Il reste ${fmtH(hLeft)}.`, ` ${fmtH(hLeft)} left.`, ` Faltam ${fmtH(hLeft)}.`)}</li>
              <li>• {tx('Vous pouvez réécouter et recommencer. Une fois envoyée, la voix ne peut plus être changée.', 'You can listen again and start over. Once sent, the voice cannot be changed.', 'Pode ouvir de novo e recomeçar. Depois de enviada, a voz já não pode ser mudada.')}</li>
            </ul>
            <div className="mt-5 text-center">
              {rec ? (
                <>
                  <p className="font-display text-5xl font-semibold text-night tabular-nums">{fmt(secs)}</p>
                  <p className="mt-1 flex items-center justify-center gap-1.5 text-sm font-semibold text-rose-600"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" /> {tx(`Enregistrement… encore ${fmt(left)}`, `Recording… ${fmt(left)} left`, `A gravar… faltam ${fmt(left)}`)}</p>
                  <div className="mx-auto mt-3 h-2 max-w-xs overflow-hidden rounded-full bg-night/10"><div className="h-full rounded-full bg-rose-500" style={{ width: `${Math.min(100, (secs / MAX_RECORD_SECONDS) * 100)}%` }} /></div>
                  <Button variant="danger" size="lg" className="mt-5" onClick={() => rec.stop()} icon={<Square className="h-5 w-5" />}>{tx('Arrêter', 'Stop', 'Parar')}</Button>
                </>
              ) : blob ? (
                <>
                  <p className="text-sm font-semibold text-night">{tx('Réécoutez votre voix :', 'Listen to your voice:', 'Ouça a sua voz:')}</p>
                  <audio controls src={url} className="mx-auto mt-2 w-full max-w-sm" />
                  <div className="mt-4 flex flex-wrap justify-center gap-3">
                    <Button variant="outline" onClick={() => void start()} icon={<RotateCcw className="h-4 w-4" />} disabled={busy}>{tx('Recommencer', 'Start over', 'Recomeçar')}</Button>
                    <Button variant="gold" size="lg" onClick={() => void send()} loading={busy} icon={<Send className="h-5 w-5" />}>{tx('Envoyer ma voix', 'Send my voice', 'Enviar a minha voz')}</Button>
                  </div>
                </>
              ) : (
                <Button variant="gold" size="lg" onClick={() => void start()} icon={<Mic className="h-5 w-5" />}>{tx('Commencer l’enregistrement', 'Start recording', 'Começar a gravação')}</Button>
              )}
            </div>
          </section>
        )}

        <section className="rounded-3xl bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-night"><Lock className="h-5 w-5 text-gold-600" aria-hidden /> {tx('Personne n’écoute avant la fin', 'Nobody listens before the end', 'Ninguém ouve antes do fim')}</h2>
          <p className="mt-1 text-sm text-ink/70">{tx('Vous ne pouvez pas écouter l’autre chanteur, et il ne peut pas vous écouter. Les voix sont gardées à l’abri jusqu’à ce que les 2 soient enregistrées ; alors seulement, tout le monde peut écouter et voter.', 'You cannot listen to the other singer, and they cannot listen to you. The voices are kept safe until both are recorded; only then can everyone listen and vote.', 'Não pode ouvir o outro cantor, e ele não o pode ouvir. As vozes ficam guardadas até as 2 estarem gravadas; só então todos podem ouvir e votar.')}</p>
          <ul className="mt-3 space-y-1 text-sm">
            <li className="flex items-center gap-2">{view.recorded ? <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden /> : <Clock className="h-4 w-4 text-ink/40" aria-hidden />} <b className="text-night">{view.singerName}</b> <span className="text-ink/60">{view.recorded ? tx('a enregistré', 'has recorded', 'gravou') : tx('pas encore', 'not yet', 'ainda não')}</span></li>
            {view.others.map((o) => (
              <li key={o.singerName} className="flex items-center gap-2">{o.recorded ? <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden /> : <Clock className="h-4 w-4 text-ink/40" aria-hidden />} <b className="text-night">{o.singerName}</b> <span className="text-ink/60">{o.recorded ? tx('a enregistré', 'has recorded', 'gravou') : tx('pas encore', 'not yet', 'ainda não')}</span></li>
            ))}
          </ul>
        </section>

        {REGISTRATION.matchFee && REGISTRATION.payment.length > 0 && (
          <section className="rounded-3xl bg-white p-5 text-sm text-ink/75 shadow-soft">
            <p><b className="text-night">{tx(`Participation : ${REGISTRATION.matchFee} pour ce duel`, `Entry: ${REGISTRATION.matchFee} for this duel`, `Participação: ${REGISTRATION.matchFee} por este duelo`)}</b></p>
            <ul className="mt-1 space-y-0.5">{REGISTRATION.payment.map((m) => <li key={m.number}>{m.method} : <b className="text-night">{m.number}</b> ({m.name})</li>)}</ul>
          </section>
        )}
      </div>
    </div>
  );
}
