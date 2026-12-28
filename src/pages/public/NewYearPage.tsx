import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Maximize2, PenLine, Share2, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ViewCount } from '@/features/views/ViewCount';
import { PUBLIC_SITE_URL, WHATSAPP_GROUP_URL } from '@/config/site';
import { useI18n, type Locale } from '@/i18n';

/**
 * Carte de vœux animée « Bonne année 2027 » : compte à rebours jusqu’à minuit
 * (heure de Kinshasa), feux d’artifice, et carte personnalisée à partager
 * sur WhatsApp (?de=Nom&pour=Nom).
 */

const PATH = '/bonne-annee';
const YEAR = 2027;
// Minuit le 1er janvier 2027 à Kinshasa (UTC+1).
const MIDNIGHT = Date.parse('2027-01-01T00:00:00+01:00');
const SHARE_IMAGE = '/images/bonne-annee-2027-partage.jpg';
const COLORS = ['#F3E3BB', '#E5C680', '#C49643', '#7C9BD1', '#FFFFFF', '#A9C1EA', '#F2B8A0'];
const MAX_NAME = 40;

interface Rocket { x: number; y: number; vy: number; tx: number; ty: number; color: string }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
interface Star { x: number; y: number; r: number; t: number }

const clean = (v: string | null) => (v ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

export function buildGreetingUrl(from: string, to: string, locale: Locale): string {
  const q = new URLSearchParams();
  if (from) q.set('de', from);
  if (to) q.set('pour', to);
  q.set('lang', locale);
  return `${PUBLIC_SITE_URL}${PATH}?${q.toString()}`;
}

export function buildShareMessage(from: string, to: string, locale: Locale): string {
  const url = buildGreetingUrl(from, to, locale);
  const t = { fr: 0, en: 1, pt: 2 }[locale];
  const hello = to ? [`${to}, `, `${to}, `, `${to}, `][t] : '';
  const lines = [
    [`${hello}${to ? 'j’ai' : 'J’ai'} une carte de vœux pour toi : Bonne et heureuse année ${YEAR} !`, `${hello}I have a greeting card for you: Happy New Year ${YEAR}!`, `${hello}${to ? 't' : 'T'}enho um cartão de votos para ti: Feliz Ano Novo ${YEAR}!`][t],
    ['Ouvre-la ici :', 'Open it here:', 'Abre-o aqui:'][t],
    url,
    '',
    from ? [`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`][t] : '',
    ['Je suis KCCiste · https://jesuiskcciste.com', 'Je suis KCCiste · https://jesuiskcciste.com', 'Je suis KCCiste · https://jesuiskcciste.com'][t],
    [`Rejoignez le groupe WhatsApp : ${WHATSAPP_GROUP_URL}`, `Join the WhatsApp group: ${WHATSAPP_GROUP_URL}`, `Junte-se ao grupo WhatsApp: ${WHATSAPP_GROUP_URL}`][t],
  ];
  return lines.filter((l, i) => l || i === 3).join('\n');
}

function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export default function NewYearPage() {
  const { tx, locale } = useI18n();
  const [params] = useSearchParams();
  const from = clean(params.get('de'));
  const to = clean(params.get('pour'));
  const now = useNow();
  const left = MIDNIGHT - now;
  const arrived = left <= 0;

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sky = useRef({ rockets: [] as Rocket[], particles: [] as Particle[], stars: [] as Star[], w: 360, h: 640, lastAuto: 0, intense: false });
  sky.current.intense = arrived || left < 60_000;

  const [editing, setEditing] = useState(false);
  const [formFrom, setFormFrom] = useState(from);
  const [formTo, setFormTo] = useState('');
  const [copied, setCopied] = useState(false);
  const [mine, setMine] = useState<{ from: string; to: string } | null>(null);

  const title = tx(`Bonne année ${YEAR}`, `Happy New Year ${YEAR}`, `Feliz Ano Novo ${YEAR}`);
  usePageMeta({
    title: from ? tx(`${from} vous souhaite une bonne année ${YEAR}`, `${from} wishes you a happy new year ${YEAR}`, `${from} deseja-lhe um feliz ano novo ${YEAR}`) : `🎆 ${title}`,
    description: tx(
      `Ouvrez cette carte de vœux animée : feux d’artifice, compte à rebours jusqu’à minuit et bénédiction pour l’année ${YEAR}. Écrivez votre nom et envoyez-la à vos proches sur WhatsApp.`,
      `Open this animated greeting card: fireworks, a countdown to midnight and a blessing for ${YEAR}. Write your name and send it to your loved ones on WhatsApp.`,
      `Abra este cartão de votos animado: fogo de artifício, contagem decrescente até à meia-noite e uma bênção para ${YEAR}. Escreva o seu nome e envie-o aos seus no WhatsApp.`,
    ),
    image: SHARE_IMAGE,
  });

  // Ciel, fusées et étincelles.
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const s = sky.current;
    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      s.w = w;
      s.h = h;
      s.stars = Array.from({ length: Math.round((w * h) / 4000) }, () => ({ x: Math.random() * w, y: Math.random() * h * 0.85, r: Math.random() * 1.3 + 0.3, t: Math.random() * 6 }));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(2, (t - last) / 16.67);
      last = t;
      const { w, h } = s;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#050a17');
      g.addColorStop(0.6, '#0d1830');
      g.addColorStop(1, '#1b2d55');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (const st of s.stars) {
        ctx.globalAlpha = 0.3 + 0.35 * Math.sin(t / 700 + st.t);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const every = reduce ? 2600 : s.intense ? 380 : 1100;
      if (t - s.lastAuto > every) {
        s.lastAuto = t;
        launch(w * (0.12 + Math.random() * 0.76), h * (0.12 + Math.random() * 0.35));
      }

      ctx.globalCompositeOperation = 'lighter';
      for (const r of s.rockets) {
        r.y += r.vy * dt;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(243,227,187,.35)';
        ctx.fillRect(r.x - 0.8, r.y, 1.6, 18);
      }
      const done = s.rockets.filter((r) => r.y <= r.ty);
      s.rockets = s.rockets.filter((r) => r.y > r.ty);
      for (const r of done) burst(r.x, r.y, r.color);

      for (const p of s.particles) {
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
      ctx.globalAlpha = 1;
      s.particles = s.particles.filter((p) => p.life > 0);
      raf = requestAnimationFrame(loop);
    };

    function launch(x: number, ty: number) {
      s.rockets.push({ x, y: s.h + 6, vy: -(6 + Math.random() * 3) * (s.h / 700), tx: x, ty, color: COLORS[Math.floor(Math.random() * COLORS.length)] });
    }
    function burst(x: number, y: number, color: string) {
      const n = 56 + Math.floor(Math.random() * 30);
      const speed = 3 + Math.random() * 2.2;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.2;
        const sp = speed * (0.5 + Math.random() * 0.6);
        const max = 55 + Math.random() * 40;
        s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: max, max, color: i % 4 === 0 ? '#FFFFFF' : color, size: 1.4 + Math.random() * 1.8 });
      }
    }
    (canvas as HTMLCanvasElement & { kccLaunch?: (x: number, y: number) => void }).kccLaunch = (x, y) => burst(x, y, COLORS[Math.floor(Math.random() * COLORS.length)]);

    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  const onSkyTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget as HTMLCanvasElement & { kccLaunch?: (x: number, y: number) => void };
    const rect = c.getBoundingClientRect();
    c.kccLaunch?.(e.clientX - rect.left, e.clientY - rect.top);
  };

  const countdown = useMemo(() => {
    const total = Math.max(0, Math.floor(left / 1000));
    return { d: Math.floor(total / 86400), h: Math.floor((total % 86400) / 3600), m: Math.floor((total % 3600) / 60), s: total % 60, total };
  }, [left]);

  // Sans nom saisi, on envoie une carte sans signature (pas celle de la personne qui l’a envoyée).
  const shareFrom = mine?.from ?? '';
  const shareTo = mine?.to ?? '';
  const message = buildShareMessage(shareFrom, shareTo, locale);
  const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setMine({ from: clean(formFrom), to: clean(formTo) });
    setEditing(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* presse-papiers indisponible */ }
  };

  const nativeShare = async () => {
    if (!navigator.share) return copy();
    try { await navigator.share({ title, text: message }); } catch { /* annulé */ }
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  const unit = (n: number, label: string) => (
    <div className="min-w-[3.6rem] rounded-2xl bg-white/10 px-2 py-1.5 text-center backdrop-blur">
      <p className="font-display text-2xl font-semibold tabular-nums leading-none text-gold-200">{String(n).padStart(2, '0')}</p>
      <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/60">{label}</p>
    </div>
  );

  return (
    <div ref={wrapRef} className="fixed inset-0 z-[55] h-[100dvh] w-screen overflow-hidden bg-night-950">
      <canvas ref={canvasRef} onPointerDown={onSkyTap} className="absolute inset-0 block h-full w-full touch-none select-none" aria-hidden />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link to="/" aria-label={tx('Retour au site', 'Back to the site', 'Voltar ao site')} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          <X className="h-5 w-5" aria-hidden />
        </Link>
        <button type="button" onClick={toggleFullscreen} aria-label={tx('Plein écran', 'Full screen', 'Ecrã inteiro')} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          <Maximize2 className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div className="pointer-events-none absolute inset-0 flex overflow-y-auto px-4 pb-6 pt-16">
        <div className="m-auto w-full max-w-md text-center text-white">
          {from && (
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-200/90 animate-fade-up">
              {tx(`${from} vous souhaite`, `${from} wishes you`, `${from} deseja-lhe`)}
            </p>
          )}
          {arrived ? (
            <>
              <h1 className="mt-2 font-display text-4xl font-semibold leading-tight drop-shadow-[0_0_18px_rgba(229,198,128,.45)] sm:text-5xl animate-fade-up">
                {tx('Bonne et heureuse année', 'Happy New Year', 'Feliz Ano Novo')}
              </h1>
              <p className="kcc-letter mt-1 font-display text-7xl font-semibold text-gold-300 drop-shadow-[0_0_28px_rgba(229,198,128,.6)] sm:text-8xl">{YEAR}</p>
            </>
          ) : countdown.total <= 10 ? (
            <>
              <p className="text-base font-semibold text-white/80">{tx(`Bientôt ${YEAR}…`, `${YEAR} is coming…`, `Quase ${YEAR}…`)}</p>
              <p key={countdown.s} className="kcc-letter font-display text-[9rem] font-semibold leading-none text-gold-300 drop-shadow-[0_0_30px_rgba(229,198,128,.7)]">{countdown.s}</p>
            </>
          ) : (
            <>
              <h1 className="mt-2 font-display text-4xl font-semibold leading-tight drop-shadow-[0_0_18px_rgba(229,198,128,.45)] sm:text-5xl animate-fade-up">
                {tx('Bonne année', 'Happy New Year', 'Feliz Ano Novo')}
              </h1>
              <p className="font-display text-7xl font-semibold text-gold-300 drop-shadow-[0_0_28px_rgba(229,198,128,.6)] sm:text-8xl">{YEAR}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{tx('Avant minuit (heure de Kinshasa)', 'Until midnight (Kinshasa time)', 'Até à meia-noite (hora de Kinshasa)')}</p>
              <div className="mt-2 flex justify-center gap-2">
                {countdown.d > 0 && unit(countdown.d, tx('jours', 'days', 'dias'))}
                {unit(countdown.h, tx('heures', 'hours', 'horas'))}
                {unit(countdown.m, tx('min', 'min', 'min'))}
                {unit(countdown.s, tx('sec', 'sec', 'seg'))}
              </div>
            </>
          )}

          <div className="pointer-events-auto mt-6 rounded-3xl bg-white/95 p-5 text-left text-ink shadow-lift animate-fade-up">
            <p className="font-display text-lg font-semibold text-night">
              {to && !mine ? `${to},` : tx('Chers frères et sœurs,', 'Dear brothers and sisters,', 'Queridos irmãos e irmãs,')}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">
              {tx(
                `Que l’Éternel te bénisse et te garde tout au long de l’année ${YEAR}. Qu’elle soit remplie de paix, de santé, de joie dans ta famille et de fidélité à l’Éternel notre Dieu.`,
                `May the Eternal bless you and keep you throughout ${YEAR}. May it be filled with peace, health, joy in your family and faithfulness to the Eternal our God.`,
                `Que o Eterno te abençoe e te guarde ao longo de ${YEAR}. Que seja cheio de paz, saúde, alegria na tua família e fidelidade ao Eterno nosso Deus.`,
              )}
            </p>
            <p className="mt-3 rounded-2xl bg-mist p-3 text-sm italic leading-relaxed text-ink/80">
              {tx('« Tu couronnes l’année de tes biens. »', '“You crown the year with your bounty.”', '«Tu coroas o ano com a tua bondade.»')}
              <span className="mt-1 block text-xs not-italic text-ink/55">{tx('Psaume 65:12', 'Psalm 65:11', 'Salmo 65:11')}</span>
            </p>
            {from && <p className="mt-3 text-right text-sm font-semibold text-night">{tx(`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`)}</p>}
            {mine && (
              <p className="mt-3 rounded-2xl bg-gold-50 p-3 text-xs text-ink/75">
                {tx('Votre carte est prête', 'Your card is ready', 'O seu cartão está pronto')}
                {mine.from ? tx(` : « de la part de ${mine.from} »`, `: “from ${mine.from}”`, `: «da parte de ${mine.from}»`) : ''}
                {mine.to ? tx(`, pour ${mine.to}`, `, for ${mine.to}`, `, para ${mine.to}`) : ''}.
                {' '}{tx('Envoyez-la maintenant :', 'Send it now:', 'Envie-o agora:')}
              </p>
            )}

            {editing ? (
              <form onSubmit={submit} className="mt-4 space-y-2">
                <label className="block text-xs font-semibold text-ink/70">
                  {tx('Votre nom', 'Your name', 'O seu nome')}
                  <input value={formFrom} onChange={(e) => setFormFrom(e.target.value)} maxLength={MAX_NAME} required autoFocus className="mt-1 w-full rounded-xl border border-ink/15 px-3 py-2 text-sm text-ink focus:border-gold-500 focus:outline-none" placeholder={tx('Ex. : Famille Mbumba', 'E.g. Mbumba family', 'Ex.: Família Mbumba')} />
                </label>
                <label className="block text-xs font-semibold text-ink/70">
                  {tx('Pour qui ? (facultatif)', 'For whom? (optional)', 'Para quem? (opcional)')}
                  <input value={formTo} onChange={(e) => setFormTo(e.target.value)} maxLength={MAX_NAME} className="mt-1 w-full rounded-xl border border-ink/15 px-3 py-2 text-sm text-ink focus:border-gold-500 focus:outline-none" placeholder={tx('Ex. : Maman Marie', 'E.g. Mama Marie', 'Ex.: Mamã Maria')} />
                </label>
                <button type="submit" className="w-full rounded-full bg-night px-4 py-2.5 text-sm font-semibold text-white hover:bg-night/90">
                  {tx('Préparer ma carte', 'Prepare my card', 'Preparar o meu cartão')}
                </button>
              </form>
            ) : (
              <div className="mt-4 space-y-2">
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95">
                  <Share2 className="h-4 w-4" aria-hidden /> {tx('Envoyer sur WhatsApp', 'Send on WhatsApp', 'Enviar no WhatsApp')}
                </a>
                <div className="flex gap-2">
                  <button type="button" onClick={() => { setFormFrom(mine?.from ?? ''); setFormTo(mine?.to ?? ''); setEditing(true); }} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-night/20 px-3 py-2 text-xs font-semibold text-night hover:bg-mist">
                    <PenLine className="h-4 w-4" aria-hidden /> {mine ? tx('Changer les noms', 'Change the names', 'Mudar os nomes') : tx('Ma carte avec mon nom', 'My card with my name', 'O meu cartão com o meu nome')}
                  </button>
                  <button type="button" onClick={() => void (typeof navigator.share === 'function' ? nativeShare() : copy())} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-night/20 px-3 py-2 text-xs font-semibold text-night hover:bg-mist">
                    {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                    {copied ? tx('Copié', 'Copied', 'Copiado') : tx('Copier / partager', 'Copy / share', 'Copiar / partilhar')}
                  </button>
                </div>
              </div>
            )}
            <div className="mt-3 flex items-center justify-between text-[11px] text-ink/50">
              <span>{tx('Touchez le ciel pour un feu d’artifice', 'Tap the sky for a firework', 'Toque no céu para um fogo de artifício')}</span>
              <ViewCount path={PATH} record />
            </div>
          </div>
          <p className="mt-3 text-xs text-white/60">Je suis KCCiste · jesuiskcciste.com</p>
        </div>
      </div>
    </div>
  );
}
