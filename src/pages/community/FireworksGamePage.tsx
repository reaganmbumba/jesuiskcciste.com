import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ArrowRight, Heart, Maximize2, RotateCcw, Sparkles, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound, useSound } from '@/features/games/sounds';
import { FALSE_WORDS, LIVES, ROUND_SECONDS, TRUE_WORDS, type FireWord } from '@/content/jeu-feux-unicite';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { GroupScoreShare } from '@/features/games/GroupScoreShare';
import { Leaderboard, PlayerBadge, PlayerForm, usePlayer } from '@/features/games/GamePlayer';
import { saveScore } from '@/features/games/scores';
import { useI18n, type Locale } from '@/i18n';

const PATH = '/jeux/feux-unicite';
const BEST_KEY = 'kcc-feux-unicite-record';
const SHARE_IMAGE = '/images/jeux/feux-unicite-partage.jpg';
const COLORS = ['#F3E3BB', '#E5C680', '#C49643', '#7C9BD1', '#FFFFFF', '#A9C1EA'];

type Phase = 'intro' | 'play' | 'end';

interface Word { x: number; y: number; vy: number; w: number; h: number; phase: number; word: FireWord; truth: boolean; label: string }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
interface Floater { x: number; y: number; text: string; sub: string; note?: string; color: string; life: number; big: boolean }
interface Star { x: number; y: number; r: number; t: number }

function readBest(): number {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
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

/** « Feux d’artifice de l’unicité » : touchez les paroles vraies sur l’unicité de Dieu, elles éclatent en feu d’artifice. */
export default function FireworksGamePage() {
  const { tx, locale } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('intro');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [combo, setCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [best, setBest] = useState(readBest);
  const [shake, setShake] = useState(false);
  // Nom et paroisse demandés avant de jouer (sans compte) ; score enregistré en ligne à la fin.
  const [player, setPlayer] = usePlayer();
  const [askPlayer, setAskPlayer] = useState(false);
  const [boardKey, setBoardKey] = useState(0);
  const [saved, setSaved] = useState<'idle' | 'saving' | 'ok' | 'error'>('idle');
  const playerRef = useRef(player);
  playerRef.current = player;
  const { muted, toggle: toggleSound } = useSound();

  // État du jeu lu par la boucle d’animation (hors React pour rester fluide).
  const game = useRef({
    phase: 'intro' as Phase, words: [] as Word[], particles: [] as Particle[], floaters: [] as Floater[], stars: [] as Star[],
    w: 360, h: 480, start: 0, lastSpawn: 0, lastAuto: 0, score: 0, lives: LIVES, combo: 0, hits: 0, bestCombo: 0, mistakes: 0,
    locale: 'fr' as Locale, deckTrue: [] as FireWord[], deckFalse: [] as FireWord[],
  });
  game.current.locale = locale;

  const burst = useCallback((x: number, y: number, count: number, palette: string[], speed = 4) => {
    const g = game.current;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const s = speed * (0.45 + Math.random() * 0.75);
      const max = 50 + Math.random() * 40;
      g.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: max, max, color: palette[i % palette.length], size: 1.6 + Math.random() * 2 });
    }
  }, []);

  const nextWord = useCallback((truth: boolean): FireWord => {
    const g = game.current;
    const deck = truth ? 'deckTrue' : 'deckFalse';
    if (g[deck].length === 0) g[deck] = [...(truth ? TRUE_WORDS : FALSE_WORDS)].sort(() => Math.random() - 0.5);
    return g[deck].pop() as FireWord;
  }, []);

  // Taille du ciel et boucle d’animation.
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const g = game.current;
    const resize = () => {
      // Le jeu occupe tout l’écran du téléphone (ou de la fenêtre).
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.w = w;
      g.h = h;
      g.stars = Array.from({ length: Math.round((w * h) / 4200) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + 0.3, t: Math.random() * 6 }));
    };
    resize();
    window.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('resize', resize);
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(2, (now - last) / 16.67);
      last = now;
      const { w, h } = g;
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#050a17');
      sky.addColorStop(0.6, '#0d1830');
      sky.addColorStop(1, '#1b2d55');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (const s of g.stars) {
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(now / 700 + s.t);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Feux d’artifice automatiques avant et après la partie.
      if (g.phase !== 'play' && now - g.lastAuto > 900) {
        g.lastAuto = now;
        burst(w * (0.15 + Math.random() * 0.7), h * (0.15 + Math.random() * 0.35), 46, [COLORS[Math.floor(Math.random() * COLORS.length)], '#E5C680', '#fff'], 3.4);
      }

      if (g.phase === 'play') {
        const elapsed = (now - g.start) / 1000;
        const every = Math.max(640, 1400 - elapsed * 4.5);
        if (now - g.lastSpawn > every) {
          g.lastSpawn = now;
          const truth = Math.random() < 0.64;
          const word = nextWord(truth);
          const label = word.text[g.locale] ?? word.text.fr;
          const size = Math.round(Math.max(15, Math.min(22, Math.min(w, h) / 24)));
          ctx.font = `600 ${size}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
          const tw = Math.min(ctx.measureText(label).width + 30, w - 16);
          const x = 8 + Math.random() * Math.max(1, w - tw - 16);
          g.words.push({ x, y: h + 10, vy: (0.9 + Math.random() * 0.5 + elapsed / 200) * (h / 520), w: tw, h: size + 22, phase: Math.random() * 6, word, truth, label });
        }
      }

      // Paroles qui montent.
      for (const wd of g.words) {
        wd.y -= wd.vy * dt;
        const sway = Math.sin(now / 600 + wd.phase) * 6;
        const x = wd.x + sway;
        const size = wd.h - 22;
        ctx.save();
        ctx.shadowColor = 'rgba(229,198,128,.55)';
        ctx.shadowBlur = 16;
        const fill = ctx.createLinearGradient(x, wd.y, x, wd.y + wd.h);
        fill.addColorStop(0, 'rgba(42,69,115,.95)');
        fill.addColorStop(1, 'rgba(13,24,48,.95)');
        ctx.fillStyle = fill;
        roundRect(ctx, x, wd.y, wd.w, wd.h, wd.h / 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(229,198,128,.85)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Petite traînée d’étincelles sous la parole.
        ctx.fillStyle = 'rgba(243,227,187,.7)';
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(x + wd.w / 2 + Math.sin(now / 90 + k * 2) * 4, wd.y + wd.h + 6 + k * 7, 1.6 - k * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FCF8EE';
        ctx.font = `600 ${size}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(wd.label, x + wd.w / 2, wd.y + wd.h / 2 + 1, wd.w - 18);
        ctx.restore();
      }
      const before = g.words.length;
      const missedTrue = g.words.some((wd) => wd.y + wd.h < -10 && wd.truth);
      g.words = g.words.filter((wd) => wd.y + wd.h >= -10);
      if (before !== g.words.length && missedTrue && g.combo > 0) {
        g.combo = 0;
        setCombo(0);
      }

      // Particules.
      ctx.globalCompositeOperation = 'lighter';
      for (const p of g.particles) {
        p.vy += 0.045 * dt;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      g.particles = g.particles.filter((p) => p.life > 0);

      // Paroles écrites par le feu d’artifice.
      for (const f of g.floaters) {
        f.life -= dt;
        f.y -= 0.35 * dt;
        const a = Math.min(1, f.life / 40);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 18;
        ctx.fillStyle = f.color;
        const size = f.big ? Math.round(Math.max(24, Math.min(44, w / 14))) : Math.round(Math.max(15, Math.min(22, w / 24)));
        ctx.font = `600 ${size}px "Fraunces Variable", Georgia, serif`;
        const fx = w / 2;
        ctx.fillText(f.text, fx, f.y, w - 24);
        if (f.sub) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(252,248,238,.85)';
          ctx.font = `600 ${w < 420 ? 12 : 14}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
          ctx.fillText(f.sub, fx, f.y + size * 0.95, w - 24);
        }
        if (f.note) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(243,227,187,.9)';
          ctx.font = `500 ${w < 420 ? 12 : 14}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
          ctx.fillText(f.note, fx, f.y + size * 0.95 + (w < 420 ? 17 : 20), w - 16);
        }
        ctx.restore();
      }
      g.floaters = g.floaters.filter((f) => f.life > 0);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.visualViewport?.removeEventListener('resize', resize); ro.disconnect(); };
  }, [burst, nextWord]);

  const finish = useCallback(() => {
    const g = game.current;
    if (g.phase !== 'play') return;
    g.phase = 'end';
    g.words = [];
    setPhase('end');
    if (g.score > readBest()) {
      try { localStorage.setItem(BEST_KEY, String(g.score)); } catch { /* navigation privée */ }
      setBest(g.score);
    }
    playSound(g.hits >= 10 ? 'win' : 'lose');
    const p = playerRef.current;
    if (p && g.score > 0) {
      setSaved('saving');
      saveScore('feux-unicite', p, g.score, 1, { hits: g.hits, bestCombo: g.bestCombo })
        .then(() => setSaved('ok'))
        .catch(() => setSaved('error'))
        .finally(() => setBoardKey((k) => k + 1));
    } else {
      setSaved('idle');
    }
  }, []);

  // Chrono.
  useEffect(() => {
    if (phase !== 'play') return;
    const id = setInterval(() => {
      const left = Math.max(0, ROUND_SECONDS - Math.floor((performance.now() - game.current.start) / 1000));
      setTimeLeft(left);
      if (left === 0) finish();
    }, 250);
    return () => clearInterval(id);
  }, [phase, finish]);

  const start = () => {
    if (!playerRef.current) { setAskPlayer(true); return; }
    const g = game.current;
    Object.assign(g, { phase: 'play', words: [], floaters: [], start: performance.now(), lastSpawn: 0, score: 0, lives: LIVES, combo: 0, hits: 0, bestCombo: 0, mistakes: 0 });
    setPhase('play');
    setScore(0);
    setLives(LIVES);
    setCombo(0);
    setHits(0);
    setTimeLeft(ROUND_SECONDS);
    playSound('tap');
    
  };

  const onPointer = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const g = game.current;
    const pad = 10;
    const hit = g.phase === 'play'
      ? [...g.words].reverse().find((wd) => x >= wd.x - pad && x <= wd.x + wd.w + pad && y >= wd.y - pad && y <= wd.y + wd.h + pad)
      : undefined;
    if (!hit) {
      // Toucher le ciel lance un petit feu d’artifice, juste pour la joie.
      burst(x, y, 26, [COLORS[Math.floor(Math.random() * COLORS.length)], '#fff'], 2.6);
      playSound('tap');
      return;
    }
    g.words = g.words.filter((wd) => wd !== hit);
    const cx = hit.x + hit.w / 2;
    const cy = hit.y + hit.h / 2;
    const note = hit.word.note[g.locale] ?? hit.word.note.fr;
    if (hit.truth) {
      g.combo += 1;
      g.hits += 1;
      g.bestCombo = Math.max(g.bestCombo, g.combo);
      const mult = Math.min(5, g.combo);
      const pts = 10 * mult;
      g.score += pts;
      burst(cx, cy, 90, COLORS, 5.2);
      setTimeout(() => burst(cx + (Math.random() - 0.5) * 80, cy - 30, 50, ['#E5C680', '#FCF8EE', '#7C9BD1'], 3.6), 160);
      g.floaters.push({ x: cx, y: Math.max(40, cy - 20), text: hit.label, sub: `+${pts}${mult > 1 ? ` · ×${mult}` : ''}`, note, color: '#F3E3BB', life: 130, big: true });
      playSound('combo', Math.min(g.combo - 1, 6));
      setScore(g.score);
      setCombo(g.combo);
      setHits(g.hits);
    } else {
      g.combo = 0;
      g.lives -= 1;
      g.mistakes += 1;
      burst(cx, cy, 24, ['#fb7185', '#9ca3af', '#fecdd3'], 2.2);
      g.floaters.push({ x: cx, y: Math.max(40, cy - 10), text: note, sub: '', color: '#fda4af', life: 120, big: false });
      playSound('error');
      setCombo(0);
      setLives(g.lives);
      setShake(true);
      setTimeout(() => setShake(false), 340);
      if (g.lives <= 0) setTimeout(finish, 450);
    }
  };

  const title = tx('Feux d’artifice de l’unicité', 'Fireworks of the oneness of God', 'Fogo de artifício da unicidade');
  usePageMeta({
    title,
    description: tx(
      'Des paroles montent dans le ciel : touchez celles qui disent la vérité sur l’unicité de Dieu, elles éclatent en feu d’artifice. Évitez les fausses ! 3 minutes, score et partage WhatsApp.',
      'Words rise into the sky: tap the ones that tell the truth about the oneness of God and they burst into fireworks. Avoid the false ones! 3 minutes, score and WhatsApp sharing.',
      'Palavras sobem ao céu: toque nas que dizem a verdade sobre a unicidade de Deus e elas explodem em fogo de artifício. Evite as falsas! 3 minutos, pontuação e partilha no WhatsApp.',
    ),
    image: SHARE_IMAGE,
  });

  const g = game.current;
  const shareText = phase === 'end'
    ? tx(
      `J’ai fait ${score} points et ${hits} feux d’artifice au jeu « Feux d’artifice de l’unicité » ! L’Éternel est Un : un homme ne peut être Dieu. Et toi, sauras-tu reconnaître la vérité ?`,
      `I scored ${score} points and ${hits} fireworks in the game “Fireworks of the oneness of God”! The Eternal is One: a man cannot be God. And you, can you recognise the truth?`,
      `Fiz ${score} pontos e ${hits} fogos de artifício no jogo «Fogo de artifício da unicidade»! O Eterno é Um: um homem não pode ser Deus. E tu, saberás reconhecer a verdade?`,
    )
    : tx(
      'Touche les paroles vraies sur l’unicité de Dieu et fais éclater les feux d’artifice : L’Éternel est Un !',
      'Tap the true words about the oneness of God and set off the fireworks: the Eternal is One!',
      'Toca nas palavras verdadeiras sobre a unicidade de Deus e faz explodir o fogo de artifício: o Eterno é Um!',
    );

  // Pas de défilement de la page derrière le jeu en plein écran.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const toggleFullscreen = () => {
    const el = document.documentElement;
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void el.requestFullscreen?.().catch(() => { /* non pris en charge (iPhone) : la page occupe déjà l’écran */ });
  };

  return (
    <div ref={wrapRef} className={`fixed inset-0 z-[55] h-[100dvh] w-screen overflow-hidden bg-night-950 ${shake ? 'kcc-shake' : ''}`}>
      <canvas ref={canvasRef} onPointerDown={onPointer} className="absolute inset-0 block h-full w-full touch-none select-none" aria-label={title} />

      {/* Barre du haut : quitter, chrono, points, vies, record, son, plein écran. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-[max(0.6rem,env(safe-area-inset-top))] px-3">
        <Link to="/jeux" aria-label={tx('Quitter le jeu', 'Leave the game', 'Sair do jogo')} className="pointer-events-auto grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          <X className="h-5 w-5" aria-hidden />
        </Link>
        <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5 text-white">
          <Hud label={tx('Temps', 'Time', 'Tempo')} value={`${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, '0')}`} />
          <Hud label={tx('Points', 'Points', 'Pontos')} value={score} />
          <Hud label={tx('Vies', 'Lives', 'Vidas')} value={<span className="flex gap-0.5">{Array.from({ length: LIVES }, (_, i) => <Heart key={i} className={`h-3.5 w-3.5 ${i < lives ? 'fill-rose-500 text-rose-500' : 'text-white/30'}`} aria-hidden />)}</span>} />
          <Hud label={tx('Record', 'Best', 'Recorde')} value={best} />
        </div>
        <div className="pointer-events-auto flex shrink-0 flex-col gap-1.5">
          <button type="button" onClick={toggleSound} aria-label={muted ? tx('Remettre le son', 'Sound on', 'Ligar o som') : tx('Couper le son', 'Sound off', 'Desligar o som')} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
            {muted ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
          </button>
          <button type="button" onClick={toggleFullscreen} aria-label={tx('Plein écran', 'Full screen', 'Ecrã inteiro')} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
            <Maximize2 className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      {phase === 'play' && combo >= 2 && (
        <span key={combo} className="kcc-letter pointer-events-none absolute left-1/2 top-[calc(max(0.6rem,env(safe-area-inset-top))+3.5rem)] inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-gold-400/90 px-3 py-1 text-sm font-bold text-night shadow-glow">
          <Zap className="h-4 w-4" aria-hidden /> ×{Math.min(5, combo)}
        </span>
      )}

      {phase === 'intro' && (
        <div className="pointer-events-none absolute inset-0 flex overflow-y-auto p-4">
          <div className="pointer-events-auto m-auto w-full max-w-sm rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx(`${ROUND_SECONDS / 60} minutes · ${LIVES} vies · sans compte`, `${ROUND_SECONDS / 60} minutes · ${LIVES} lives · no account`, `${ROUND_SECONDS / 60} minutos · ${LIVES} vidas · sem conta`)}</p>
            <h1 className="mt-2 font-display text-2xl font-semibold leading-tight text-night">{title}</h1>
            <ViewCount path={PATH} record className="mt-1 justify-center" />
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              {tx(
                'Des paroles montent dans le ciel. Touchez celles qui disent la vérité sur l’unicité de Dieu : elles éclatent en feu d’artifice. Une parole fausse vous coûte une vie.',
                'Words rise into the sky. Tap the ones that tell the truth about the oneness of God: they burst into fireworks. A false word costs you a life.',
                'Palavras sobem ao céu. Toque nas que dizem a verdade sobre a unicidade de Deus: explodem em fogo de artifício. Uma palavra falsa custa uma vida.',
              )}
            </p>
            <p className="mt-2 text-xs text-ink/55">{tx('Bonnes réponses d’affilée : ×2, ×3… jusqu’à ×5. Touchez le ciel pour un petit feu d’artifice.', 'Right answers in a row: ×2, ×3… up to ×5. Tap the sky for a small firework.', 'Respostas certas seguidas: ×2, ×3… até ×5. Toque no céu para um pequeno fogo de artifício.')}</p>
            <div className="mt-4">{player && <PlayerBadge player={player} onChange={() => setAskPlayer(true)} />}</div>
            <Button variant="gold" className="w-full" icon={<Sparkles className="h-4 w-4" aria-hidden />} onClick={start}>
              {tx('Lancer les feux d’artifice', 'Launch the fireworks', 'Lançar o fogo de artifício')}
            </Button>
            <Leaderboard game="feux-unicite" refreshKey={boardKey} player={player} expandable className="mt-4 text-left !p-4" />
            <Link to="/jeux" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-night">
              {tx('Les autres jeux du site Je suis KCCiste', 'The other games of Je suis KCCiste', 'Os outros jogos do Je suis KCCiste')} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      )}

      {phase === 'end' && (
        <div className="pointer-events-none absolute inset-0 flex overflow-y-auto p-4">
          <div className="pointer-events-auto m-auto w-full max-w-sm rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">
              {lives <= 0 ? tx('Plus de vies !', 'No lives left!', 'Sem vidas!') : tx('Temps écoulé !', 'Time is up!', 'Tempo esgotado!')}
            </p>
            <p className="mt-1 font-display text-4xl font-semibold text-night tabular-nums">{score} <span className="text-lg text-ink/60">{tx('points', 'points', 'pontos')}</span></p>
            <p className="text-sm text-ink/70">
              {tx(`${hits} feux d’artifice · meilleure série ×${g.bestCombo}`, `${hits} fireworks · best streak ×${g.bestCombo}`, `${hits} fogos de artifício · melhor série ×${g.bestCombo}`)}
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
              {tx('« Quels que soient les miracles qu’il opère, un homme ne peut être Dieu. »', '“Whatever miracles he performs, a man cannot be God.”', '«Sejam quais forem os milagres que realize, um homem não pode ser Deus.»')}
              <span className="mt-1 block text-xs not-italic text-ink/55">{tx('Oracle du 15 avril 2003', 'Oracle of 15 April 2003', 'Oráculo de 15 de abril de 2003')}</span>
            </p>
            <Leaderboard game="feux-unicite" refreshKey={boardKey} player={player} expandable className="mt-3 text-left !p-4" />
            <GroupScoreShare text={shareText} />
            <Button variant="outline" className="mt-2 w-full" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={start}>
              {tx('Rejouer', 'Play again', 'Jogar de novo')}
            </Button>
            <Link to="/jeux/un-seul-dieu" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-night">
              {tx('Jouer aussi aux cartes « Un seul Dieu »', 'Also play the “One God” cards', 'Jogue também as cartas «Um só Deus»')} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      )}

      {askPlayer && (
        <div className="pointer-events-auto">
          <PlayerForm
            initial={player}
            onCancel={() => setAskPlayer(false)}
            onSave={(p) => { const first = !playerRef.current; setPlayer(p); playerRef.current = p; setAskPlayer(false); setBoardKey((k) => k + 1); if (first && phase !== 'play') start(); }}
          />
        </div>
      )}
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

