import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ArrowRight, Heart, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound } from '@/features/games/sounds';
import { SoundToggle } from '@/features/games/GamePlayer';
import { FALSE_WORDS, LIVES, ROUND_SECONDS, TRUE_WORDS, type FireWord } from '@/content/jeu-feux-unicite';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { ShareButtons, absoluteShareUrl, shareSignature } from '@/components/common/ShareButtons';
import { useI18n, type Locale } from '@/i18n';

const PATH = '/jeux/feux-unicite';
const BEST_KEY = 'kcc-feux-unicite-record';
const SHARE_IMAGE = '/images/jeux/feux-unicite-partage.jpg';
const COLORS = ['#F3E3BB', '#E5C680', '#C49643', '#7C9BD1', '#FFFFFF', '#A9C1EA'];

type Phase = 'intro' | 'play' | 'end';

interface Word { x: number; y: number; vy: number; w: number; h: number; phase: number; word: FireWord; truth: boolean; label: string }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
interface Floater { x: number; y: number; text: string; sub: string; color: string; life: number; big: boolean }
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
      const w = wrap.clientWidth;
      const h = Math.round(Math.min(window.innerHeight * 0.68, w * 1.3, 640));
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
        const every = Math.max(620, 1350 - elapsed * 13);
        if (now - g.lastSpawn > every) {
          g.lastSpawn = now;
          const truth = Math.random() < 0.64;
          const word = nextWord(truth);
          const label = word.text[g.locale] ?? word.text.fr;
          const size = w < 420 ? 15 : 17;
          ctx.font = `600 ${size}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
          const tw = Math.min(ctx.measureText(label).width + 30, w - 16);
          const x = 8 + Math.random() * Math.max(1, w - tw - 16);
          g.words.push({ x, y: h + 10, vy: (0.9 + Math.random() * 0.5 + elapsed / 70) * (h / 520), w: tw, h: size + 22, phase: Math.random() * 6, word, truth, label });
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
        const size = f.big ? (w < 420 ? 24 : 32) : (w < 420 ? 15 : 18);
        ctx.font = `600 ${size}px "Fraunces Variable", Georgia, serif`;
        const fx = w / 2;
        ctx.fillText(f.text, fx, f.y, w - 24);
        if (f.sub) {
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(252,248,238,.85)';
          ctx.font = `600 ${w < 420 ? 12 : 14}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
          ctx.fillText(f.sub, fx, f.y + size * 0.95, w - 24);
        }
        ctx.restore();
      }
      g.floaters = g.floaters.filter((f) => f.life > 0);

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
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
    const g = game.current;
    Object.assign(g, { phase: 'play', words: [], floaters: [], start: performance.now(), lastSpawn: 0, score: 0, lives: LIVES, combo: 0, hits: 0, bestCombo: 0, mistakes: 0 });
    setPhase('play');
    setScore(0);
    setLives(LIVES);
    setCombo(0);
    setHits(0);
    setTimeLeft(ROUND_SECONDS);
    playSound('tap');
    wrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      g.floaters.push({ x: cx, y: Math.max(40, cy - 20), text: hit.label, sub: `+${pts}${mult > 1 ? ` · ×${mult}` : ''} · ${note}`, color: '#F3E3BB', life: 110, big: true });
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
      'Des paroles montent dans le ciel : touchez celles qui disent la vérité sur l’unicité de Dieu, elles éclatent en feu d’artifice. Évitez les fausses ! 60 secondes, score et partage WhatsApp.',
      'Words rise into the sky: tap the ones that tell the truth about the oneness of God and they burst into fireworks. Avoid the false ones! 60 seconds, score and WhatsApp sharing.',
      'Palavras sobem ao céu: toque nas que dizem a verdade sobre a unicidade de Deus e elas explodem em fogo de artifício. Evite as falsas! 60 segundos, pontuação e partilha no WhatsApp.',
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
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent([shareText, absoluteShareUrl(PATH), '', shareSignature(locale)].join('\n'))}`;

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
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,560px)_1fr] lg:items-start">
          <div className="mx-auto w-full max-w-[560px]">
            <div className="mb-3 grid grid-cols-4 gap-2 text-center">
              <Stat label={tx('Temps', 'Time', 'Tempo')} value={`${timeLeft}s`} />
              <Stat label={tx('Points', 'Points', 'Pontos')} value={score} />
              <Stat label={tx('Vies', 'Lives', 'Vidas')} value={<span className="flex gap-0.5">{Array.from({ length: LIVES }, (_, i) => <Heart key={i} className={`h-4 w-4 sm:h-5 sm:w-5 ${i < lives ? 'fill-rose-500 text-rose-500' : 'text-night/20'}`} aria-hidden />)}</span>} />
              <Stat label={tx('Record', 'Best', 'Recorde')} value={best} />
            </div>

            <div ref={wrapRef} className={`relative overflow-hidden rounded-[1.6rem] shadow-lift ${shake ? 'kcc-shake' : ''}`}>
              <canvas ref={canvasRef} onPointerDown={onPointer} className="block w-full touch-none select-none" aria-label={title} />
              {phase === 'play' && combo >= 2 && (
                <span key={combo} className="kcc-letter pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-gold-400/90 px-3 py-1 text-sm font-bold text-night shadow-glow">
                  <Zap className="h-4 w-4" aria-hidden /> ×{Math.min(5, combo)}
                </span>
              )}

              {phase === 'intro' && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                  <div className="pointer-events-auto w-full max-w-sm rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx(`${ROUND_SECONDS} secondes · ${LIVES} vies`, `${ROUND_SECONDS} seconds · ${LIVES} lives`, `${ROUND_SECONDS} segundos · ${LIVES} vidas`)}</p>
                    <p className="mt-2 font-display text-2xl font-semibold leading-tight text-night">{tx('Faites éclater la vérité !', 'Make the truth shine!', 'Faça brilhar a verdade!')}</p>
                    <p className="mt-2 text-sm leading-relaxed text-ink/70">
                      {tx(
                        'Des paroles montent dans le ciel. Touchez celles qui disent la vérité sur l’unicité de Dieu : elles éclatent en feu d’artifice. Une parole fausse vous coûte une vie.',
                        'Words rise into the sky. Tap the ones that tell the truth about the oneness of God: they burst into fireworks. A false word costs you a life.',
                        'Palavras sobem ao céu. Toque nas que dizem a verdade sobre a unicidade de Deus: explodem em fogo de artifício. Uma palavra falsa custa uma vida.',
                      )}
                    </p>
                    <Button variant="gold" className="mt-4 w-full" icon={<Sparkles className="h-4 w-4" aria-hidden />} onClick={start}>
                      {tx('Lancer les feux d’artifice', 'Launch the fireworks', 'Lançar o fogo de artifício')}
                    </Button>
                  </div>
                </div>
              )}

              {phase === 'end' && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-y-auto p-4">
                  <div className="pointer-events-auto w-full max-w-sm rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">
                      {lives <= 0 ? tx('Plus de vies !', 'No lives left!', 'Sem vidas!') : tx('Temps écoulé !', 'Time is up!', 'Tempo esgotado!')}
                    </p>
                    <p className="mt-1 font-display text-4xl font-semibold text-night tabular-nums">{score} <span className="text-lg text-ink/60">{tx('points', 'points', 'pontos')}</span></p>
                    <p className="text-sm text-ink/70">
                      {tx(`${hits} feux d’artifice · meilleure série ×${g.bestCombo}`, `${hits} fireworks · best streak ×${g.bestCombo}`, `${hits} fogos de artifício · melhor série ×${g.bestCombo}`)}
                    </p>
                    {score >= best && score > 0 && <p className="mt-1 text-sm font-semibold text-emerald-700">{tx('Nouveau record !', 'New record!', 'Novo recorde!')}</p>}
                    <p className="mt-3 rounded-2xl bg-mist p-3 text-sm italic leading-relaxed text-ink/80">
                      {tx('« Quels que soient les miracles qu’il opère, un homme ne peut être Dieu. »', '“Whatever miracles he performs, a man cannot be God.”', '«Sejam quais forem os milagres que realize, um homem não pode ser Deus.»')}
                      <span className="mt-1 block text-xs not-italic text-ink/55">{tx('Oracle du 15 avril 2003', 'Oracle of 15 April 2003', 'Oráculo de 15 de abril de 2003')}</span>
                    </p>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,211,102,.9)] transition hover:-translate-y-0.5 hover:bg-[#1EBE5A]"
                    >
                      <WhatsAppGlyph className="h-5 w-5" />
                      {tx('Partager sur WhatsApp', 'Share on WhatsApp', 'Partilhar no WhatsApp')}
                    </a>
                    <Button variant="outline" className="mt-2 w-full" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={start}>
                      {tx('Rejouer', 'Play again', 'Jogar de novo')}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <SoundToggle />
              <p className="text-xs text-ink/60">{tx('Astuce : touchez le ciel pour lancer un petit feu d’artifice.', 'Tip: tap the sky to launch a small firework.', 'Dica: toque no céu para lançar um pequeno fogo de artifício.')}</p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="rounded-3xl bg-night-900 p-5 text-white shadow-soft">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-300"><Sparkles className="h-4 w-4" aria-hidden />{tx('Comment jouer', 'How to play', 'Como jogar')}</p>
              <ul className="mt-4 space-y-1.5 text-sm text-white/75">
                <li>{tx('• Touchez une parole VRAIE (« L’Éternel est Un ! ») : feu d’artifice et +10 points.', '• Tap a TRUE word (“The Eternal is One!”): fireworks and +10 points.', '• Toque numa palavra VERDADEIRA («O Eterno é Um!»): fogo de artifício e +10 pontos.')}</li>
                <li>{tx('• Enchaînez les bonnes réponses : ×2, ×3… jusqu’à ×5.', '• Chain right answers: ×2, ×3… up to ×5.', '• Encadeie respostas certas: ×2, ×3… até ×5.')}</li>
                <li>{tx('• Une parole FAUSSE (« Dieu est né un 25 décembre ») coûte une vie et montre la correction.', '• A FALSE word (“God was born on 25 December”) costs a life and shows the correction.', '• Uma palavra FALSA («Deus nasceu a 25 de dezembro») custa uma vida e mostra a correção.')}</li>
                <li>{tx(`• ${ROUND_SECONDS} secondes, de plus en plus vite. Chaque feu d’artifice affiche son verset ou son texte officiel.`, `• ${ROUND_SECONDS} seconds, faster and faster. Each firework shows its verse or official text.`, `• ${ROUND_SECONDS} segundos, cada vez mais rápido. Cada fogo de artifício mostra o seu versículo ou texto oficial.`)}</li>
              </ul>
            </div>
            <div className="rounded-3xl border border-night/[0.06] bg-white p-5 shadow-soft">
              <p className="mb-3 text-sm font-semibold text-night">{tx('Invitez vos amis à jouer', 'Invite your friends to play', 'Convide os seus amigos a jogar')}</p>
              <ShareButtons url={PATH} title={title} text={shareText} image={SHARE_IMAGE} showLabel={false} />
              <Link to="/jeux/un-seul-dieu" className="mt-4 flex items-center gap-2 text-sm font-semibold text-night hover:text-gold-700">
                {tx('Jouer aussi aux cartes « Un seul Dieu »', 'Also play the “One God” cards', 'Jogue também as cartas «Um só Deus»')} <ArrowRight className="h-4 w-4" aria-hidden />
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

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white px-1 py-2 shadow-soft">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/55">{label}</p>
      <div className="flex min-h-[1.75rem] items-center justify-center font-display text-xl font-semibold leading-tight text-night tabular-nums sm:text-2xl">{value}</div>
    </div>
  );
}

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3c-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.3Z" />
    </svg>
  );
}
