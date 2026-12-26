import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Heart, UserRound, Maximize2, Play, RotateCcw, ScrollText, Volume2, VolumeX, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound, useSound } from '@/features/games/sounds';
import { FALSE_WORDS, TRUE_WORDS } from '@/content/jeu-feux-unicite';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { GroupScoreShare } from '@/features/games/GroupScoreShare';
import {
  LIVES, PLAYER_H, ROUTE, PLAYER_W, POINTS, SCROLLS_PER_LEVEL, TILE, WORLD_H,
  buildLevel, groundTop, newPlayer, overlap, readProgress, saveProgress, stepPlayer, stepWorld,
  type Hazard, type Input, type Level, type Player, type Progress,
} from '@/features/games/messenger';
import { usePlayer } from '@/features/games/GamePlayer';
import { DuelPlayerForm } from '@/features/games/DuelPlayerForm';
import { saveGameContact } from '@/features/games/scores';
import { isOfficialParishValue } from '@/features/games/duel';
import { isWhatsapp } from '@/lib/whatsappNumber';
import { useI18n, type Locale } from '@/i18n';

const PATH = '/jeux/aventure-messager';
const SHARE_IMAGE = '/images/jeux/aventure-messager-partage.jpg';
/** Place gardée en bas de l'écran pour les boutons. */
const PAD_BOTTOM = 118;
const STEP_MS = 1000 / 60;

type Phase = 'intro' | 'play' | 'delivered' | 'over';

interface Floater { x: number; y: number; text: string; color: string; life: number }
interface Toast { title: string; text: string; note?: string; tone: 'bad' | 'info' }

/** Moments de la journée : un trajet le matin, puis à midi, le soir, la nuit. */
const SKIES = [
  { top: '#f7c991', bottom: '#9fd0ff', hill1: '#7fb27a', hill2: '#4e8f57', sun: '#fff1c2', night: false },
  { top: '#4f9de8', bottom: '#d4ecff', hill1: '#86bf6f', hill2: '#3f8a4c', sun: '#fffbe6', night: false },
  { top: '#2c2f6e', bottom: '#f2a465', hill1: '#5c5a7d', hill2: '#3b3a5c', sun: '#ffd08a', night: false },
  { top: '#050a17', bottom: '#1b2d55', hill1: '#1d2b4a', hill2: '#121d36', sun: '#F3E3BB', night: true },
];

const shortName = (n: string) => n.replace(/^Paroisse (de |d’|d')?/, '').replace(/^Section autonome /, '');

/** « L'aventure du messager » : porter le message de paroisse en paroisse. */
export default function MessengerGamePage() {
  const { tx, locale } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [progress, setProgress] = useState<Progress>(readProgress);
  const [phase, setPhase] = useState<Phase>('intro');
  const [levelNo, setLevelNo] = useState(progress.level);
  const [lives, setLives] = useState(LIVES);
  const [levelScore, setLevelScore] = useState(0);
  const [scrolls, setScrolls] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const [shake, setShake] = useState(false);
  const { muted, toggle: toggleSound } = useSound();
  // Reagan (2026-12-26) : avant de jouer, nom, paroisse et numéro WhatsApp.
  const [player, setPlayer] = usePlayer();
  const [askPlayer, setAskPlayer] = useState(false);
  const contactSent = useRef(false);
  const ready = !!player && isOfficialParishValue(player.parish) && isWhatsapp(player.whatsapp);

  const level0 = useRef<Level>(buildLevel(progress.level, TRUE_WORDS.length, FALSE_WORDS.length));
  const game = useRef({
    phase: 'intro' as Phase,
    level: level0.current,
    player: newPlayer(level0.current),
    input: { left: false, right: false, jump: false } as Input,
    jumpQueued: false,
    floaters: [] as Floater[],
    lives: LIVES, score: 0, scrolls: 0,
    camX: 0, w: 360, h: 640, scale: 1, oy: 0,
    missingShownAt: -9999, frame: 0,
    locale: 'fr' as Locale,
  });
  game.current.locale = locale;
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();

  const showToast = useCallback((t: Toast, ms = 3200) => {
    setToast(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }, []);

  const loadLevel = useCallback((n: number) => {
    const g = game.current;
    g.level = buildLevel(n, TRUE_WORDS.length, FALSE_WORDS.length);
    g.player = newPlayer(g.level);
    g.floaters = [];
    g.lives = LIVES; g.score = 0; g.scrolls = 0; g.camX = 0;
    g.input = { left: false, right: false, jump: false };
    setLevelNo(n); setLives(LIVES); setLevelScore(0); setScrolls(0); setToast(null);
  }, []);

  const hit = useCallback((hz: Hazard | null) => {
    const g = game.current;
    const p = g.player;
    // Une chute compte toujours (le messager revient déjà protégé sur le sol sûr).
    if ((hz && p.hurt > 0) || g.phase !== 'play') return;
    g.lives -= 1;
    p.hurt = 90;
    if (hz) { p.vy = -6; p.vx = -p.facing * 3; }
    setLives(g.lives);
    setShake(true);
    setTimeout(() => setShake(false), 340);
    playSound('error');
    if (hz?.kind === 'rumor') {
      const w = FALSE_WORDS[hz.word % FALSE_WORDS.length];
      const loc = g.locale;
      showToast({ title: tx('Fausse parole !', 'False word!', 'Palavra falsa!'), text: `« ${w.text[loc] ?? w.text.fr} »`, note: w.note[loc] ?? w.note.fr, tone: 'bad' }, 4200);
    }
    if (g.lives <= 0) {
      g.phase = 'over';
      setPhase('over');
      playSound('lose');
    }
  }, [showToast, tx]);

  const deliver = useCallback(() => {
    const g = game.current;
    if (g.phase !== 'play') return;
    g.phase = 'delivered';
    g.score += POINTS.deliver + g.lives * POINTS.life;
    setLevelScore(g.score);
    setPhase('delivered');
    playSound('win');
    setProgress((prev) => {
      const total = prev.score + g.score;
      const next = { level: Math.max(prev.level, g.level.index + 1), score: total, best: Math.max(prev.best, total), delivered: prev.delivered + 1 };
      saveProgress(next);
      return next;
    });
  }, []);

  // La boucle lit les fonctions du moment sans redémarrer à chaque rendu.
  const fns = useRef({ hit, deliver, showToast, tx });
  fns.current = { hit, deliver, showToast, tx };

  // Taille de l'écran et boucle du jeu.
  useEffect(() => {
    const hit = (hz: Hazard | null) => fns.current.hit(hz);
    const deliver = () => fns.current.deliver();
    const showToast = (t: Toast) => fns.current.showToast(t);
    const tx = (fr: string, en: string, pt: string) => fns.current.tx(fr, en, pt);
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const g = game.current;
    let dpr = 1;
    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      g.w = w; g.h = h;
      // On voit au moins 11 cases de large et tout le monde en hauteur.
      g.scale = Math.max(0.6, Math.min((h - PAD_BOTTOM) / WORLD_H, w / (11 * TILE)));
      g.oy = h - PAD_BOTTOM - WORLD_H * g.scale;
    };
    resize();
    window.addEventListener('resize', resize);
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = () => {
      const lv = g.level;
      const p = g.player;
      g.frame += 1;
      stepWorld(lv);
      if (g.phase === 'play') {
        const ev = stepPlayer(p, lv, g.input, g.jumpQueued);
        g.jumpQueued = false;
        if (ev.includes('jump')) playSound('tap');
        if (ev.includes('fall')) hit(null);
        const box = { x: p.x, y: p.y, w: PLAYER_W, h: PLAYER_H };
        for (const t of lv.tokens) {
          if (t.taken || Math.abs(t.x - (p.x + PLAYER_W / 2)) > 18 || Math.abs(t.y - (p.y + PLAYER_H / 2)) > 22) continue;
          t.taken = true;
          g.score += POINTS.token;
          g.floaters.push({ x: t.x, y: t.y, text: `+${POINTS.token}`, color: '#E5C680', life: 40 });
          setLevelScore(g.score);
          playSound('letter');
        }
        for (const s of lv.scrolls) {
          if (s.taken || Math.abs(s.x - (p.x + PLAYER_W / 2)) > 22 || Math.abs(s.y - (p.y + PLAYER_H / 2)) > 26) continue;
          s.taken = true;
          g.scrolls += 1;
          g.score += POINTS.scroll;
          g.floaters.push({ x: s.x, y: s.y - 10, text: `${g.scrolls}/${SCROLLS_PER_LEVEL}`, color: '#FCF8EE', life: 70 });
          setScrolls(g.scrolls);
          setLevelScore(g.score);
          playSound('combo', g.scrolls);
          p.safe = { x: s.x - PLAYER_W / 2, y: p.safe.y };
        }
        for (const hz of lv.hazards) {
          const pad = hz.kind === 'stone' ? 4 : 6;
          if (overlap(box, { x: hz.x + pad, y: hz.y + pad, w: hz.w - pad * 2, h: hz.h - pad * 2 })) hit(hz);
        }
        const cx = p.x + PLAYER_W / 2;
        if (p.grounded && Math.abs(cx - lv.goalX) < 26 && g.phase === 'play') {
          if (g.scrolls >= SCROLLS_PER_LEVEL) deliver();
          else if (g.frame - g.missingShownAt > 240) {
            g.missingShownAt = g.frame;
            const miss = SCROLLS_PER_LEVEL - g.scrolls;
            showToast({ title: tx('Le message n’est pas complet', 'The message is not complete', 'A mensagem não está completa'), text: tx(`Il manque ${miss} parchemin${miss > 1 ? 's' : ''}. Revenez en arrière pour ${miss > 1 ? 'les' : 'le'} prendre.`, `${miss} scroll${miss > 1 ? 's are' : ' is'} missing. Go back to pick ${miss > 1 ? 'them' : 'it'} up.`, `Falta${miss > 1 ? 'm' : ''} ${miss} pergaminho${miss > 1 ? 's' : ''}. Volte atrás para ${miss > 1 ? 'os' : 'o'} apanhar.`), tone: 'info' });
          }
        }
      }
      for (const f of g.floaters) { f.life -= 1; f.y -= 0.6; }
      g.floaters = g.floaters.filter((f) => f.life > 0);
      // Caméra : le messager un peu à gauche, pour voir le chemin devant.
      const viewW = g.w / g.scale;
      const want = Math.max(0, Math.min(lv.length - viewW, p.x - viewW * 0.36));
      g.camX += (want - g.camX) * 0.18;
    };

    const loop = (now: number) => {
      acc += Math.min(100, now - last);
      last = now;
      let n = 0;
      while (acc >= STEP_MS && n < 5) { tick(); acc -= STEP_MS; n += 1; }
      if (n === 5) acc = 0;
      draw(ctx, g, dpr, now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); ro.disconnect(); };
  }, []);

  // Clavier : flèches ou A/D pour marcher, espace / flèche haut / W pour sauter.
  useEffect(() => {
    const g = game.current;
    const set = (e: KeyboardEvent, down: boolean) => {
      // Ne pas gêner la saisie du nom ou du numéro.
      if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a' || k === 'q') g.input.left = down;
      else if (k === 'arrowright' || k === 'd') g.input.right = down;
      else if (k === ' ' || k === 'arrowup' || k === 'w' || k === 'z') {
        if (down && !g.input.jump) g.jumpQueued = true;
        g.input.jump = down;
      } else return;
      e.preventDefault();
    };
    const down = (e: KeyboardEvent) => set(e, true);
    const up = (e: KeyboardEvent) => set(e, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  // Pas de défilement de la page derrière le jeu.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; clearTimeout(toastTimer.current); };
  }, []);

  const start = (n: number) => {
    if (!ready) { setAskPlayer(true); return; }
    if (!contactSent.current && player) { contactSent.current = true; void saveGameContact('aventure-messager', player); }
    loadLevel(n);
    game.current.phase = 'play';
    setPhase('play');
    playSound('tap');
  };

  const restartJourney = () => {
    const fresh = { level: 0, score: 0, best: progress.best, delivered: 0 };
    saveProgress(fresh);
    setProgress(fresh);
    loadLevel(0);
    game.current.phase = 'intro';
    setPhase('intro');
  };

  const press = (key: keyof Input, down: boolean) => {
    const g = game.current;
    if (key === 'jump' && down && !g.input.jump) g.jumpQueued = true;
    g.input[key] = down;
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void document.documentElement.requestFullscreen?.().catch(() => { /* iPhone : la page occupe déjà l’écran */ });
  };

  const title = tx('L’aventure du messager', 'The messenger’s adventure', 'A aventura do mensageiro');
  usePageMeta({
    title,
    description: tx(
      'Portez le message de paroisse en paroisse : marchez, sautez, ramassez les trois parchemins et évitez les trous, les pierres et les nuages de fausses paroles.',
      'Carry the message from parish to parish: walk, jump, pick up the three scrolls and avoid the holes, the stones and the clouds of false words.',
      'Leve a mensagem de paróquia em paróquia: ande, salte, apanhe os três pergaminhos e evite os buracos, as pedras e as nuvens de palavras falsas.',
    ),
    image: SHARE_IMAGE,
  });

  const lv = game.current.level;
  const message = TRUE_WORDS[lv.message % TRUE_WORDS.length];
  const msgText = message.text[locale] ?? message.text.fr;
  const msgNote = message.note[locale] ?? message.note.fr;
  const fromName = shortName(lv.from.name);
  const toName = lv.to.name;
  const nextTo = ROUTE[(lv.index + 2) % ROUTE.length].name;
  const shareText = tx(
    `J’ai porté le message jusqu’à la ${toName} dans « L’aventure du messager » : ${progress.delivered} paroisse${progress.delivered > 1 ? 's' : ''} visitée${progress.delivered > 1 ? 's' : ''}, ${progress.score} points. « ${msgText} »`,
    `I carried the message to the ${toName} in “The messenger’s adventure”: ${progress.delivered} parish${progress.delivered > 1 ? 'es' : ''} visited, ${progress.score} points. “${msgText}”`,
    `Levei a mensagem até à ${toName} em «A aventura do mensageiro»: ${progress.delivered} paróquia${progress.delivered > 1 ? 's' : ''} visitada${progress.delivered > 1 ? 's' : ''}, ${progress.score} pontos. «${msgText}»`,
  );

  return (
    <div ref={wrapRef} className={`fixed inset-0 z-[55] h-[100dvh] w-screen select-none overflow-hidden bg-night-950 ${shake ? 'kcc-shake' : ''}`}>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full touch-none" aria-label={title} />

      {/* Barre du haut. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-[max(0.6rem,env(safe-area-inset-top))] px-3">
        <Link to="/jeux" aria-label={tx('Quitter le jeu', 'Leave the game', 'Sair do jogo')} className="pointer-events-auto grid h-10 w-10 shrink-0 place-items-center rounded-full bg-night/40 text-white backdrop-blur hover:bg-night/60">
          <X className="h-5 w-5" aria-hidden />
        </Link>
        <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5 text-white">
          <Hud label={tx('Trajet', 'Trip', 'Trajeto')} value={levelNo + 1} />
          <Hud label={tx('Parchemins', 'Scrolls', 'Pergaminhos')} value={`${scrolls}/${SCROLLS_PER_LEVEL}`} />
          <Hud label={tx('Vies', 'Lives', 'Vidas')} value={<span className="flex gap-0.5">{Array.from({ length: LIVES }, (_, i) => <Heart key={i} className={`h-3.5 w-3.5 ${i < lives ? 'fill-rose-500 text-rose-500' : 'text-white/30'}`} aria-hidden />)}</span>} />
          <Hud label={tx('Points', 'Points', 'Pontos')} value={progress.score + (phase === 'delivered' ? 0 : levelScore)} />
        </div>
        <div className="pointer-events-auto flex shrink-0 flex-col gap-1.5">
          <button type="button" onClick={toggleSound} aria-label={muted ? tx('Remettre le son', 'Sound on', 'Ligar o som') : tx('Couper le son', 'Sound off', 'Desligar o som')} className="grid h-10 w-10 place-items-center rounded-full bg-night/40 text-white backdrop-blur hover:bg-night/60">
            {muted ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
          </button>
          <button type="button" onClick={toggleFullscreen} aria-label={tx('Plein écran', 'Full screen', 'Ecrã inteiro')} className="grid h-10 w-10 place-items-center rounded-full bg-night/40 text-white backdrop-blur hover:bg-night/60">
            <Maximize2 className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      {toast && phase === 'play' && (
        <div className={`pointer-events-none absolute left-1/2 top-[calc(max(0.6rem,env(safe-area-inset-top))+3.6rem)] w-[min(92vw,26rem)] -translate-x-1/2 rounded-2xl px-4 py-2.5 text-center shadow-lift animate-fade-up ${toast.tone === 'bad' ? 'bg-rose-50 text-rose-900' : 'bg-white/95 text-night'}`}>
          <p className="text-xs font-bold uppercase tracking-[0.14em]">{toast.title}</p>
          <p className="mt-0.5 text-sm font-semibold">{toast.text}</p>
          {toast.note && <p className="mt-0.5 text-xs leading-snug opacity-80">{toast.note}</p>}
        </div>
      )}

      {/* Boutons pour le téléphone (marchent aussi à la souris). */}
      {phase === 'play' && (
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex gap-3">
            <PadButton label={tx('Aller à gauche', 'Go left', 'Ir para a esquerda')} onChange={(d) => press('left', d)}><ArrowLeft className="h-8 w-8" aria-hidden /></PadButton>
            <PadButton label={tx('Aller à droite', 'Go right', 'Ir para a direita')} onChange={(d) => press('right', d)}><ArrowRight className="h-8 w-8" aria-hidden /></PadButton>
          </div>
          <p className="mb-6 hidden text-center text-xs text-white/70 md:block">{tx('Clavier : flèches pour marcher, espace pour sauter', 'Keyboard: arrows to walk, space to jump', 'Teclado: setas para andar, espaço para saltar')}</p>
          <PadButton big label={tx('Sauter', 'Jump', 'Saltar')} onChange={(d) => press('jump', d)}><ArrowUp className="h-9 w-9" aria-hidden /></PadButton>
        </div>
      )}

      {phase === 'intro' && (
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('Jeu d’aventure · nom, paroisse et WhatsApp', 'Adventure game · name, parish and WhatsApp', 'Jogo de aventura · nome, paróquia e WhatsApp')}</p>
          <h1 className="mt-2 font-display text-2xl font-semibold leading-tight text-night">{title}</h1>
          <ViewCount path={PATH} record className="mt-1 justify-center" />
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            {tx(
              'Vous êtes un KCCiste chargé de porter le message de paroisse en paroisse. Marchez, sautez, ramassez les 3 parchemins du message et remettez-le à la paroisse qui l’attend.',
              'You are a KCCist sent to carry the message from parish to parish. Walk, jump, pick up the 3 scrolls of the message and hand it to the parish waiting for it.',
              'É um KCCista encarregado de levar a mensagem de paróquia em paróquia. Ande, salte, apanhe os 3 pergaminhos da mensagem e entregue-a à paróquia que a espera.',
            )}
          </p>
          <ul className="mt-3 space-y-1 text-left text-xs text-ink/65">
            <li>• {tx('Évitez les trous, les pierres qui roulent et les nuages de fausses paroles.', 'Avoid the holes, the rolling stones and the clouds of false words.', 'Evite os buracos, as pedras que rolam e as nuvens de palavras falsas.')}</li>
            <li>• {tx('Les lettres K, C, C rapportent des points.', 'The letters K, C, C give points.', 'As letras K, C, C dão pontos.')}</li>
            <li>• {tx('Votre voyage est gardé sur ce téléphone : vous reprenez où vous étiez.', 'Your journey is kept on this phone: you continue where you were.', 'A sua viagem fica guardada neste telefone: continua onde estava.')}</li>
          </ul>
          <div className="mt-4 rounded-2xl bg-mist p-3 text-sm text-night">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/55">{tx(`Trajet ${levelNo + 1}`, `Trip ${levelNo + 1}`, `Trajeto ${levelNo + 1}`)}</p>
            <p className="mt-0.5 font-semibold">{fromName} → {shortName(toName)}</p>
            {progress.delivered > 0 && <p className="mt-0.5 text-xs text-ink/60">{tx(`${progress.delivered} paroisse(s) visitée(s) · ${progress.score} points`, `${progress.delivered} parish(es) visited · ${progress.score} points`, `${progress.delivered} paróquia(s) visitada(s) · ${progress.score} pontos`)}</p>}
          </div>
          {player && (
            <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 text-sm text-ink/70">
              <UserRound className="h-4 w-4 text-gold-600" aria-hidden />
              <span><b className="text-night">{player.name}</b> · {ready ? player.parish : <span className="text-rose-600">{tx('paroisse et numéro WhatsApp à compléter', 'parish and WhatsApp number to complete', 'paróquia e número WhatsApp a completar')}</span>}</span>
              <button type="button" onClick={() => setAskPlayer(true)} className="font-semibold text-gold-700 underline-offset-4 hover:underline">{tx('changer', 'change', 'mudar')}</button>
            </p>
          )}
          <Button variant="gold" className="mt-4 w-full" icon={<Play className="h-4 w-4" aria-hidden />} onClick={() => start(levelNo)}>
            {progress.delivered > 0 ? tx('Continuer le voyage', 'Continue the journey', 'Continuar a viagem') : tx('Partir avec le message', 'Set off with the message', 'Partir com a mensagem')}
          </Button>
          {progress.delivered > 0 && (
            <button type="button" onClick={restartJourney} className="mt-2 text-xs font-semibold text-ink/55 hover:text-night">
              {tx('Recommencer depuis le premier trajet', 'Start again from the first trip', 'Recomeçar desde o primeiro trajeto')}
            </button>
          )}
          {progress.best > 0 && <p className="mt-2 text-xs text-ink/55">{tx(`Record : ${progress.best} points`, `Best: ${progress.best} points`, `Recorde: ${progress.best} pontos`)}</p>}
          <Link to="/jeux" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-night">
            {tx('Les autres jeux du site Je suis KCCiste', 'The other games of Je suis KCCiste', 'Os outros jogos do Je suis KCCiste')} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </Card>
      )}

      {phase === 'delivered' && (
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">{tx('Message remis !', 'Message delivered!', 'Mensagem entregue!')}</p>
          <p className="mt-1 text-sm text-ink/70">{tx(`La ${toName} a reçu le message :`, `The ${toName} has received the message:`, `A ${toName} recebeu a mensagem:`)}</p>
          <div className="mt-3 rounded-2xl bg-night p-4 text-center text-white">
            <ScrollText className="mx-auto h-6 w-6 text-gold-300" aria-hidden />
            <p className="mt-2 font-display text-xl font-semibold leading-snug text-gold-100">« {msgText} »</p>
            <p className="mt-1 text-xs text-white/70">{msgNote}</p>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tabular-nums text-night">+{levelScore} <span className="text-base text-ink/60">{tx('points', 'points', 'pontos')}</span></p>
          <p className="text-xs text-ink/60">{tx(`Total du voyage : ${progress.score} points · ${progress.delivered} paroisse(s)`, `Journey total: ${progress.score} points · ${progress.delivered} parish(es)`, `Total da viagem: ${progress.score} pontos · ${progress.delivered} paróquia(s)`)}</p>
          <Button variant="gold" className="mt-4 w-full" icon={<ArrowRight className="h-4 w-4" aria-hidden />} onClick={() => start(lv.index + 1)}>
            {tx(`Trajet suivant : vers ${shortName(nextTo)}`, `Next trip: to ${shortName(nextTo)}`, `Próximo trajeto: para ${shortName(nextTo)}`)}
          </Button>
          <GroupScoreShare text={shareText} />
        </Card>
      )}

      {askPlayer && (
        <DuelPlayerForm
          initial={player}
          onCancel={() => setAskPlayer(false)}
          onSave={(p) => {
            setPlayer(p);
            void saveGameContact('aventure-messager', p);
            setAskPlayer(false);
            if (phase === 'intro') { loadLevel(levelNo); game.current.phase = 'play'; setPhase('play'); }
          }}
        />
      )}

      {phase === 'over' && (
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-700">{tx('Plus de vies', 'No lives left', 'Sem vidas')}</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-night">{tx('Le message attend encore', 'The message is still waiting', 'A mensagem ainda espera')}</h2>
          <p className="mt-2 text-sm text-ink/70">{tx(`La ${toName} attend toujours le messager. Reprenez ce trajet depuis le début.`, `The ${toName} is still waiting for the messenger. Take this trip again from the start.`, `A ${toName} ainda espera o mensageiro. Retome este trajeto desde o início.`)}</p>
          <p className="mt-3 rounded-2xl bg-mist p-3 text-sm italic text-ink/80">
            {tx('« Ne te lasse pas : le chemin continue. »', '“Do not grow weary: the road goes on.”', '«Não te canses: o caminho continua.»')}
          </p>
          <Button variant="gold" className="mt-4 w-full" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={() => start(lv.index)}>
            {tx('Reprendre ce trajet', 'Retry this trip', 'Retomar este trajeto')}
          </Button>
          <Link to="/jeux" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-night">
            {tx('Les autres jeux', 'The other games', 'Os outros jogos')} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </Card>
      )}
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex overflow-y-auto bg-night-950/30 p-4">
      <div className="pointer-events-auto m-auto w-full max-w-sm rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">{children}</div>
    </div>
  );
}

function Hud({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-[3.6rem] rounded-2xl bg-night/45 px-2 py-1 text-center backdrop-blur">
      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/70">{label}</p>
      <div className="flex min-h-[1.25rem] items-center justify-center font-display text-base font-semibold leading-tight tabular-nums">{value}</div>
    </div>
  );
}

function PadButton({ children, label, onChange, big }: { children: ReactNode; label: string; onChange: (down: boolean) => void; big?: boolean }) {
  const [down, setDown] = useState(false);
  const set = (v: boolean) => { setDown(v); onChange(v); };
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); set(true); }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
      className={`grid touch-none place-items-center rounded-full border-2 border-white/40 text-white shadow-lift backdrop-blur transition ${big ? 'h-24 w-24' : 'h-[4.5rem] w-[4.5rem]'} ${down ? 'scale-95 bg-gold-500/80' : 'bg-night/55'}`}
    >
      {children}
    </button>
  );
}

// ——— Dessin ———

type G = {
  level: Level; player: Player; floaters: Floater[]; camX: number; w: number; h: number; scale: number; oy: number; scrolls: number; locale: Locale; frame: number;
};

function draw(ctx: CanvasRenderingContext2D, g: G, dpr: number, now: number) {
  const { w, h, scale, oy, camX, level: lv } = g;
  const sky = SKIES[lv.index % SKIES.length];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.75, sky.bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  if (sky.night) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 70; i++) {
      const sx = ((i * 97.3 - camX * scale * 0.05) % w + w) % w;
      const sy = (i * 53.7) % (h * 0.6);
      ctx.globalAlpha = 0.3 + 0.4 * Math.sin(now / 800 + i);
      ctx.fillRect(sx, sy, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
  }
  // Soleil ou lune.
  ctx.fillStyle = sky.sun;
  ctx.shadowColor = sky.sun;
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(w * 0.78, Math.max(70, oy + 50 * scale), 26 * Math.min(1.4, scale), 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Nuages qui passent.
  if (!sky.night) {
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 260 + now * 0.01 - camX * scale * 0.1) % (w + 300) + w + 300) % (w + 300) - 150;
      const cy = oy + (30 + (i % 3) * 40) * scale;
      cloud(ctx, cx, cy, 34 * Math.min(1.3, scale));
    }
  }
  // Collines en arrière-plan (deux plans, effet de profondeur).
  hills(ctx, w, h, oy + WORLD_H * scale * 0.55, camX * scale * 0.2, sky.hill1, 46 * scale, 0.006 / scale);
  hills(ctx, w, h, oy + WORLD_H * scale * 0.7, camX * scale * 0.45, sky.hill2, 34 * scale, 0.011 / scale);

  // Monde.
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, -camX * scale * dpr, oy * dpr);
  const viewL = camX - 40;
  const viewR = camX + w / scale + 40;
  const below = (h - oy) / scale + 10;

  for (const d of lv.decor) {
    if (d.x < viewL - 120 || d.x > viewR + 60) continue;
    if (d.kind === 'palm') palm(ctx, d.x, groundTop(d.ground), d.size, now);
    else if (d.kind === 'bush') bush(ctx, d.x, groundTop(d.ground), d.size);
    else parish(ctx, d.x, groundTop(d.ground), lv.from.name, false, now);
  }
  parish(ctx, lv.goalX - 2.5 * TILE, groundTop(lv.goalGround), lv.to.name, g.scrolls >= SCROLLS_PER_LEVEL, now);

  // La rivière au fond des trous.
  const waterY = WORLD_H - 14;
  ctx.fillStyle = '#2f6fb3';
  ctx.fillRect(viewL, waterY, viewR - viewL, below - waterY);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let xx = Math.floor(viewL / 24) * 24; xx < viewR; xx += 24) ctx.fillRect(xx + Math.sin(now / 400 + xx) * 4, waterY + 4 + Math.sin(now / 300 + xx * 0.3) * 1.5, 10, 2);

  for (const s of lv.solids) {
    if (s.x + s.w < viewL || s.x > viewR) continue;
    if (s.kind === 'ground') {
      ctx.fillStyle = '#9a6a45';
      ctx.fillRect(s.x, s.y, s.w, below - s.y);
      ctx.fillStyle = 'rgba(0,0,0,.08)';
      for (let yy = s.y + 18; yy < below; yy += 22) for (let xx = s.x + ((yy / 22) % 2) * 14; xx < s.x + s.w - 6; xx += 28) ctx.fillRect(xx, yy, 8, 4);
      ctx.fillStyle = '#4aa14f';
      ctx.fillRect(s.x, s.y, s.w, 8);
      ctx.fillStyle = '#3b8a40';
      ctx.fillRect(s.x, s.y + 8, s.w, 3);
    } else {
      ctx.fillStyle = s.kind === 'moving' ? '#c49643' : '#a0733f';
      roundRect(ctx, s.x, s.y, s.w, s.h, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      for (let xx = s.x + 12; xx < s.x + s.w; xx += 16) ctx.fillRect(xx, s.y + 2, 2, s.h - 4);
      if (s.kind === 'moving') { ctx.strokeStyle = '#F3E3BB'; ctx.lineWidth = 1.5; roundRect(ctx, s.x, s.y, s.w, s.h, 5); ctx.stroke(); }
    }
  }

  // Lettres K, C, C.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lv.tokens.forEach((t, i) => {
    if (t.taken || t.x < viewL || t.x > viewR) return;
    const bob = Math.sin(now / 300 + i) * 2;
    ctx.fillStyle = '#E5C680';
    ctx.beginPath();
    ctx.arc(t.x, t.y + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a77a2c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#0d1830';
    ctx.font = '700 11px "Plus Jakarta Sans Variable", system-ui, sans-serif';
    ctx.fillText(i % 3 === 0 ? 'K' : 'C', t.x, t.y + bob + 0.5);
  });

  // Parchemins du message.
  for (const s of lv.scrolls) {
    if (s.taken || s.x < viewL || s.x > viewR) continue;
    const bob = Math.sin(now / 260) * 3;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.shadowColor = '#fff3c4';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#f6e7c1';
    ctx.fillRect(-11, -8, 22, 16);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#c49643';
    roundRect(ctx, -14, -10, 5, 20, 2.5); ctx.fill();
    roundRect(ctx, 9, -10, 5, 20, 2.5); ctx.fill();
    ctx.fillStyle = 'rgba(13,24,48,.5)';
    for (let k = -4; k <= 4; k += 4) ctx.fillRect(-7, k - 0.6, 14, 1.2);
    ctx.restore();
  }

  for (const hz of lv.hazards) {
    if (hz.x + hz.w < viewL || hz.x > viewR) continue;
    if (hz.kind === 'stone') stone(ctx, hz);
    else rumor(ctx, hz, now);
  }

  messenger(ctx, g.player, now);

  ctx.font = '700 13px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.min(1, f.life / 20);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(13,24,48,.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
  ctx.arc(x + r * 0.6, y - r * 0.25, r * 0.55, 0, Math.PI * 2);
  ctx.arc(x + r * 1.2, y, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function hills(ctx: CanvasRenderingContext2D, w: number, h: number, base: number, offset: number, color: string, amp: number, freq: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 8; x += 8) {
    const t = (x + offset) * freq;
    ctx.lineTo(x, base - amp * (0.6 + 0.4 * Math.sin(t) + 0.25 * Math.sin(t * 2.7 + 1)));
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function palm(ctx: CanvasRenderingContext2D, x: number, gy: number, s: number, now: number) {
  const hgt = 90 * s;
  ctx.strokeStyle = '#7a5532';
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, gy);
  ctx.quadraticCurveTo(x + 10 * s, gy - hgt / 2, x + 4 * s, gy - hgt);
  ctx.stroke();
  const sway = Math.sin(now / 900 + x) * 0.08;
  ctx.fillStyle = '#2f8a3f';
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55 + sway;
    ctx.save();
    ctx.translate(x + 4 * s, gy - hgt);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(22 * s, 0, 24 * s, 5 * s, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function bush(ctx: CanvasRenderingContext2D, x: number, gy: number, s: number) {
  ctx.fillStyle = '#3e9447';
  ctx.beginPath();
  ctx.arc(x, gy - 8 * s, 12 * s, Math.PI, 0);
  ctx.arc(x + 14 * s, gy - 10 * s, 14 * s, Math.PI, 0);
  ctx.arc(x + 28 * s, gy - 7 * s, 10 * s, Math.PI, 0);
  ctx.fill();
}

/** Une paroisse : un bâtiment simple avec l’emblème KCC (sans croix ni symbole religieux). */
function parish(ctx: CanvasRenderingContext2D, x: number, gy: number, name: string, open: boolean, now: number) {
  const W = 5 * TILE;
  const H = 3.4 * TILE;
  ctx.fillStyle = '#f4ecdc';
  ctx.fillRect(x, gy - H, W, H);
  ctx.fillStyle = '#16285a';
  ctx.beginPath();
  ctx.moveTo(x - 10, gy - H);
  ctx.lineTo(x + W / 2, gy - H - 44);
  ctx.lineTo(x + W + 10, gy - H);
  ctx.closePath();
  ctx.fill();
  // Emblème KCC.
  ctx.fillStyle = '#E5C680';
  ctx.beginPath();
  ctx.arc(x + W / 2, gy - H - 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16285a';
  ctx.font = '800 8px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KCC', x + W / 2, gy - H - 15.5);
  // Fenêtres et porte.
  ctx.fillStyle = '#8fb7e8';
  ctx.fillRect(x + 14, gy - H + 22, 22, 18);
  ctx.fillRect(x + W - 36, gy - H + 22, 22, 18);
  ctx.fillStyle = open ? '#E5C680' : '#7a5532';
  if (open) { ctx.shadowColor = '#ffe9a8'; ctx.shadowBlur = 18 + Math.sin(now / 200) * 6; }
  roundRect(ctx, x + W / 2 - 15, gy - 46, 30, 46, 6);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Panneau avec le nom.
  const label = name.length > 34 ? `${name.slice(0, 33)}…` : name;
  ctx.font = '700 9px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  const tw = Math.max(W - 10, ctx.measureText(label).width + 14);
  ctx.fillStyle = '#16285a';
  roundRect(ctx, x + W / 2 - tw / 2, gy - H + 3, tw, 15, 4);
  ctx.fill();
  ctx.fillStyle = '#F3E3BB';
  ctx.fillText(label, x + W / 2, gy - H + 11);
}

function stone(ctx: CanvasRenderingContext2D, hz: Hazard) {
  const r = hz.w / 2;
  ctx.save();
  ctx.translate(hz.x + r, hz.y + r);
  ctx.rotate(hz.x / r);
  ctx.fillStyle = '#7b7f87';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#555a63';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(r * 0.3, r * 0.1);
  ctx.moveTo(-r * 0.1, r * 0.5); ctx.lineTo(r * 0.4, -r * 0.5);
  ctx.stroke();
  ctx.restore();
}

/** Nuage de fausse parole : gris, avec un éclair. */
function rumor(ctx: CanvasRenderingContext2D, hz: Hazard, now: number) {
  const x = hz.x;
  const y = hz.y;
  ctx.fillStyle = '#4b5263';
  ctx.beginPath();
  ctx.arc(x + 14, y + 20, 13, 0, Math.PI * 2);
  ctx.arc(x + 26, y + 12, 14, 0, Math.PI * 2);
  ctx.arc(x + 36, y + 21, 11, 0, Math.PI * 2);
  ctx.rect(x + 12, y + 18, 26, 14);
  ctx.fill();
  ctx.fillStyle = '#fda4af';
  ctx.font = '800 13px "Plus Jakarta Sans Variable", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?!', x + 24, y + 20);
  if (Math.sin(now / 180 + hz.spin) > 0.6) {
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 32); ctx.lineTo(x + 18, y + 40); ctx.lineTo(x + 25, y + 40); ctx.lineTo(x + 20, y + 49);
    ctx.stroke();
  }
}

/** Le messager : un KCCiste ordinaire, chemise blanche, pantalon bleu nuit, sacoche dorée. */
function messenger(ctx: CanvasRenderingContext2D, p: Player, now: number) {
  if (p.hurt > 0 && Math.floor(now / 90) % 2 === 0) return;
  const cx = p.x + PLAYER_W / 2;
  const top = p.y;
  ctx.save();
  ctx.translate(cx, top);
  ctx.scale(p.facing, 1);
  const swing = p.grounded ? Math.sin(p.walk * 2.2) * 0.6 : 0.5;
  // Jambes.
  ctx.strokeStyle = '#16285a';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  leg(ctx, 0, 19, swing);
  leg(ctx, 0, 19, -swing);
  // Corps (chemise blanche).
  ctx.fillStyle = '#fbfaf6';
  roundRect(ctx, -6.5, 9, 13, 12, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(13,24,48,.25)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // Bras.
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(Math.sin(-swing) * 7, 19 + (p.grounded ? 0 : -6));
  ctx.stroke();
  // Sacoche du message.
  ctx.strokeStyle = '#a77a2c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-5, 9); ctx.lineTo(5, 19);
  ctx.stroke();
  ctx.fillStyle = '#E5C680';
  roundRect(ctx, -10, 15, 8, 7, 2);
  ctx.fill();
  ctx.fillStyle = '#fbfaf6';
  ctx.fillRect(-9, 15.5, 6, 2);
  // Tête.
  ctx.fillStyle = '#6b4226';
  ctx.beginPath();
  ctx.arc(0, 4.5, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c130c';
  ctx.beginPath();
  ctx.arc(0, 2.8, 5.6, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(2.4, 3.8, 1.6, 1.6);
  ctx.restore();
}

function leg(ctx: CanvasRenderingContext2D, x: number, y: number, a: number) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(a) * 6, y + 10.5);
  ctx.stroke();
}
