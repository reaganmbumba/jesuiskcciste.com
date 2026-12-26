import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, Check, Clock, Medal, Pause, Play, RotateCcw, Search, Swords, Trophy, UserRound, Volume2, VolumeX, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound, useSound } from '@/features/games/sounds';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { GroupScoreShare } from '@/features/games/GroupScoreShare';
import { Leaderboard, usePlayer } from '@/features/games/GamePlayer';
import { cleanPlayer, saveGameContact, saveScore, type Player } from '@/features/games/scores';
import { DUEL_GAME, guessParish, isOfficialParishValue, parishRanking, readDuelBest, saveDuelBest, searchParishes, type DuelParish, type ParishRankRow } from '@/features/games/duel';
import { buildWhatsapp, dialCodeForParish, DIAL_CODES, isWhatsapp, splitWhatsapp } from '@/lib/whatsappNumber';
import { drawRounds, DUEL_THEMES, MAX_SCORE, pointsFor, QUESTIONS_PER_GAME, restoreRounds, SAVE_EVERY, SECONDS_PER_QUESTION, type DuelRound, type SavedDuel } from '@/content/jeu-duel-paroisses';
import { useI18n } from '@/i18n';

const PATH = '/jeux/duel-paroisses';
const SHARE_IMAGE = '/images/jeux/duel-paroisses-partage.jpg';

type Phase = 'intro' | 'play' | 'end';
interface Answer { chosen: number | null; correct: boolean; points: number }

const SAVE_KEY = 'kcc-duel-paroisses-partie';
const playerKey = (p: Player) => `${p.name.toLowerCase()}|${p.parish.toLowerCase()}`;

function readSaved(p: Player | null): { rounds: DuelRound[]; answers: Answer[] } | null {
  if (!p) return null;
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as SavedDuel | null;
    if (!v || v.player !== playerKey(p)) return null;
    const rounds = restoreRounds(v);
    const answers = (v.answers ?? []).filter(Boolean) as Answer[];
    if (!rounds || answers.length === 0 || answers.length >= rounds.length) return null;
    return { rounds, answers };
  } catch { return null; }
}

function writeSaved(p: Player, rounds: DuelRound[], answers: Answer[]) {
  try {
    const v: SavedDuel = { player: playerKey(p), rounds: rounds.map((r) => ({ id: r.id, order: r.order })), answers };
    localStorage.setItem(SAVE_KEY, JSON.stringify(v));
  } catch { /* navigation privée */ }
}

const clearSaved = () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* navigation privée */ } };

function totals(all: Answer[]) {
  let best = 0;
  let run = 0;
  for (const a of all) { run = a.correct ? run + 1 : 0; best = Math.max(best, run); }
  return { total: all.reduce((s, a) => s + a.points, 0), right: all.filter((a) => a.correct).length, bestStreak: best };
}

/** « Le duel des paroisses » : 100 questions, on s’arrête quand on veut ; les points de chaque joueur comptent pour sa paroisse. */
export default function ParishDuelGamePage() {
  const { tx, pick } = useI18n();
  const [phase, setPhase] = useState<Phase>('intro');
  const [rounds, setRounds] = useState<DuelRound[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [left, setLeft] = useState(SECONDS_PER_QUESTION);
  const [player, setPlayer] = usePlayer();
  const [askPlayer, setAskPlayer] = useState(false);
  const [boardKey, setBoardKey] = useState(0);
  const [saved, setSaved] = useState<'idle' | 'saving' | 'ok' | 'error'>('idle');
  const [gain, setGain] = useState(0);
  const [prevBest, setPrevBest] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [resume, setResume] = useState(() => readSaved(player));
  const questionStart = useRef(0);
  const bestAtStart = useRef(0);
  const { muted, toggle: toggleSound } = useSound();

  // Le duel n'accepte que les paroisses de la liste officielle.
  const ready = !!player && isOfficialParishValue(player.parish) && isWhatsapp(player.whatsapp);
  const current = rounds[index];
  const answer = answers[index] as Answer | undefined;
  const score = answers.reduce((s, a) => s + a.points, 0);
  const rightCount = answers.filter((a) => a.correct).length;
  const answeredCount = answers.length;

  useEffect(() => { setResume(readSaved(player)); }, [player]);

  const play = useCallback((r: DuelRound[], a: Answer[]) => {
    setRounds(r);
    setAnswers(a);
    setIndex(a.length);
    setLeft(SECONDS_PER_QUESTION);
    setSaved('idle');
    setStopped(false);
    bestAtStart.current = readDuelBest(player);
    questionStart.current = performance.now();
    setPhase('play');
    playSound('tap');
  }, [player]);

  const begin = useCallback(() => { clearSaved(); setResume(null); play(drawRounds(), []); }, [play]);

  const start = () => {
    if (!ready) { setAskPlayer(true); return; }
    begin();
  };

  const respond = useCallback((chosen: number | null) => {
    if (!current || answers[index]) return;
    const secondsLeft = Math.max(0, SECONDS_PER_QUESTION - (performance.now() - questionStart.current) / 1000);
    const correct = chosen === current.correct;
    const points = correct ? pointsFor(secondsLeft) : 0;
    const all = [...answers];
    all[index] = { chosen, correct, points };
    setAnswers(all);
    if (player) writeSaved(player, rounds, all);
    if (correct) playSound('combo', Math.min(5, all.filter((a) => a.correct).length));
    else playSound('error');
  }, [current, answers, index, player, rounds]);

  // Chrono de la question.
  useEffect(() => {
    if (phase !== 'play' || answer) return;
    const id = setInterval(() => {
      const l = Math.max(0, SECONDS_PER_QUESTION - (performance.now() - questionStart.current) / 1000);
      setLeft(l);
      if (l <= 0) respond(null);
    }, 100);
    return () => clearInterval(id);
  }, [phase, answer, respond]);

  /** Enregistre le score en ligne (le meilleur score du joueur compte pour sa paroisse). */
  const pushScore = useCallback((all: Answer[], quiet: boolean) => {
    const p = player;
    if (!p) return;
    const { total, right, bestStreak } = totals(all);
    saveDuelBest(p, total);
    if (total <= 0) return;
    if (!quiet) setSaved('saving');
    const send = () => saveScore(DUEL_GAME, p, total, 1, { hits: right, bestCombo: bestStreak });
    // Le serveur refuse deux scores du même joueur à moins de 3 s : on réessaie une fois.
    send()
      .catch(() => new Promise((r) => setTimeout(r, 3500)).then(send))
      .then(() => { if (!quiet) setSaved('ok'); })
      .catch(() => { if (!quiet) setSaved('error'); })
      .finally(() => setBoardKey((k) => k + 1));
  }, [player]);

  const finish = useCallback((all: Answer[], stop: boolean) => {
    setPhase('end');
    setStopped(stop);
    const { total, right } = totals(all);
    playSound(right >= all.length * 0.7 ? 'win' : 'lose');
    setPrevBest(bestAtStart.current);
    setGain(Math.max(0, total - bestAtStart.current));
    if (stop) setResume(player ? readSaved(player) : null);
    else { clearSaved(); setResume(null); }
    pushScore(all, false);
    if (player) void saveGameContact(DUEL_GAME, player);
  }, [player, pushScore]);

  const next = () => {
    if (index + 1 >= rounds.length) { finish(answers, false); return; }
    if ((index + 1) % SAVE_EVERY === 0) pushScore(answers, true);
    setIndex(index + 1);
    setLeft(SECONDS_PER_QUESTION);
    questionStart.current = performance.now();
    playSound('tap');
  };

  const stopNow = () => {
    const done = answers.filter(Boolean);
    if (done.length === 0) { setPhase('intro'); return; }
    finish(done, true);
  };

  const title = tx('Le duel des paroisses', 'The parish duel', 'O duelo das paróquias');
  usePageMeta({
    title,
    description: tx(
      '100 questions sur la Bible et la foi KCC. Les points de chaque joueur s’ajoutent à sa paroisse : quelle paroisse sera la première du classement ?',
      '100 questions on the Bible and the KCC faith. Each player’s points count for their parish: which parish will top the ranking?',
      '100 perguntas sobre a Bíblia e a fé KCC. Os pontos de cada jogador contam para a sua paróquia: que paróquia ficará em primeiro lugar?',
    ),
    image: SHARE_IMAGE,
  });

  // Pas de défilement de la page derrière le jeu en plein écran.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const parishName = player?.parish ?? '';
  const shareText = tx(
    `Duel des paroisses : j’ai fait ${score} points (${rightCount} bonnes réponses sur ${answeredCount}) pour « ${parishName} » ! Qui fera mieux pour sa paroisse ?`,
    `Parish duel: I scored ${score} points (${rightCount} right answers out of ${answeredCount}) for “${parishName}”! Who will do better for their parish?`,
    `Duelo das paróquias: fiz ${score} pontos (${rightCount} respostas certas em ${answeredCount}) por «${parishName}»! Quem fará melhor pela sua paróquia?`,
  );

  const pct = Math.max(0, Math.min(1, left / SECONDS_PER_QUESTION));

  return (
    <div className="fixed inset-0 z-[55] h-[100dvh] w-screen overflow-hidden bg-gradient-to-b from-night-950 via-night-900 to-night-950">
      {/* Barre du haut : quitter, question, points, son. */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-[max(0.6rem,env(safe-area-inset-top))] px-3">
        <Link to="/jeux" aria-label={tx('Quitter le jeu', 'Leave the game', 'Sair do jogo')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          <X className="h-5 w-5" aria-hidden />
        </Link>
        {phase === 'play' && (
          <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5 text-white">
            <Hud label={tx('Question', 'Question', 'Pergunta')} value={`${index + 1}/${QUESTIONS_PER_GAME}`} />
            <Hud label={tx('Points', 'Points', 'Pontos')} value={score} />
            <Hud label={tx('Justes', 'Right', 'Certas')} value={rightCount} />
          </div>
        )}
        <button type="button" onClick={toggleSound} aria-label={muted ? tx('Remettre le son', 'Sound on', 'Ligar o som') : tx('Couper le son', 'Sound off', 'Desligar o som')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          {muted ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      <div className="absolute inset-0 flex overflow-y-auto px-4 pb-6 pt-[calc(max(0.6rem,env(safe-area-inset-top))+3.6rem)]">
        {phase === 'intro' && (
          <div className="m-auto w-full max-w-md rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">
            <Swords className="mx-auto h-9 w-9 text-gold-500" aria-hidden />
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx(`${QUESTIONS_PER_GAME} questions · ${SECONDS_PER_QUESTION} s chacune · pause quand vous voulez`, `${QUESTIONS_PER_GAME} questions · ${SECONDS_PER_QUESTION} s each · pause any time`, `${QUESTIONS_PER_GAME} perguntas · ${SECONDS_PER_QUESTION} s cada · pausa quando quiser`)}</p>
            <h1 className="mt-1 font-display text-3xl font-semibold leading-tight text-night">{title}</h1>
            <ViewCount path={PATH} record className="mt-1 justify-center" />
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              {tx(
                'Répondez aux 100 questions : la Bible, le KCCisme, Mon Appel, l’Oracle, la personnalité civile et la vie du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac. Plus vous répondez vite, plus vous gagnez de points. Vous pouvez vous arrêter quand vous voulez : vos points sont enregistrés et vous reprenez plus tard là où vous étiez.',
                'Answer the 100 questions: the Bible, KCCism, Mon Appel, the Oracle, legal recognition and the life of the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac. The faster you answer, the more points you win. You can stop whenever you like: your points are saved and you pick up later where you left off.',
                'Responda às 100 perguntas: a Bíblia, o KCCismo, Mon Appel, o Oráculo, a personalidade civil e a vida do Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac. Quanto mais depressa responder, mais pontos ganha. Pode parar quando quiser: os seus pontos ficam guardados e retoma mais tarde onde parou.',
              )}
            </p>
            <p className="mt-2 rounded-2xl bg-mist p-3 text-left text-xs leading-relaxed text-ink/70">
              {tx(
                'Le total d’une paroisse = le meilleur score de chacun de ses joueurs, additionnés. Rejouer ne fait monter la paroisse que si vous battez votre record. Plus il y a de joueurs, plus la paroisse monte : invitez vos frères et sœurs !',
                'A parish’s total = the best score of each of its players, added up. Playing again only raises the parish if you beat your record. The more players, the higher the parish: invite your brothers and sisters!',
                'O total de uma paróquia = a melhor pontuação de cada um dos seus jogadores, somadas. Jogar de novo só faz subir a paróquia se bater o seu recorde. Quanto mais jogadores, mais sobe a paróquia: convide os seus irmãos e irmãs!',
              )}
            </p>
            {player && (
              <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 text-sm text-ink/70">
                <UserRound className="h-4 w-4 text-gold-600" aria-hidden />
                <span><b className="text-night">{player.name}</b> · {isOfficialParishValue(player.parish) ? player.parish : tx('paroisse à choisir', 'parish to choose', 'paróquia a escolher')}{isOfficialParishValue(player.parish) && !isWhatsapp(player.whatsapp) && <> · <span className="text-rose-600">{tx('numéro WhatsApp à ajouter', 'WhatsApp number to add', 'número WhatsApp a juntar')}</span></>}</span>
                <button type="button" onClick={() => setAskPlayer(true)} className="font-semibold text-gold-700 underline-offset-4 hover:underline">{tx('changer', 'change', 'mudar')}</button>
              </p>
            )}
            {resume && ready ? (
              <>
                <Button variant="gold" className="mt-3 w-full" icon={<Play className="h-4 w-4" aria-hidden />} onClick={() => play(resume.rounds, resume.answers)}>
                  {tx(`Reprendre à la question ${resume.answers.length + 1}/${QUESTIONS_PER_GAME}`, `Resume at question ${resume.answers.length + 1}/${QUESTIONS_PER_GAME}`, `Retomar na pergunta ${resume.answers.length + 1}/${QUESTIONS_PER_GAME}`)}
                </Button>
                <button type="button" onClick={start} className="mt-2 w-full text-sm font-semibold text-ink/60 underline-offset-4 hover:text-night hover:underline">
                  {tx('Recommencer une nouvelle partie', 'Start a new game', 'Começar um novo jogo')}
                </button>
              </>
            ) : (
              <Button variant="gold" className="mt-3 w-full" icon={<Swords className="h-4 w-4" aria-hidden />} onClick={start}>
                {tx('Jouer pour ma paroisse', 'Play for my parish', 'Jogar pela minha paróquia')}
              </Button>
            )}
            <ParishBoard refreshKey={boardKey} mine={ready ? player?.parish : undefined} className="mt-4" />
            <Leaderboard game={DUEL_GAME} refreshKey={boardKey} player={player} expandable className="mt-3 text-left !p-4" />
            <Link to="/jeux" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-night">
              {tx('Les autres jeux du site Je suis KCCiste', 'The other games of Je suis KCCiste', 'Os outros jogos do Je suis KCCiste')} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        )}

        {phase === 'play' && current && (
          <div key={index} className="m-auto w-full max-w-md animate-fade-up">
            <div className="mb-3 flex items-center gap-2 text-white/80">
              <Clock className="h-4 w-4 shrink-0" aria-hidden />
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={SECONDS_PER_QUESTION} aria-valuenow={Math.ceil(left)} aria-label={tx('Temps restant', 'Time left', 'Tempo restante')}>
                <div className={`h-full rounded-full transition-[width] duration-100 ${pct > 0.5 ? 'bg-emerald-400' : pct > 0.25 ? 'bg-gold-400' : 'bg-rose-500'}`} style={{ width: `${(answer ? 0 : pct) * 100}%` }} />
              </div>
              <span className="w-7 text-right font-display text-lg font-semibold tabular-nums text-white">{answer ? '·' : Math.ceil(left)}</span>
            </div>
            <div className="rounded-3xl bg-white/95 p-5 shadow-lift">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">
                {pick(DUEL_THEMES.find((th) => th.id === current.question.theme)?.label ?? DUEL_THEMES[0].label)}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold leading-snug text-night sm:text-2xl">{pick(current.question.q)}</h2>
              <div className="mt-4 space-y-2">
                {current.options.map((o, i) => {
                  const isRight = i === current.correct;
                  const isChosen = answer?.chosen === i;
                  const tone = !answer
                    ? 'border-night/10 bg-white hover:border-gold-400 hover:bg-gold-50'
                    : isRight
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                      : isChosen
                        ? 'border-rose-400 bg-rose-50 text-rose-900'
                        : 'border-night/5 bg-white opacity-60';
                  return (
                    <button key={i} type="button" disabled={!!answer} onClick={() => respond(i)} className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[15px] font-medium text-night transition ${tone}`}>
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-night/5 text-sm font-bold">{answer && isRight ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : String.fromCharCode(65 + i)}</span>
                      <span className="flex-1">{pick(o)}</span>
                    </button>
                  );
                })}
              </div>
              {answer && (
                <div className="mt-4 animate-fade-up">
                  <p className={`font-semibold ${answer.correct ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {answer.correct
                      ? tx(`Bonne réponse ! +${answer.points} points`, `Right answer! +${answer.points} points`, `Resposta certa! +${answer.points} pontos`)
                      : answer.chosen === null
                        ? tx('Temps écoulé !', 'Time is up!', 'Tempo esgotado!')
                        : tx('Ce n’est pas la bonne réponse.', 'That is not the right answer.', 'Não é a resposta certa.')}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink/75">{pick(current.question.explain)}</p>
                  {current.question.ref && <p className="mt-1 text-xs text-ink/55">{pick(current.question.ref)}</p>}
                  <Button variant="gold" className="mt-3 w-full" onClick={next} icon={<ArrowRight className="h-4 w-4" aria-hidden />}>
                    {index + 1 >= rounds.length ? tx('Voir mon résultat', 'See my result', 'Ver o meu resultado') : tx('Question suivante', 'Next question', 'Pergunta seguinte')}
                  </Button>
                </div>
              )}
            </div>
            <button type="button" onClick={stopNow} className="mx-auto mt-3 flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur hover:bg-white/20">
              <Pause className="h-4 w-4" aria-hidden /> {tx('Arrêter et enregistrer mes points', 'Stop and save my points', 'Parar e guardar os meus pontos')}
            </button>
          </div>
        )}

        {phase === 'end' && (
          <div className="m-auto w-full max-w-md rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">
            <Trophy className="mx-auto h-9 w-9 text-gold-500" aria-hidden />
            {stopped && <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('Partie en pause', 'Game paused', 'Jogo em pausa')}</p>}
            <p className="mt-1 font-display text-4xl font-semibold tabular-nums text-night">{score} <span className="text-lg text-ink/60">/ {MAX_SCORE}</span></p>
            <p className="text-sm text-ink/70">{tx(`${rightCount} bonnes réponses sur ${answeredCount} questions`, `${rightCount} right answers out of ${answeredCount} questions`, `${rightCount} respostas certas em ${answeredCount} perguntas`)}</p>
            {player && (
              <p className={`mt-3 rounded-2xl p-3 text-sm font-semibold ${gain > 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-mist text-ink/75'}`}>
                {gain > 0
                  ? prevBest > 0
                    ? tx(`Nouveau record ! Vous apportez +${gain} points de plus à « ${player.parish} ».`, `New record! You bring +${gain} more points to “${player.parish}”.`, `Novo recorde! Traz mais +${gain} pontos a «${player.parish}».`)
                    : tx(`Vous apportez ${gain} points à « ${player.parish} » !`, `You bring ${gain} points to “${player.parish}”!`, `Traz ${gain} pontos a «${player.parish}»!`)
                  : tx(`Votre record reste ${prevBest} points pour « ${player.parish} ». Battez-le pour faire monter votre paroisse !`, `Your record stays at ${prevBest} points for “${player.parish}”. Beat it to raise your parish!`, `O seu recorde continua ${prevBest} pontos por «${player.parish}». Bata-o para fazer subir a sua paróquia!`)}
              </p>
            )}
            {saved !== 'idle' && (
              <p className={`mt-1 text-xs ${saved === 'error' ? 'text-red-600' : 'text-ink/60'}`}>
                {saved === 'saving' && tx('Enregistrement du score…', 'Saving the score…', 'A guardar a pontuação…')}
                {saved === 'ok' && tx('Score enregistré.', 'Score saved.', 'Pontuação guardada.')}
                {saved === 'error' && tx('Le score n’a pas pu être enregistré en ligne.', 'The score could not be saved online.', 'Não foi possível guardar a pontuação online.')}
              </p>
            )}
            <ParishBoard refreshKey={boardKey} mine={player?.parish} className="mt-4" />
            <GroupScoreShare text={shareText} />
            {stopped && resume && (
              <Button variant="gold" className="mt-3 w-full" icon={<Play className="h-4 w-4" aria-hidden />} onClick={() => play(resume.rounds, resume.answers)}>
                {tx(`Continuer à la question ${resume.answers.length + 1}/${QUESTIONS_PER_GAME}`, `Continue at question ${resume.answers.length + 1}/${QUESTIONS_PER_GAME}`, `Continuar na pergunta ${resume.answers.length + 1}/${QUESTIONS_PER_GAME}`)}
              </Button>
            )}
            <Button variant="outline" className="mt-2 w-full" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={begin}>
              {stopped ? tx('Recommencer depuis le début', 'Start again from the beginning', 'Recomeçar do início') : tx('Rejouer', 'Play again', 'Jogar de novo')}
            </Button>
            <Leaderboard game={DUEL_GAME} refreshKey={boardKey} player={player} expandable className="mt-3 text-left !p-4" />
            <Link to="/jeux" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-night">
              {tx('Les autres jeux du site Je suis KCCiste', 'The other games of Je suis KCCiste', 'Os outros jogos do Je suis KCCiste')} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        )}
      </div>

      {askPlayer && (
        <DuelPlayerForm
          initial={player}
          onCancel={() => setAskPlayer(false)}
          onSave={(p) => { setPlayer(p); void saveGameContact(DUEL_GAME, p); setAskPlayer(false); setBoardKey((k) => k + 1); }}
        />
      )}
    </div>
  );
}

/** Classement des paroisses (10 premières, ou 50), la paroisse du joueur en couleur. */
function ParishBoard({ refreshKey, mine, className = '' }: { refreshKey: number; mine?: string; className?: string }) {
  const { tx } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [rows, setRows] = useState<ParishRankRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    parishRanking(50)
      .then((r) => { if (alive) { setRows(r); setFailed(false); } })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [refreshKey]);
  const shown = rows ? rows.slice(0, expanded ? 50 : 10) : null;
  const myRank = rows && mine ? rows.findIndex((r) => r.parish === mine) : -1;
  const medal = ['text-gold-500', 'text-slate-400', 'text-amber-700'];
  return (
    <div className={`rounded-3xl border border-night/[0.06] bg-white p-4 text-left shadow-soft ${className}`}>
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-600"><Swords className="h-4 w-4" aria-hidden />{tx('Classement des paroisses', 'Parish ranking', 'Classificação das paróquias')}</p>
      {failed ? (
        <p className="mt-3 text-sm text-ink/60">{tx('Classement indisponible pour le moment.', 'Ranking unavailable for now.', 'Classificação indisponível de momento.')}</p>
      ) : shown === null ? (
        <p className="mt-3 text-sm text-ink/60">{tx('Chargement…', 'Loading…', 'A carregar…')}</p>
      ) : shown.length === 0 ? (
        <p className="mt-3 text-sm text-ink/60">{tx('Aucune paroisse encore : jouez pour mettre la vôtre en tête !', 'No parish yet: play to put yours on top!', 'Nenhuma paróquia ainda: jogue para pôr a sua em primeiro!')}</p>
      ) : (
        <ol className="mt-2 divide-y divide-night/[0.06]">
          {shown.map((r, i) => (
            <li key={r.parish} className={`flex items-center gap-3 py-2.5 ${r.parish === mine ? 'rounded-xl bg-gold-50 px-2' : ''}`}>
              <span className="grid w-7 place-items-center font-display text-lg font-semibold text-night/50">
                {i < 3 ? <Medal className={`h-5 w-5 ${medal[i]}`} aria-label={`${i + 1}`} /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-night">{r.parish}</span>
                <span className="block text-xs text-ink/60">{tx(`${r.players} joueur${r.players > 1 ? 's' : ''}`, `${r.players} player${r.players > 1 ? 's' : ''}`, `${r.players} jogador${r.players > 1 ? 'es' : ''}`)}</span>
              </span>
              <span className="font-display text-lg font-semibold tabular-nums text-night">{r.total}</span>
            </li>
          ))}
        </ol>
      )}
      {mine && rows && myRank >= (expanded ? 50 : 10) && (
        <p className="mt-2 rounded-xl bg-gold-50 px-2 py-2 text-xs font-semibold text-night">
          {tx(`Votre paroisse est ${myRank + 1}e avec ${rows[myRank].total} points.`, `Your parish is #${myRank + 1} with ${rows[myRank].total} points.`, `A sua paróquia está em ${myRank + 1}.º lugar com ${rows[myRank].total} pontos.`)}
        </p>
      )}
      {rows && rows.length > 10 && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-2 w-full text-xs font-semibold text-gold-700 underline-offset-4 hover:underline">
          {expanded ? tx('Voir seulement les 10 premières', 'Show only the top 10', 'Ver só as 10 primeiras') : tx('Voir les 50 premières paroisses', 'Show the top 50 parishes', 'Ver as 50 primeiras paróquias')}
        </button>
      )}
    </div>
  );
}

/** Nom + paroisse choisie dans la liste officielle (pas de texte libre, pour ne pas couper une paroisse en plusieurs lignes). */
function DuelPlayerForm({ initial, onSave, onCancel }: { initial: Player | null; onSave: (p: Player) => void; onCancel: () => void }) {
  const { tx } = useI18n();
  const guessed = guessParish(initial?.parish);
  const known = splitWhatsapp(initial?.whatsapp);
  const [dial, setDial] = useState(known?.code ?? (guessed && dialCodeForParish(guessed.value)) ?? '+243');
  const [dialTouched, setDialTouched] = useState(!!known);
  const [phone, setPhone] = useState(known?.local ?? '');
  const [name, setName] = useState(initial?.name ?? '');
  const [chosen, setChosen] = useState<DuelParish | null>(guessed);
  const [query, setQuery] = useState(guessed || !initial?.parish ? '' : initial.parish.replace(/^paroisse\s+(de\s+|du\s+|d[’']\s*)?/i, '').replace(/\(.*\)/, '').trim());
  const [error, setError] = useState('');
  const results = searchParishes(query);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = cleanPlayer({ name, parish: chosen?.value ?? '' });
    if (n.name.length < 2) return setError(tx('Écrivez votre nom (2 lettres au moins).', 'Enter your name (at least 2 letters).', 'Escreva o seu nome (2 letras pelo menos).'));
    if (!chosen) return setError(tx('Touchez votre paroisse dans la liste.', 'Tap your parish in the list.', 'Toque na sua paróquia na lista.'));
    const whatsapp = buildWhatsapp(dial, phone);
    if (!whatsapp) return setError(tx('Écrivez votre numéro WhatsApp complet (après l’indicatif du pays).', 'Enter your full WhatsApp number (after the country code).', 'Escreva o seu número WhatsApp completo (depois do indicativo do país).'));
    onSave({ ...n, whatsapp });
  };
  return (
    <div className="fixed inset-0 z-[58] flex items-end justify-center bg-night/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <form onSubmit={submit} className="flex max-h-[94dvh] w-full flex-col rounded-t-3xl bg-white p-5 pb-6 shadow-lift animate-fade-up sm:max-w-sm sm:rounded-3xl">
        <h2 className="text-center font-display text-2xl font-semibold text-night">{tx('Qui joue, pour quelle paroisse ?', 'Who is playing, for which parish?', 'Quem joga, por que paróquia?')}</h2>
        <div className="mt-3">
          <Field label={tx('Votre nom', 'Your name', 'O seu nome')} required>
            {(f) => <Input {...f} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder={tx('Ex. : Reagan M.', 'E.g. Reagan M.', 'Ex.: Reagan M.')} />}
          </Field>
        </div>
        <p className="mt-3 text-sm font-semibold text-night">{tx('Votre paroisse', 'Your parish', 'A sua paróquia')} <span className="text-rose-600">*</span></p>
        {chosen ? (
          <p className="mt-1 flex items-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900">
            <Check className="h-4 w-4 shrink-0" aria-hidden /> <span className="flex-1">{chosen.value}</span>
            <button type="button" onClick={() => setChosen(null)} className="text-xs font-semibold text-gold-700 underline-offset-4 hover:underline">{tx('changer', 'change', 'mudar')}</button>
          </p>
        ) : (
          <>
            <label className="relative mt-1 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx('Cherchez : Matete, Pika Pende, Luanda…', 'Search: Matete, Pika Pende, Luanda…', 'Procure: Matete, Pika Pende, Luanda…')} className="w-full rounded-2xl border border-night/15 py-2.5 pl-9 pr-3 text-sm focus:border-gold-500 focus:outline-none" aria-label={tx('Chercher ma paroisse', 'Search my parish', 'Procurar a minha paróquia')} />
            </label>
            <ul className="mt-2 min-h-[8rem] flex-1 overflow-y-auto rounded-2xl border border-night/[0.08]">
              {results.length === 0 && <li className="p-3 text-sm text-ink/60">{tx('Aucune paroisse trouvée. Essayez un autre mot.', 'No parish found. Try another word.', 'Nenhuma paróquia encontrada. Tente outra palavra.')}</li>}
              {results.map((p) => (
                <li key={p.n}>
                  <button type="button" onClick={() => { setChosen(p); setError(''); const c = dialCodeForParish(p.value); if (c && !dialTouched) setDial(c); }} className="flex w-full items-baseline gap-2 border-b border-night/[0.05] px-3 py-2 text-left text-sm hover:bg-gold-50">
                    <span className="flex-1 font-medium text-night">{p.name}</span>
                    <span className="text-xs text-ink/55">{p.place}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[11px] text-ink/55">{tx('Liste officielle des paroisses de l’Église. Choisir dans la liste permet de bien additionner les points de chaque paroisse.', 'Official list of the Church’s parishes. Picking from the list makes sure each parish’s points add up correctly.', 'Lista oficial das paróquias da Igreja. Escolher na lista permite somar bem os pontos de cada paróquia.')}</p>
          </>
        )}
        <p className="mt-3 text-sm font-semibold text-night">{tx('Votre numéro WhatsApp', 'Your WhatsApp number', 'O seu número WhatsApp')} <span className="text-rose-600">*</span></p>
        <div className="mt-1 flex gap-2">
          <select value={dial} onChange={(e) => { setDial(e.target.value); setDialTouched(true); }} aria-label={tx('Indicatif du pays', 'Country code', 'Indicativo do país')}
            className="w-[7.5rem] shrink-0 rounded-2xl border border-night/15 bg-white px-2 py-2.5 text-sm focus:border-gold-500 focus:outline-none">
            {DIAL_CODES.map((d) => <option key={d.code + d.country} value={d.code}>{d.flag} {d.code} {d.country}</option>)}
          </select>
          <input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20}
            placeholder={tx('Ex. : 812 345 678', 'E.g. 812 345 678', 'Ex.: 812 345 678')} aria-label={tx('Numéro WhatsApp', 'WhatsApp number', 'Número WhatsApp')}
            className="min-w-0 flex-1 rounded-2xl border border-night/15 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none" />
        </div>
        <p className="mt-1 text-[11px] text-ink/55">{tx('Seule l’administration voit votre numéro, pour vous contacter (par exemple si vous gagnez). Il n’apparaît jamais dans le classement.', 'Only the administration sees your number, to contact you (for example if you win). It never appears in the ranking.', 'Só a administração vê o seu número, para o contactar (por exemplo se ganhar). Nunca aparece na classificação.')}</p>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <Button type="submit" variant="gold" className="mt-3 w-full">{tx('C’est moi !', 'That’s me!', 'Sou eu!')}</Button>
        <button type="button" onClick={onCancel} className="mt-2 w-full text-sm text-ink/60 hover:text-night">{tx('Annuler', 'Cancel', 'Cancelar')}</button>
      </form>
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
