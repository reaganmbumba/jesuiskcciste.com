import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { AlarmClock, Briefcase, CalendarPlus, Check, Copy, Gift, GraduationCap, Heart, HeartHandshake, Home, Plane, Sparkles, Sprout, Sun, type LucideIcon, Maximize2, PenLine, RotateCcw, Share2, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound } from '@/features/games/sounds';
import { PUBLIC_SITE_URL, WHATSAPP_GROUP_URL } from '@/config/site';
import { useI18n, type Locale } from '@/i18n';

/**
 * Carte de vœux « Bonne année 2027 » en surprise :
 * 1. un cadeau en 3D tourne (on le fait pivoter du doigt ou en penchant le téléphone) ;
 * 2. il fait le têtu deux fois (petites blagues) puis s’ouvre en feu d’artifice ;
 * 3. « 2027 » en relief suit le doigt ou le téléphone, avec le compte à rebours
 *    jusqu’à minuit (heure de Kinshasa) et la carte à envoyer sur WhatsApp (?de=Nom&pour=Nom).
 */

const PATH = '/bonne-annee';
const YEAR = 2027;
// Minuit le 1er janvier 2027 à Kinshasa (UTC+1).
const MIDNIGHT = Date.parse('2027-01-01T00:00:00+01:00');
const SHARE_IMAGE = '/images/bonne-annee-2027-partage.jpg';
const GIFT_PHOTO = '/images/bonne-annee/photo-cadeau.jpg';
const COLORS = ['#F3E3BB', '#E5C680', '#C49643', '#7C9BD1', '#FFFFFF', '#A9C1EA', '#F2B8A0', '#9FE0C0'];
const MAX_NAME = 40;
const TAPS_TO_OPEN = 3;
const DEPTH_LAYERS = 14;

type Phase = 'gift' | 'opening' | 'open';
type Tri = readonly [string, string, string];

interface Rocket { x: number; y: number; vy: number; ty: number; color: string }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; rect: boolean; spin: number }
interface Star { x: number; y: number; r: number; t: number }

/** Petites notices humoristiques collées sur le cadeau (une au hasard). */
const GIFT_NOTES: Tri[] = [
  ['Contenu : 365 jours tout neufs, jamais utilisés. Mode d’emploi : avec l’Éternel.', 'Contents: 365 brand-new days, never used. Instructions: with the Eternal.', 'Conteúdo: 365 dias novinhos, nunca usados. Modo de usar: com o Eterno.'],
  ['Attention : ce cadeau ne contient pas de billets. Désolé pour ceux qui attendaient la « bonane » en argent.', 'Warning: this gift contains no banknotes. Sorry to those expecting their New Year money.', 'Atenção: este presente não traz notas. Desculpa a quem esperava o dinheirinho do Ano Novo.'],
  ['Les embouteillages de Kinshasa ne sont pas inclus dans ce cadeau.', 'Kinshasa traffic jams are not included in this gift.', 'Os engarrafamentos de Kinshasa não estão incluídos neste presente.'],
  ['Garantie : 12 mois. Les résolutions abandonnées en février ne sont pas remboursées.', 'Warranty: 12 months. Resolutions dropped in February are not refunded.', 'Garantia: 12 meses. Resoluções abandonadas em fevereiro não são reembolsadas.'],
  ['Fragile ! Contient de la joie, de la paix et un peu de patience pour la famille.', 'Fragile! Contains joy, peace and a little patience for the family.', 'Frágil! Contém alegria, paz e um pouco de paciência para a família.'],
];

/** Ce que dit le cadeau quand il refuse de s’ouvrir. */
const STUBBORN: Tri[] = [
  ['Hé ! Doucement, c’est fragile…', 'Hey! Gently, it’s fragile…', 'Ei! Devagar, é frágil…'],
  ['Encore une fois… avec la foi !', 'One more time… with faith!', 'Mais uma vez… com fé!'],
];

/** Petite blague révélée avec la carte. */
const AFTER_JOKES: Tri[] = [
  ['Le cadeau contient 365 jours. Les bonnes résolutions, c’est vous qui les fournissez.', 'The gift holds 365 days. The good resolutions are up to you.', 'O presente traz 365 dias. As boas resoluções ficam por sua conta.'],
  ['Le régime commence lundi. Quel lundi ? Ça, le cadeau ne le dit pas.', 'The diet starts on Monday. Which Monday? The gift won’t say.', 'A dieta começa na segunda. Qual segunda? O presente não diz.'],
  ['Si vous lisez ceci en 2027, vous êtes à l’heure. Sinon, la carte vous attend quand même.', 'If you read this in 2027, you’re on time. If not, the card still waits for you.', 'Se lê isto em 2027, chegou a tempo. Se não, o cartão espera por si na mesma.'],
];

const MAX_WORD = 240;
const MAX_WISHES = 3;

/** Les vœux que l’on choisit de mettre dans le cadeau (codes courts dans le lien). */
const WISHES: { code: string; icon: LucideIcon; label: Tri; text: Tri }[] = [
  { code: 'paix', icon: Sun, label: ['Paix', 'Peace', 'Paz'], text: ['La paix de l’Éternel dans ton cœur et dans ta maison, tous les jours de 2027.', 'The peace of the Eternal in your heart and your home, every day of 2027.', 'A paz do Eterno no teu coração e na tua casa, todos os dias de 2027.'] },
  { code: 'sante', icon: Heart, label: ['Santé', 'Health', 'Saúde'], text: ['Une santé solide : pas d’hôpital, pas de pharmacie, seulement des bonnes nouvelles.', 'Strong health: no hospital, no pharmacy, only good news.', 'Uma saúde forte: nada de hospital nem farmácia, só boas notícias.'] },
  { code: 'foi', icon: Sparkles, label: ['Foi', 'Faith', 'Fé'], text: ['Une foi ferme en l’Éternel, le Dieu unique, qui ne fléchit pas devant les épreuves.', 'A firm faith in the Eternal, the one God, that does not bend in trials.', 'Uma fé firme no Eterno, o Deus único, que não se dobra nas provações.'] },
  { code: 'famille', icon: Home, label: ['Famille', 'Family', 'Família'], text: ['Une famille unie, des repas joyeux et beaucoup de rires à la maison.', 'A united family, happy meals and lots of laughter at home.', 'Uma família unida, refeições alegres e muitas gargalhadas em casa.'] },
  { code: 'travail', icon: Briefcase, label: ['Travail', 'Work', 'Trabalho'], text: ['Un travail béni, des portes qui s’ouvrent et le fruit de tes efforts.', 'Blessed work, doors that open and the fruit of your efforts.', 'Um trabalho abençoado, portas que se abrem e o fruto do teu esforço.'] },
  { code: 'etudes', icon: GraduationCap, label: ['Études', 'Studies', 'Estudos'], text: ['La réussite dans tes études : de bonnes notes et la sagesse qui vient de l’Éternel.', 'Success in your studies: good marks and the wisdom that comes from the Eternal.', 'Sucesso nos estudos: boas notas e a sabedoria que vem do Eterno.'] },
  { code: 'mariage', icon: HeartHandshake, label: ['Foyer', 'Home life', 'Lar'], text: ['Un foyer heureux : la patience, le respect et l’amour qui grandissent chaque jour.', 'A happy home: patience, respect and love that grow every day.', 'Um lar feliz: paciência, respeito e amor que crescem cada dia.'] },
  { code: 'prosperite', icon: Sprout, label: ['Prospérité', 'Prosperity', 'Prosperidade'], text: ['La prospérité : que ce que tu sèmes en 2027 donne une belle récolte.', 'Prosperity: may what you sow in 2027 bring a fine harvest.', 'Prosperidade: que o que semeares em 2027 dê uma bela colheita.'] },
  { code: 'voyage', icon: Plane, label: ['Voyages', 'Travels', 'Viagens'], text: ['Des voyages en sécurité, et toujours le chemin du retour à la maison.', 'Safe travels, and always the way back home.', 'Viagens em segurança, e sempre o caminho de volta a casa.'] },
];
const DEFAULT_WISHES = ['paix', 'sante', 'foi'];

export interface Greeting { from: string; to: string; wishes: string[]; word: string }

const parseWishes = (v: string | null) => (v ?? '').split(',').filter((c) => WISHES.some((w) => w.code === c)).filter((c, i, a) => a.indexOf(c) === i).slice(0, MAX_WISHES);
const cleanWord = (v: string | null) => (v ?? '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_WORD);

const clean = (v: string | null) => (v ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
const pickOne = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

export function buildGreetingUrl({ from, to, wishes, word }: Greeting, locale: Locale): string {
  const q = new URLSearchParams();
  if (from) q.set('de', from);
  if (to) q.set('pour', to);
  if (wishes.length) q.set('voeux', wishes.join(','));
  if (word) q.set('mot', word);
  q.set('lang', locale);
  return `${PUBLIC_SITE_URL}${PATH}?${q.toString()}`;
}

export function buildShareMessage(g: Greeting, locale: Locale): string {
  const { from, to } = g;
  const url = buildGreetingUrl(g, locale);
  const t = { fr: 0, en: 1, pt: 2 }[locale];
  const hello = to ? `${to}, ` : '';
  const lines = [
    [`${hello}${to ? 'j’ai' : 'J’ai'} un cadeau surprise pour toi pour la nouvelle année ${YEAR} !`, `${hello}I have a surprise gift for you for the New Year ${YEAR}!`, `${hello}${to ? 't' : 'T'}enho um presente surpresa para ti para o Ano Novo ${YEAR}!`][t],
    ['Ouvre-le ici (attention, il est un peu têtu) :', 'Open it here (careful, it’s a bit stubborn):', 'Abre-o aqui (cuidado, é um pouco teimoso):'][t],
    url,
    ['Mets l’alarme sur la carte : à minuit, ton téléphone te rappellera de l’ouvrir !', 'Set the alarm on the card: at midnight, your phone will remind you to open it!', 'Põe o alarme no cartão: à meia-noite, o teu telemóvel lembra-te de o abrir!'][t],
    '',
    from ? [`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`][t] : '',
    'Je suis KCCiste · https://jesuiskcciste.com',
    [`Rejoignez le groupe WhatsApp : ${WHATSAPP_GROUP_URL}`, `Join the WhatsApp group: ${WHATSAPP_GROUP_URL}`, `Junte-se ao grupo WhatsApp: ${WHATSAPP_GROUP_URL}`][t],
  ];
  return lines.filter((l, i) => l || i === 4).join('\n');
}

/** Rappel à minuit (heure de Kinshasa) : événement d’agenda avec alarme et lien de la carte. */
const EVENT_START = '20261231T230000Z';
const EVENT_END = '20261231T231500Z';

function reminderTexts(locale: Locale) {
  const t = { fr: 0, en: 1, pt: 2 }[locale];
  return {
    title: [`Bonne année ${YEAR} ! Ouvrir mon cadeau`, `Happy New Year ${YEAR}! Open my gift`, `Feliz Ano Novo ${YEAR}! Abrir o meu presente`][t],
    body: ['Il est minuit : ton cadeau surprise de la nouvelle année t’attend. Touche le lien pour l’ouvrir :', 'It is midnight: your New Year surprise gift is waiting. Tap the link to open it:', 'É meia-noite: o teu presente surpresa de Ano Novo espera por ti. Toca no link para o abrir:'][t],
  };
}

export function googleCalendarUrl(cardUrl: string, locale: Locale): string {
  const { title, body } = reminderTexts(locale);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${EVENT_START}/${EVENT_END}`, details: `${body}\n${cardUrl}\n\nJe suis KCCiste · https://jesuiskcciste.com`, ctz: 'Africa/Kinshasa' });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export function buildIcs(cardUrl: string, locale: Locale): string {
  const { title, body } = reminderTexts(locale);
  const esc = (v: string) => v.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Je suis KCCiste//Bonne annee//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:bonne-annee-${YEAR}-${Date.now()}@jesuiskcciste.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${EVENT_START}`, `DTEND:${EVENT_END}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(`${body}\n${cardUrl}`)}`, `URL:${cardUrl}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT0S', 'END:VALARM',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:-PT10M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

const CSS = `
.ny-scene{perspective:900px;perspective-origin:50% 40%}
.ny-3d{transform-style:preserve-3d}
.ny-face{position:absolute;left:0;top:0;width:var(--s);height:var(--s);backface-visibility:visible;border-radius:6px;
  background:linear-gradient(90deg,transparent 42%,#F3E3BB 42%,#D6AE5C 50%,#F3E3BB 58%,transparent 58%),linear-gradient(135deg,#1C3157,#0E1830 70%);
  box-shadow:inset 0 0 0 2px rgba(229,198,128,.55),inset 0 0 30px rgba(0,0,0,.35);transition:transform 1s cubic-bezier(.3,1.4,.5,1),opacity 1s}
.ny-face.ny-top{background:linear-gradient(90deg,transparent 42%,#F3E3BB 42%,#D6AE5C 50%,#F3E3BB 58%,transparent 58%),linear-gradient(0deg,transparent 42%,#F3E3BB 42%,#D6AE5C 50%,#F3E3BB 58%,transparent 58%),linear-gradient(135deg,#2A4573,#13223F)}
.ny-dots{background-image:radial-gradient(rgba(229,198,128,.35) 1.5px,transparent 1.6px);background-size:18px 18px}
.ny-flip{transition:transform .7s cubic-bezier(.3,1.3,.5,1)}
.ny-side{backface-visibility:hidden;-webkit-backface-visibility:hidden}
@keyframes ny-float{0%,100%{translate:0 0}50%{translate:0 -6px}}
.ny-float{animation:ny-pop .9s cubic-bezier(.2,1.4,.4,1) both,ny-float 3.2s 1s ease-in-out infinite}
.ny-lid{transition:transform 1.1s cubic-bezier(.2,.9,.3,1),opacity 1.1s}
.ny-loop{position:absolute;width:calc(var(--s)*.34);height:calc(var(--s)*.26);border:calc(var(--s)*.06) solid #E5C680;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;box-shadow:0 0 12px rgba(229,198,128,.6)}
@keyframes ny-shake{0%,100%{transform:translateX(0) rotate(0)}20%{transform:translateX(-10px) rotate(-6deg)}40%{transform:translateX(9px) rotate(5deg)}60%{transform:translateX(-7px) rotate(-4deg)}80%{transform:translateX(5px) rotate(2deg)}}
.ny-shake{animation:ny-shake .55s ease-in-out}
@keyframes ny-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
.ny-hop{animation:ny-hop 1.6s ease-in-out infinite}
@keyframes ny-pop{0%{transform:scale(.2) translateY(60px);opacity:0}60%{transform:scale(1.12) translateY(-8px);opacity:1}100%{transform:none;opacity:1}}
.ny-pop{animation:ny-pop .9s cubic-bezier(.2,1.4,.4,1) both}
@keyframes ny-bubble{0%{transform:translate(-50%,10px) scale(.6);opacity:0}15%{transform:translate(-50%,0) scale(1);opacity:1}85%{opacity:1}100%{opacity:0}}
.ny-bubble{animation:ny-bubble 1.8s ease-out both}
@keyframes ny-rise{0%{transform:translateY(40px) rotateX(30deg);opacity:0}100%{transform:none;opacity:1}}
.ny-rise{animation:ny-rise .8s .35s cubic-bezier(.2,1,.4,1) both}
@media (prefers-reduced-motion: reduce){.ny-hop,.ny-shake{animation:none}}
`;

export default function NewYearPage() {
  const { tx, locale } = useI18n();
  const T = useCallback((t: Tri) => tx(t[0], t[1], t[2]), [tx]);
  const [params] = useSearchParams();
  const from = clean(params.get('de'));
  const to = clean(params.get('pour'));
  const word = cleanWord(params.get('mot'));
  const chosen = parseWishes(params.get('voeux'));
  const wishes = (chosen.length ? chosen : DEFAULT_WISHES).map((c) => WISHES.find((w) => w.code === c)!);
  const [flipped, setFlipped] = useState<number[]>([]);
  const now = useNow();
  const left = MIDNIGHT - now;
  const arrived = left <= 0;

  const [phase, setPhase] = useState<Phase>('gift');
  const [taps, setTaps] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [bubble, setBubble] = useState<{ id: number; text: Tri } | null>(null);
  const [note] = useState(() => pickOne(GIFT_NOTES));
  const [afterJoke, setAfterJoke] = useState(() => pickOne(AFTER_JOKES));

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const yearRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const sky = useRef({ rockets: [] as Rocket[], particles: [] as Particle[], stars: [] as Star[], w: 360, h: 640, lastAuto: 0, intense: false, quiet: true });
  sky.current.intense = arrived || left < 60_000;
  sky.current.quiet = phase === 'gift';
  const burstRef = useRef<(x: number, y: number, big?: boolean) => void>(() => undefined);

  // Orientation : glisser du doigt (cadeau) + inclinaison du téléphone (cadeau, 2027, carte).
  const view = useRef({ rx: -20, ry: 30, vy: 0.35, dragging: false, lastX: 0, lastY: 0, tiltX: 0, tiltY: 0, gyro: false });

  const [editing, setEditing] = useState(false);
  const [formFrom, setFormFrom] = useState(from);
  const [formTo, setFormTo] = useState('');
  const [copied, setCopied] = useState(false);
  const [formWord, setFormWord] = useState('');
  const [formWishes, setFormWishes] = useState<string[]>([]);
  const [mine, setMine] = useState<Greeting | null>(null);
  const toggleWish = (code: string) => setFormWishes((l) => (l.includes(code) ? l.filter((c) => c !== code) : l.length >= MAX_WISHES ? l : [...l, code]));

  const title = tx(`Bonne année ${YEAR}`, `Happy New Year ${YEAR}`, `Feliz Ano Novo ${YEAR}`);
  usePageMeta({
    title: from ? tx(`${from} vous a envoyé un cadeau surprise`, `${from} sent you a surprise gift`, `${from} enviou-lhe um presente surpresa`) : `🎁 ${title}`,
    description: tx(
      `Un cadeau surprise en 3D vous attend : ouvrez-le (s’il veut bien…), feux d’artifice, compte à rebours jusqu’à minuit et bénédiction pour ${YEAR}. Puis envoyez le vôtre sur WhatsApp.`,
      `A 3D surprise gift is waiting: open it (if it agrees…), fireworks, a countdown to midnight and a blessing for ${YEAR}. Then send yours on WhatsApp.`,
      `Um presente surpresa em 3D espera por si: abra-o (se ele deixar…), fogo de artifício, contagem até à meia-noite e uma bênção para ${YEAR}. Depois envie o seu no WhatsApp.`,
    ),
    image: SHARE_IMAGE,
  });

  // Ciel, fusées, étincelles et confettis.
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const s = sky.current;
    const v = view.current;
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

    function burst(x: number, y: number, color: string, big = false) {
      const n = big ? 120 : 56 + Math.floor(Math.random() * 30);
      const speed = (big ? 6 : 3) + Math.random() * 2.2;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.2;
        const sp = speed * (0.4 + Math.random() * 0.7);
        const max = 55 + Math.random() * (big ? 70 : 40);
        const rect = big && i % 3 === 0;
        s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (big ? 2 : 0), life: max, max, color: rect ? COLORS[i % COLORS.length] : i % 4 === 0 ? '#FFFFFF' : color, size: rect ? 3 + Math.random() * 3 : 1.4 + Math.random() * 1.8, rect, spin: Math.random() * 6 });
      }
    }
    burstRef.current = (x, y, big) => burst(x, y, COLORS[Math.floor(Math.random() * COLORS.length)], big);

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
        // Les étoiles bougent un peu avec l’inclinaison (effet de profondeur).
        ctx.arc(st.x + v.tiltY * st.r * 3, st.y - v.tiltX * st.r * 3, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const every = reduce ? 2600 : s.quiet ? 2600 : s.intense ? 380 : 1000;
      if (t - s.lastAuto > every) {
        s.lastAuto = t;
        s.rockets.push({ x: w * (0.12 + Math.random() * 0.76), y: h + 6, vy: -(6 + Math.random() * 3) * (h / 700), ty: h * (0.1 + Math.random() * 0.32), color: COLORS[Math.floor(Math.random() * COLORS.length)] });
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
        p.vy += (p.rect ? 0.03 : 0.045) * dt;
        p.vx *= p.rect ? 0.975 : 0.985;
        p.vy *= p.rect ? 0.975 : 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        if (p.rect) {
          // Confetti qui tourne sur lui-même.
          const sx = Math.abs(Math.cos(t / 160 + p.spin));
          ctx.fillRect(p.x - (p.size * sx) / 2, p.y - p.size / 2, p.size * sx + 0.5, p.size * 1.6);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      s.particles = s.particles.filter((p) => p.life > 0 && p.y < h + 20);

      // Cadeau, « 2027 » et carte suivent le doigt ou le téléphone.
      if (!v.dragging) {
        v.ry += v.vy * dt;
        v.vy += (0.35 - v.vy) * 0.02 * dt;
        v.rx += (-20 + v.tiltX * 25 - v.rx) * 0.05 * dt;
      }
      if (boxRef.current) boxRef.current.style.transform = `rotateX(${v.rx}deg) rotateY(${v.ry + v.tiltY * 30}deg)`;
      if (yearRef.current) yearRef.current.style.transform = `rotateX(${-v.tiltX * 18 + Math.sin(t / 1800) * 4}deg) rotateY(${v.tiltY * 24 + Math.sin(t / 2300) * 8}deg)`;
      if (cardRef.current) cardRef.current.style.transform = `rotateX(${-v.tiltX * 5}deg) rotateY(${v.tiltY * 6}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onMove = (e: PointerEvent) => {
      if (v.gyro || e.pointerType !== 'mouse') return;
      v.tiltY = (e.clientX / window.innerWidth - 0.5) * 2;
      v.tiltX = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      v.gyro = true;
      v.tiltY = Math.max(-1, Math.min(1, e.gamma / 35));
      v.tiltX = Math.max(-1, Math.min(1, (e.beta - 45) / 35));
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('deviceorientation', onOrient);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('deviceorientation', onOrient);
    };
  }, []);

  const askGyro = () => {
    // iPhone : l’inclinaison demande une autorisation, au premier toucher.
    const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    if (D?.requestPermission) void D.requestPermission().catch(() => undefined);
  };

  const onSkyTap = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    burstRef.current(e.clientX - rect.left, e.clientY - rect.top);
    playSound('tap');
  };

  const tryOpen = () => {
    if (phase !== 'gift') return;
    const n = taps + 1;
    setTaps(n);
    if (n < TAPS_TO_OPEN) {
      setShakeKey((k) => k + 1);
      setBubble({ id: n, text: STUBBORN[Math.min(n - 1, STUBBORN.length - 1)] });
      view.current.vy = 9;
      playSound(n === 1 ? 'drop' : 'error');
      return;
    }
    setBubble(null);
    setPhase('opening');
    playSound('crush');
    const s = sky.current;
    const cx = s.w / 2;
    const cy = s.h * 0.45;
    burstRef.current(cx, cy, true);
    window.setTimeout(() => { burstRef.current(cx - s.w * 0.25, cy - 60, true); playSound('combo'); }, 260);
    window.setTimeout(() => { burstRef.current(cx + s.w * 0.25, cy - 40, true); }, 480);
    window.setTimeout(() => { setPhase('open'); playSound('win'); }, 1100);
  };

  // Faire tourner le cadeau du doigt ; un toucher court = essayer de l’ouvrir.
  const press = useRef({ x: 0, y: 0, t: 0 });
  const onBoxDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    askGyro();
    const v = view.current;
    v.dragging = true;
    v.lastX = e.clientX;
    v.lastY = e.clientY;
    press.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onBoxMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const v = view.current;
    if (!v.dragging) return;
    const dx = e.clientX - v.lastX;
    const dy = e.clientY - v.lastY;
    v.ry += dx * 0.6;
    v.rx = Math.max(-70, Math.min(40, v.rx - dy * 0.4));
    v.vy = dx * 0.25;
    v.lastX = e.clientX;
    v.lastY = e.clientY;
  };
  const onBoxUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    view.current.dragging = false;
    const moved = Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y);
    if (moved < 12 && performance.now() - press.current.t < 600) tryOpen();
  };

  // Page ouverte à minuit : le cadeau s’ouvre tout seul.
  const wasArrived = useRef(arrived);
  useEffect(() => {
    if (arrived && !wasArrived.current && phase === 'gift') {
      setTaps(TAPS_TO_OPEN - 1);
      window.setTimeout(() => document.querySelector<HTMLElement>('[data-ny-gift]')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })), 50);
    }
    wasArrived.current = arrived;
  }, [arrived, phase]);

  // Le rappel ouvre la carte reçue (mêmes noms), dans la langue choisie.
  const cardUrl = buildGreetingUrl({ from, to, wishes: chosen, word }, locale);
  const [alarmSet, setAlarmSet] = useState(false);
  const downloadIcs = () => {
    const blob = new Blob([buildIcs(cardUrl, locale)], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bonne-annee-${YEAR}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    setAlarmSet(true);
  };

  const replay = () => {
    setPhase('gift');
    setTaps(0);
    setBubble(null);
    setShakeKey(0);
    setFlipped([]);
    setAfterJoke(pickOne(AFTER_JOKES));
    view.current.vy = 0.35;
  };

  const countdown = useMemo(() => {
    const total = Math.max(0, Math.floor(left / 1000));
    return { d: Math.floor(total / 86400), h: Math.floor((total % 86400) / 3600), m: Math.floor((total % 3600) / 60), s: total % 60, total };
  }, [left]);

  // Sans nom saisi, on envoie une carte sans signature (pas celle de la personne qui l’a envoyée).
  const message = buildShareMessage(mine ?? { from: '', to: '', wishes: [], word: '' }, locale);
  const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setMine({ from: clean(formFrom), to: clean(formTo), wishes: formWishes, word: cleanWord(formWord) });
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

  const opened = phase !== 'gift';
  const half = 'calc(var(--s) / 2)';
  const fall = 'translateY(55%) rotateX(-80deg) translateZ(40px)';
  const faces: { key: string; transform: string; open: string }[] = [
    { key: 'front', transform: `translateZ(${half})`, open: `translateZ(${half}) ${fall}` },
    { key: 'back', transform: `rotateY(180deg) translateZ(${half})`, open: `rotateY(180deg) translateZ(${half}) ${fall}` },
    { key: 'right', transform: `rotateY(90deg) translateZ(${half})`, open: `rotateY(90deg) translateZ(${half}) ${fall}` },
    { key: 'left', transform: `rotateY(-90deg) translateZ(${half})`, open: `rotateY(-90deg) translateZ(${half}) ${fall}` },
    { key: 'bottom', transform: `rotateX(-90deg) translateZ(${half})`, open: `rotateX(-90deg) translateZ(${half})` },
  ];
  const yearText = !arrived && countdown.total > 0 && countdown.total <= 10 ? String(countdown.s) : String(YEAR);

  return (
    <div ref={wrapRef} className="fixed inset-0 z-[55] h-[100dvh] w-screen overflow-hidden bg-night-950">
      <style>{CSS}</style>
      <canvas ref={canvasRef} onPointerDown={onSkyTap} className="absolute inset-0 block h-full w-full touch-none select-none" aria-hidden />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link to="/" aria-label={tx('Retour au site', 'Back to the site', 'Voltar ao site')} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          <X className="h-5 w-5" aria-hidden />
        </Link>
        <button type="button" onClick={toggleFullscreen} aria-label={tx('Plein écran', 'Full screen', 'Ecrã inteiro')} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          <Maximize2 className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {/* 1. Le cadeau surprise. */}
      {phase !== 'open' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center text-white">
          <p className={`text-sm font-semibold uppercase tracking-[0.2em] text-gold-200/90 transition-opacity duration-500 ${opened ? 'opacity-0' : ''}`}>
            {from ? tx(`${from} vous a envoyé`, `${from} sent you`, `${from} enviou-lhe`) : tx('Quelqu’un vous a envoyé', 'Someone sent you', 'Alguém lhe enviou')}
          </p>
          <h1 className={`mt-1 font-display text-3xl font-semibold leading-tight drop-shadow-[0_0_18px_rgba(229,198,128,.45)] transition-opacity duration-500 ${opened ? 'opacity-0' : ''}`}>
            {to ? tx(`un cadeau, ${to} !`, `a gift, ${to}!`, `um presente, ${to}!`) : tx('un cadeau surprise !', 'a surprise gift!', 'um presente surpresa!')}
          </h1>

          <div className="relative mt-24 [--s:min(44vw,180px)]">
            {bubble && (
              <p key={bubble.id} className="ny-bubble absolute -top-20 left-1/2 z-10 whitespace-nowrap rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-night shadow-lift">
                {T(bubble.text)}
                <span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-white" />
              </p>
            )}
            <div key={shakeKey} className={shakeKey ? 'ny-shake' : ''}>
              <div className={opened ? '' : 'ny-hop'}>
                <div
                  role="button"
                  tabIndex={0}
                  data-ny-gift
                  aria-label={tx('Ouvrir le cadeau', 'Open the gift', 'Abrir o presente')}
                  onPointerDown={onBoxDown}
                  onPointerMove={onBoxMove}
                  onPointerUp={onBoxUp}
                  onPointerCancel={() => { view.current.dragging = false; }}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tryOpen(); } }}
                  className="ny-scene pointer-events-auto relative h-[var(--s)] w-[var(--s)] cursor-grab touch-none select-none active:cursor-grabbing"
                >
                  <div ref={boxRef} className="ny-3d absolute inset-0">
                    {faces.map((f) => (
                      <div key={f.key} className="ny-face" style={{ transform: opened ? f.open : f.transform, opacity: opened ? 0 : 1 }}>
                        <div className="ny-dots absolute inset-0 rounded-[6px]" />
                      </div>
                    ))}
                    {/* Couvercle avec son nœud : il s’envole à l’ouverture. */}
                    <div className="ny-3d ny-lid absolute inset-0" style={{ transform: opened ? 'translateY(-170%) rotateX(-50deg) rotateZ(25deg)' : 'none', opacity: opened ? 0 : 1 }}>
                      <div className="ny-face ny-top" style={{ transform: `rotateX(90deg) translateZ(${half}) scale(1.08)` }} />
                      <div className="ny-3d absolute left-1/2 top-0">
                        <div className="ny-loop" style={{ transform: 'translate(-100%, -95%) rotateZ(-25deg)' }} />
                        <div className="ny-loop" style={{ transform: 'translate(0, -95%) rotateZ(25deg)' }} />
                        <div className="ny-loop" style={{ transform: 'translate(-50%, -95%) rotateY(90deg) translateX(-50%) rotateZ(-25deg)' }} />
                        <div className="ny-loop" style={{ transform: 'translate(-50%, -95%) rotateY(90deg) translateX(50%) rotateZ(25deg)' }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Ombre au sol. */}
            <div className="mx-auto mt-10 h-4 w-[80%] rounded-[50%] bg-black/50 blur-md" />
          </div>

          <div className={`mt-6 max-w-xs transition-opacity duration-500 ${opened ? 'opacity-0' : ''}`}>
            <p className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-4 py-2 text-sm font-bold text-night shadow-glow">
              <Gift className="h-4 w-4" aria-hidden />
              {taps === 0 ? tx('Touchez le cadeau pour l’ouvrir', 'Tap the gift to open it', 'Toque no presente para abrir') : tx('Touchez encore…', 'Tap again…', 'Toque outra vez…')}
            </p>
            <p className="mt-2 text-[11px] text-white/55">{tx('Faites-le tourner du doigt ou penchez le téléphone', 'Spin it with your finger or tilt your phone', 'Rode-o com o dedo ou incline o telemóvel')}</p>
            <p className="mt-4 rounded-xl border border-dashed border-gold-300/50 bg-white/5 px-3 py-2 text-xs italic text-gold-100/90">
              <span className="font-semibold not-italic uppercase tracking-[0.14em] text-gold-300">{tx('Notice', 'Label', 'Etiqueta')} · </span>{T(note)}
            </p>
          </div>
        </div>
      )}

      {/* 2. La surprise : 2027 en relief, compte à rebours et carte. */}
      {phase === 'open' && (
        <div className="pointer-events-none absolute inset-0 flex overflow-y-auto px-4 pb-6 pt-16">
          <div className="m-auto w-full max-w-md text-center text-white">
            {/* La photo cachée dans le cadeau : elle sort la première, dans un cadre doré. */}
            <div className="ny-pop ny-float relative mx-auto mb-4 w-40 sm:w-48">
              <div className="absolute -inset-3 rounded-[2rem] bg-gold-300/30 blur-xl" aria-hidden />
              <img src={GIFT_PHOTO} alt={tx('Le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'The Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'O Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac')} width={640} height={854} className="relative aspect-[3/4] w-full rounded-[1.6rem] border-4 border-gold-300 object-cover object-top shadow-[0_0_40px_rgba(229,198,128,.55)]" />
              <Sparkles className="absolute -right-3 -top-3 h-7 w-7 text-gold-200 drop-shadow" aria-hidden />
              <Sparkles className="absolute -bottom-2 -left-3 h-5 w-5 text-gold-300 drop-shadow" aria-hidden />
            </div>
            <p className="ny-pop mx-auto -mt-1 mb-4 max-w-xs text-xs font-semibold leading-snug text-gold-100/90" style={{ animationDelay: '.3s' }}>
              {tx('Le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac donne la bénédiction', 'The Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac gives the blessing', 'O Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac dá a bênção')}
            </p>
            {from && (
              <p className="animate-fade-up text-sm font-semibold uppercase tracking-[0.2em] text-gold-200/90">
                {tx(`${from} vous souhaite`, `${from} wishes you`, `${from} deseja-lhe`)}
              </p>
            )}
            <h1 className="ny-pop mt-1 font-display text-4xl font-semibold leading-tight drop-shadow-[0_0_18px_rgba(229,198,128,.45)] sm:text-5xl">
              {arrived ? tx('Bonne et heureuse année', 'Happy New Year', 'Feliz Ano Novo') : tx('Bonne année', 'Happy New Year', 'Feliz Ano Novo')}
            </h1>

            <div className="ny-scene ny-pop mx-auto mt-2" style={{ animationDelay: '.15s' }}>
              <div ref={yearRef} className="ny-3d relative mx-auto w-fit">
                {Array.from({ length: DEPTH_LAYERS }, (_, k) => DEPTH_LAYERS - 1 - k).map((i) => (
                  <span
                    key={i}
                    aria-hidden
                    className="absolute inset-0 select-none font-display text-[6.5rem] font-bold leading-none sm:text-[8rem]"
                    style={i === 0 ? {
                      backgroundImage: 'linear-gradient(180deg,#FFF6DA 0%,#E5C680 45%,#C49643 100%)',
                      WebkitBackgroundClip: 'text',
                      backgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      filter: 'drop-shadow(0 0 16px rgba(229,198,128,.55))',
                    } : { transform: `translateZ(${-i * 2.4}px)`, color: `hsl(38 ${50 - i * 2}% ${44 - i * 2.2}%)` }}
                  >
                    {yearText}
                  </span>
                ))}
                <span className="invisible block font-display text-[6.5rem] font-bold leading-none sm:text-[8rem]">{yearText}</span>
              </div>
            </div>

            {!arrived && countdown.total > 10 && (
              <div className="ny-rise">
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{tx('Avant minuit (heure de Kinshasa)', 'Until midnight (Kinshasa time)', 'Até à meia-noite (hora de Kinshasa)')}</p>
                <div className="mt-2 flex justify-center gap-2">
                  {countdown.d > 0 && unit(countdown.d, tx('jours', 'days', 'dias'))}
                  {unit(countdown.h, tx('heures', 'hours', 'horas'))}
                  {unit(countdown.m, tx('min', 'min', 'min'))}
                  {unit(countdown.s, tx('sec', 'sec', 'seg'))}
                </div>
              </div>
            )}

            {/* Les vœux cachés : cartes à retourner, puis le mot personnel. */}
            <div className="ny-rise pointer-events-auto mt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-200">
                {to ? tx(`Dans ton cadeau, ${to} :`, `In your gift, ${to}:`, `No teu presente, ${to}:`) : tx('Dans ton cadeau :', 'In your gift:', 'No teu presente:')}
                {' '}{tx(`${wishes.length} vœux cachés`, `${wishes.length} hidden wishes`, `${wishes.length} votos escondidos`)}
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {wishes.map((w, i) => {
                  const on = flipped.includes(i);
                  const Icon = w.icon;
                  return (
                    <button
                      key={w.code}
                      type="button"
                      onClick={(e) => {
                        if (on) return;
                        setFlipped((l) => [...l, i]);
                        const r = e.currentTarget.getBoundingClientRect();
                        burstRef.current(r.left + r.width / 2, r.top + r.height / 2);
                        playSound('letter', i);
                      }}
                      aria-label={on ? T(w.text) : tx('Retourner la carte', 'Turn the card', 'Virar a carta')}
                      className="ny-scene h-44 text-left"
                    >
                      <span className="ny-3d ny-flip relative block h-full w-full" style={{ transform: on ? 'rotateY(180deg)' : 'none' }}>
                        <span className="ny-side absolute inset-0 grid place-items-center rounded-2xl border border-gold-300/60 bg-gradient-to-br from-night-600 to-night-900 shadow-lift">
                          <span className="text-center">
                            <Gift className="mx-auto h-7 w-7 text-gold-300" aria-hidden />
                            <span className="mt-1 block font-display text-2xl font-semibold text-gold-200">{i + 1}</span>
                            <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-white/60">{tx('Touchez', 'Tap', 'Toque')}</span>
                          </span>
                        </span>
                        <span className="ny-side absolute inset-0 flex flex-col rounded-2xl bg-white p-2.5 text-ink shadow-lift" style={{ transform: 'rotateY(180deg)' }}>
                          <Icon className="h-5 w-5 text-gold-600" aria-hidden />
                          <span className="mt-1 text-xs font-bold text-night">{T(w.label)}</span>
                          <span className="mt-1 text-[11px] leading-snug text-ink/75">{T(w.text)}</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {word && (
                <div className={`mt-4 rotate-[-1.5deg] rounded-2xl bg-[#FFF8E6] p-4 text-left text-night shadow-lift transition-all duration-700 ${flipped.length >= wishes.length ? 'opacity-100' : 'pointer-events-none max-h-0 overflow-hidden !p-0 opacity-0'}`}>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-700">{tx(`Le mot de ${from || 'ton expéditeur'}`, `A note from ${from || 'your sender'}`, `A mensagem de ${from || 'quem te enviou'}`)}</p>
                  <p className="mt-1 whitespace-pre-line font-display text-lg italic leading-snug">« {word} »</p>
                </div>
              )}
              {word && flipped.length < wishes.length && <p className="mt-2 text-[11px] text-white/60">{tx('Retournez les cartes : un mot personnel se cache derrière…', 'Turn the cards: a personal note is hiding behind…', 'Vire as cartas: há uma mensagem pessoal escondida…')}</p>}
            </div>

            <div className="ny-scene ny-rise mt-6">
              <div ref={cardRef} className="pointer-events-auto rounded-3xl bg-white/95 p-5 text-left text-ink shadow-lift">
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
                <p className="mt-3 rounded-2xl border border-dashed border-gold-400/60 bg-gold-50 px-3 py-2 text-xs text-ink/75">
                  <span className="font-semibold text-gold-700">{tx('P.-S. : ', 'P.S.: ', 'P.S.: ')}</span>{T(afterJoke)}
                </p>
                {from && <p className="mt-3 text-right text-sm font-semibold text-night">{tx(`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`)}</p>}
                {!arrived && (
                  <div className="mt-3 rounded-2xl bg-night p-3 text-white">
                    <p className="flex items-center gap-2 text-sm font-semibold text-gold-200">
                      <AlarmClock className="h-4 w-4" aria-hidden /> {tx('Mettre l’alarme pour minuit', 'Set the alarm for midnight', 'Pôr o alarme para a meia-noite')}
                    </p>
                    <p className="mt-1 text-xs text-white/70">
                      {tx(
                        'Dans la nuit du 31 décembre au 1er janvier, à minuit (heure de Kinshasa), votre téléphone vous rappellera d’ouvrir cette carte.',
                        'On the night of 31 December, at midnight (Kinshasa time), your phone will remind you to open this card.',
                        'Na noite de 31 de dezembro para 1 de janeiro, à meia-noite (hora de Kinshasa), o seu telemóvel vai lembrar-lhe de abrir este cartão.',
                      )}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <a href={googleCalendarUrl(cardUrl, locale)} target="_blank" rel="noopener noreferrer" onClick={() => setAlarmSet(true)} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gold-400 px-3 py-2 text-xs font-bold text-night hover:bg-gold-300">
                        <CalendarPlus className="h-4 w-4" aria-hidden /> {tx('Agenda Google', 'Google Calendar', 'Google Agenda')}
                      </a>
                      <button type="button" onClick={downloadIcs} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/30 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10">
                        <AlarmClock className="h-4 w-4" aria-hidden /> {tx('Autre agenda / iPhone', 'Other calendar / iPhone', 'Outra agenda / iPhone')}
                      </button>
                    </div>
                    {alarmSet && <p className="mt-2 text-[11px] text-emerald-300">{tx('Enregistrez l’événement dans votre agenda : l’alarme est déjà réglée.', 'Save the event in your calendar: the alarm is already set.', 'Guarde o evento na sua agenda: o alarme já está definido.')}</p>}
                  </div>
                )}
                {mine && (
                  <p className="mt-3 rounded-2xl bg-gold-50 p-3 text-xs text-ink/75">
                    {tx('Votre cadeau est prêt', 'Your gift is ready', 'O seu presente está pronto')}
                    {mine.from ? tx(` : « de la part de ${mine.from} »`, `: “from ${mine.from}”`, `: «da parte de ${mine.from}»`) : ''}
                    {mine.to ? tx(`, pour ${mine.to}`, `, for ${mine.to}`, `, para ${mine.to}`) : ''}{mine.word ? tx(', avec votre mot', ', with your note', ', com a sua mensagem') : ''}.
                    {' '}{tx('Envoyez-le maintenant :', 'Send it now:', 'Envie-o agora:')}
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
                    <div className="text-xs font-semibold text-ink/70">
                      {tx(`Les vœux à cacher dans le cadeau (jusqu’à ${MAX_WISHES})`, `Wishes to hide in the gift (up to ${MAX_WISHES})`, `Votos para esconder no presente (até ${MAX_WISHES})`)}
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {WISHES.map((w) => {
                          const on = formWishes.includes(w.code);
                          return (
                            <button key={w.code} type="button" onClick={() => toggleWish(w.code)} aria-pressed={on} className={`rounded-full border px-3 py-1 text-xs font-semibold ${on ? 'border-gold-500 bg-gold-400 text-night' : 'border-ink/15 text-ink/70 hover:bg-mist'}`}>
                              {T(w.label)}
                            </button>
                          );
                        })}
                      </div>
                      {!formWishes.length && <span className="mt-1 block text-[11px] font-normal text-ink/50">{tx('Sans choix : paix, santé et foi.', 'If none: peace, health and faith.', 'Sem escolha: paz, saúde e fé.')}</span>}
                    </div>
                    <label className="block text-xs font-semibold text-ink/70">
                      {tx('Votre mot personnel (facultatif)', 'Your personal note (optional)', 'A sua mensagem pessoal (opcional)')}
                      <textarea value={formWord} onChange={(e) => setFormWord(e.target.value)} maxLength={MAX_WORD} rows={3} className="mt-1 w-full resize-none rounded-xl border border-ink/15 px-3 py-2 text-sm text-ink focus:border-gold-500 focus:outline-none" placeholder={tx('Ex. : Merci pour ton soutien cette année. Je prie pour toi !', 'E.g. Thank you for your support this year. I pray for you!', 'Ex.: Obrigado pelo teu apoio este ano. Oro por ti!')} />
                      <span className="block text-right text-[10px] font-normal text-ink/40">{formWord.length}/{MAX_WORD}</span>
                    </label>
                    <button type="submit" className="w-full rounded-full bg-night px-4 py-2.5 text-sm font-semibold text-white hover:bg-night/90">
                      {tx('Préparer mon cadeau', 'Prepare my gift', 'Preparar o meu presente')}
                    </button>
                  </form>
                ) : (
                  <div className="mt-4 space-y-2">
                    <a href={waUrl} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95">
                      <Share2 className="h-4 w-4" aria-hidden /> {tx('Envoyer un cadeau sur WhatsApp', 'Send a gift on WhatsApp', 'Enviar um presente no WhatsApp')}
                    </a>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { setFormFrom(mine?.from ?? ''); setFormTo(mine?.to ?? ''); setFormWord(mine?.word ?? ''); setFormWishes(mine?.wishes ?? []); setEditing(true); }} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-night/20 px-3 py-2 text-xs font-semibold text-night hover:bg-mist">
                        <PenLine className="h-4 w-4" aria-hidden /> {mine ? tx('Changer les noms', 'Change the names', 'Mudar os nomes') : tx('Mon cadeau avec mon nom', 'My gift with my name', 'O meu presente com o meu nome')}
                      </button>
                      <button type="button" onClick={() => void (typeof navigator.share === 'function' ? nativeShare() : copy())} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-night/20 px-3 py-2 text-xs font-semibold text-night hover:bg-mist">
                        {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                        {copied ? tx('Copié', 'Copied', 'Copiado') : tx('Copier / partager', 'Copy / share', 'Copiar / partilhar')}
                      </button>
                    </div>
                    <button type="button" onClick={replay} className="flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ink/60 hover:text-night">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden /> {tx('Revoir la surprise', 'See the surprise again', 'Ver a surpresa outra vez')}
                    </button>
                  </div>
                )}
                <div className="mt-2 flex items-center justify-between text-[11px] text-ink/50">
                  <span>{tx('Touchez le ciel pour un feu d’artifice', 'Tap the sky for a firework', 'Toque no céu para um fogo de artifício')}</span>
                  <ViewCount path={PATH} record />
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs text-white/60">Je suis KCCiste · jesuiskcciste.com</p>
          </div>
        </div>
      )}
    </div>
  );
}
