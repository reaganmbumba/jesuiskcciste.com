import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Check, Maximize2, RotateCcw, Sparkles, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound, useSound } from '@/features/games/sounds';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { GroupScoreShare } from '@/features/games/GroupScoreShare';
import { Leaderboard, PlayerBadge, PlayerForm, usePlayer } from '@/features/games/GamePlayer';
import { saveScore } from '@/features/games/scores';
import { seeded } from '@/features/games/unicite';
import { applyAnswer, COLS, dealQuestions, pointsFor, revealOrder, ROWS, TILES, type HiddenQuestion } from '@/features/games/photoCachee';
import { useI18n } from '@/i18n';

const PATH = '/jeux/photo-cachee';
const PHOTO = '/images/jeux/photo-cachee-prophete.jpg';
const SHARE_IMAGE = '/images/jeux/photo-cachee-partage.jpg';
const BEST_KEY = 'kcc-photo-cachee-record';
const PHOTO_RATIO = '720 / 961';

type Phase = 'intro' | 'play' | 'end';

function readBest(): number {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}

/** « La photo cachée » : chaque bonne réponse sur la vie du Prophète et le KCCisme ouvre une case dorée. */
export default function HiddenPhotoGamePage() {
  const { tx, pick } = useI18n();
  const { muted, toggle: toggleSound } = useSound();
  const [phase, setPhase] = useState<Phase>('intro');
  const [seed, setSeed] = useState(() => Date.now());
  const deck = useMemo(() => dealQuestions(seed), [seed]);
  const order = useMemo(() => revealOrder(seeded(seed + 7)), [seed]);
  const [qIndex, setQIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [opened, setOpened] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [lastPoints, setLastPoints] = useState(0);
  const [best, setBest] = useState(readBest);
  const [shake, setShake] = useState(false);
  const [player, setPlayer] = usePlayer();
  const [askPlayer, setAskPlayer] = useState(false);
  const [boardKey, setBoardKey] = useState(0);
  const [saved, setSaved] = useState<'idle' | 'saving' | 'ok' | 'error'>('idle');
  const playerRef = useRef(player);
  playerRef.current = player;
  const advanceTimer = useRef<ReturnType<typeof setTimeout>>();

  const card: HiddenQuestion = deck[qIndex % deck.length];
  const openSet = useMemo(() => new Set(order.slice(0, opened)), [order, opened]);
  const lastOpened = opened > 0 ? order[opened - 1] : -1;

  const start = () => {
    if (!playerRef.current) { setAskPlayer(true); return; }
    clearTimeout(advanceTimer.current);
    setSeed(Date.now());
    setQIndex(0);
    setChosen(null);
    setOpened(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setMistakes(0);
    setSaved('idle');
    setPhase('play');
    playSound('tap');
  };

  const finish = useCallback((finalScore: number, finalBestStreak: number) => {
    setPhase('end');
    playSound('win');
    if (finalScore > readBest()) {
      try { localStorage.setItem(BEST_KEY, String(finalScore)); } catch { /* navigation privée */ }
      setBest(finalScore);
    }
    const p = playerRef.current;
    if (p && finalScore > 0) {
      setSaved('saving');
      saveScore('photo-cachee', p, finalScore, 1, { hits: TILES, bestCombo: finalBestStreak })
        .then(() => setSaved('ok'))
        .catch(() => setSaved('error'))
        .finally(() => setBoardKey((k) => k + 1));
    }
  }, []);

  const next = useCallback(() => {
    clearTimeout(advanceTimer.current);
    if (opened >= TILES) { finish(score, bestStreak); return; }
    setChosen(null);
    setQIndex((i) => i + 1);
  }, [opened, score, bestStreak, finish]);

  const answer = (optionIndex: number) => {
    if (chosen !== null || phase !== 'play') return;
    setChosen(optionIndex);
    const right = optionIndex === 0;
    if (right) {
      const s = streak + 1;
      const pts = pointsFor(s);
      setStreak(s);
      setBestStreak((b) => Math.max(b, s));
      setLastPoints(pts);
      setScore((v) => applyAnswer(v, true, s));
      setOpened((o) => Math.min(TILES, o + 1));
      playSound('combo', Math.min(s - 1, 6));
      setTimeout(() => playSound('letter'), 260);
    } else {
      setStreak(0);
      setMistakes((m) => m + 1);
      setScore((v) => applyAnswer(v, false, 0));
      playSound('error');
      setShake(true);
      setTimeout(() => setShake(false), 340);
    }
  };

  // Après une bonne réponse, la question suivante arrive seule.
  useEffect(() => {
    if (chosen === 0 && phase === 'play') {
      advanceTimer.current = setTimeout(next, opened >= TILES ? 1400 : 2200);
      return () => clearTimeout(advanceTimer.current);
    }
  }, [chosen, phase, next, opened]);

  // Pas de défilement de la page derrière le jeu en plein écran.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void document.documentElement.requestFullscreen?.().catch(() => { /* iPhone : la page occupe déjà l’écran */ });
  };

  const title = tx('La photo cachée', 'The hidden photo', 'A fotografia escondida');
  const prophet = tx('le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac');
  const Prophet = prophet.charAt(0).toUpperCase() + prophet.slice(1);
  usePageMeta({
    title,
    description: tx(
      `La photo du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac est couverte de 20 cases dorées. Chaque bonne réponse sur sa vie et le KCCisme ouvre une case, jusqu’à la photo entière.`,
      `The photo of the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac is covered with 20 golden tiles. Each right answer about his life and KCCism opens a tile, until the whole photo appears.`,
      `A fotografia do Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac está coberta por 20 casas douradas. Cada resposta certa sobre a sua vida e o KCCismo abre uma casa, até à fotografia inteira.`,
    ),
    image: SHARE_IMAGE,
  });

  const themeLabel = (theme: string) => ({
    vie: tx('Sa vie', 'His life', 'A sua vida'),
    appel: tx('Mon Appel', 'Mon Appel (My Call)', 'Mon Appel (O Meu Chamado)'),
    kccisme: tx('Le KCCisme', 'KCCism', 'O KCCismo'),
  } as Record<string, string>)[theme] ?? '';

  const shareText = tx(
    `J’ai découvert toute la photo du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac au jeu « La photo cachée » : ${score} points, ${mistakes} erreur${mistakes > 1 ? 's' : ''}, meilleure série ×${bestStreak}. Et toi, connais-tu sa vie et le KCCisme ?`,
    `I uncovered the whole photo of the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac in the game “The hidden photo”: ${score} points, ${mistakes} mistake${mistakes === 1 ? '' : 's'}, best streak ×${bestStreak}. And you, do you know his life and KCCism?`,
    `Descobri toda a fotografia do Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac no jogo «A fotografia escondida»: ${score} pontos, ${mistakes} erro${mistakes === 1 ? '' : 's'}, melhor série ×${bestStreak}. E tu, conheces a sua vida e o KCCismo?`,
  );

  const q = card.question;
  const answered = chosen !== null;

  return (
    <div className={`fixed inset-0 z-[55] h-[100dvh] w-screen overflow-hidden bg-night-950 text-white ${shake ? 'kcc-shake' : ''}`}>
      {/* Fond : lueur dorée douce. */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(196,150,67,.28),transparent_60%),linear-gradient(180deg,#050a17,#0d1830_60%,#1b2d55)]" aria-hidden />

      {/* Barre du haut. */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-[max(0.6rem,env(safe-area-inset-top))] px-3">
        <Link to="/jeux" aria-label={tx('Quitter le jeu', 'Leave the game', 'Sair do jogo')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20">
          <X className="h-5 w-5" aria-hidden />
        </Link>
        <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5">
          <Hud label={tx('Cases', 'Tiles', 'Casas')} value={`${opened}/${TILES}`} />
          <Hud label={tx('Points', 'Points', 'Pontos')} value={score} />
          <Hud label={tx('Série', 'Streak', 'Série')} value={<span className="inline-flex items-center gap-0.5"><Zap className="h-3.5 w-3.5 text-gold-300" aria-hidden />{streak}</span>} />
          <Hud label={tx('Record', 'Best', 'Recorde')} value={best} />
        </div>
        <div className="flex shrink-0 flex-col gap-1.5">
          <button type="button" onClick={toggleSound} aria-label={muted ? tx('Remettre le son', 'Sound on', 'Ligar o som') : tx('Couper le son', 'Sound off', 'Desligar o som')} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20">
            {muted ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
          </button>
          <button type="button" onClick={toggleFullscreen} aria-label={tx('Plein écran', 'Full screen', 'Ecrã inteiro')} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20">
            <Maximize2 className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      {/* Photo et question : l’une au-dessus de l’autre sur téléphone, côte à côte sur grand écran. */}
      <div className="absolute inset-0 flex flex-col items-center gap-3 overflow-y-auto px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[calc(max(0.6rem,env(safe-area-inset-top))+3.6rem)] md:flex-row md:justify-center md:gap-8 md:px-8">
        <HiddenPhoto openSet={openSet} lastOpened={lastOpened} all={phase === 'end'} alt={Prophet} className="h-[min(42dvh,118vw)] shrink-0 md:h-[min(80dvh,62vw)]" />

        {phase === 'play' && (
          <div key={qIndex} className="w-full max-w-md animate-fade-up rounded-3xl bg-white/95 p-4 text-ink shadow-lift sm:p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">
              {themeLabel(q.theme)} · {tx(`Question ${qIndex + 1}`, `Question ${qIndex + 1}`, `Pergunta ${qIndex + 1}`)}
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold leading-snug text-night sm:text-xl">{pick(q.q)}</h2>
            <div className="mt-3 grid gap-2">
              {card.order.map((oi) => {
                const isRight = oi === 0;
                const state = !answered ? 'idle' : isRight ? 'right' : oi === chosen ? 'wrong' : 'dim';
                return (
                  <button
                    key={oi}
                    type="button"
                    disabled={answered}
                    onClick={() => answer(oi)}
                    className={`flex min-h-[3rem] items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                      state === 'idle' ? 'border-night/10 bg-white text-night hover:border-gold-400 hover:bg-gold-50 active:scale-[.99]'
                      : state === 'right' ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                      : state === 'wrong' ? 'border-rose-400 bg-rose-50 text-rose-900'
                      : 'border-night/5 bg-white/60 text-ink/45'}`}
                  >
                    <span className="flex-1">{pick(q.options[oi])}</span>
                    {state === 'right' && <Check className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />}
                    {state === 'wrong' && <X className="h-5 w-5 shrink-0 text-rose-500" aria-hidden />}
                  </button>
                );
              })}
            </div>
            {answered && (
              <div className="mt-3 animate-fade-up">
                <p className={`text-sm font-semibold ${chosen === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {chosen === 0
                    ? tx(`Bonne réponse ! +${lastPoints} · une case s’ouvre`, `Right! +${lastPoints} · a tile opens`, `Certo! +${lastPoints} · abre-se uma casa`)
                    : tx('Ce n’est pas cela : la case reste fermée.', 'Not quite: the tile stays closed.', 'Não é isso: a casa fica fechada.')}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink/75">{pick(q.explain)}</p>
                {q.ref && <p className="mt-1 text-[11px] text-ink/50">{tx('Source', 'Source', 'Fonte')} : {pick(q.ref)}</p>}
                <Button variant={chosen === 0 ? 'outline' : 'gold'} size="sm" className="mt-3 w-full" icon={<ArrowRight className="h-4 w-4" aria-hidden />} onClick={next}>
                  {opened >= TILES ? tx('Voir la photo entière', 'See the whole photo', 'Ver a fotografia inteira') : tx('Question suivante', 'Next question', 'Pergunta seguinte')}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {phase === 'intro' && (
        <Overlay>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('20 cases · sans compte', '20 tiles · no account', '20 casas · sem conta')}</p>
          <h1 className="mt-2 font-display text-2xl font-semibold leading-tight text-night">{title}</h1>
          <ViewCount path={PATH} record className="mt-1 justify-center" />
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            {tx(
              'La photo du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac est couverte de 20 cases dorées. Chaque bonne réponse sur sa vie, « Mon Appel » et le KCCisme ouvre une case, jusqu’à la photo entière.',
              'The photo of the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac is covered with 20 golden tiles. Each right answer about his life, “Mon Appel” and KCCism opens a tile, until the whole photo appears.',
              'A fotografia do Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac está coberta por 20 casas douradas. Cada resposta certa sobre a sua vida, «Mon Appel» e o KCCismo abre uma casa, até à fotografia inteira.',
            )}
          </p>
          <p className="mt-2 text-xs text-ink/55">{tx('Bonnes réponses d’affilée : jusqu’à 100 points. Une erreur retire 20 points et la case reste fermée.', 'Right answers in a row: up to 100 points. A mistake takes away 20 points and the tile stays closed.', 'Respostas certas seguidas: até 100 pontos. Um erro tira 20 pontos e a casa fica fechada.')}</p>
          <div className="mt-4">{player && <PlayerBadge player={player} onChange={() => setAskPlayer(true)} />}</div>
          <Button variant="gold" className="w-full" icon={<Sparkles className="h-4 w-4" aria-hidden />} onClick={start}>
            {tx('Découvrir la photo', 'Uncover the photo', 'Descobrir a fotografia')}
          </Button>
          <Leaderboard game="photo-cachee" refreshKey={boardKey} player={player} expandable className="mt-4 text-left !p-4" />
          <Link to="/jeux" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-night">
            {tx('Les autres jeux du site Je suis KCCiste', 'The other games of Je suis KCCiste', 'Os outros jogos do Je suis KCCiste')} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </Overlay>
      )}

      {phase === 'end' && (
        <Overlay below>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('Photo découverte !', 'Photo uncovered!', 'Fotografia descoberta!')}</p>
          <p className="mt-1 font-display text-lg font-semibold leading-snug text-night">{Prophet}</p>
          <p className="mt-2 font-display text-4xl font-semibold tabular-nums text-night">{score} <span className="text-lg text-ink/60">{tx('points', 'points', 'pontos')}</span></p>
          <p className="text-sm text-ink/70">
            {tx(`${mistakes} erreur${mistakes > 1 ? 's' : ''} · meilleure série ×${bestStreak}`, `${mistakes} mistake${mistakes === 1 ? '' : 's'} · best streak ×${bestStreak}`, `${mistakes} erro${mistakes === 1 ? '' : 's'} · melhor série ×${bestStreak}`)}
          </p>
          {score >= best && score > 0 && <p className="mt-1 text-sm font-semibold text-emerald-700">{tx('Nouveau record !', 'New record!', 'Novo recorde!')}</p>}
          {player && saved !== 'idle' && (
            <p className={`mt-1 text-xs ${saved === 'error' ? 'text-red-600' : 'text-ink/60'}`}>
              {saved === 'saving' && tx('Enregistrement du score…', 'Saving the score…', 'A guardar a pontuação…')}
              {saved === 'ok' && tx(`Score enregistré pour ${player.name} (${player.parish}).`, `Score saved for ${player.name} (${player.parish}).`, `Pontuação guardada para ${player.name} (${player.parish}).`)}
              {saved === 'error' && tx('Le score n’a pas pu être enregistré en ligne.', 'The score could not be saved online.', 'Não foi possível guardar a pontuação online.')}
            </p>
          )}
          <p className="mt-3 rounded-2xl bg-mist p-3 text-sm italic leading-relaxed text-ink/80">
            {tx('« Ainsi, l’Éternel Dieu me préserva du mal. Ses plans sont, certes, intangibles. »', '“Thus the Eternal God kept me from evil. His plans are indeed unchangeable.”', '«Assim, o Eterno Deus preservou-me do mal. Os seus planos são, sem dúvida, intangíveis.»')}
            <span className="mt-1 block text-xs not-italic text-ink/55">{tx(`${Prophet}, « Mon Appel »`, `${Prophet}, “Mon Appel”`, `${Prophet}, «Mon Appel»`)}</span>
          </p>
          <Leaderboard game="photo-cachee" refreshKey={boardKey} player={player} expandable className="mt-3 text-left !p-4" />
          <GroupScoreShare text={shareText} />
          <Button variant="outline" className="mt-2 w-full" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={start}>
            {tx('Rejouer', 'Play again', 'Jogar de novo')}
          </Button>
          <Link to="/jeux/duel-paroisses" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-night">
            {tx('Jouer aussi au duel des paroisses', 'Also play the parish duel', 'Jogue também o duelo das paróquias')} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </Overlay>
      )}

      {askPlayer && (
        <PlayerForm
          initial={player}
          onCancel={() => setAskPlayer(false)}
          onSave={(p) => { const first = !playerRef.current; setPlayer(p); playerRef.current = p; setAskPlayer(false); setBoardKey((k) => k + 1); if (first && phase !== 'play') start(); }}
        />
      )}
    </div>
  );
}

/** La photo, jamais déformée, sous une grille de cases dorées qui s’effacent une à une. */
function HiddenPhoto({ openSet, lastOpened, all, alt, className = '' }: { openSet: Set<number>; lastOpened: number; all: boolean; alt: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl shadow-[0_0_0_2px_rgba(229,198,128,.75),0_20px_60px_-10px_rgba(229,198,128,.45)] ${className}`} style={{ aspectRatio: PHOTO_RATIO }}>
      <img src={PHOTO} alt={alt} draggable={false} className="absolute inset-0 h-full w-full select-none object-cover" />
      <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }} aria-hidden>
        {Array.from({ length: TILES }, (_, i) => {
          const open = all || openSet.has(i);
          return (
            <div key={i} className="relative" style={{ perspective: '600px' }}>
              <div
                className="absolute inset-[1.5px] grid place-items-center rounded-[6px] border border-gold-200/70 bg-[linear-gradient(135deg,#F3E3BB_0%,#E5C680_35%,#C49643_70%,#9A7230_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,.6),inset_0_-2px_6px_rgba(120,80,20,.35)] transition-all duration-700 ease-out"
                style={{ opacity: open ? 0 : 1, transform: open ? 'rotateY(90deg) scale(.85)' : 'none', transitionDelay: all ? `${(i % COLS) * 60 + Math.floor(i / COLS) * 60}ms` : '0ms' }}
              >
                <span className="font-display text-[clamp(.7rem,2.4vh,1.25rem)] font-semibold tracking-wider text-night/45">KCC</span>
              </div>
              {i === lastOpened && !all && <span key={lastOpened} className="kcc-letter pointer-events-none absolute inset-0 rounded-[6px] ring-2 ring-gold-200/90" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Overlay({ children, below = false }: { children: ReactNode; below?: boolean }) {
  return (
    <div className={`absolute inset-0 z-20 flex overflow-y-auto p-4 ${below ? 'bg-night-950/40 pt-[45dvh] md:pt-4 md:pl-[45vw]' : 'bg-night-950/55 backdrop-blur-[2px]'}`}>
      <div className="m-auto w-full max-w-sm animate-fade-up rounded-3xl bg-white/95 p-5 text-center text-ink shadow-lift">{children}</div>
    </div>
  );
}

function Hud({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-[3.6rem] rounded-2xl bg-white/10 px-2 py-1 text-center backdrop-blur">
      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/60">{label}</p>
      <div className="flex min-h-[1.25rem] items-center justify-center font-display text-base font-semibold leading-tight tabular-nums">{value}</div>
    </div>
  );
}
