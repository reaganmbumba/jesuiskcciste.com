import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, Copy, Maximize2, RotateCcw, Share2, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound } from '@/features/games/sounds';
import { PUBLIC_SITE_URL, WHATSAPP_GROUP_URL } from '@/config/site';
import { useI18n, type Locale } from '@/i18n';

/**
 * « Meilleurs vœux à vous tous ! » : le logo KCC en 3D, avec des flashs de lumière.
 * Chaque toucher fait tourner le logo, il s’enflamme et révèle un vœu pour 2027.
 * Après le dernier vœu : la bénédiction (Nombres 6:24-26) et le partage WhatsApp (?de=Nom).
 */

const PATH = '/meilleurs-voeux';
const YEAR = 2027;
const SHARE_IMAGE = '/images/meilleurs-voeux-2027-partage.jpg';
const LOGO = '/images/logo-kcc.svg';
const MAX_NAME = 40;
const LAYERS = 7;
const HALF_DEPTH = 11;
const GOLD = ['#FFF6D8', '#F6D65E', '#E7B42A', '#FFFFFF', '#F3CF55'];

type Tri = readonly [string, string, string];

/** Les vœux révélés un par un, à chaque flamme. */
const WISHES: Tri[] = [
  ['Que la flamme de la foi en l’Éternel Yawe brûle en vous toute l’année 2027.', 'May the flame of faith in the Eternal Yahweh burn in you all through 2027.', 'Que a chama da fé no Eterno Yawe arda em vós durante todo o ano de 2027.'],
  ['La paix dans vos foyers, vos familles et vos paroisses.', 'Peace in your homes, your families and your parishes.', 'Paz nos vossos lares, nas vossas famílias e nas vossas paróquias.'],
  ['La santé et la force pour chacun des 365 jours.', 'Health and strength for each of the 365 days.', 'Saúde e força para cada um dos 365 dias.'],
  ['Que vos projets, vos études et votre travail portent du fruit.', 'May your plans, your studies and your work bear fruit.', 'Que os vossos projetos, estudos e trabalho deem fruto.'],
  ['Restons unis, une seule famille KCC, fidèles à l’Éternel, un seul Dieu.', 'Let us stay united, one KCC family, faithful to the Eternal, the one God.', 'Fiquemos unidos, uma só família KCC, fiéis ao Eterno, um só Deus.'],
  ['Une année de joie et de reconnaissance devant l’Éternel.', 'A year of joy and thanksgiving before the Eternal.', 'Um ano de alegria e de gratidão diante do Eterno.'],
];

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; kind: 'flame' | 'spark' | 'burst'; color: string }
interface Star { x: number; y: number; r: number; t: number }

export function buildWishesUrl(from: string, locale: Locale): string {
  const q = new URLSearchParams();
  if (from) q.set('de', from);
  q.set('lang', locale);
  return `${PUBLIC_SITE_URL}${PATH}?${q.toString()}`;
}

export function buildWishesMessage(from: string, locale: Locale): string {
  const t = { fr: 0, en: 1, pt: 2 }[locale];
  const lines = [
    ['🎉 MEILLEURS VŒUX À VOUS TOUS ! 🎉', '🎉 BEST WISHES TO YOU ALL! 🎉', '🎉 VOTOS DE FELIZ ANO A TODOS! 🎉'][t],
    [`Touchez le logo KCC : il tourne, il s’enflamme et révèle mes vœux pour ${YEAR}.`, `Tap the KCC logo: it spins, bursts into flames and reveals my wishes for ${YEAR}.`, `Toque no logótipo KCC: ele gira, pega fogo e revela os meus votos para ${YEAR}.`][t],
    buildWishesUrl(from, locale),
    '',
    from ? [`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`][t] : '',
    'Je suis KCCiste · https://jesuiskcciste.com',
    [`Rejoignez le groupe WhatsApp : ${WHATSAPP_GROUP_URL}`, `Join the WhatsApp group: ${WHATSAPP_GROUP_URL}`, `Junte-se ao grupo WhatsApp: ${WHATSAPP_GROUP_URL}`][t],
  ];
  return lines.filter((l, i) => l || i === 3).join('\n');
}

const CSS = `
@keyframes mv-shine { 0% { background-position: 200% 50% } 100% { background-position: -200% 50% } }
@keyframes mv-strobe { 0%, 86%, 100% { filter: drop-shadow(0 0 10px rgba(246,214,94,.35)) } 90% { filter: drop-shadow(0 0 28px rgba(255,255,255,.95)) brightness(1.6) } 94% { filter: drop-shadow(0 0 14px rgba(246,214,94,.6)) } }
@keyframes mv-flash { 0% { opacity: .9 } 100% { opacity: 0 } }
@keyframes mv-pop { 0% { opacity: 0; transform: translateY(14px) scale(.92) } 100% { opacity: 1; transform: none } }
@keyframes mv-hint { 0%, 100% { transform: translateY(0); opacity: .75 } 50% { transform: translateY(-6px); opacity: 1 } }
@keyframes mv-ring { 0% { transform: translate(-50%, -50%) scale(.6); opacity: .9 } 100% { transform: translate(-50%, -50%) scale(1.9); opacity: 0 } }
.mv-title { background: linear-gradient(100deg, #E7B42A 0%, #F6D65E 30%, #FFFFFF 45%, #F6D65E 60%, #E7B42A 100%); background-size: 300% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: mv-shine 3.2s linear infinite, mv-strobe 4s ease-in-out infinite; }
.mv-flash { animation: mv-flash .55s ease-out forwards; }
.mv-pop { animation: mv-pop .6s cubic-bezier(.2,.9,.3,1.3) both; }
.mv-hint { animation: mv-hint 1.4s ease-in-out infinite; }
.mv-ring { animation: mv-ring .9s ease-out forwards; }
`;

export default function BestWishesPage() {
  const { locale, tx } = useI18n();
  const [params] = useSearchParams();
  const from = (params.get('de') ?? '').trim().slice(0, MAX_NAME);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoBoxRef = useRef<HTMLButtonElement>(null);
  const coinRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const motion = useRef({ rot: 0, target: 0, tiltX: 0, tiltY: 0, heat: 0, last: 0 });
  const parts = useRef<Particle[]>([]);
  const stars = useRef<Star[]>([]);
  const permAsked = useRef(false);

  const [step, setStep] = useState(0);
  const [flashKey, setFlashKey] = useState(0);
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);
  const [mine, setMine] = useState('');
  const done = step >= WISHES.length;

  usePageMeta({
    title: from ? tx(`${from} vous souhaite ses meilleurs vœux`, `${from} sends you best wishes`, `${from} deseja-lhe os melhores votos`) : tx('🎉 Meilleurs vœux à vous tous !', '🎉 Best wishes to you all!', '🎉 Votos de feliz ano a todos!'),
    description: tx(
      `Touchez le logo KCC : il tourne, s’enflamme et révèle des vœux pour ${YEAR}. Puis envoyez-le à vos proches sur WhatsApp.`,
      `Tap the KCC logo: it spins, bursts into flames and reveals wishes for ${YEAR}. Then send it to your loved ones on WhatsApp.`,
      `Toque no logótipo KCC: ele gira, pega fogo e revela votos para ${YEAR}. Depois envie-o aos seus no WhatsApp.`,
    ),
    image: SHARE_IMAGE,
  });

  /** Centre du logo dans le repère du canvas. */
  const logoCenter = () => {
    const box = logoBoxRef.current?.getBoundingClientRect();
    const wrap = wrapRef.current?.getBoundingClientRect();
    if (!box || !wrap) return { x: 0, y: 0, r: 100 };
    return { x: box.left - wrap.left + box.width / 2, y: box.top - wrap.top + box.height / 2, r: box.width / 2 };
  };

  const burst = (x: number, y: number, n: number, colors: string[], speed: number) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      const max = 50 + Math.random() * 40;
      parts.current.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, size: 1.5 + Math.random() * 2.2, kind: 'burst', color: colors[i % colors.length] });
    }
  };

  // Ciel étoilé, flammes, étincelles et feux d’artifice ; rotation du logo.
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0;
    let h = 0;
    const resize = () => {
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars.current = Array.from({ length: Math.round((w * h) / 5000) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + 0.3, t: Math.random() * 6 }));
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let nextShow = performance.now() + 900;
    const m = motion.current;
    const loop = (now: number) => {
      const dt = Math.min(48, now - (m.last || now)) / 16.67;
      m.last = now;

      // Logo : tourne vers sa cible, se balance doucement, suit le doigt ou le téléphone.
      m.rot += (m.target - m.rot) * 0.055 * dt;
      m.heat = Math.max(0, m.heat - 0.006 * dt);
      const sway = Math.sin(now / 1400) * 14;
      if (coinRef.current) {
        coinRef.current.style.transform = `rotateX(${(m.tiltX * 0.6).toFixed(2)}deg) rotateY(${(m.rot + sway + m.tiltY).toFixed(2)}deg)`;
      }
      if (glowRef.current) {
        const g = 10 + m.heat * 40;
        glowRef.current.style.filter = `drop-shadow(0 0 ${g.toFixed(0)}px rgba(255,${Math.round(200 - m.heat * 110)},40,${(0.35 + m.heat * 0.6).toFixed(2)}))`;
      }

      ctx.clearRect(0, 0, w, h);
      for (const s of stars.current) {
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(now / 900 + s.t);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Feu d’artifice d’ambiance, en haut et sur les côtés.
      if (now > nextShow) {
        nextShow = now + 900 + Math.random() * 1300;
        burst(w * (0.12 + Math.random() * 0.76), h * (0.08 + Math.random() * 0.3), 46, [GOLD[Math.floor(Math.random() * GOLD.length)], '#FFFFFF', '#F2B8A0', '#A9C1EA'], 3.2);
      }

      // Flammes autour du cercle et sur les lettres pendant que le logo brûle.
      if (m.heat > 0.01) {
        const c = logoCenter();
        const n = Math.round(m.heat * 16 * dt);
        for (let i = 0; i < n; i++) {
          const onRing = Math.random() < 0.7;
          const a = Math.random() * Math.PI * 2;
          const rr = onRing ? c.r * (0.86 + Math.random() * 0.1) : c.r * Math.random() * 0.55;
          const x = c.x + Math.cos(a) * rr * (onRing ? 1 : 1.25);
          const y = c.y + Math.sin(a) * rr * (onRing ? 1 : 0.45);
          const max = 30 + Math.random() * 35;
          parts.current.push({ x, y, vx: (Math.random() - 0.5) * 0.9, vy: -(1.2 + Math.random() * 2.4), life: max, max, size: 7 + Math.random() * 12 * (0.5 + m.heat), kind: 'flame', color: '' });
        }
        if (Math.random() < m.heat * 0.6) {
          const max = 40 + Math.random() * 30;
          parts.current.push({ x: c.x + (Math.random() - 0.5) * c.r * 1.6, y: c.y + (Math.random() - 0.5) * c.r, vx: (Math.random() - 0.5) * 2, vy: -(2 + Math.random() * 3), life: max, max, size: 1.6, kind: 'spark', color: '#FFE9A8' });
        }
      }

      ctx.globalCompositeOperation = 'lighter';
      const keep: Particle[] = [];
      for (const p of parts.current) {
        p.life -= dt;
        if (p.life <= 0) continue;
        const k = p.life / p.max;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'flame') {
          p.vx += (Math.random() - 0.5) * 0.2 * dt;
          p.vy -= 0.03 * dt;
          const size = p.size * (0.35 + k * 0.65);
          const hue = 12 + k * 38;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
          grad.addColorStop(0, `hsla(${hue + 10},100%,${62 + k * 30}%,${(0.55 * k).toFixed(3)})`);
          grad.addColorStop(0.5, `hsla(${hue},100%,50%,${(0.3 * k).toFixed(3)})`);
          grad.addColorStop(1, 'hsla(0,100%,40%,0)');
          ctx.globalAlpha = 1;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          p.vx *= 0.985;
          p.vy = p.vy * 0.985 + (p.kind === 'burst' ? 0.045 : 0.02) * dt;
          ctx.globalAlpha = Math.min(1, k * 1.4);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        keep.push(p);
      }
      parts.current = keep.length > 1800 ? keep.slice(-1800) : keep;
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      m.tiltY = Math.max(-30, Math.min(30, e.gamma)) * 0.9;
      m.tiltX = Math.max(-30, Math.min(30, e.beta - 45)) * -0.8;
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('deviceorientation', onOrient);
    };
  }, []);

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    motion.current.tiltY = ((e.clientX - r.left) / r.width - 0.5) * 40;
    motion.current.tiltX = ((e.clientY - r.top) / r.height - 0.5) * -30;
  };

  /** Toucher le logo : il tourne, flash, s’enflamme et révèle le vœu suivant. */
  const ignite = useCallback(() => {
    if (!permAsked.current) {
      permAsked.current = true;
      const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
      if (D?.requestPermission) void D.requestPermission().catch(() => undefined);
    }
    const m = motion.current;
    m.target = Math.round(m.target / 360) * 360 + 720;
    m.heat = 1;
    const c = logoCenter();
    burst(c.x, c.y, 110, GOLD, 5.5);
    setFlashKey((k) => k + 1);
    setStep((s) => {
      const next = Math.min(WISHES.length, s + 1);
      const finale = next === WISHES.length && s < WISHES.length;
      playSound(finale ? 'win' : 'crush', s);
      // Le téléphone vibre avec la flamme (plus fort au dernier vœu), s’il le permet.
      try { navigator.vibrate?.(finale ? [80, 60, 80, 60, 260] : [70, 40, 140]); } catch { /* non pris en charge */ }
      return next;
    });
  }, []);

  const replay = () => {
    setStep(0);
    motion.current.target += 360;
    wrapRef.current?.querySelector('[data-mv-top]')?.scrollIntoView({ behavior: 'smooth' });
  };

  const sender = mine || '';
  const message = buildWishesMessage(sender, locale);
  const shareUrl = buildWishesUrl(sender, locale);
  const onPrepare = (e: FormEvent) => {
    e.preventDefault();
    setMine(name.trim().slice(0, MAX_NAME));
  };
  const copy = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text: message });
        return;
      }
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* partage annulé */
    }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  const layers = Array.from({ length: LAYERS }, (_, i) => i);

  return (
    <div ref={wrapRef} onPointerMove={onMove} className="fixed inset-0 z-[55] h-[100dvh] w-screen overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#1b2d55_0%,#0b1427_55%,#050a17_100%)]">
      <style>{CSS}</style>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 block h-full w-full" aria-hidden />
      {flashKey > 0 && <div key={flashKey} className="mv-flash pointer-events-none absolute inset-0 z-30 bg-[radial-gradient(circle_at_50%_42%,rgba(255,250,230,.95),rgba(255,214,120,.35)_45%,transparent_75%)]" aria-hidden />}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link to="/" aria-label={tx('Retour au site', 'Back to the site', 'Voltar ao site')} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          <X className="h-5 w-5" aria-hidden />
        </Link>
        <button type="button" onClick={toggleFullscreen} aria-label={tx('Plein écran', 'Full screen', 'Ecrã inteiro')} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          <Maximize2 className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div className="relative z-20 h-full overflow-y-auto overscroll-contain">
        <div data-mv-top className="mx-auto flex min-h-full max-w-md flex-col items-center px-5 pb-10 pt-16 text-center text-white">
          {from && (
            <p className="mv-pop text-xs font-semibold uppercase tracking-[0.2em] text-gold-200/90">
              {tx(`${from} vous souhaite`, `${from} wishes you`, `${from} deseja-vos`)}
            </p>
          )}
          <h1 className="mt-1 font-display text-[2.15rem] font-bold leading-[1.1] sm:text-5xl">
            <span aria-hidden>🎉 </span>
            <span className="mv-title">{tx('MEILLEURS VŒUX À VOUS TOUS !', 'BEST WISHES TO YOU ALL!', 'VOTOS DE FELIZ ANO A TODOS!')}</span>
            <span aria-hidden> 🎉</span>
          </h1>
          <p className="mt-2 font-display text-xl font-semibold tracking-[0.3em] text-gold-200">{YEAR}</p>
          <p className="mv-pop mt-2 text-sm font-semibold text-white/85" style={{ animationDelay: '.3s' }}>
            {tx('À tous les membres du groupe « Je suis KCCiste »', 'To all the members of the “Je suis KCCiste” group', 'A todos os membros do grupo «Je suis KCCiste»')}
          </p>

          {/* Le logo KCC en relief : on le touche, il tourne et s’enflamme. */}
          <button
            ref={logoBoxRef}
            type="button"
            onClick={ignite}
            aria-label={tx('Toucher le logo KCC', 'Tap the KCC logo', 'Tocar no logótipo KCC')}
            className="relative mt-8 aspect-square w-[min(64vw,250px)] touch-manipulation select-none outline-none [-webkit-tap-highlight-color:transparent]"
          >
            {flashKey > 0 && <span key={`r${flashKey}`} className="mv-ring pointer-events-none absolute left-1/2 top-1/2 h-full w-full rounded-full border-4 border-gold-200/80" aria-hidden />}
            <div ref={glowRef} className="h-full w-full" style={{ perspective: '900px' }}>
            <div ref={coinRef} className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }}>
              <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle,#1d3366_0%,#0d1a36_70%)]" style={{ transform: 'translateZ(0px)' }} />
              <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle,#1d3366_0%,#0d1a36_70%)]" style={{ transform: 'rotateY(180deg)' }} />
              {layers.map((i) => (
                <img key={`f${i}`} src={LOGO} alt="" draggable={false} className="absolute inset-0 h-full w-full" style={{ transform: `translateZ(${HALF_DEPTH - i * 1.5}px)`, filter: i ? `brightness(${0.75 - i * 0.05})` : 'none' }} />
              ))}
              {layers.map((i) => (
                <img key={`b${i}`} src={LOGO} alt="" draggable={false} className="absolute inset-0 h-full w-full" style={{ transform: `rotateY(180deg) translateZ(${HALF_DEPTH - i * 1.5}px)`, filter: i ? `brightness(${0.75 - i * 0.05})` : 'none' }} />
              ))}
            </div>
            </div>
          </button>

          {/* Le vœu révélé par la dernière flamme. */}
          <div className="mt-6 min-h-[8.5rem] w-full">
            {step === 0 ? (
              <p className="mv-hint text-base font-semibold text-gold-100">
                <span aria-hidden>👆 </span>
                {tx('Touchez le logo KCC…', 'Tap the KCC logo…', 'Toque no logótipo KCC…')}
              </p>
            ) : (
              <div key={step} className="mv-pop rounded-3xl border border-gold-300/30 bg-white/[0.07] px-5 py-4 backdrop-blur">
                <p className="font-display text-lg leading-snug text-white">{tx(...WISHES[step - 1])}</p>
                {!done && (
                  <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-200/80">
                    {tx('Encore ! Touchez le logo', 'Again! Tap the logo', 'Outra vez! Toque no logótipo')}
                  </p>
                )}
              </div>
            )}
            <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
              {WISHES.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i < step ? 'w-5 bg-gold-300 shadow-[0_0_8px_rgba(246,214,94,.8)]' : 'w-1.5 bg-white/25'}`} />
              ))}
            </div>
          </div>

          {done && (
            <div className="mv-pop mt-4 w-full rounded-3xl border border-gold-300/40 bg-gradient-to-b from-white/[0.12] to-white/[0.04] px-5 py-5 backdrop-blur" style={{ animationDelay: '.4s' }}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-200">{tx('Paix à vous', 'Peace be with you', 'A paz esteja convosco')}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-white/90">
                {tx(
                  'Chers membres du groupe « Je suis KCCiste », merci pour chaque prière, chaque message et chaque vocal partagé cette année. Vous êtes notre famille. Entrons ensemble dans 2027, la main dans la main, le cœur rempli de reconnaissance envers l’Éternel.',
                  'Dear members of the “Je suis KCCiste” group, thank you for every prayer, every message and every voice note shared this year. You are our family. Let us enter 2027 together, hand in hand, our hearts full of thanksgiving to the Eternal.',
                  'Queridos membros do grupo «Je suis KCCiste», obrigado por cada oração, cada mensagem e cada áudio partilhado este ano. Vocês são a nossa família. Entremos juntos em 2027, de mãos dadas, com o coração cheio de gratidão ao Eterno.',
                )}
              </p>
              <p className="mt-3 font-display text-lg italic leading-relaxed text-white">
                {tx(
                  '« Que l’Éternel te bénisse et te garde ! Que l’Éternel fasse rayonner sa face sur toi et te soit favorable ! Que l’Éternel dirige son regard vers toi et t’accorde la paix ! »',
                  '“May the Eternal bless you and keep you! May the Eternal make His face shine upon you and be gracious to you! May the Eternal turn His face toward you and grant you peace!”',
                  '«Que o Eterno te abençoe e te guarde! Que o Eterno faça brilhar o seu rosto sobre ti e te seja favorável! Que o Eterno volte para ti o seu olhar e te dê a paz!»',
                )}
              </p>
              <p className="mt-2 text-sm text-gold-200/90">{tx('Nombres 6:24-26', 'Numbers 6:24-26', 'Números 6:24-26')}</p>
              <p className="mt-4 font-display text-2xl font-semibold text-gold-100">{tx(`Bonne année ${YEAR} !`, `Happy New Year ${YEAR}!`, `Feliz Ano Novo ${YEAR}!`)}</p>
              {from && <p className="mt-1 text-sm text-white/80">{tx(`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`)}</p>}
            </div>
          )}

          {/* Envoyer ses vœux à son tour. */}
          <form onSubmit={onPrepare} className="mt-8 w-full rounded-3xl bg-white/[0.06] p-4 text-left backdrop-blur">
            <p className="text-center text-sm font-semibold text-gold-100">{tx('Envoyez ces vœux à vos proches', 'Send these wishes to your loved ones', 'Envie estes votos aos seus')}</p>
            <label className="mt-3 block text-xs font-semibold text-white/70" htmlFor="mv-name">{tx('Votre nom', 'Your name', 'O seu nome')}</label>
            <div className="mt-1 flex gap-2">
              <input
                id="mv-name"
                value={name}
                maxLength={MAX_NAME}
                onChange={(e) => { setName(e.target.value); setMine(e.target.value.trim().slice(0, MAX_NAME)); }}
                placeholder={tx('Ex. : Famille Mbumba', 'E.g. The Mbumba family', 'Ex.: Família Mbumba')}
                className="min-w-0 flex-1 rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-gold-300 focus:outline-none"
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-3 py-3 text-sm font-bold text-white shadow-lg hover:brightness-110"
              >
                <Share2 className="h-4 w-4" aria-hidden /> WhatsApp
              </a>
              <button type="button" onClick={copy} className="flex items-center justify-center gap-2 rounded-2xl bg-white/15 px-3 py-3 text-sm font-bold text-white hover:bg-white/25">
                {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {copied ? tx('Copié !', 'Copied!', 'Copiado!') : tx('Partager', 'Share', 'Partilhar')}
              </button>
            </div>
            <p className="mt-2 break-all text-center text-[11px] text-white/45">{shareUrl}</p>
          </form>

          <button type="button" onClick={replay} className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white/85 hover:bg-white/20">
            <RotateCcw className="h-4 w-4" aria-hidden /> {tx('Revoir depuis le début', 'Watch again', 'Ver de novo')}
          </button>
          <p className="mt-6 text-xs text-white/50">
            Je suis KCCiste · <Link to="/" className="underline hover:text-white">jesuiskcciste.com</Link>
          </p>
          <div className="mt-2 text-white/40"><ViewCount /></div>
        </div>
      </div>
    </div>
  );
}
