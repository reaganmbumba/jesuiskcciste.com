import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Clock, Eye, Headphones, Lock, Mic2, Pause, Play, RotateCcw, Sparkles, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { Skeleton } from '@/components/ui/Spinner';
import { ShareButtons } from '@/components/common/ShareButtons';
import { useToast } from '@/components/ui/Toast';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/format';
import { searchParishes, type DuelParish } from '@/features/games/duel';
import { ParishPicker } from '@/features/concours/ParishPicker';
import {
  castVote, duelLabel, forfeit, getGroup, hasListened, markListened, myVote, POINTS, QUALIFIED_PER_GROUP, ranking, resetExample, revealExample,
  type VoiceGroup, type VoiceVote, type VoteResult,
} from '@/features/concours/voices';

const SHARE_IMAGE = '/images/concours-artistes-partage.jpg';
const short = (parish: string) => parish.replace(/^(Paroisse|Section autonome)\s+(de\s+|du\s+|des\s+|d[’']\s*)?/i, '').replace(/\s*\(.*\)$/, '');

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), ms); return () => window.clearInterval(t); }, [ms]);
  return now;
}
function fmtLeft(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min ${String(sec).padStart(2, '0')} s`;
}
const fmtTime = (t: number) => (Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '0:00');

/** /concours/<code> : « La Belle Voix KCC », un groupe de 2 à 4 chanteurs. */
export default function VoiceGroupPage() {
  const { id = '' } = useParams();
  const { tx, locale } = useI18n();
  const [group, setGroup] = useState<VoiceGroup | null | 'missing' | 'error'>(null);
  const reload = useCallback(() => getGroup(id).then((g) => setGroup(g ?? 'missing')).catch(() => setGroup((x) => (x && typeof x === 'object' ? x : 'error'))), [id]);

  useEffect(() => { void reload(); const t = window.setInterval(() => void reload(), 20000); return () => window.clearInterval(t); }, [reload]);

  const title = group && typeof group === 'object'
    ? `🎤 La Belle Voix KCC · ${duelLabel(group.label, locale)}${group.example ? tx(' (exemple)', ' (example)', ' (exemplo)') : ''}`
    : '🎤 La Belle Voix KCC';
  usePageMeta({ title, description: tx('Écoutez les chanteurs du groupe, puis votez avec votre nom.', 'Listen to the singers in the group, then vote with your name.', 'Ouça os cantores do grupo e depois vote com o seu nome.'), image: SHARE_IMAGE });

  if (group && typeof group === 'object') return <GroupView key={group.id} group={group} reload={reload} />;
  return (
    <div className="container-page py-16 text-center">
      {group === null ? (
        <div className="mx-auto max-w-md space-y-3"><Skeleton className="h-10" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
      ) : (
        <div className="mx-auto max-w-sm">
          <Mic2 className="mx-auto h-12 w-12 text-gold-500" aria-hidden />
          <h1 className="mt-4 font-display text-2xl font-semibold text-night">
            {group === 'missing' ? tx('Ce groupe est introuvable', 'This group cannot be found', 'Este grupo não foi encontrado') : tx('Le vote ne s’ouvre pas pour le moment', 'The vote cannot open right now', 'A votação não abre por agora')}
          </h1>
          <p className="mt-2 text-sm text-ink/65">
            {group === 'missing' ? tx('Vérifiez que le lien est complet.', 'Check that the link is complete.', 'Verifique se o link está completo.') : tx('Vérifiez votre connexion internet puis réessayez.', 'Check your internet connection and try again.', 'Verifique a sua ligação à internet e tente de novo.')}
          </p>
          <Link to="/concours" className="mt-6 inline-block font-semibold text-gold-700 hover:underline">{tx('Voir le concours', 'See the contest', 'Ver o concurso')}</Link>
        </div>
      )}
    </div>
  );
}

function GroupView({ group, reload }: { group: VoiceGroup; reload: () => Promise<unknown> }) {
  const { tx, locale } = useI18n();
  const { notify } = useToast();
  const now = useNow();
  const opens = new Date(group.opensAt).getTime();
  const closes = new Date(group.closesAt).getTime();
  const ff = group.waiting ? forfeit({ recordUntil: group.recordUntil, entries: group.voices }, now) : null;
  const status: 'forfeit' | 'waiting' | 'soon' | 'open' | 'closed' = ff ? 'forfeit' : group.waiting ? 'waiting' : now < opens ? 'soon' : now >= closes || group.revealed ? 'closed' : 'open';
  const recordedCount = group.voices.filter((v) => v.recorded).length;
  // À la fin du vote, on recharge pour avoir le résultat final.
  useEffect(() => { if (status === 'closed' && !group.revealed) void reload(); }, [status, group.revealed, reload]);

  const voices = group.voices;
  const audio = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState<number | null>(null); // position dans la lecture enchaînée
  const [chain, setChain] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [time, setTime] = useState({ cur: 0, dur: 0 });
  const [listened, setListened] = useState(() => hasListened(group.id));

  const play = (slot: number) => {
    const el = audio.current;
    const v = voices.find((x) => x.slot === slot);
    if (!el || !v) return;
    el.src = v.audioUrl;
    el.currentTime = 0;
    setPlaying(slot);
    setPaused(false);
    void el.play().catch(() => setPaused(true));
  };
  const startAll = () => { setChain(true); setIndex(0); play(voices[0].slot); };
  const onEnded = () => {
    setPlaying(null);
    if (!chain || index === null) return;
    const next = index + 1;
    if (next < voices.length) {
      setIndex(next);
      window.setTimeout(() => play(voices[next].slot), 1500);
    } else {
      setChain(false); setIndex(null); setListened(true); markListened(group.id);
      window.setTimeout(() => document.getElementById('voter')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
  };
  const togglePause = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) { void el.play(); setPaused(false); } else { el.pause(); setPaused(true); }
  };

  const [voted, setVoted] = useState<number | null>(() => myVote(group.id));
  const rank = ranking(group);
  const total = group.votes.length;
  const duel = voices.length === 2;
  const tie = duel && rank[0]?.votes === rank[1]?.votes;
  const qualified = new Set(status === 'closed' && total > 0 ? rank.slice(0, duel ? (tie ? 0 : 1) : QUALIFIED_PER_GROUP).filter((r) => r.votes > 0).map((r) => r.slot) : []);
  const duelOutcome = (slot: number) => (tie
    ? tx(`Égalité · ${POINTS.draw} point`, `Draw · ${POINTS.draw} point`, `Empate · ${POINTS.draw} ponto`)
    : qualified.has(slot) ? tx(`Vainqueur · ${POINTS.win} points`, `Winner · ${POINTS.win} points`, `Vencedor · ${POINTS.win} pontos`) : tx('Perdu · 0 point', 'Lost · 0 points', 'Perdeu · 0 pontos'));
  const nameOf = (slot: number) => voices.find((v) => v.slot === slot)?.singerName ?? `${tx('Chanteur n°', 'Singer no.', 'Cantor n.º')} ${slot}`;
  const place = (slot: number) => rank.findIndex((r) => r.slot === slot) + 1;

  const messages: Record<Exclude<VoteResult, 'ok'>, string> = {
    already: tx('Ce téléphone, ou ce nom avec cette paroisse, a déjà voté dans ce groupe.', 'This phone, or this name with this parish, has already voted in this group.', 'Este telefone, ou este nome com esta paróquia, já votou neste grupo.'),
    closed: tx('Le vote est fermé.', 'Voting is closed.', 'A votação está fechada.'),
    not_open: tx('Le vote n’est pas encore ouvert.', 'Voting is not open yet.', 'A votação ainda não está aberta.'),
    parish: tx('Choisissez votre paroisse dans la liste.', 'Choose your parish from the list.', 'Escolha a sua paróquia na lista.'),
    invalid: tx('Écrivez votre nom (2 lettres au moins).', 'Enter your name (at least 2 letters).', 'Escreva o seu nome (2 letras pelo menos).'),
    missing: tx('Ce groupe n’existe plus.', 'This group no longer exists.', 'Este grupo já não existe.'),
  };

  const recLeft = group.recordUntil ? new Date(group.recordUntil).getTime() - now : 0;
  const statusLine = status === 'forfeit'
    ? <>{ff!.winners.length
      ? tx(`Délai dépassé : ${ff!.winners.map(nameOf).join(', ')} gagne par forfait (${POINTS.win} points).`, `Time is up: ${ff!.winners.map(nameOf).join(', ')} wins by forfeit (${POINTS.win} points).`, `Prazo ultrapassado: ${ff!.winners.map(nameOf).join(', ')} ganha por falta de comparência (${POINTS.win} pontos).`)
      : tx('Délai dépassé : aucun chanteur n’a enregistré, le duel est perdu pour les deux.', 'Time is up: no singer recorded, both lose the duel.', 'Prazo ultrapassado: nenhum cantor gravou, os dois perdem o duelo.')}</>
    : status === 'waiting'
    ? <>{tx(`En attente des voix : ${recordedCount} sur ${group.voices.length} enregistrées. Le vote s’ouvrira tout seul.`, `Waiting for the voices: ${recordedCount} of ${group.voices.length} recorded. Voting will open by itself.`, `À espera das vozes: ${recordedCount} de ${group.voices.length} gravadas. A votação abrirá sozinha.`)}{recLeft > 0 && <> {tx('Délai pour enregistrer : encore', 'Time left to record:', 'Prazo para gravar: ainda')} <b className="text-gold-300">{fmtLeft(recLeft)}</b>.</>}</>
    : status === 'soon'
    ? <>{tx('Le vote s’ouvre dans', 'Voting opens in', 'A votação abre dentro de')} <b className="text-gold-300">{fmtLeft(opens - now)}</b></>
    : status === 'open'
      ? <>{tx('Vote ouvert : encore', 'Voting open: still', 'Votação aberta: ainda')} <b className="text-gold-300">{fmtLeft(closes - now)}</b></>
      : <>{tx('Le vote est fermé : voici le résultat.', 'Voting is closed: here is the result.', 'A votação está fechada: eis o resultado.')}</>;

  return (
    <div className="bg-mist pb-16">
      <audio ref={audio} preload="none" onEnded={onEnded} onTimeUpdate={(e) => setTime({ cur: e.currentTarget.currentTime, dur: e.currentTarget.duration })} onPause={() => setPaused(true)} onPlay={() => setPaused(false)} />
      <header className="relative overflow-hidden bg-night-900 px-4 pb-8 pt-8 text-white">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold/25 blur-[90px]" aria-hidden />
        <div className="relative mx-auto max-w-xl">
          {group.example && (
            <p className="mb-3 inline-block rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold uppercase tracking-wide">
              {tx('Exemple : chanteurs inventés, les votes restent sur ce téléphone', 'Example: made-up singers, votes stay on this phone', 'Exemplo: cantores inventados, os votos ficam neste telefone')}
            </p>
          )}
          <p className="eyebrow text-gold-300">{tx('La Belle Voix KCC · Concours de chant', 'La Belle Voix KCC · Singing contest', 'La Belle Voix KCC · Concurso de canto')}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight">{duelLabel(group.label, locale)}</h1>
          <p className="mt-2 text-sm text-white/80">{duel
            ? tx(`Duel 1 contre 1, comme au football : victoire ${POINTS.win} points, égalité ${POINTS.draw} point.`, `1-on-1 duel, like in football: a win is ${POINTS.win} points, a draw ${POINTS.draw} point.`, `Duelo 1 contra 1, como no futebol: vitória ${POINTS.win} pontos, empate ${POINTS.draw} ponto.`)
            : tx(`${voices.length} chanteurs, ${QUALIFIED_PER_GROUP} passent au tour suivant.`, `${voices.length} singers, ${QUALIFIED_PER_GROUP} go through to the next round.`, `${voices.length} cantores, ${QUALIFIED_PER_GROUP} passam à ronda seguinte.`)}</p>
          {group.pool && <p className="mt-1 text-sm"><Link to={`/concours#${encodeURIComponent(group.pool)}`} className="font-semibold text-gold-300 hover:underline">{tx(`Voir le classement du ${group.pool}`, `See the ${duelLabel(group.pool, locale)} table`, `Ver a classificação do ${duelLabel(group.pool, locale)}`)}</Link></p>}
          <p className="mt-2 flex items-start gap-2 text-sm text-white/80"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden /> <span>{statusLine}</span></p>
        </div>
      </header>

      <div className="mx-auto max-w-xl space-y-5 px-4 pt-6">
        <section className="rounded-3xl bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Headphones className="h-5 w-5 text-gold-600" aria-hidden /> {tx(`1. Écoutez les ${voices.length} chanteurs`, `1. Listen to the ${voices.length} singers`, `1. Ouça os ${voices.length} cantores`)}</h2>
          <p className="mt-1 text-sm text-ink/65">{status === 'forfeit'
            ? tx(`Celui qui n’enregistre pas sa voix dans les 24 heures perd le duel.`, `Whoever does not record their voice within 24 hours loses the duel.`, `Quem não gravar a sua voz em 24 horas perde o duelo.`)
            : status === 'waiting'
            ? tx('Personne ne peut écouter avant que les 2 chanteurs aient enregistré leur voix sur le site.', 'Nobody can listen until both singers have recorded their voice on the site.', 'Ninguém pode ouvir antes de os 2 cantores gravarem a sua voz no site.')
            : status === 'closed'
            ? tx('Vous pouvez réécouter chaque chanteur.', 'You can listen to each singer again.', 'Pode ouvir de novo cada cantor.')
            : tx('Ils passent l’un après l’autre, puis le vote s’ouvre.', 'They play one after the other, then voting opens.', 'Passam um após o outro e depois a votação abre-se.')}</p>
          <div className="mt-4 space-y-3">
            {voices.map((v) => {
              const on = playing === v.slot;
              const q = qualified.has(v.slot);
              return (
                <div key={v.slot} className={cn('rounded-2xl border-2 p-4 transition', on ? 'border-gold-400 bg-gold-50 shadow-glow' : 'border-night/10', q && 'border-emerald-400 bg-emerald-50')}>
                  <div className="flex items-center gap-3">
                    <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full font-display text-lg font-semibold', on ? 'bg-gold-400 text-night' : 'bg-night text-white')}>{v.slot}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg font-semibold text-night">{v.singerName ?? `${tx('Chanteur n°', 'Singer no.', 'Cantor n.º')} ${v.slot}`}</p>
                      {v.parish && <p className="truncate text-sm font-semibold text-gold-700">{v.parish}</p>}
                      {v.song && <p className="truncate text-sm text-ink/65">{v.song}</p>}
                      {status === 'forfeit' && (
                        <p className={cn('mt-1 text-xs font-semibold', v.recorded ? 'text-emerald-700' : 'text-rose-700')}>{v.recorded ? tx(`Vainqueur par forfait · ${POINTS.win} points`, `Winner by forfeit · ${POINTS.win} points`, `Vencedor por falta de comparência · ${POINTS.win} pontos`) : tx('Pas de voix dans les 24 heures · perdu', 'No voice within 24 hours · lost', 'Sem voz em 24 horas · perdeu')}</p>
                      )}
                      {status === 'waiting' && (
                        <p className={cn('mt-1 text-xs font-semibold', v.recorded ? 'text-emerald-700' : 'text-ink/55')}>{v.recorded ? tx('✓ Voix enregistrée', '✓ Voice recorded', '✓ Voz gravada') : tx('Pas encore enregistrée', 'Not recorded yet', 'Ainda não gravada')}</p>
                      )}
                      {status === 'closed' && total > 0 && (
                        <p className={cn('mt-1 text-xs font-semibold', q ? 'text-emerald-700' : 'text-ink/55')}>
                          {duel ? duelOutcome(v.slot) : <>{place(v.slot)}{place(v.slot) === 1 ? tx('re place', 'st place', '.º lugar') : tx('e place', 'th place', '.º lugar')}{q ? tx(' · qualifié(e)', ' · qualified', ' · qualificado(a)') : ''}</>}
                        </p>
                      )}
                    </div>
                    {(listened || status !== 'open') && status !== 'waiting' && status !== 'forfeit' && !!v.audioUrl && !on && !chain && (
                      <button type="button" onClick={() => play(v.slot)} className="grid h-10 w-10 place-items-center rounded-full border border-night/15 text-night hover:border-gold-400" aria-label={tx('Écouter', 'Listen', 'Ouvir')}><Play className="h-4 w-4" /></button>
                    )}
                    {on && (
                      <button type="button" onClick={togglePause} className="grid h-10 w-10 place-items-center rounded-full bg-night text-white" aria-label={paused ? tx('Reprendre', 'Resume', 'Retomar') : tx('Pause', 'Pause', 'Pausa')}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</button>
                    )}
                  </div>
                  {on && (
                    <div className="mt-3">
                      <div className="h-2 overflow-hidden rounded-full bg-night/10"><div className="h-full rounded-full bg-gold-500" style={{ width: `${time.dur ? (time.cur / time.dur) * 100 : 0}%` }} /></div>
                      <div className="mt-1 flex justify-between text-xs text-ink/55"><span>{fmtTime(time.cur)}</span><span>{tx('Chante maintenant', 'Singing now', 'A cantar agora')}</span><span>{fmtTime(time.dur)}</span></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {!listened && !chain && status !== 'closed' && status !== 'waiting' && status !== 'forfeit' && (
            <Button variant="gold" size="lg" className="mt-4 w-full" onClick={startAll} icon={<Play className="h-5 w-5" />}>{tx(`Écouter les ${voices.length} chanteurs`, `Listen to the ${voices.length} singers`, `Ouvir os ${voices.length} cantores`)}</Button>
          )}
          {chain && playing === null && index !== null && <p className="mt-4 text-center font-semibold text-gold-700">{tx('Chanteur suivant…', 'Next singer…', 'Próximo cantor…')}</p>}
        </section>

        {status !== 'closed' && status !== 'forfeit' && (
          <section id="voter" className="scroll-mt-20 rounded-3xl bg-white p-5 shadow-soft">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Check className="h-5 w-5 text-gold-600" aria-hidden /> {tx('2. Votez avec votre nom', '2. Vote with your name', '2. Vote com o seu nome')}</h2>
            {voted ? (
              <p className="mt-3 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">{tx(`Merci ! Vous avez voté pour ${nameOf(voted)}.`, `Thank you! You voted for ${nameOf(voted)}.`, `Obrigado! Votou em ${nameOf(voted)}.`)}</p>
            ) : status === 'waiting' ? (
              <p className="mt-3 flex items-start gap-2 rounded-2xl bg-night/[0.04] p-4 text-sm text-ink/75"><Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {tx('Le vote s’ouvrira dès que les 2 voix seront enregistrées. Revenez sur ce lien.', 'Voting will open as soon as both voices are recorded. Come back to this link.', 'A votação abrirá assim que as 2 vozes estiverem gravadas. Volte a este link.')}</p>
            ) : status === 'soon' ? (
              <p className="mt-3 text-sm text-ink/65">{tx('Le vote n’est pas encore ouvert. Vous pouvez déjà écouter les chanteurs.', 'Voting is not open yet. You can already listen to the singers.', 'A votação ainda não está aberta. Já pode ouvir os cantores.')}</p>
            ) : !listened ? (
              <p className="mt-3 flex items-start gap-2 rounded-2xl bg-night/[0.04] p-4 text-sm text-ink/75"><Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {tx('Écoutez d’abord tous les chanteurs jusqu’au bout : le vote s’ouvre ensuite ici.', 'First listen to all the singers to the end: voting then opens here.', 'Ouça primeiro todos os cantores até ao fim: a votação abre-se depois aqui.')}</p>
            ) : (
              <VoteForm group={group} onVote={async (slot, name, parish) => {
                try {
                  const r = await castVote(group, slot, name, parish);
                  if (r === 'ok') { setVoted(slot); notify(tx('Merci ! Votre vote est compté.', 'Thank you! Your vote is counted.', 'Obrigado! O seu voto foi contado.')); void reload(); return; }
                  notify(messages[r], 'error');
                } catch {
                  notify(tx('Le vote n’a pas pu être envoyé. Vérifiez votre connexion.', 'The vote could not be sent. Check your connection.', 'Não foi possível enviar o voto. Verifique a sua ligação.'), 'error');
                }
              }} />
            )}
            {group.example && (
              <button type="button" onClick={() => { revealExample(); window.location.reload(); }} className="mt-4 flex items-center gap-2 text-sm font-semibold text-gold-700 hover:underline">
                <Eye className="h-4 w-4" aria-hidden /> {tx('Exemple : voir le résultat sans attendre', 'Example: see the result now', 'Exemplo: ver o resultado já')}
              </button>
            )}
          </section>
        )}

        <section className="rounded-3xl bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night">
            {status === 'closed' ? <Sparkles className="h-5 w-5 text-gold-600" aria-hidden /> : <Users className="h-5 w-5 text-gold-600" aria-hidden />}
            {status === 'closed' ? tx('Résultat', 'Result', 'Resultado') : tx('Les votes en direct', 'Live votes', 'Votos em direto')} ({total})
          </h2>
          {status === 'closed' && total > 0 && <p className="mt-1 text-sm text-ink/65">{duel
            ? tx('Les points comptent pour le classement du groupe.', 'The points count for the group table.', 'Os pontos contam para a classificação do grupo.')
            : tx(`Les ${QUALIFIED_PER_GROUP} premiers passent au tour suivant.`, `The top ${QUALIFIED_PER_GROUP} go through to the next round.`, `Os ${QUALIFIED_PER_GROUP} primeiros passam à ronda seguinte.`)}</p>}
          <div className="mt-3 space-y-5">
            {(status === 'closed' ? rank.map((r) => voices.find((v) => v.slot === r.slot)!) : voices).map((v) => {
              const list = group.votes.filter((x) => x.slot === v.slot);
              const pct = total ? Math.round((list.length / total) * 100) : 0;
              return (
                <div key={v.slot}>
                  <div className="flex items-baseline justify-between gap-2 font-semibold text-night">
                    <span className="truncate">{nameOf(v.slot)}{v.parish ? ` (${short(v.parish)})` : ''}</span>
                    <span>{list.length} <span className="text-xs font-normal text-ink/55">({pct} %)</span></span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-night/10"><div className={cn('h-full rounded-full', qualified.has(v.slot) ? 'bg-emerald-500' : 'bg-gold-500')} style={{ width: `${pct}%` }} /></div>
                  <VoterNames list={list} />
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-ink/55">{tx('Un vote par personne. Le nom et la paroisse de chaque votant sont affichés, pour que le vote soit transparent.', 'One vote per person. Each voter’s name and parish are shown, so that the vote is transparent.', 'Um voto por pessoa. O nome e a paróquia de cada votante são mostrados, para que a votação seja transparente.')}</p>
        </section>

        <ShareButtons title={`🎤 La Belle Voix KCC · ${duelLabel(group.label, locale)}`} text={tx('Écoutez les chanteurs du groupe, puis votez avec votre nom.', 'Listen to the singers in the group, then vote with your name.', 'Ouça os cantores do grupo e depois vote com o seu nome.')} image={SHARE_IMAGE} />

        {group.example && (
          <button type="button" onClick={() => { resetExample(); window.location.reload(); }} className="mx-auto flex items-center gap-2 text-sm font-semibold text-gold-700 hover:underline">
            <RotateCcw className="h-4 w-4" aria-hidden /> {tx('Recommencer l’exemple', 'Restart the example', 'Recomeçar o exemplo')}
          </button>
        )}
        <p className="text-center"><Link to="/concours" className="text-sm font-semibold text-night/70 hover:text-night">{tx('Tout le concours', 'The whole contest', 'Todo o concurso')}</Link></p>
      </div>
    </div>
  );
}

function VoterNames({ list }: { list: VoiceVote[] }) {
  const { tx } = useI18n();
  const [all, setAll] = useState(false);
  if (list.length === 0) return <p className="mt-1.5 text-xs text-ink/50">{tx('Aucun vote pour le moment.', 'No votes yet.', 'Nenhum voto por agora.')}</p>;
  const shown = all ? list : list.slice(-12).reverse();
  return (
    <p className="mt-1.5 text-[13px] leading-relaxed text-ink/75">
      {shown.map((v, i) => <span key={`${v.voterName}-${v.createdAt}`}>{i > 0 && ', '}<b className="font-semibold text-night">{v.voterName}</b> ({short(v.voterParish)})</span>)}
      {list.length > 12 && (
        <button type="button" onClick={() => setAll(!all)} className="ml-1 font-semibold text-gold-700 hover:underline">
          {all ? tx('réduire', 'show less', 'reduzir') : tx(`… voir les ${list.length} noms`, `… see all ${list.length} names`, `… ver os ${list.length} nomes`)}
        </button>
      )}
    </p>
  );
}

function VoteForm({ group, onVote }: { group: VoiceGroup; onVote: (slot: number, name: string, parish: string) => Promise<void> }) {
  const { tx } = useI18n();
  const [name, setName] = useState(() => { try { return localStorage.getItem('kcc.concours.nom') ?? ''; } catch { return ''; } });
  const [parish, setParish] = useState<DuelParish | null>(() => {
    try { const v = localStorage.getItem('kcc.concours.paroisse'); return v ? searchParishes('').find((p) => p.value === v) ?? null : null; } catch { return null; }
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<number | null>(null);

  const submit = async (slot: number) => {
    const n = name.trim().replace(/\s+/g, ' ');
    if (n.length < 2) return setError(tx('Écrivez votre nom (2 lettres au moins).', 'Enter your name (at least 2 letters).', 'Escreva o seu nome (2 letras pelo menos).'));
    if (!parish) return setError(tx('Touchez votre paroisse dans la liste.', 'Tap your parish in the list.', 'Toque na sua paróquia na lista.'));
    setError('');
    setBusy(slot);
    try { localStorage.setItem('kcc.concours.nom', n); localStorage.setItem('kcc.concours.paroisse', parish.value); } catch { /* rien */ }
    await onVote(slot, n, parish.value);
    setBusy(null);
  };

  return (
    <div className="mt-3 space-y-3">
      <label className="block">
        <span className="text-sm font-semibold text-night">{tx('Votre nom', 'Your name', 'O seu nome')} <span className="text-rose-600">*</span></span>
        <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder={tx('Ex. : Marie Nsimba', 'E.g. Marie Nsimba', 'Ex.: Marie Nsimba')} />
      </label>
      <div>
        <p className="text-sm font-semibold text-night">{tx('Votre paroisse', 'Your parish', 'A sua paróquia')} <span className="text-rose-600">*</span></p>
        <ParishPicker value={parish} onChange={(p) => { setParish(p); setError(''); }} />
      </div>
      <p className="rounded-2xl bg-gold-50 px-3 py-2 text-xs text-gold-900">{tx('Attention : votre nom et votre paroisse seront affichés publiquement sous le chanteur choisi. Un seul vote par personne.', 'Note: your name and parish will be shown publicly under the singer you choose. One vote per person.', 'Atenção: o seu nome e a sua paróquia serão mostrados publicamente sob o cantor escolhido. Um só voto por pessoa.')}</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        {group.voices.map((v) => (
          <Button key={v.slot} variant={v.slot % 2 ? 'primary' : 'gold'} className="h-auto min-h-[3.5rem] flex-col gap-0 py-2" loading={busy === v.slot} disabled={busy !== null} onClick={() => void submit(v.slot)}>
            <span className="text-xs font-normal opacity-80">{tx('Je vote pour', 'I vote for', 'Voto em')}</span>
            <span className="max-w-full truncate">{v.singerName ?? `n° ${v.slot}`}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
