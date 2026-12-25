import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, BookOpen, Check, Flame, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound } from '@/features/games/sounds';
import { SoundToggle } from '@/features/games/GamePlayer';
import { dealCards, pointsFor, starsFor, type UniciteCard } from '@/features/games/unicite';
import { CARDS_PER_GAME, UNICITE_THEMES, uniciteRank } from '@/content/jeu-unicite-dieu';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { ShareButtons, absoluteShareUrl, shareSignature } from '@/components/common/ShareButtons';
import { useI18n } from '@/i18n';

const PATH = '/jeux/un-seul-dieu';
const BEST_KEY = 'kcc-un-seul-dieu-record';
const SHARE_IMAGE = '/images/jeux/un-seul-dieu-partage.jpg';

function readBest(): number {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}

/** Du 20 décembre au 6 janvier, la page rappelle pourquoi le KCCiste ne fête pas Noël. */
function isChristmasSeason(d = new Date()): boolean {
  const m = d.getMonth();
  const day = d.getDate();
  return (m === 11 && day >= 20) || (m === 0 && day <= 6);
}

/** Réponse donnée à une carte : index dans question.options (0 = la bonne). */
type Answers = (number | null)[];

/** « Un seul Dieu : l’Éternel » : 12 cartes à retourner, une question sur l’unicité de Dieu derrière chacune. */
export default function UniciteGamePage() {
  const { tx, pick, locale } = useI18n();
  const [seed, setSeed] = useState(() => Date.now() % 1000000);
  const cards = useMemo(() => dealCards(seed), [seed]);
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Answers>(() => Array(CARDS_PER_GAME).fill(null));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lastPoints, setLastPoints] = useState(0);
  const [best, setBest] = useState(readBest);
  const [popup, setPopup] = useState<{ id: number; text: string } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const answered = answers.filter((a) => a !== null).length;
  const correct = answers.filter((a) => a === 0).length;
  const finished = started && answered === CARDS_PER_GAME && open === null;
  const stars = starsFor(correct, CARDS_PER_GAME);

  useEffect(() => {
    if (!finished) return;
    if (score > best) {
      setBest(score);
      try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* navigation privée */ }
    }
    setTimeout(() => playSound(stars >= 2 ? 'win' : 'lose'), 200);
    // Sur téléphone, le résultat est sous les cartes : on le fait venir à l’écran.
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const newGame = () => {
    setSeed((s) => (s * 7919 + 17) % 1000003);
    setAnswers(Array(CARDS_PER_GAME).fill(null));
    setFlipped([]);
    setOpen(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setStarted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const flip = (i: number) => {
    if (!started || open !== null || flipped.includes(i)) return;
    playSound('tap');
    setFlipped((f) => [...f, i]);
    // On laisse la carte se retourner avant d’ouvrir la question.
    setTimeout(() => setOpen(i), 520);
  };

  const answer = (choice: number) => {
    if (open === null || answers[open] !== null) return;
    const ok = choice === 0;
    const nextStreak = ok ? streak + 1 : 0;
    const pts = pointsFor(ok, nextStreak);
    setAnswers((a) => a.map((v, j) => (j === open ? choice : v)));
    setStreak(nextStreak);
    setBestStreak((b) => Math.max(b, nextStreak));
    setScore((s) => s + pts);
    setLastPoints(pts);
    if (ok) {
      playSound(nextStreak >= 3 ? 'combo' : 'letter');
      setPopup({ id: Date.now(), text: nextStreak >= 2 ? `+${pts} · ${tx('série', 'streak', 'série')} ×${nextStreak}` : `+${pts}` });
    } else {
      playSound('error');
    }
  };

  const title = tx('Un seul Dieu : l’Éternel', 'One God: the Eternal', 'Um só Deus: o Eterno');
  usePageMeta({
    title,
    description: tx(
      'Retournez les cartes et répondez aux questions sur l’unicité de Dieu : l’Éternel est Un, un homme ne peut être Dieu. Score, séries et partage WhatsApp.',
      'Flip the cards and answer questions on the oneness of God: the Eternal is One, a man cannot be God. Score, streaks and WhatsApp sharing.',
      'Vire as cartas e responda às perguntas sobre a unicidade de Deus: o Eterno é Um, um homem não pode ser Deus. Pontuação, séries e partilha no WhatsApp.',
    ),
    image: SHARE_IMAGE,
  });

  const shareText = finished
    ? tx(
      `J’ai obtenu ${score} points (${correct}/${CARDS_PER_GAME} bonnes réponses) au jeu « Un seul Dieu : l’Éternel » ! L’Éternel est Un : un homme ne peut être Dieu. Et toi, connais-tu l’unique vrai Dieu ? Retourne les cartes :`,
      `I scored ${score} points (${correct}/${CARDS_PER_GAME} right answers) in the game “One God: the Eternal”! The Eternal is One: a man cannot be God. And you, do you know the only true God? Flip the cards:`,
      `Fiz ${score} pontos (${correct}/${CARDS_PER_GAME} respostas certas) no jogo «Um só Deus: o Eterno»! O Eterno é Um: um homem não pode ser Deus. E tu, conheces o único Deus verdadeiro? Vira as cartas:`,
    )
    : tx(
      'L’Éternel est Un : un homme ne peut être Dieu. Connais-tu l’unique vrai Dieu ? Retourne les 12 cartes du jeu « Un seul Dieu : l’Éternel » :',
      'The Eternal is One: a man cannot be God. Do you know the only true God? Flip the 12 cards of the game “One God: the Eternal”:',
      'O Eterno é Um: um homem não pode ser Deus. Conheces o único Deus verdadeiro? Vira as 12 cartas do jogo «Um só Deus: o Eterno»:',
    );
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent([shareText, absoluteShareUrl(PATH), '', shareSignature(locale)].join('\n'))}`;

  const current: UniciteCard | null = open !== null ? cards[open] : null;
  const currentAnswer = open !== null ? answers[open] : null;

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
              <Stat label={tx('Cartes', 'Cards', 'Cartas')} value={`${answered}/${CARDS_PER_GAME}`} />
              <Stat label={tx('Points', 'Points', 'Pontos')} value={score} />
              <Stat label={tx('Série', 'Streak', 'Série')} value={streak} icon={streak >= 2 ? <Flame className="h-4 w-4 text-ember" aria-hidden /> : undefined} />
              <Stat label={tx('Record', 'Best', 'Recorde')} value={best} />
            </div>

            <div className="relative overflow-hidden rounded-[1.6rem] bg-night-900 p-3 shadow-lift sm:p-5">
              <div className="pointer-events-none absolute inset-0 bg-grid opacity-30 mask-radial" aria-hidden />
              <ul className="relative grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3">
                {cards.map((c, i) => {
                  const isFlipped = flipped.includes(i);
                  const a = answers[i];
                  const face = a === null ? 'bg-gradient-to-br from-gold-100 to-gold-300 text-night' : a === 0 ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-white' : 'bg-gradient-to-br from-rose-400 to-rose-600 text-white';
                  return (
                    <li key={`${seed}-${i}`} className="kcc-card3d kcc-deal aspect-[3/4]" style={{ animationDelay: `${i * 45}ms` }}>
                      <button
                        type="button"
                        onClick={() => flip(i)}
                        disabled={!started || isFlipped}
                        aria-label={isFlipped ? pick(c.question.q) : `${tx('Carte', 'Card', 'Carta')} ${i + 1}`}
                        className={`kcc-card-inner relative h-full w-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 ${isFlipped ? 'is-flipped' : ''} ${started && !isFlipped ? 'cursor-pointer hover:-translate-y-0.5' : ''}`}
                      >
                        {/* Dos de la carte : le numéro et l’emblème KCC. */}
                        <span className="kcc-card-face absolute inset-0 flex flex-col items-center justify-between rounded-2xl border-2 border-gold-400/70 bg-gradient-to-br from-night-600 via-night-800 to-night-950 p-2 shadow-[0_8px_20px_-10px_rgba(0,0,0,.8)]">
                          <span className="self-start font-display text-sm font-semibold text-gold-300/80">{i + 1}</span>
                          <span className="grid aspect-square w-[58%] place-items-center rounded-full border-2 border-gold-400 bg-night-900/70 font-display text-[clamp(.95rem,4.6vw,1.4rem)] font-semibold tracking-tight text-gold-300 shadow-[0_0_18px_-4px_rgba(229,198,128,.7)]">KCC</span>
                          <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-gold-200/70 sm:text-[10px]">{tx('Touchez', 'Tap', 'Toque')}</span>
                        </span>
                        {/* Face : le thème, puis le résultat de la réponse. */}
                        <span className={`kcc-card-face kcc-card-back absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-center shadow-[0_8px_20px_-10px_rgba(0,0,0,.8)] ${face}`}>
                          {a === null ? (
                            <span className="font-display text-4xl font-semibold">?</span>
                          ) : a === 0 ? (
                            <Check className="h-9 w-9" aria-hidden />
                          ) : (
                            <X className="h-9 w-9" aria-hidden />
                          )}
                          <span className="text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] sm:text-[11px]">{pick(UNICITE_THEMES[c.question.theme])}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {!started && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-night-950/75 p-4 backdrop-blur-[2px]">
                  <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center shadow-lift animate-fade-up">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('12 cartes · 5 thèmes', '12 cards · 5 themes', '12 cartas · 5 temas')}</p>
                    <p className="mt-2 font-display text-2xl font-semibold leading-tight text-night">{tx('L’Éternel est Un !', 'The Eternal is One!', 'O Eterno é Um!')}</p>
                    <p className="mt-2 text-sm leading-relaxed text-ink/70">
                      {tx(
                        'Retournez chaque carte et répondez à la question cachée derrière. Bonne réponse : +10 points, et un bonus à chaque bonne réponse d’affilée.',
                        'Flip each card and answer the question hidden behind it. Right answer: +10 points, plus a bonus for each right answer in a row.',
                        'Vire cada carta e responda à pergunta escondida atrás. Resposta certa: +10 pontos, e um bónus por cada resposta certa seguida.',
                      )}
                    </p>
                    <Button variant="gold" className="mt-4 w-full" icon={<Sparkles className="h-4 w-4" aria-hidden />} onClick={() => { setStarted(true); playSound('tap'); }}>
                      {tx('Commencer', 'Start', 'Começar')}
                    </Button>
                  </div>
                </div>
              )}

              {popup && (
                <span key={popup.id} className="kcc-popup pointer-events-none absolute left-1/2 top-1/2 z-40 -translate-x-1/2 whitespace-nowrap font-display text-3xl font-semibold text-gold-300 drop-shadow-[0_2px_8px_rgba(0,0,0,.6)] sm:text-4xl" onAnimationEnd={() => setPopup(null)}>
                  {popup.text}
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <Button variant="outline" size="sm" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={newGame}>
                {tx('Nouvelles cartes', 'New cards', 'Novas cartas')}
              </Button>
              <SoundToggle />
            </div>

            {finished && (
              <div ref={resultRef} className="relative mt-5 overflow-hidden rounded-3xl bg-white p-5 text-center shadow-lift animate-fade-up">
                <Confetti />
                <div className="relative flex justify-center gap-1" aria-label={`${stars}/3`}>
                  {[1, 2, 3].map((n) => <Star key={n} className={`h-9 w-9 ${n <= stars ? 'kcc-letter fill-gold-400 text-gold-500' : 'text-night/20'}`} style={{ animationDelay: `${n * 120}ms` }} aria-hidden />)}
                </div>
                <p className="relative mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{pick(uniciteRank(correct, CARDS_PER_GAME))}</p>
                <p className="relative mt-1 font-display text-4xl font-semibold text-night tabular-nums">{score} <span className="text-lg text-ink/60">{tx('points', 'points', 'pontos')}</span></p>
                <p className="relative text-sm text-ink/70">
                  {tx(`${correct} bonnes réponses sur ${CARDS_PER_GAME} · meilleure série : ${bestStreak}`, `${correct} right answers out of ${CARDS_PER_GAME} · best streak: ${bestStreak}`, `${correct} respostas certas em ${CARDS_PER_GAME} · melhor série: ${bestStreak}`)}
                </p>
                {score >= best && score > 0 && <p className="relative mt-1 text-sm font-semibold text-emerald-700">{tx('Nouveau record !', 'New record!', 'Novo recorde!')}</p>}
                <blockquote className="relative mt-4 rounded-2xl bg-mist p-3 text-sm italic leading-relaxed text-ink/80">
                  {tx('« Écoute, Israël : l’Éternel est notre Dieu, l’Éternel est un ! »', '“Hear, O Israel: the Eternal is our God, the Eternal is one!”', '«Ouve, Israel: o Eterno é o nosso Deus, o Eterno é um!»')}
                  <span className="mt-1 block text-xs not-italic text-ink/55">{tx('Deutéronome 6 : 4', 'Deuteronomy 6:4', 'Deuteronómio 6:4')}</span>
                </blockquote>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,211,102,.9)] transition hover:-translate-y-0.5 hover:bg-[#1EBE5A]"
                >
                  <WhatsAppGlyph className="h-5 w-5" />
                  {tx('Partager mon score sur WhatsApp', 'Share my score on WhatsApp', 'Partilhar a minha pontuação no WhatsApp')}
                </a>
                <Button variant="outline" className="relative mt-2 w-full" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={newGame}>
                  {tx('Rejouer avec d’autres cartes', 'Play again with other cards', 'Jogar de novo com outras cartas')}
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-5">
            {isChristmasSeason() && (
              <div className="rounded-3xl border border-gold-200 bg-gold-50 p-5 shadow-soft">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('Le 25 décembre du KCCiste', 'The KCCist’s 25 December', 'O 25 de dezembro do KCCista')}</p>
                <p className="mt-2 text-sm leading-relaxed text-ink/80">
                  {tx(
                    'En ce temps de Noël, beaucoup fêtent la naissance d’un homme présenté comme Dieu fait homme. Le KCCiste, lui, ne fête pas Noël : il adore l’Éternel, Yawe, l’unique vrai Dieu, qui ne naît pas, ne meurt pas et ne prend pas la forme d’une créature. Il le fait avec respect pour ceux qui ne partagent pas sa foi.',
                    'At Christmas time, many celebrate the birth of a man presented as God made man. The KCCist does not celebrate Christmas: he worships the Eternal, Yahweh, the only true God, who is not born, does not die and does not take the form of a creature. He does so with respect for those who do not share his faith.',
                    'No tempo do Natal, muitos festejam o nascimento de um homem apresentado como Deus feito homem. O KCCista não celebra o Natal: adora o Eterno, Yahweh, o único Deus verdadeiro, que não nasce, não morre e não toma a forma de uma criatura. Fá-lo com respeito por quem não partilha a sua fé.',
                  )}
                </p>
                <p className="mt-3 font-display text-lg italic text-night">{tx('« Quels que soient les miracles qu’il opère, un homme ne peut être Dieu. »', '“Whatever miracles he performs, a man cannot be God.”', '«Sejam quais forem os milagres que realize, um homem não pode ser Deus.»')}</p>
                <p className="text-xs text-ink/60">{tx('Oracle du 15 avril 2003, donné au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'Oracle of 15 April 2003, given to the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'Oráculo de 15 de abril de 2003, dado ao Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac')}</p>
              </div>
            )}

            <div className="rounded-3xl bg-night-900 p-5 text-white shadow-soft">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-300"><Sparkles className="h-4 w-4" aria-hidden />{tx('Comment jouer', 'How to play', 'Como jogar')}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-white/75">
                <li>{tx('• Touchez une carte : elle se retourne et montre une question.', '• Tap a card: it flips over and shows a question.', '• Toque numa carta: ela vira e mostra uma pergunta.')}</li>
                <li>{tx('• Choisissez la bonne réponse parmi trois. La carte devient verte si c’est juste, rouge sinon.', '• Pick the right answer out of three. The card turns green if right, red if not.', '• Escolha a resposta certa entre três. A carta fica verde se acertar, vermelha se não.')}</li>
                <li>{tx('• +10 points par bonne réponse, et +5 de plus à chaque bonne réponse d’affilée (jusqu’à +20).', '• +10 points per right answer, and +5 more for each right answer in a row (up to +20).', '• +10 pontos por resposta certa, e +5 a mais por cada resposta certa seguida (até +20).')}</li>
                <li>{tx('• Chaque explication donne le verset ou le texte officiel. Rejouez : les cartes changent à chaque partie.', '• Each explanation gives the verse or official text. Play again: the cards change every game.', '• Cada explicação dá o versículo ou o texto oficial. Jogue de novo: as cartas mudam a cada partida.')}</li>
              </ul>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {Object.values(UNICITE_THEMES).map((t) => <span key={t.fr} className="rounded-full border border-gold-300/40 px-2.5 py-1 text-[11px] font-semibold text-gold-200">{pick(t)}</span>)}
              </div>
            </div>

            <div className="rounded-3xl border border-night/[0.06] bg-white p-5 shadow-soft">
              <p className="mb-3 text-sm font-semibold text-night">{tx('Invitez vos amis à jouer', 'Invite your friends to play', 'Convide os seus amigos a jogar')}</p>
              <ShareButtons url={PATH} title={title} text={shareText} image={SHARE_IMAGE} showLabel={false} />
              <Link to="/actualites/edito-ann-livre-le-kcciste-face-a-noel" className="mt-4 flex items-center gap-2 text-sm font-semibold text-night hover:text-gold-700">
                <BookOpen className="h-4 w-4" aria-hidden /> {tx('Lire le livre « Le KCCiste face à Noël »', 'Read the book “The KCCist and Christmas”', 'Ler o livro «O KCCista perante o Natal»')}
              </Link>
              <Link to="/jeux" className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-night hover:text-gold-700">
                {tx('Les autres jeux', 'The other games', 'Os outros jogos')} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {current && open !== null && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-night/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="kcc-question">
          <div className="kcc-question-pop max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-lift sm:max-w-md sm:rounded-3xl sm:pb-5">
            <p className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-700">
              <span>{pick(UNICITE_THEMES[current.question.theme])}</span>
              <span className="text-ink/50">{tx('Carte', 'Card', 'Carta')} {open + 1}</span>
            </p>
            <h2 id="kcc-question" className="mt-2 font-display text-xl font-semibold leading-snug text-night sm:text-2xl">{pick(current.question.q)}</h2>
            <div className="mt-4 space-y-2">
              {current.order.map((idx) => {
                const isRight = idx === 0;
                const chosen = currentAnswer === idx;
                const done = currentAnswer !== null;
                const tone = !done
                  ? 'border-night/10 bg-mist hover:border-gold-400 hover:bg-gold-50'
                  : isRight
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                    : chosen
                      ? 'kcc-shake border-rose-500 bg-rose-50 text-rose-900'
                      : 'border-night/10 bg-white opacity-60';
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => answer(idx)}
                    disabled={done}
                    className={`flex w-full items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[15px] font-medium leading-snug text-night transition ${tone}`}
                  >
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center">
                      {done && isRight ? <Check className="h-5 w-5 text-emerald-600" aria-hidden /> : done && chosen ? <X className="h-5 w-5 text-rose-600" aria-hidden /> : <span className="h-3 w-3 rounded-full border-2 border-night/30" />}
                    </span>
                    <span>{pick(current.question.options[idx])}</span>
                  </button>
                );
              })}
            </div>
            {currentAnswer !== null && (
              <div className="animate-fade-up">
                <div className={`mt-4 rounded-2xl p-3 ${currentAnswer === 0 ? 'bg-emerald-50' : 'bg-rose-50'}`}>
                  <p className={`text-sm font-semibold ${currentAnswer === 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                    {currentAnswer === 0
                      ? tx(`Bonne réponse ! +${lastPoints} points`, `Right answer! +${lastPoints} points`, `Resposta certa! +${lastPoints} pontos`)
                      : tx('Pas tout à fait. Voici la bonne réponse :', 'Not quite. Here is the right answer:', 'Não exatamente. Eis a resposta certa:')}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink/80">{pick(current.question.explain)}</p>
                  <p className="mt-1.5 text-xs font-semibold text-gold-700">{pick(current.question.ref)}</p>
                </div>
                <Button variant="gold" className="mt-4 w-full" icon={<ArrowRight className="h-4 w-4" aria-hidden />} onClick={() => setOpen(null)}>
                  {answered === CARDS_PER_GAME ? tx('Voir mon score', 'See my score', 'Ver a minha pontuação') : tx('Carte suivante', 'Next card', 'Carta seguinte')}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Stat({ label, value, icon }: { label: string; value: number | string; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white px-1 py-2 shadow-soft">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">{label}</p>
      <p className="flex items-center justify-center gap-1 font-display text-xl font-semibold leading-tight text-night tabular-nums sm:text-2xl">{icon}{value}</p>
    </div>
  );
}

/** Pluie de confettis dorés et bleus (formes simples, aucun symbole religieux). */
function Confetti() {
  const pieces = useMemo(() => Array.from({ length: 28 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: (i % 7) * 0.12,
    duration: 1.6 + (i % 5) * 0.25,
    color: ['#E5C680', '#C49643', '#2A4573', '#7C9BD1', '#FCF8EE'][i % 5],
    round: i % 3 === 0,
  })), []);
  return (
    <span className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`kcc-confetti absolute -top-3 h-2.5 w-1.5 ${p.round ? 'rounded-full' : 'rounded-[2px]'}`}
          style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s` }}
        />
      ))}
    </span>
  );
}

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3c-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.3Z" />
    </svg>
  );
}
