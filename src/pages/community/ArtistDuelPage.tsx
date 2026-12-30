import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Clock, Headphones, Lock, Mic2, Pause, Play, RotateCcw, Search, Trophy, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { Skeleton } from '@/components/ui/Spinner';
import { ShareButtons } from '@/components/common/ShareButtons';
import { useToast } from '@/components/ui/Toast';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/format';
import { searchParishes, type DuelParish } from '@/features/games/duel';
import {
  castDuelVote, getDuel, hasListened, listVotes, markListened, myDuelVote, resetExample,
  type ArtistDuel, type DuelVote, type VoteResult,
} from '@/features/concours/artistDuels';

type Side = 'a' | 'b';
type Step = 'idle' | 'a' | 'between' | 'b' | 'done';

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

export default function ArtistDuelPage() {
  const { id = '' } = useParams();
  const { tx } = useI18n();
  const [duel, setDuel] = useState<ArtistDuel | null | 'missing' | 'error'>(null);

  useEffect(() => {
    let alive = true;
    getDuel(id).then((d) => { if (alive) setDuel(d ?? 'missing'); }).catch(() => { if (alive) setDuel('error'); });
    return () => { alive = false; };
  }, [id]);

  const title = duel && typeof duel === 'object'
    ? `🎤 ${duel.a.name} ${tx('contre', 'vs', 'contra')} ${duel.b.name}${duel.example ? tx(' (exemple)', ' (example)', ' (exemplo)') : ''}`
    : tx('🎤 Concours des artistes KCC', '🎤 KCC artists contest', '🎤 Concurso de artistas KCC');
  usePageMeta({ title, description: tx('Écoutez les deux voix, puis votez avec votre nom.', 'Listen to both voices, then vote with your name.', 'Ouça as duas vozes e depois vote com o seu nome.'), image: SHARE_IMAGE });

  if (duel && typeof duel === 'object') return <DuelView key={duel.id} duel={duel} />;
  return (
    <div className="container-page py-16 text-center">
      {duel === null ? (
        <div className="mx-auto max-w-md space-y-3"><Skeleton className="h-10" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
      ) : (
        <div className="mx-auto max-w-sm">
          <Mic2 className="mx-auto h-12 w-12 text-gold-500" aria-hidden />
          <h1 className="mt-4 font-display text-2xl font-semibold text-night">
            {duel === 'missing' ? tx('Ce duel est introuvable', 'This duel cannot be found', 'Este duelo não foi encontrado') : tx('Le duel ne s’ouvre pas pour le moment', 'The duel cannot open right now', 'O duelo não abre por agora')}
          </h1>
          <p className="mt-2 text-sm text-ink/65">
            {duel === 'missing'
              ? tx('Vérifiez que le lien est complet.', 'Check that the link is complete.', 'Verifique se o link está completo.')
              : tx('Vérifiez votre connexion internet puis réessayez.', 'Check your internet connection and try again.', 'Verifique a sua ligação à internet e tente de novo.')}
          </p>
          <Link to="/concours" className="mt-6 inline-block font-semibold text-gold-700 hover:underline">{tx('Voir le concours des artistes', 'See the artists contest', 'Ver o concurso de artistas')}</Link>
        </div>
      )}
    </div>
  );
}

function DuelView({ duel }: { duel: ArtistDuel }) {
  const { tx } = useI18n();
  const { notify } = useToast();
  const now = useNow();
  const opens = new Date(duel.opensAt).getTime();
  const closes = new Date(duel.closesAt).getTime();
  const status: 'soon' | 'open' | 'closed' = now < opens ? 'soon' : now >= closes ? 'closed' : 'open';

  const [votes, setVotes] = useState<DuelVote[] | null>(null);
  const reload = useCallback(() => listVotes(duel.id).then(setVotes).catch(() => setVotes((v) => v ?? [])), [duel.id]);
  useEffect(() => { void reload(); const t = window.setInterval(() => void reload(), 20000); return () => window.clearInterval(t); }, [reload]);

  // Lecture : artiste 1, puis artiste 2 automatiquement.
  const audio = useRef<HTMLAudioElement>(null);
  const [step, setStep] = useState<Step>(() => (hasListened(duel.id) ? 'done' : 'idle'));
  const [playing, setPlaying] = useState<Side | null>(null);
  const [paused, setPaused] = useState(false);
  const [time, setTime] = useState({ cur: 0, dur: 0 });
  const listened = step === 'done' || hasListened(duel.id);

  const play = (side: Side) => {
    const el = audio.current;
    if (!el) return;
    el.src = duel[side].audioUrl;
    el.currentTime = 0;
    setPlaying(side);
    setPaused(false);
    void el.play().catch(() => setPaused(true));
  };
  const startDuel = () => { setStep('a'); play('a'); };
  const onEnded = () => {
    setPlaying(null);
    if (step === 'a') {
      setStep('between');
      window.setTimeout(() => { setStep('b'); play('b'); }, 1800);
    } else if (step === 'b') {
      setStep('done');
      markListened(duel.id);
      window.setTimeout(() => document.getElementById('voter')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
  };
  const togglePause = () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) { void el.play(); setPaused(false); } else { el.pause(); setPaused(true); }
  };

  const [voted, setVoted] = useState<Side | null>(() => myDuelVote(duel.id));
  const counts = useMemo(() => ({ a: votes?.filter((v) => v.choice === 'a').length ?? 0, b: votes?.filter((v) => v.choice === 'b').length ?? 0 }), [votes]);
  const total = counts.a + counts.b;
  const winner: Side | null = status === 'closed' && total > 0 && counts.a !== counts.b ? (counts.a > counts.b ? 'a' : 'b') : null;

  const voteMessages: Record<Exclude<VoteResult, 'ok'>, string> = {
    already: tx('Ce téléphone, ou ce nom avec cette paroisse, a déjà voté pour ce duel.', 'This phone, or this name with this parish, has already voted in this duel.', 'Este telefone, ou este nome com esta paróquia, já votou neste duelo.'),
    closed: tx('Le vote est fermé.', 'Voting is closed.', 'A votação está fechada.'),
    not_open: tx('Le vote n’est pas encore ouvert.', 'Voting is not open yet.', 'A votação ainda não está aberta.'),
    parish: tx('Choisissez votre paroisse dans la liste.', 'Choose your parish from the list.', 'Escolha a sua paróquia na lista.'),
    own_parish: tx('Pour ce duel, les membres des deux paroisses en compétition ne votent pas.', 'In this duel, members of the two competing parishes do not vote.', 'Neste duelo, os membros das duas paróquias em competição não votam.'),
    invalid: tx('Écrivez votre nom (2 lettres au moins).', 'Enter your name (at least 2 letters).', 'Escreva o seu nome (2 letras pelo menos).'),
    missing: tx('Ce duel n’existe plus.', 'This duel no longer exists.', 'Este duelo já não existe.'),
  };

  const statusLine = status === 'soon'
    ? <>{tx('Le vote s’ouvre dans', 'Voting opens in', 'A votação abre dentro de')} <b className="text-gold-300">{fmtLeft(opens - now)}</b></>
    : status === 'open'
      ? <>{tx('Vote ouvert : encore', 'Voting open: still', 'Votação aberta: ainda')} <b className="text-gold-300">{fmtLeft(closes - now)}</b></>
      : <>{tx('Le vote est fermé.', 'Voting is closed.', 'A votação está fechada.')}</>;

  return (
    <div className="bg-mist pb-16">
      <audio
        ref={audio}
        preload="none"
        onEnded={onEnded}
        onTimeUpdate={(e) => setTime({ cur: e.currentTarget.currentTime, dur: e.currentTarget.duration })}
        onPause={() => setPaused(true)}
        onPlay={() => setPaused(false)}
      />
      <header className="relative overflow-hidden bg-night-900 px-4 pb-8 pt-8 text-white">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold/25 blur-[90px]" aria-hidden />
        <div className="relative mx-auto max-w-xl">
          {duel.example && (
            <p className="mb-3 inline-block rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold uppercase tracking-wide">
              {tx('Exemple : artistes inventés, les votes restent sur ce téléphone', 'Example: made-up artists, votes stay on this phone', 'Exemplo: artistas inventados, os votos ficam neste telefone')}
            </p>
          )}
          <p className="eyebrow text-gold-300">{tx('Concours des artistes KCC', 'KCC artists contest', 'Concurso de artistas KCC')}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight">{duel.label}</h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-white/80"><Clock className="h-4 w-4 text-gold-300" aria-hidden /> <span>{statusLine}</span></p>
        </div>
      </header>

      <div className="mx-auto max-w-xl space-y-5 px-4 pt-6">
        {/* 1. Écouter */}
        <section className="rounded-3xl bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Headphones className="h-5 w-5 text-gold-600" aria-hidden /> {tx('1. Écoutez les deux voix', '1. Listen to both voices', '1. Ouça as duas vozes')}</h2>
          <p className="mt-1 text-sm text-ink/65">{tx('L’artiste 1 chante d’abord, puis l’artiste 2 enchaîne tout seul.', 'Artist 1 sings first, then artist 2 follows automatically.', 'O artista 1 canta primeiro, depois o artista 2 segue sozinho.')}</p>
          <div className="mt-4 space-y-3">
            {(['a', 'b'] as const).map((side, i) => {
              const art = duel[side];
              const on = playing === side;
              return (
                <div key={side} className={cn('rounded-2xl border-2 p-4 transition', on ? 'border-gold-400 bg-gold-50 shadow-glow' : 'border-night/10', winner === side && 'border-emerald-400 bg-emerald-50')}>
                  <div className="flex items-center gap-3">
                    <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full font-display text-lg font-semibold', on ? 'bg-gold-400 text-night' : 'bg-night text-white')}>{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-lg font-semibold text-night">{art.name}</p>
                      <p className="truncate text-sm text-ink/65">{art.parish}</p>
                      {art.song && <p className="truncate text-xs text-ink/50">{tx('Chant', 'Song', 'Cântico')} : {art.song}</p>}
                    </div>
                    {winner === side && <Trophy className="h-6 w-6 text-emerald-600" aria-label={tx('Gagnant', 'Winner', 'Vencedor')} />}
                    {listened && !on && (
                      <button type="button" onClick={() => play(side)} className="grid h-10 w-10 place-items-center rounded-full border border-night/15 text-night hover:border-gold-400" aria-label={tx('Réécouter', 'Listen again', 'Ouvir de novo')}><Play className="h-4 w-4" /></button>
                    )}
                    {on && (
                      <button type="button" onClick={togglePause} className="grid h-10 w-10 place-items-center rounded-full bg-night text-white" aria-label={paused ? tx('Reprendre', 'Resume', 'Retomar') : tx('Pause', 'Pause', 'Pausa')}>{paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}</button>
                    )}
                  </div>
                  {on && (
                    <div className="mt-3">
                      <div className="h-2 overflow-hidden rounded-full bg-night/10"><div className="h-full rounded-full bg-gold-500 transition-[width]" style={{ width: `${time.dur ? (time.cur / time.dur) * 100 : 0}%` }} /></div>
                      <div className="mt-1 flex justify-between text-xs text-ink/55"><span>{fmtTime(time.cur)}</span><span>{tx('Chante maintenant', 'Singing now', 'A cantar agora')}</span><span>{fmtTime(time.dur)}</span></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {step === 'idle' && (
            <Button variant="gold" size="lg" className="mt-4 w-full" onClick={startDuel} icon={<Play className="h-5 w-5" />}>{tx('Écouter le duel', 'Listen to the duel', 'Ouvir o duelo')}</Button>
          )}
          {step === 'between' && <p className="mt-4 text-center font-semibold text-gold-700">{tx('Place à l’artiste 2…', 'Now artist 2…', 'Agora o artista 2…')}</p>}
        </section>

        {/* 2. Voter */}
        <section id="voter" className="scroll-mt-20 rounded-3xl bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Check className="h-5 w-5 text-gold-600" aria-hidden /> {tx('2. Votez avec votre nom', '2. Vote with your name', '2. Vote com o seu nome')}</h2>
          {voted ? (
            <p className="mt-3 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
              {tx('Merci ! Vous avez voté pour', 'Thank you! You voted for', 'Obrigado! Votou em')} {duel[voted].name} ({short(duel[voted].parish)}).
            </p>
          ) : status === 'soon' ? (
            <p className="mt-3 text-sm text-ink/65">{tx('Le vote n’est pas encore ouvert. Vous pouvez déjà écouter les deux voix.', 'Voting is not open yet. You can already listen to both voices.', 'A votação ainda não está aberta. Já pode ouvir as duas vozes.')}</p>
          ) : status === 'closed' ? (
            <p className="mt-3 text-sm text-ink/65">{tx('Le vote est fermé. Voici le résultat.', 'Voting is closed. Here is the result.', 'A votação está fechada. Eis o resultado.')}</p>
          ) : !listened ? (
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-night/[0.04] p-4 text-sm text-ink/75"><Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {tx('Écoutez d’abord les deux artistes jusqu’au bout : le vote s’ouvre ensuite ici.', 'First listen to both artists to the end: voting then opens here.', 'Ouça primeiro os dois artistas até ao fim: a votação abre-se depois aqui.')}</p>
          ) : (
            <VoteForm duel={duel} onVote={async (choice, name, parish) => {
              try {
                const r = await castDuelVote(duel, choice, name, parish);
                if (r === 'ok') { setVoted(choice); notify(tx('Merci ! Votre vote est compté.', 'Thank you! Your vote is counted.', 'Obrigado! O seu voto foi contado.')); void reload(); return true; }
                notify(voteMessages[r], 'error');
                if (r === 'already' && duel.example) return false;
              } catch {
                notify(tx('Le vote n’a pas pu être envoyé. Vérifiez votre connexion.', 'The vote could not be sent. Check your connection.', 'Não foi possível enviar o voto. Verifique a sua ligação.'), 'error');
              }
              return false;
            }} />
          )}
        </section>

        {/* 3. Résultats */}
        <section className="rounded-3xl bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Users className="h-5 w-5 text-gold-600" aria-hidden /> {status === 'closed' ? tx('Résultat', 'Result', 'Resultado') : tx('Les votes en direct', 'Live votes', 'Votos em direto')} ({total})</h2>
          {votes === null ? <Skeleton className="mt-3 h-24" /> : (
            <div className="mt-3 space-y-5">
              {(['a', 'b'] as const).map((side) => {
                const list = votes.filter((v) => v.choice === side);
                const pct = total ? Math.round((list.length / total) * 100) : 0;
                return (
                  <div key={side}>
                    <div className="flex items-baseline justify-between gap-2 font-semibold text-night">
                      <span className="truncate">{duel[side].name} · {short(duel[side].parish)}</span>
                      <span>{list.length} <span className="text-xs font-normal text-ink/55">({pct} %)</span></span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-night/10"><div className={cn('h-full rounded-full', side === 'a' ? 'bg-night' : 'bg-gold-500')} style={{ width: `${pct}%` }} /></div>
                    <VoterNames list={list} />
                  </div>
                );
              })}
              {status === 'closed' && total > 0 && !winner && <p className="text-sm font-semibold text-night">{tx('Égalité parfaite.', 'Perfect tie.', 'Empate perfeito.')}</p>}
            </div>
          )}
          <p className="mt-4 text-xs text-ink/55">{tx('Un vote par personne. Le nom et la paroisse de chaque votant sont affichés, pour que le vote soit transparent.', 'One vote per person. Each voter’s name and parish are shown, so that the vote is transparent.', 'Um voto por pessoa. O nome e a paróquia de cada votante são mostrados, para que a votação seja transparente.')}</p>
        </section>

        <ShareButtons title={`🎤 ${duel.a.name} ${tx('contre', 'vs', 'contra')} ${duel.b.name}`} text={tx('Écoutez les deux voix, puis votez avec votre nom.', 'Listen to both voices, then vote with your name.', 'Ouça as duas vozes e depois vote com o seu nome.')} image={SHARE_IMAGE} />

        {duel.example && (
          <button type="button" onClick={() => { resetExample(); window.location.reload(); }} className="mx-auto flex items-center gap-2 text-sm font-semibold text-gold-700 hover:underline">
            <RotateCcw className="h-4 w-4" aria-hidden /> {tx('Recommencer l’exemple', 'Restart the example', 'Recomeçar o exemplo')}
          </button>
        )}
        <p className="text-center"><Link to="/concours" className="text-sm font-semibold text-night/70 hover:text-night">{tx('Tous les duels du concours', 'All the contest duels', 'Todos os duelos do concurso')}</Link></p>
      </div>
    </div>
  );
}

function VoterNames({ list }: { list: DuelVote[] }) {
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

function VoteForm({ duel, onVote }: { duel: ArtistDuel; onVote: (choice: Side, name: string, parish: string) => Promise<boolean> }) {
  const { tx } = useI18n();
  const [name, setName] = useState(() => { try { return localStorage.getItem('kcc.concours.nom') ?? ''; } catch { return ''; } });
  const [parish, setParish] = useState<DuelParish | null>(() => {
    try { const v = localStorage.getItem('kcc.concours.paroisse'); return v ? searchParishes('').find((p) => p.value === v) ?? null : null; } catch { return null; }
  });
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<Side | null>(null);
  const results = searchParishes(query).slice(0, 60);

  const submit = async (choice: Side) => {
    const n = name.trim().replace(/\s+/g, ' ');
    if (n.length < 2) return setError(tx('Écrivez votre nom (2 lettres au moins).', 'Enter your name (at least 2 letters).', 'Escreva o seu nome (2 letras pelo menos).'));
    if (!parish) return setError(tx('Touchez votre paroisse dans la liste.', 'Tap your parish in the list.', 'Toque na sua paróquia na lista.'));
    if (duel.blockOwnParishes && (parish.value === duel.a.parish || parish.value === duel.b.parish)) {
      return setError(tx('Pour ce duel, les membres des deux paroisses en compétition ne votent pas.', 'In this duel, members of the two competing parishes do not vote.', 'Neste duelo, os membros das duas paróquias em competição não votam.'));
    }
    setError('');
    setBusy(choice);
    try { localStorage.setItem('kcc.concours.nom', n); localStorage.setItem('kcc.concours.paroisse', parish.value); } catch { /* rien */ }
    await onVote(choice, n, parish.value);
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
        {parish ? (
          <p className="mt-1 flex items-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900">
            <Check className="h-4 w-4 shrink-0" aria-hidden /> <span className="flex-1">{parish.value}</span>
            <button type="button" onClick={() => setParish(null)} className="text-xs font-semibold text-gold-700 hover:underline">{tx('changer', 'change', 'mudar')}</button>
          </p>
        ) : (
          <>
            <label className="relative mt-1 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx('Cherchez : Matete, Pika Pende, Luanda…', 'Search: Matete, Pika Pende, Luanda…', 'Procure: Matete, Pika Pende, Luanda…')} className="w-full rounded-2xl border border-night/15 py-2.5 pl-9 pr-3 text-sm focus:border-gold-500 focus:outline-none" aria-label={tx('Chercher ma paroisse', 'Search my parish', 'Procurar a minha paróquia')} />
            </label>
            <ul className="mt-2 max-h-52 overflow-y-auto rounded-2xl border border-night/[0.08]">
              {results.length === 0 && <li className="p-3 text-sm text-ink/60">{tx('Aucune paroisse trouvée. Essayez un autre mot.', 'No parish found. Try another word.', 'Nenhuma paróquia encontrada. Tente outra palavra.')}</li>}
              {results.map((p) => (
                <li key={p.n}>
                  <button type="button" onClick={() => { setParish(p); setError(''); }} className="flex w-full items-baseline gap-2 border-b border-night/[0.05] px-3 py-2 text-left text-sm hover:bg-gold-50">
                    <span className="flex-1 font-medium text-night">{p.name}</span><span className="text-xs text-ink/55">{p.place}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <p className="rounded-2xl bg-gold-50 px-3 py-2 text-xs text-gold-900">{tx('Attention : votre nom et votre paroisse seront affichés publiquement sous l’artiste choisi. Un seul vote par personne.', 'Note: your name and parish will be shown publicly under the artist you choose. One vote per person.', 'Atenção: o seu nome e a sua paróquia serão mostrados publicamente sob o artista escolhido. Um só voto por pessoa.')}</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        {(['a', 'b'] as const).map((side, i) => (
          <Button key={side} variant={side === 'a' ? 'primary' : 'gold'} className="h-auto min-h-[3.5rem] flex-col gap-0 py-2" loading={busy === side} disabled={!!busy} onClick={() => void submit(side)}>
            <span className="text-xs font-normal opacity-80">{tx('Je vote pour', 'I vote for', 'Voto em')} {i + 1}</span>
            <span className="max-w-full truncate">{duel[side].name}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
