import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, Copy, Maximize2, RotateCcw, Share2, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ViewCount } from '@/features/views/ViewCount';
import { PUBLIC_SITE_URL, WHATSAPP_GROUP_URL } from '@/config/site';
import { useI18n, type Locale } from '@/i18n';
import { OFFICIAL_PARISHES } from '@/content/paroisses';
import { findVerse, type GiftVerse } from '@/content/coffrets';
import { Download } from 'lucide-react';

/**
 * « Meilleurs vœux à vous tous ! » : le logo KCC en 3D, avec des flashs de lumière.
 * Sous un ciel en plein écran (les lettres KCC, signes venus du ciel), chaque toucher fait tourner
 * le logo dans une lumière venue d’en haut et révèle un vœu pour 2027.
 * Après le dernier vœu : la bénédiction (Nombres 6:24-26) et le partage WhatsApp (?de=Nom).
 */

const PATH = '/meilleurs-voeux';
const YEAR = 2027;
const SHARE_IMAGE = '/images/meilleurs-voeux-2027-enveloppe.jpg';
const LOGO = '/images/logo-kcc.svg';
const MAX_NAME = 40;
const LAYERS = 7;
const HALF_DEPTH = 11;

type Tri = readonly [string, string, string];

/** Les vœux révélés un par un, à chaque toucher. */
const WISHES: Tri[] = [
  ['Que la lumière de l’Éternel Yawe éclaire votre chemin toute l’année 2027.', 'May the light of the Eternal Yahweh shine on your path all through 2027.', 'Que a luz do Eterno Yawe ilumine o vosso caminho durante todo o ano de 2027.'],
  ['La paix dans vos foyers, vos familles et vos paroisses.', 'Peace in your homes, your families and your parishes.', 'Paz nos vossos lares, nas vossas famílias e nas vossas paróquias.'],
  ['La santé et la force pour chacun des 365 jours.', 'Health and strength for each of the 365 days.', 'Saúde e força para cada um dos 365 dias.'],
  ['Que vos projets, vos études et votre travail portent du fruit.', 'May your plans, your studies and your work bear fruit.', 'Que os vossos projetos, estudos e trabalho deem fruto.'],
  ['Restons unis, une seule famille KCC, fidèles à l’Éternel, un seul Dieu.', 'Let us stay united, one KCC family, faithful to the Eternal, the one God.', 'Fiquemos unidos, uma só família KCC, fiéis ao Eterno, um só Deus.'],
  ['Une année de joie et de reconnaissance devant l’Éternel.', 'A year of joy and thanksgiving before the Eternal.', 'Um ano de alegria e de gratidão diante do Eterno.'],
];

/** Versets (Bible Torah (Tanakh)) pour l’année nouvelle : un par paroisse, selon son numéro. */
const PARISH_VERSES = ['psa 65:12', 'nom 6:24-26', 'lam 3:22-23', 'psa 121:7-8', 'gen 28:15', 'jos 1:9', 'pro 3:5-6', 'psa 128:2', 'esa 41:10', '1ch 16:34', '1sa 7:12', 'psa 116:12-13', 'psa 90:12', 'psa 103:2-3']
  .map((ref) => findVerse(ref))
  .filter((x): x is GiftVerse => !!x);
export const parishVerse = (n: number) => PARISH_VERSES[n % PARISH_VERSES.length];

/** Image 1080×1920 pour le statut WhatsApp : ciel, logo KCC, paroisse, verset. */
async function drawStatusImage(parishName: string, verse: GiftVerse, l: 0 | 1 | 2, from: string): Promise<Blob | null> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (!g) return null;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2b4d8f');
  sky.addColorStop(0.35, '#1a3268');
  sky.addColorStop(0.7, '#0e1d42');
  sky.addColorStop(1, '#070f24');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, 0, 0, W / 2, 0, 900);
  glow.addColorStop(0, 'rgba(255,240,205,.45)');
  glow.addColorStop(1, 'rgba(255,240,205,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = Math.random() * 0.8;
    g.fillStyle = Math.random() < 0.3 ? '#FFE7A8' : '#fff';
    g.beginPath();
    g.arc(Math.random() * W, Math.random() * H, Math.random() * 2.4 + 0.4, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  const img = new Image();
  img.src = LOGO;
  await new Promise((res) => { img.onload = res; img.onerror = res; });
  const halo = g.createRadialGradient(W / 2, 520, 120, W / 2, 520, 460);
  halo.addColorStop(0, 'rgba(255,248,225,.45)');
  halo.addColorStop(1, 'rgba(255,248,225,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, W, 1100);
  g.fillStyle = '#12285e';
  g.beginPath();
  g.arc(W / 2, 520, 250, 0, Math.PI * 2);
  g.fill();
  if (img.complete && img.naturalWidth) g.drawImage(img, W / 2 - 280, 240, 560, 560);
  g.textAlign = 'center';
  const wrap = (text: string, x: number, y: number, maxW: number, lh: number) => {
    const words = text.split(' ');
    let line = '';
    let yy = y;
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = t;
    }
    if (line) g.fillText(line, x, yy);
    return yy;
  };
  g.fillStyle = '#F6D65E';
  g.font = 'bold 92px Georgia, serif';
  g.fillText([`Bonne année ${YEAR} !`, `Happy New Year ${YEAR}!`, `Feliz Ano Novo ${YEAR}!`][l], W / 2, 930);
  g.fillStyle = '#FFFFFF';
  g.font = 'bold 64px Georgia, serif';
  let y = wrap(parishName, W / 2, 1040, 940, 74);
  g.fillStyle = 'rgba(255,240,205,.95)';
  g.font = 'italic 50px Georgia, serif';
  y = wrap(`« ${verse.text[l]} »`, W / 2, y + 130, 900, 66);
  g.fillStyle = '#F6D65E';
  g.font = '40px Arial, sans-serif';
  g.fillText(`${verse.book[l]} ${verse.place}`, W / 2, y + 80);
  if (from) {
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.font = '40px Arial, sans-serif';
    g.fillText([`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`][l], W / 2, y + 160);
  }
  g.fillStyle = 'rgba(255,255,255,.7)';
  g.font = '36px Arial, sans-serif';
  g.fillText('Je suis KCCiste · jesuiskcciste.com', W / 2, H - 90);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', 0.9));
}

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; kind: 'glint' | 'comet' | 'burst'; color: string }
interface Star { x: number; y: number; z: number; t: number }

export function buildWishesUrl(from: string, locale: Locale, parish?: number): string {
  const q = new URLSearchParams();
  if (parish) q.set('p', String(parish));
  if (from) q.set('de', from);
  q.set('lang', locale);
  q.set('v', '2');
  return `${PUBLIC_SITE_URL}${PATH}?${q.toString()}`;
}

export function buildWishesMessage(from: string, locale: Locale, parish?: number): string {
  const t = { fr: 0, en: 1, pt: 2 }[locale];
  const lines = [
    ['💌 *MEILLEURS VŒUX À VOUS TOUS !*', '💌 *BEST WISHES TO YOU ALL!*', '💌 *VOTOS DE FELIZ ANO A TODOS!*'][t],
    [`Vous avez reçu un message surprise pour ${YEAR}. Ouvrez l’enveloppe : le logo KCC en sort avec mes vœux.`, `You have received a surprise message for ${YEAR}. Open the envelope: the KCC logo comes out with my wishes.`, `Recebeu uma mensagem surpresa para ${YEAR}. Abra o envelope: o logótipo KCC sai com os meus votos.`][t],
    parish ? [`🎁 Pour : ${OFFICIAL_PARISHES.find((x) => x.n === parish)?.name ?? ''}`, `🎁 For: ${OFFICIAL_PARISHES.find((x) => x.n === parish)?.name ?? ''}`, `🎁 Para: ${OFFICIAL_PARISHES.find((x) => x.n === parish)?.name ?? ''}`][t] : '',
    ['👇 Ouvrez ici :', '👇 Open here:', '👇 Abra aqui:'][t],
    buildWishesUrl(from, locale, parish),
    '',
    from ? [`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`][t] : '',
    'Je suis KCCiste · https://jesuiskcciste.com',
    [`Rejoignez le groupe WhatsApp : ${WHATSAPP_GROUP_URL}`, `Join the WhatsApp group: ${WHATSAPP_GROUP_URL}`, `Junte-se ao grupo WhatsApp: ${WHATSAPP_GROUP_URL}`][t],
  ];
  return lines.filter((l, i) => l || i === 5).join('\n');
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
@keyframes mv-orbit { from { transform: rotateX(74deg) rotateZ(0deg) } to { transform: rotateX(74deg) rotateZ(360deg) } }
@keyframes mv-orbit2 { from { transform: rotateY(64deg) rotateZ(0deg) } to { transform: rotateY(64deg) rotateZ(-360deg) } }
.mv-orbit { position: absolute; inset: -12%; border-radius: 9999px; border: 2px dotted rgba(255,236,190,.75); animation: mv-orbit 12s linear infinite; }
.mv-orbit2 { position: absolute; inset: -20%; border-radius: 9999px; border: 1.5px dashed rgba(190,215,255,.45); animation: mv-orbit2 18s linear infinite; }
.mv-card { border: 1px solid transparent; background: linear-gradient(rgba(24,42,92,.62), rgba(10,20,48,.62)) padding-box, linear-gradient(135deg, rgba(246,214,94,.8), rgba(255,255,255,.18) 45%, rgba(246,214,94,.7)) border-box; box-shadow: 0 12px 40px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.12); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
@keyframes mv-flipin { 0% { opacity: 0; transform: rotateX(-100deg) translateZ(-60px) } 60% { opacity: 1; transform: rotateX(12deg) } 100% { opacity: 1; transform: none } }
.mv-flipin { transform-origin: 50% 0%; animation: mv-flipin .8s cubic-bezier(.2,.8,.3,1) both; }
.mv-orb { position: absolute; left: 50%; top: 50%; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 9999px; background: radial-gradient(circle closest-side, #ffffff 0%, #fff6dc 22%, rgba(255,232,170,.55) 45%, rgba(255,226,150,0) 100%); }
.mv-year { color: #F6D65E; text-shadow: 0 1px 0 #d9a92c, 0 2px 0 #c99a24, 0 3px 0 #b8891d, 0 4px 0 #a37817, 0 5px 0 #8d6611, 0 6px 10px rgba(0,0,0,.45), 0 0 24px rgba(255,220,140,.45); }
@keyframes mv-badge { 0%, 100% { transform: scale(1) } 50% { transform: scale(1.14) } }
@keyframes mv-envfloat { 0%, 100% { transform: translateY(0) rotateX(8deg) rotateY(-6deg) } 50% { transform: translateY(-10px) rotateX(4deg) rotateY(6deg) } }
@keyframes mv-envwiggle { 0%, 88%, 100% { rotate: 0deg } 91% { rotate: -4deg } 94% { rotate: 4deg } 97% { rotate: -2deg } }
.mv-env { position: relative; width: min(80vw, 330px); aspect-ratio: 1.42; transform-style: preserve-3d; animation: mv-envfloat 4s ease-in-out infinite, mv-envwiggle 3.2s ease-in-out infinite; }
.mv-env-back { position: absolute; inset: 0; border-radius: 18px; background: linear-gradient(160deg, #24407e, #0f1f47); border: 2px solid rgba(246,214,94,.75); box-shadow: 0 24px 50px rgba(0,0,0,.5), 0 0 40px rgba(255,236,190,.25); }
.mv-env-letter { position: absolute; left: 7%; right: 7%; top: 8%; bottom: 8%; border-radius: 12px; background: linear-gradient(#fffaf0, #f3e3bb); display: grid; place-items: center; transition: transform .8s cubic-bezier(.2,.9,.3,1.2) .45s; z-index: 2; box-shadow: 0 4px 14px rgba(0,0,0,.25); }
.mv-env-pocket { position: absolute; inset: 0; z-index: 3; pointer-events: none; }
.mv-env-flap { position: absolute; left: 0; right: 0; top: 0; height: 62%; transform-origin: 50% 0; transform-style: preserve-3d; z-index: 4; transition: transform .7s cubic-bezier(.4,0,.2,1), z-index 0s .35s; }
.mv-env-flap > div { position: absolute; inset: 0; clip-path: polygon(0 0, 100% 0, 50% 100%); backface-visibility: hidden; }
.mv-env-seal { position: absolute; left: 50%; top: 62%; width: 30%; aspect-ratio: 1; transform: translate(-50%, -50%); z-index: 5; border-radius: 9999px; background: radial-gradient(circle at 35% 30%, #fff1b8, #f6d65e 35%, #c99a24 75%, #8d6611); box-shadow: 0 6px 16px rgba(0,0,0,.45), inset 0 -3px 6px rgba(0,0,0,.25), 0 0 22px rgba(255,220,140,.6); display: grid; place-items: center; transition: transform .5s ease, opacity .5s ease; }
.mv-env-badge { position: absolute; right: -14px; top: -16px; z-index: 6; width: 52px; height: 52px; border-radius: 9999px; background: radial-gradient(circle at 35% 30%, #ff7a7a, #e53935 60%, #b71c1c); color: #fff; font-weight: 800; font-size: 26px; display: grid; place-items: center; box-shadow: 0 6px 14px rgba(0,0,0,.4); animation: mv-badge 1.1s ease-in-out infinite; transition: transform .3s ease, opacity .3s ease; }
.mv-env.is-opening { animation: none; transform: rotateX(6deg); }
.mv-env.is-opening .mv-env-flap { transform: rotateX(180deg); z-index: 1; }
.mv-env.is-opening .mv-env-seal { transform: translate(-50%, -160%) scale(.4); opacity: 0; }
.mv-env.is-opening .mv-env-badge { transform: scale(0); opacity: 0; }
.mv-env.is-opening .mv-env-letter { transform: translateY(-62%) scale(1.05); }
.mv-title-wrap { filter: drop-shadow(0 2px 14px rgba(255,220,140,.35)); }
`;

export default function BestWishesPage() {
  const { locale, tx } = useI18n();
  const [params] = useSearchParams();
  const from = (params.get('de') ?? '').trim().slice(0, MAX_NAME);
  // Cadeau d’une paroisse : ?p=<numéro dans la liste officielle>.
  const parish = OFFICIAL_PARISHES.find((x) => x.n === Number(params.get('p')));

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoBoxRef = useRef<HTMLButtonElement>(null);
  const coinRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const orbRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const finalRef = useRef<HTMLDivElement>(null);
  const motion = useRef({ rot: 0, target: 0, tiltX: 0, tiltY: 0, heat: 0, rain: 0, last: 0 });
  const parts = useRef<Particle[]>([]);
  const stars = useRef<Star[]>([]);
  const permAsked = useRef(false);

  const [step, setStep] = useState(0);
  const [env, setEnv] = useState<'closed' | 'opening' | 'open'>('closed');
  const [flashKey, setFlashKey] = useState(0);
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);
  const [mine, setMine] = useState('');
  const done = step >= WISHES.length;
  // Au dernier vœu : le message final remplit l’écran (on le fait défiler en vue).
  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => finalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 800);
    return () => window.clearTimeout(id);
  }, [done]);

  usePageMeta({
    title: from ? tx(`💌 ${from} vous a envoyé un message surprise. Ouvrez-le !`, `💌 ${from} sent you a surprise message. Open it!`, `💌 ${from} enviou-lhe uma mensagem surpresa. Abra-a!`) : tx('💌 Vous avez reçu un message surprise. Ouvrez-le !', '💌 You have received a surprise message. Open it!', '💌 Recebeu uma mensagem surpresa. Abra-a!'),
    description: tx(
      `Touchez le logo KCC : il tourne dans la lumière du ciel et révèle des vœux pour ${YEAR}. Puis envoyez-le à vos proches sur WhatsApp.`,
      `Tap the KCC logo: it spins in the light from heaven and reveals wishes for ${YEAR}. Then send it to your loved ones on WhatsApp.`,
      `Toque no logótipo KCC: ele gira na luz do céu e revela votos para ${YEAR}. Depois envie-o aos seus no WhatsApp.`,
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

  // Ciel plein écran : étoiles, nuages, étoiles filantes, lumière d’en haut ; rotation du logo.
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
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Étoiles en 3D : x, y entre -1 et 1, profondeur z entre 0 et 1.
      stars.current = Array.from({ length: Math.min(170, Math.round((w * h) / 2200)) }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), t: Math.random() * 6 }));
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let nextShow = performance.now() + 900;
    const dust = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: 0.15 + Math.random() * 0.35, r: 0.6 + Math.random() * 1.6, t: Math.random() * 6 }));
    // Images dessinées une seule fois (plus léger pour les téléphones) : nuage et rayons.
    const cloudImg = document.createElement('canvas');
    cloudImg.width = 128;
    cloudImg.height = 128;
    {
      const g2 = cloudImg.getContext('2d');
      if (g2) {
        const g = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, 'rgba(190,210,245,1)');
        g.addColorStop(1, 'rgba(190,210,245,0)');
        g2.fillStyle = g;
        g2.fillRect(0, 0, 128, 128);
      }
    }
    const raysImg = document.createElement('canvas');
    raysImg.width = 512;
    raysImg.height = 512;
    {
      const g2 = raysImg.getContext('2d');
      if (g2) {
        g2.translate(256, 256);
        for (let i = 0; i < 14; i++) {
          g2.rotate((Math.PI * 2) / 14);
          const rg = g2.createLinearGradient(0, 0, 256, 0);
          rg.addColorStop(0, 'rgba(255,246,215,1)');
          rg.addColorStop(1, 'rgba(255,246,215,0)');
          g2.fillStyle = rg;
          g2.beginPath();
          g2.moveTo(50, -4);
          g2.lineTo(256, -24);
          g2.lineTo(256, 24);
          g2.lineTo(50, 4);
          g2.closePath();
          g2.fill();
        }
      }
    }
    const clouds = Array.from({ length: 7 }, (_, i) => ({ x: Math.random() * w, y: h * (i < 4 ? 0.06 + Math.random() * 0.22 : 0.7 + Math.random() * 0.25), r: 90 + Math.random() * 120, v: 0.12 + Math.random() * 0.2, a: 0.05 + Math.random() * 0.05 }));
    const m = motion.current;
    const loop = (now: number) => {
      const dt = Math.min(48, now - (m.last || now)) / 16.67;
      m.last = now;

      // Logo : tourne vers sa cible, se balance doucement, suit le doigt ou le téléphone.
      m.rot += (m.target - m.rot) * 0.055 * dt;
      m.heat = Math.max(0, m.heat - 0.006 * dt);
      const sway = Math.sin(now / 1400) * 14;
      if (coinRef.current) coinRef.current.style.transform = `rotateY(${(m.rot + sway).toFixed(2)}deg)`;
      if (stageRef.current) stageRef.current.style.transform = `rotateX(${(m.tiltX * 0.6 - 8).toFixed(2)}deg) rotateY(${m.tiltY.toFixed(2)}deg)`;
      if (titleRef.current) titleRef.current.style.transform = `rotateX(${(m.tiltX * 0.35).toFixed(2)}deg) rotateY(${(m.tiltY * 0.35).toFixed(2)}deg)`;
      // Trois sphères de lumière en orbite autour du logo (devant puis derrière).
      const R = (logoBoxRef.current?.clientWidth ?? 220) * 0.6;
      orbRefs.current.forEach((o, k) => {
        if (!o) return;
        const a = now / (1500 - m.heat * 700) + (k * Math.PI * 2) / 3;
        o.style.transform = `translate3d(${(Math.cos(a) * R).toFixed(1)}px, ${(Math.sin(a) * R * 0.3 - R * 0.05).toFixed(1)}px, ${(Math.sin(a) * R).toFixed(1)}px)`;
      });

      ctx.clearRect(0, 0, w, h);
      m.rain = Math.max(0, m.rain - 0.0035 * dt);

      // Aurore douce qui ondule en haut du ciel.
      const aur: [string, number, number][] = [['127,179,255', 0.1, 0], ['181,156,255', 0.08, 2.1], ['255,231,168', 0.07, 4.2]];
      for (const [rgb, a, ph] of aur) {
        const base = h * (0.1 + ph * 0.012);
        const ag = ctx.createLinearGradient(0, base - 60, 0, base + 90);
        ag.addColorStop(0, `rgba(${rgb},0)`);
        ag.addColorStop(0.5, `rgba(${rgb},${a})`);
        ag.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.moveTo(0, base - 60);
        for (let x = 0; x <= w + 40; x += 40) ctx.lineTo(x, base + Math.sin(x / 90 + now / 2600 + ph) * 26 + Math.sin(x / 37 + now / 1700) * 8);
        ctx.lineTo(w, base + 90);
        ctx.lineTo(0, base + 90);
        ctx.closePath();
        ctx.fill();
      }

      // Lumière qui descend du ciel, toujours présente, plus forte quand on touche le logo.
      const c = logoCenter();
      const beam = 0.1 + m.heat * 0.55;
      const bw = c.r * (1.1 + m.heat * 0.5);
      const bg = ctx.createLinearGradient(0, 0, 0, c.y + c.r);
      bg.addColorStop(0, `rgba(255,250,232,${(beam * 0.9).toFixed(3)})`);
      bg.addColorStop(0.7, `rgba(255,236,190,${(beam * 0.45).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(c.x - bw * 0.35, 0);
      ctx.lineTo(c.x + bw * 0.35, 0);
      ctx.lineTo(c.x + bw, c.y + c.r);
      ctx.lineTo(c.x - bw, c.y + c.r);
      ctx.closePath();
      ctx.fill();
      const halo = ctx.createRadialGradient(c.x, c.y, c.r * 0.6, c.x, c.y, c.r * (1.6 + m.heat * 0.6));
      halo.addColorStop(0, `rgba(255,248,225,${(0.18 + m.heat * 0.45).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255,248,225,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r * (1.6 + m.heat * 0.6), 0, Math.PI * 2);
      ctx.fill();

      // Rayons de lumière qui tournent lentement derrière le logo.
      const rl = c.r * (2.4 + m.heat * 0.8);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(now / 9000);
      ctx.globalAlpha = 0.1 + m.heat * 0.22;
      ctx.drawImage(raysImg, -rl, -rl, rl * 2, rl * 2);
      ctx.restore();
      ctx.globalAlpha = 1;

      // Poussière d’or qui monte doucement.
      for (const d of dust) {
        d.y -= (d.v * dt) / h;
        if (d.y < -0.02) { d.y = 1.02; d.x = Math.random(); }
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(now / 700 + d.t);
        ctx.fillStyle = '#FFE7A8';
        ctx.beginPath();
        ctx.arc(d.x * w + Math.sin(now / 1800 + d.t) * 8, d.y * h, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Nuages légers qui passent.
      for (const cl of clouds) {
        cl.x += cl.v * dt;
        if (cl.x - cl.r > w) cl.x = -cl.r;
        ctx.globalAlpha = cl.a;
        ctx.drawImage(cloudImg, cl.x - cl.r, cl.y - cl.r * 0.38, cl.r * 2, cl.r * 0.76);
      }
      ctx.globalAlpha = 1;

      // Champ d’étoiles en profondeur : elles viennent lentement vers nous, et filent au toucher.
      const speed = (0.0009 + m.heat * 0.016) * dt;
      const fx = w * 0.55;
      const cx0 = w / 2 + m.tiltY * 3;
      const cy0 = h * 0.42 - m.tiltX * 3;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#fff';
      for (const st of stars.current) {
        const z0 = st.z;
        st.z -= speed;
        if (st.z <= 0.03) { st.z = 1; st.x = Math.random() * 2 - 1; st.y = Math.random() * 2 - 1; continue; }
        const sx = cx0 + (st.x / st.z) * fx;
        const sy = cy0 + (st.y / st.z) * fx;
        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) { st.z = 1; st.x = Math.random() * 2 - 1; st.y = Math.random() * 2 - 1; continue; }
        const size = Math.min(2.6, 0.35 + (1 - st.z) * 2.2);
        ctx.globalAlpha = Math.min(1, (1 - st.z) * 1.4) * (0.65 + 0.35 * Math.sin(now / 700 + st.t));
        if (m.heat > 0.25) {
          const px = cx0 + (st.x / z0) * fx;
          const py = cy0 + (st.y / z0) * fx;
          ctx.lineWidth = size;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else {
          ctx.fillRect(sx - size / 2, sy - size / 2, size, size);
        }
      }
      ctx.globalAlpha = 1;

      // Pluie d’étoiles filantes au dernier vœu.
      if (m.rain > 0.02 && Math.random() < m.rain * 0.5 * dt) {
        const max = 50;
        parts.current.push({ x: Math.random() * w * 0.9, y: -10 + Math.random() * h * 0.4, vx: 6 + Math.random() * 4, vy: 3 + Math.random() * 2.5, life: max, max, size: 1.6 + Math.random(), kind: 'comet', color: '#FFFFFF' });
      }
      if (m.rain > 0.02 && Math.random() < m.rain * dt) {
        const max = 90 + Math.random() * 60;
        parts.current.push({ x: Math.random() * w, y: -10, vx: (Math.random() - 0.5) * 0.4, vy: 1 + Math.random() * 1.6, life: max, max, size: 1 + Math.random() * 2, kind: 'glint', color: Math.random() < 0.5 ? '#FFFFFF' : '#FFE7A8' });
      }

      // Étoiles filantes de temps en temps.
      if (now > nextShow) {
        nextShow = now + 1600 + Math.random() * 2600;
        const max = 45;
        parts.current.push({ x: w * (0.1 + Math.random() * 0.6), y: h * (0.04 + Math.random() * 0.25), vx: 7 + Math.random() * 4, vy: 2.5 + Math.random() * 2, life: max, max, size: 1.8, kind: 'comet', color: '#FFFFFF' });
      }

      // Points de lumière qui descendent du ciel sur le logo quand on le touche.
      if (m.heat > 0.02) {
        const n = Math.round(m.heat * 6 * dt);
        for (let i = 0; i < n; i++) {
          const max = 60 + Math.random() * 50;
          parts.current.push({ x: c.x + (Math.random() - 0.5) * bw * 1.4, y: -10 + Math.random() * c.y * 0.6, vx: (Math.random() - 0.5) * 0.3, vy: 1.2 + Math.random() * 2, life: max, max, size: 1.2 + Math.random() * 2, kind: 'glint', color: Math.random() < 0.5 ? '#FFFFFF' : '#FFF0C2' });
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
        if (p.kind === 'comet') {
          ctx.globalAlpha = Math.min(1, k * 1.5);
          const tail = ctx.createLinearGradient(p.x, p.y, p.x - p.vx * 9, p.y - p.vy * 9);
          tail.addColorStop(0, 'rgba(255,255,255,.9)');
          tail.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = tail;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 9, p.y - p.vy * 9);
          ctx.stroke();
        } else if (p.kind === 'glint') {
          ctx.globalAlpha = Math.min(1, k * 1.3) * (0.6 + 0.4 * Math.sin(now / 120 + p.x));
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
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

  /** Toucher le logo : il tourne, flash de lumière venue du ciel, et le vœu suivant apparaît. */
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
    burst(c.x, c.y, 70, ['#FFFFFF', '#FFF6D8', '#F6D65E'], 4);
    setFlashKey((k) => k + 1);
    setStep((s) => {
      const next = Math.min(WISHES.length, s + 1);
      const finale = next === WISHES.length && s < WISHES.length;
      if (finale) m.rain = 1;
      // Le téléphone vibre avec la lumière (plus fort au dernier vœu), s’il le permet.
      try { navigator.vibrate?.(finale ? [80, 60, 80, 60, 260] : [70, 40, 140]); } catch { /* non pris en charge */ }
      return next;
    });
  }, []);

  /** Ouvrir l’enveloppe : le rabat s’ouvre, le sceau KCC saute, la lettre monte, puis la page apparaît. */
  const openEnvelope = () => {
    if (env !== 'closed') return;
    if (!permAsked.current) {
      permAsked.current = true;
      const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
      if (D?.requestPermission) void D.requestPermission().catch(() => undefined);
    }
    setEnv('opening');
    try { navigator.vibrate?.([60, 40, 120]); } catch { /* non pris en charge */ }
    window.setTimeout(() => {
      const m = motion.current;
      m.heat = 1;
      m.target += 720;
      setFlashKey((k) => k + 1);
      const wr = wrapRef.current?.getBoundingClientRect();
      if (wr) burst(wr.width / 2, wr.height * 0.45, 90, ['#FFFFFF', '#FFF6D8', '#F6D65E'], 5);
    }, 900);
    window.setTimeout(() => setEnv('open'), 1500);
  };

  /** Télécharge (ou partage) l’image de statut de la paroisse. */
  const saveStatus = async () => {
    if (!parish) return;
    const l = ({ fr: 0, en: 1, pt: 2 } as const)[locale];
    const blob = await drawStatusImage(parish.name, parishVerse(parish.n), l, from);
    if (!blob) return;
    const file = new File([blob], `bonne-annee-2027-${parish.n}.jpg`, { type: 'image/jpeg' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    } catch { /* partage annulé : on télécharge */ }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  const replay = () => {
    setStep(0);
    motion.current.target += 360;
    motion.current.rain = 0;
    wrapRef.current?.querySelector('[data-mv-top]')?.scrollIntoView({ behavior: 'smooth' });
  };

  const sender = mine || '';
  const message = buildWishesMessage(sender, locale, parish?.n);
  const shareUrl = buildWishesUrl(sender, locale, parish?.n);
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
    <div ref={wrapRef} onPointerMove={onMove} className="fixed inset-0 z-[55] h-[100dvh] w-screen overflow-hidden " style={{ background: 'radial-gradient(ellipse 70% 38% at 50% 0%, rgba(255,240,205,.38), transparent 70%), linear-gradient(180deg, #2b4d8f 0%, #1a3268 32%, #0e1d42 65%, #070f24 100%)' }}>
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

      {/* L’enveloppe fermée, avec le sceau KCC : on la touche pour ouvrir le message. */}
      {env !== 'open' && (
        <div className={`absolute inset-0 z-[25] flex flex-col items-center justify-center px-6 text-center text-white transition-opacity duration-500 ${env === 'opening' ? 'pointer-events-none opacity-0 [transition-delay:1050ms]' : ''}`}>
          <p className={`text-xs font-semibold uppercase tracking-[0.22em] text-gold-200 transition-opacity duration-300 ${env === 'opening' ? 'opacity-0' : ''}`}>
            {tx('Vous avez reçu', 'You have received', 'Recebeu')}
          </p>
          <h1 className={`mv-title-wrap mt-1 font-display text-3xl font-bold leading-tight transition-opacity duration-300 ${env === 'opening' ? 'opacity-0' : ''}`}>
            <span className="mv-title">{tx('un message surprise !', 'a surprise message!', 'uma mensagem surpresa!')}</span>
          </h1>
          {from && (
            <p className={`mt-1 text-sm text-white/85 transition-opacity duration-300 ${env === 'opening' ? 'opacity-0' : ''}`}>{tx(`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`)}</p>
          )}
          {parish && (
            <p className={`mt-3 rounded-full border border-gold-300/50 bg-gold-300/15 px-4 py-1.5 font-display text-lg font-bold text-gold-100 transition-opacity duration-300 ${env === 'opening' ? 'opacity-0' : ''}`}>
              {tx('Pour', 'For', 'Para')} : {parish.name}
            </p>
          )}
          <button
            type="button"
            onClick={openEnvelope}
            aria-label={tx('Ouvrir l’enveloppe', 'Open the envelope', 'Abrir o envelope')}
            className="mt-12 touch-manipulation outline-none [-webkit-tap-highlight-color:transparent]"
            style={{ perspective: '1000px' }}
          >
            <div className={`mv-env ${env === 'opening' ? 'is-opening' : ''}`}>
              <div className="mv-env-back" />
              <div className="mv-env-letter">
                <img src={LOGO} alt="" className="h-[58%] w-auto drop-shadow-[0_2px_6px_rgba(141,102,17,.5)]" draggable={false} />
              </div>
              <svg className="mv-env-pocket" viewBox="0 0 142 100" preserveAspectRatio="none" aria-hidden>
                <defs>
                  <linearGradient id="mvp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b4b8f" /><stop offset="1" stopColor="#14275a" /></linearGradient>
                </defs>
                <path d="M2 4 L71 58 L140 4 L140 92 Q140 98 134 98 L8 98 Q2 98 2 92 Z" fill="url(#mvp)" />
                <path d="M2 96 L60 50 M140 96 L82 50" stroke="rgba(246,214,94,.55)" strokeWidth="1" fill="none" />
              </svg>
              <div className="mv-env-flap">
                <div style={{ background: 'linear-gradient(180deg, #34589f, #1c3772)', borderTop: '2px solid rgba(246,214,94,.75)' }} />
                <div style={{ background: 'linear-gradient(180deg, #e9d7a8, #cdb37a)', transform: 'rotateX(180deg)' }} />
              </div>
              <div className="mv-env-seal">
                <img src={LOGO} alt="" className="h-[74%] w-[74%] [filter:brightness(.55)_sepia(1)_saturate(2)]" draggable={false} />
              </div>
              <span className="mv-env-badge" aria-hidden>1</span>
            </div>
          </button>
          <p className={`mv-hint mt-12 text-base font-semibold text-gold-100 transition-opacity duration-300 ${env === 'opening' ? 'opacity-0' : ''}`}>
            <span aria-hidden>👆 </span>
            {tx('Touchez l’enveloppe pour l’ouvrir', 'Tap the envelope to open it', 'Toque no envelope para o abrir')}
          </p>
        </div>
      )}

      <div className={`relative z-20 h-full overflow-y-auto overscroll-contain transition-opacity duration-700 ${env === 'open' ? '' : 'pointer-events-none opacity-0'}`}>
        <div data-mv-top className="mx-auto flex min-h-full max-w-md flex-col items-center px-5 pb-10 pt-16 text-center text-white" style={{ perspective: '800px' }}>
          {from && (
            <p className="mv-pop text-xs font-semibold uppercase tracking-[0.2em] text-gold-200/90">
              {tx(`${from} vous souhaite`, `${from} wishes you`, `${from} deseja-vos`)}
            </p>
          )}
          <div ref={titleRef} style={{ transformStyle: 'preserve-3d' }}>
          <h1 className={`mv-title-wrap mt-1 font-display font-bold leading-[1.1] transition-all duration-700 ${done ? "text-2xl" : "text-[2.15rem] sm:text-5xl"}`}>
            <span aria-hidden>🎉 </span>
            <span className="mv-title">{tx('MEILLEURS VŒUX À VOUS TOUS !', 'BEST WISHES TO YOU ALL!', 'VOTOS DE FELIZ ANO A TODOS!')}</span>
            <span aria-hidden> 🎉</span>
          </h1>
          <p className="mt-2 flex items-center justify-center gap-3 font-display font-semibold">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold-300/80" aria-hidden />
            <span aria-hidden className="text-sm text-gold-100">✦</span>
            <span className={`mv-year tracking-[0.12em] transition-all duration-700 ${done ? "text-3xl" : "text-5xl"}`}>{YEAR}</span>
            <span aria-hidden className="text-sm text-gold-100">✦</span>
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold-300/80" aria-hidden />
          </p>
          </div>
          <p className="mv-pop mt-2 text-sm font-semibold text-white/85" style={{ animationDelay: '.3s' }}>
            {parish
              ? tx(`À tous les membres · ${parish.name}`, `To all the members · ${parish.name}`, `A todos os membros · ${parish.name}`)
              : tx('À tous les membres du groupe « Je suis KCCiste »', 'To all the members of the “Je suis KCCiste” group', 'A todos os membros do grupo «Je suis KCCiste»')}
          </p>

          {/* Le logo KCC en relief : on le touche, il tourne dans la lumière du ciel. */}
          <button
            ref={logoBoxRef}
            type="button"
            onClick={ignite}
            aria-label={tx('Toucher le logo KCC', 'Tap the KCC logo', 'Tocar no logótipo KCC')}
            className={`relative aspect-square touch-manipulation transition-all duration-700 select-none outline-none [-webkit-tap-highlight-color:transparent] ${done ? "mt-4 w-[min(30vw,120px)]" : "mt-8 w-[min(64vw,250px)]"}`} 
          >
            {flashKey > 0 && <span key={`r${flashKey}`} className="mv-ring pointer-events-none absolute left-1/2 top-1/2 h-full w-full rounded-full border-4 border-gold-200/80" aria-hidden />}
            <div ref={glowRef} className="h-full w-full" style={{ perspective: '900px' }}>
            <div ref={stageRef} className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }}>
              <span className="mv-orbit pointer-events-none" aria-hidden />
              <span className="mv-orbit2 pointer-events-none" aria-hidden />
              {[0, 1, 2].map((k) => (
                <span key={k} ref={(el) => { orbRefs.current[k] = el; }} className="mv-orb pointer-events-none" aria-hidden />
              ))}
            <div ref={coinRef} className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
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
            </div>
          </button>

          {/* Le vœu révélé par le dernier toucher. */}
          <div className={done ? "hidden" : "mt-6 min-h-[8.5rem] w-full"}>
            {step === 0 ? (
              <p className="mv-hint text-base font-semibold text-gold-100">
                <span aria-hidden>👆 </span>
                {tx('Touchez le logo KCC…', 'Tap the KCC logo…', 'Toque no logótipo KCC…')}
              </p>
            ) : (
              <div key={step} className="mv-flipin mv-card rounded-3xl px-5 py-4">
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
            <div ref={finalRef} className="mv-pop mv-card mt-4 w-full rounded-3xl px-5 py-5" style={{ animationDelay: '.4s' }}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-200">{tx('Paix à vous', 'Peace be with you', 'A paz esteja convosco')}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-white/90">
                {parish ? tx(
                  'Chers frères et sœurs de la paroisse, merci pour votre fidélité cette année. Entrons ensemble dans 2027, le cœur rempli de reconnaissance envers l’Éternel.',
                  'Dear brothers and sisters of the parish, thank you for your faithfulness this year. Let us enter 2027 together, our hearts full of thanksgiving to the Eternal.',
                  'Queridos irmãos e irmãs da paróquia, obrigado pela vossa fidelidade este ano. Entremos juntos em 2027, com o coração cheio de gratidão ao Eterno.',
                ) : tx(
                  'Chers membres du groupe « Je suis KCCiste », merci pour chaque prière, chaque message et chaque vocal partagé cette année. Vous êtes notre famille. Entrons ensemble dans 2027, la main dans la main, le cœur rempli de reconnaissance envers l’Éternel.',
                  'Dear members of the “Je suis KCCiste” group, thank you for every prayer, every message and every voice note shared this year. You are our family. Let us enter 2027 together, hand in hand, our hearts full of thanksgiving to the Eternal.',
                  'Queridos membros do grupo «Je suis KCCiste», obrigado por cada oração, cada mensagem e cada áudio partilhado este ano. Vocês são a nossa família. Entremos juntos em 2027, de mãos dadas, com o coração cheio de gratidão ao Eterno.',
                )}
              </p>
              <p className={`mt-3 font-display italic leading-relaxed text-white ${parish ? "text-base" : "text-lg"}`}>
                {tx(
                  '« Que l’Éternel te bénisse et te garde ! Que l’Éternel fasse rayonner sa face sur toi et te soit favorable ! Que l’Éternel dirige son regard vers toi et t’accorde la paix ! »',
                  '“May the Eternal bless you and keep you! May the Eternal make His face shine upon you and be gracious to you! May the Eternal turn His face toward you and grant you peace!”',
                  '«Que o Eterno te abençoe e te guarde! Que o Eterno faça brilhar o seu rosto sobre ti e te seja favorável! Que o Eterno volte para ti o seu olhar e te dê a paz!»',
                )}
              </p>
              <p className="mt-2 text-sm text-gold-200/90">{tx('Nombres 6:24-26', 'Numbers 6:24-26', 'Números 6:24-26')}</p>
              {parish && (() => {
                const pv = parishVerse(parish.n);
                return (
                  <div className="mt-4 rounded-2xl bg-white/[0.06] px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-200">{tx('La parole pour votre paroisse en 2027', 'The word for your parish in 2027', 'A palavra para a vossa paróquia em 2027')}</p>
                    <p className="mt-2 font-display text-base italic leading-relaxed text-white">« {tx(...pv.text)} »</p>
                    <p className="mt-1 text-sm text-gold-200/90">{tx(...pv.book)} {pv.place}</p>
                    <button type="button" onClick={saveStatus} className="mt-3 inline-flex items-center gap-2 rounded-full bg-gold-300 px-4 py-2 text-sm font-bold text-night-950 hover:brightness-110">
                      <Download className="h-4 w-4" aria-hidden /> {tx('Image pour mon statut', 'Image for my status', 'Imagem para o meu estado')}
                    </button>
                  </div>
                );
              })()}
              <p className="mt-4 font-display text-2xl font-semibold text-gold-100">{tx(`Bonne année ${YEAR} !`, `Happy New Year ${YEAR}!`, `Feliz Ano Novo ${YEAR}!`)}</p>
              {parish && <p className="mt-1 font-display text-lg font-semibold text-gold-200">{parish.name}</p>}
              {from && <p className="mt-1 text-sm text-white/80">{tx(`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`)}</p>}
            </div>
          )}

          {/* Envoyer ses vœux à son tour. */}
          <form onSubmit={onPrepare} className="mv-card mt-8 w-full rounded-3xl p-4 text-left">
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
