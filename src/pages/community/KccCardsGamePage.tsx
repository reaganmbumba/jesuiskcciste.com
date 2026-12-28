import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Crown, Flame, Footprints, HeartHandshake, Lightbulb, Megaphone, RotateCcw, Sparkles, Sprout, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound } from '@/features/games/sounds';
import { SoundToggle } from '@/features/games/GamePlayer';
import { GroupScoreShare } from '@/features/games/GroupScoreShare';
import {
  LIVES, SUIT_SYMBOL, chanceHigher, chanceLower, isRed, judge, pointsFor, shuffledDeck,
  type Guess, type Outcome, type PlayingCard,
} from '@/features/games/cartesKcc';
import { LEGEND, RANK_INFO, cardsTitle, type CardRank } from '@/content/jeu-cartes-kcc';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { ShareButtons } from '@/components/common/ShareButtons';
import { useI18n } from '@/i18n';

const PATH = '/jeux/cartes-kcc';
const BEST_KEY = 'kcc-cartes-record';
const SHARE_IMAGE = '/images/jeux/cartes-kcc-partage.jpg';
const PROPHET_PHOTO = '/images/archives/prophete-portrait-2005.jpg';
/** Temps de la carte qui se retourne avant de devenir la carte du dessus. */
const REVEAL_MS = 1100;

function readBest(): number {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}

const RANK_ICON: Partial<Record<CardRank, typeof Crown>> = {
  A: Crown, K: Users, Q: Megaphone, J: Footprints, '10': HeartHandshake, '9': Lightbulb, '2': Sprout,
};

/** « Les cartes KCC : devinez la suite » : plus haut ou plus bas, d'après la suite des rangs de l'Église. */
export default function KccCardsGamePage() {
  const { tx, pick } = useI18n();
  const [seed, setSeed] = useState(() => Date.now() % 1000000);
  const deck = useMemo(() => shuffledDeck(seed), [seed]);
  /** Position de la carte du dessus dans le paquet. */
  const [pos, setPos] = useState(0);
  const [started, setStarted] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [lives, setLives] = useState(LIVES);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [rightCount, setRightCount] = useState(0);
  const [last, setLast] = useState<{ outcome: Outcome; card: PlayingCard; pts: number } | null>(null);
  const [best, setBest] = useState(readBest);
  const [popup, setPopup] = useState<{ id: number; text: string } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();

  const current = deck[pos];
  const next = deck[pos + 1];
  const remaining = deck.slice(pos + 1);
  const finished = started && !revealing && (lives <= 0 || !next);
  const pHigh = Math.round(chanceHigher(current, remaining) * 100);
  const pLow = Math.round(chanceLower(current, remaining) * 100);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!finished) return;
    if (score > best) {
      setBest(score);
      try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* navigation privée */ }
    }
    setTimeout(() => playSound(rightCount >= 12 ? 'win' : 'lose'), 200);
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const newGame = () => {
    window.clearTimeout(timer.current);
    setSeed((s) => (s * 7919 + 17) % 1000003);
    setPos(0);
    setRevealing(false);
    setLives(LIVES);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setRightCount(0);
    setLast(null);
    setStarted(true);
    playSound('tap');
  };

  const guess = (g: Guess) => {
    if (!started || revealing || finished || !next) return;
    const outcome = judge(current, next, g);
    let pts = 0;
    if (outcome === 'right') {
      const s = streak + 1;
      pts = pointsFor(s);
      setStreak(s);
      setBestStreak((b) => Math.max(b, s));
      setScore((v) => v + pts);
      setRightCount((n) => n + 1);
      playSound(s >= 3 ? 'combo' : 'letter');
      setPopup({ id: Date.now(), text: s >= 2 ? `+${pts} · ${tx('série', 'streak', 'série')} ×${s}` : `+${pts}` });
    } else if (outcome === 'wrong') {
      setStreak(0);
      setLives((l) => l - 1);
      playSound('error');
    } else {
      playSound('tap');
      setPopup({ id: Date.now(), text: tx('Égalité !', 'Tie!', 'Empate!') });
    }
    setLast({ outcome, card: next, pts });
    setRevealing(true);
    timer.current = window.setTimeout(() => {
      setPos((p) => p + 1);
      setRevealing(false);
    }, REVEAL_MS);
  };

  const title = tx('Les cartes KCC : devinez la suite', 'KCC cards: guess what comes next', 'As cartas KCC: adivinhe a seguinte');
  usePageMeta({
    title,
    description: tx(
      'Un jeu de cartes où chaque valeur est un rang de l’Église : le Joker est le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac, le K les Apôtres, la Q les Prédicateurs… La carte suivante sera-t-elle plus haute ou plus basse ?',
      'A card game where each value is a rank of the Church: the Joker is the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac, the K the Apostles, the Q the Preachers… Will the next card be higher or lower?',
      'Um jogo de cartas em que cada valor é um grau da Igreja: o Joker é o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac, o K os Apóstolos, a Q os Pregadores… A carta seguinte será mais alta ou mais baixa?',
    ),
    image: SHARE_IMAGE,
  });

  const scoreText = tx(
    `J’ai obtenu ${score} points (${rightCount} bonnes suites) au jeu « Les cartes KCC : devinez la suite » !`,
    `I scored ${score} points (${rightCount} right guesses) in the game “KCC cards: guess what comes next”!`,
    `Fiz ${score} pontos (${rightCount} palpites certos) no jogo «As cartas KCC: adivinhe a seguinte»!`,
  );
  const shareText = finished
    ? `${scoreText} ${tx('Et toi, connais-tu la suite des cartes ?', 'And you, do you know what comes next?', 'E tu, sabes qual é a seguinte?')}`
    : tx(
      'Joker = le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac, K = les Apôtres, Q = les Prédicateurs… Devinez si la carte suivante est plus haute ou plus basse :',
      'Joker = the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac, K = the Apostles, Q = the Preachers… Guess whether the next card is higher or lower:',
      'Joker = o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac, K = os Apóstolos, Q = os Pregadores… Adivinhe se a carta seguinte é mais alta ou mais baixa:',
    );

  const shown = revealing && last ? last.card : current;

  return (
    <>
      <header className="relative isolate overflow-hidden bg-night-900 py-5 text-white sm:py-8">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-grid mask-radial opacity-60" aria-hidden />
        <div className="container-page flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-gold-300"><Link to="/jeux" className="hover:text-gold-200">{tx('Jeux pour apprendre', 'Games to learn', 'Jogos para aprender')}</Link></p>
            <h1 className="mt-1 font-display text-[1.7rem] font-medium leading-tight sm:text-4xl">{title}</h1>
            <ViewCount path={PATH} record tone="dark" className="mt-1" />
          </div>
          <ShareButtons url={PATH} title={title} text={shareText} image={SHARE_IMAGE} tone="dark" size="sm" showLabel={false} />
        </div>
      </header>

      <section className="container-page py-4 sm:py-10">
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,520px)_1fr] lg:items-start">
          <div className="mx-auto w-full max-w-[520px]">
            <div className="mb-3 grid grid-cols-4 gap-2 text-center">
              <Stat label={tx('Paquet', 'Deck', 'Baralho')} value={remaining.length} />
              <Stat label={tx('Points', 'Points', 'Pontos')} value={score} />
              <Stat label={tx('Série', 'Streak', 'Série')} value={streak} icon={streak >= 2 ? <Flame className="h-4 w-4 text-ember" aria-hidden /> : undefined} />
              <Stat label={tx('Vies', 'Lives', 'Vidas')} value={<span className="tracking-tight text-rose-600">{'♥'.repeat(Math.max(0, lives))}<span className="text-night/15">{'♥'.repeat(LIVES - Math.max(0, lives))}</span></span>} />
            </div>

            <div className="relative overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-emerald-800 via-emerald-900 to-night-950 p-4 shadow-lift sm:p-6">
              <div className="pointer-events-none absolute inset-0 bg-grid opacity-20 mask-radial" aria-hidden />
              <div className="relative grid grid-cols-2 items-center gap-3 sm:gap-5">
                <div>
                  <p className="mb-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">{tx('Carte du dessus', 'Top card', 'Carta de cima')}</p>
                  <div className="mx-auto w-full max-w-[min(150px,36vw)] sm:max-w-[200px]"><CardFace card={current} /></div>
                </div>
                <div>
                  <p className="mb-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">{tx('La suite ?', 'What’s next?', 'A seguinte?')}</p>
                  <div className="kcc-card3d mx-auto aspect-[5/7] w-full max-w-[min(150px,36vw)] sm:max-w-[200px]">
                    <div key={pos} className={`kcc-card-inner relative h-full w-full ${revealing ? 'is-flipped' : ''}`}>
                      <span className="kcc-card-face absolute inset-0"><CardBack /></span>
                      <span className="kcc-card-face kcc-card-back absolute inset-0">{next ? <CardFace card={next} /> : <CardBack />}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => guess('higher')}
                  disabled={!started || revealing || finished}
                  className="flex flex-col items-center rounded-2xl bg-gold-400 px-3 py-3 font-semibold text-night shadow-lift transition hover:bg-gold-300 active:scale-[.98] disabled:opacity-50"
                >
                  <span className="flex items-center gap-1.5 text-base"><ArrowUp className="h-5 w-5" aria-hidden />{tx('Plus haut', 'Higher', 'Mais alta')}</span>
                  {started && !finished && <span className="text-[11px] font-medium text-night/70">{tx(`${pHigh} % de chances`, `${pHigh}% chance`, `${pHigh}% de hipóteses`)}</span>}
                </button>
                <button
                  type="button"
                  onClick={() => guess('lower')}
                  disabled={!started || revealing || finished}
                  className="flex flex-col items-center rounded-2xl bg-white px-3 py-3 font-semibold text-night shadow-lift transition hover:bg-mist active:scale-[.98] disabled:opacity-50"
                >
                  <span className="flex items-center gap-1.5 text-base"><ArrowDown className="h-5 w-5" aria-hidden />{tx('Plus bas', 'Lower', 'Mais baixa')}</span>
                  {started && !finished && <span className="text-[11px] font-medium text-night/70">{tx(`${pLow} % de chances`, `${pLow}% chance`, `${pLow}% de hipóteses`)}</span>}
                </button>
              </div>

              <div className="relative mt-3 min-h-[76px] rounded-2xl bg-white/10 p-3 text-white backdrop-blur-sm" aria-live="polite">
                {last && (
                  <p className={`text-sm font-semibold ${last.outcome === 'right' ? 'text-emerald-300' : last.outcome === 'wrong' ? 'text-rose-300' : 'text-gold-200'}`}>
                    {last.outcome === 'right'
                      ? tx(`Bien deviné ! +${last.pts} points`, `Well guessed! +${last.pts} points`, `Bem adivinhado! +${last.pts} pontos`)
                      : last.outcome === 'wrong'
                        ? tx('Raté : une vie en moins.', 'Missed: one life lost.', 'Falhou: menos uma vida.')
                        : tx('Même rang : carte offerte.', 'Same rank: free card.', 'Mesmo grau: carta oferecida.')}
                  </p>
                )}
                <p className="mt-0.5 text-sm leading-snug text-white/85">
                  <span className="font-semibold text-gold-200">{rankLabel(shown.rank, tx)} = {pick(RANK_INFO[shown.rank].who)}.</span>{' '}
                  {pick(RANK_INFO[shown.rank].role)}
                </p>
              </div>

              {!started && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-night-950/80 p-4 backdrop-blur-[2px]">
                  <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center shadow-lift animate-fade-up">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('54 cartes · 3 vies', '54 cards · 3 lives', '54 cartas · 3 vidas')}</p>
                    <p className="mt-2 font-display text-2xl font-semibold leading-tight text-night">{tx('Devinez la suite !', 'Guess what comes next!', 'Adivinhe a seguinte!')}</p>
                    <p className="mt-2 text-sm leading-relaxed text-ink/70">
                      {tx(
                        'Chaque carte est un rang de l’Église. La carte suivante sera-t-elle plus haute ou plus basse ? Le Joker, le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac, est la plus forte ; le 2, les Néophytes, la plus petite.',
                        'Each card is a rank of the Church. Will the next card be higher or lower? The Joker, the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac, is the strongest; the 2, the Neophytes, the smallest.',
                        'Cada carta é um grau da Igreja. A carta seguinte será mais alta ou mais baixa? O Joker, o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac, é a mais forte; o 2, os Neófitos, a mais pequena.',
                      )}
                    </p>
                    <Button variant="gold" className="mt-4 w-full" icon={<Sparkles className="h-4 w-4" aria-hidden />} onClick={() => { setStarted(true); playSound('tap'); }}>
                      {tx('Commencer', 'Start', 'Começar')}
                    </Button>
                  </div>
                </div>
              )}

              {popup && (
                <span key={popup.id} className="kcc-popup pointer-events-none absolute left-1/2 top-1/3 z-40 -translate-x-1/2 whitespace-nowrap font-display text-3xl font-semibold text-gold-300 drop-shadow-[0_2px_8px_rgba(0,0,0,.6)] sm:text-4xl" onAnimationEnd={() => setPopup(null)}>
                  {popup.text}
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <Button variant="outline" size="sm" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={newGame}>
                {tx('Battre les cartes', 'Shuffle the cards', 'Baralhar as cartas')}
              </Button>
              <SoundToggle />
            </div>

            {finished && (
              <div ref={resultRef} className="relative mt-5 overflow-hidden rounded-3xl bg-white p-5 text-center shadow-lift animate-fade-up">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{pick(cardsTitle(rightCount))}</p>
                <p className="mt-1 font-display text-4xl font-semibold text-night tabular-nums">{score} <span className="text-lg text-ink/60">{tx('points', 'points', 'pontos')}</span></p>
                <p className="text-sm text-ink/70">
                  {tx(`${rightCount} bonnes suites · meilleure série : ${bestStreak} · record : ${Math.max(best, score)}`, `${rightCount} right guesses · best streak: ${bestStreak} · record: ${Math.max(best, score)}`, `${rightCount} palpites certos · melhor série: ${bestStreak} · recorde: ${Math.max(best, score)}`)}
                </p>
                {!next && lives > 0 && <p className="mt-1 text-sm font-semibold text-emerald-700">{tx('Bravo, vous avez joué tout le paquet !', 'Well done, you played the whole deck!', 'Parabéns, jogou o baralho inteiro!')}</p>}
                {score >= best && score > 0 && <p className="mt-1 text-sm font-semibold text-emerald-700">{tx('Nouveau record !', 'New record!', 'Novo recorde!')}</p>}
                <GroupScoreShare text={scoreText} />
                <Button variant="outline" className="mt-2 w-full" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={newGame}>
                  {tx('Rejouer', 'Play again', 'Jogar de novo')}
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="rounded-3xl border border-night/[0.06] bg-white p-5 shadow-soft">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('La suite des cartes', 'The order of the cards', 'A ordem das cartas')}</p>
              <p className="mt-1 text-sm text-ink/65">{tx('De la plus forte à la plus petite :', 'From the strongest to the smallest:', 'Da mais forte à mais pequena:')}</p>
              <ol className="mt-3 divide-y divide-night/[0.06]">
                {LEGEND.map(({ label, info }) => (
                  <li key={label} className="flex items-start gap-3 py-2">
                    <span className="grid h-9 w-11 shrink-0 place-items-center rounded-lg border border-night/10 bg-mist font-display text-sm font-semibold text-night">{label === 'Joker' ? '★' : label}</span>
                    <span className="text-sm leading-snug">
                      <span className="font-semibold text-night">{label === 'Joker' ? 'Joker : ' : ''}{pick(info.who)}</span>
                      <span className="block text-ink/65">{pick(info.role)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-3xl bg-night-900 p-5 text-white shadow-soft">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-300"><Sparkles className="h-4 w-4" aria-hidden />{tx('Comment jouer', 'How to play', 'Como jogar')}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-white/75">
                <li>{tx('• Regardez la carte du dessus, puis touchez « Plus haut » ou « Plus bas ».', '• Look at the top card, then tap “Higher” or “Lower”.', '• Olhe para a carta de cima e toque em «Mais alta» ou «Mais baixa».')}</li>
                <li>{tx('• Bien deviné : +10 points, et +5 de plus à chaque bonne suite d’affilée (jusqu’à +20).', '• Right guess: +10 points, and +5 more for each right guess in a row (up to +20).', '• Palpite certo: +10 pontos, e +5 a mais por cada palpite certo seguido (até +20).')}</li>
                <li>{tx('• Raté : une vie en moins. Même rang : la carte est offerte.', '• Missed: one life lost. Same rank: the card is free.', '• Falhou: menos uma vida. Mesmo grau: a carta é oferecida.')}</li>
                <li>{tx('• Les chances sont calculées sur les cartes qui restent dans le paquet.', '• The chances are worked out from the cards left in the deck.', '• As hipóteses são calculadas com as cartas que restam no baralho.')}</li>
              </ul>
            </div>

            <div className="rounded-3xl border border-night/[0.06] bg-white p-5 shadow-soft">
              <p className="mb-3 text-sm font-semibold text-night">{tx('Invitez vos amis à jouer', 'Invite your friends to play', 'Convide os seus amigos a jogar')}</p>
              <ShareButtons url={PATH} title={title} text={shareText} image={SHARE_IMAGE} showLabel={false} />
              <Link to="/apotres" className="mt-4 flex items-center gap-2 text-sm font-semibold text-night hover:text-gold-700">
                <Users className="h-4 w-4" aria-hidden /> {tx('Voir les Révérends Apôtres', 'See the Reverend Apostles', 'Ver os Reverendos Apóstolos')}
              </Link>
              <Link to="/jeux" className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-night hover:text-gold-700">
                {tx('Les autres jeux', 'The other games', 'Os outros jogos')} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

type Tx = (fr: string, en: string, pt: string) => string;
function rankLabel(rank: CardRank, tx: Tx): string {
  return rank === 'JOKER' ? 'Joker' : rank === 'A' ? tx('As', 'Ace', 'Ás') : rank;
}

function CardBack() {
  return (
    <span className="flex h-full w-full flex-col items-center justify-center rounded-2xl border-[3px] border-white bg-gradient-to-br from-night-600 via-night-800 to-night-950 p-2 shadow-[0_10px_24px_-10px_rgba(0,0,0,.8)]">
      <span className="flex h-full w-full items-center justify-center rounded-xl border-2 border-gold-400/60 bg-[repeating-linear-gradient(45deg,rgba(229,198,128,.10)_0_6px,transparent_6px_12px)]">
        <span className="grid aspect-square w-[52%] place-items-center rounded-full border-2 border-gold-400 bg-night-900/80 font-display text-[clamp(1rem,5vw,1.6rem)] font-semibold tracking-tight text-gold-300 shadow-[0_0_18px_-4px_rgba(229,198,128,.7)]">KCC</span>
      </span>
    </span>
  );
}

/** Face d'une carte : coins (valeur + couleur), centre (photo du Prophète, icône du rang ou points). */
function CardFace({ card }: { card: PlayingCard }) {
  const { pick, tx } = useI18n();
  const info = RANK_INFO[card.rank];
  const red = card.suit ? isRed(card.suit) : false;
  const color = card.rank === 'JOKER' ? 'text-gold-700' : red ? 'text-rose-600' : 'text-night';
  const sym = card.suit ? SUIT_SYMBOL[card.suit] : 'JOKER';
  const corner = card.rank === 'JOKER' ? '★' : card.rank;
  const Icon = RANK_ICON[card.rank];
  const pips = Number(card.rank) >= 3 && Number(card.rank) <= 8 ? Number(card.rank) : 0;

  return (
    <span className={`relative flex aspect-[5/7] w-full flex-col overflow-hidden rounded-2xl border border-night/10 bg-white p-1.5 shadow-[0_10px_24px_-10px_rgba(0,0,0,.8)] sm:p-2 ${color}`}>
      <span className="absolute left-1.5 top-1 flex flex-col items-center leading-none sm:left-2 sm:top-1.5">
        <span className="font-display text-[clamp(.9rem,4.2vw,1.35rem)] font-bold">{corner}</span>
        <span className={card.suit ? 'text-[clamp(.75rem,3.4vw,1.05rem)]' : 'text-[clamp(.4rem,1.8vw,.55rem)] font-bold'}>{sym}</span>
      </span>
      <span className="absolute bottom-1 right-1.5 flex rotate-180 flex-col items-center leading-none sm:bottom-1.5 sm:right-2">
        <span className="font-display text-[clamp(.9rem,4.2vw,1.35rem)] font-bold">{corner}</span>
        <span className={card.suit ? 'text-[clamp(.75rem,3.4vw,1.05rem)]' : 'text-[clamp(.4rem,1.8vw,.55rem)] font-bold'}>{sym}</span>
      </span>

      <span className="mx-auto flex h-full w-[78%] flex-col items-center justify-center gap-1 text-center">
        {card.rank === 'JOKER' ? (
          <>
            <span className="relative w-[82%] overflow-hidden rounded-[50%] border-[3px] border-gold-400 shadow-[0_0_16px_-2px_rgba(196,150,67,.8)]" style={{ aspectRatio: '4/5' }}>
              <img src={PROPHET_PHOTO} alt={pick(info.who)} className="h-full w-full object-cover object-top" loading="lazy" />
            </span>
            <span className="font-display text-[clamp(.7rem,3.2vw,.95rem)] font-semibold leading-tight text-night">{pick(info.short)}</span>
            <span className="text-[clamp(.45rem,2vw,.62rem)] font-semibold uppercase leading-tight tracking-wide text-gold-700">DIZOLELE-MPUNGU WAFIDUSWA Isaac</span>
          </>
        ) : Icon ? (
          <>
            <span className={`grid aspect-square w-[58%] place-items-center rounded-full border-2 ${red ? 'border-rose-200 bg-rose-50' : 'border-night/10 bg-mist'}`}>
              <Icon className="h-[55%] w-[55%]" aria-hidden />
            </span>
            <span className="font-display text-[clamp(.68rem,3.1vw,.95rem)] font-semibold leading-tight">{pick(info.short)}</span>
            <span className="text-[clamp(1rem,4.6vw,1.4rem)] leading-none">{sym}</span>
          </>
        ) : (
          <>
            <span className="grid w-full grid-cols-2 place-items-center gap-y-0.5 text-[clamp(.9rem,4.4vw,1.4rem)] leading-none">
              {Array.from({ length: pips }, (_, i) => (
                <span key={i} className={pips % 2 === 1 && i === pips - 1 ? 'col-span-2' : ''}>{sym}</span>
              ))}
            </span>
            <span className="mt-1 text-[clamp(.55rem,2.5vw,.75rem)] font-semibold uppercase tracking-wide">{pick(info.short)}</span>
          </>
        )}
      </span>
      <span className="sr-only">{tx('Carte', 'Card', 'Carta')} {card.rank}: {pick(info.who)}</span>
    </span>
  );
}

function Stat({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white px-1 py-2 shadow-soft">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">{label}</p>
      <p className="flex items-center justify-center gap-1 font-display text-xl font-semibold leading-tight text-night tabular-nums sm:text-2xl">{icon}{value}</p>
    </div>
  );
}
