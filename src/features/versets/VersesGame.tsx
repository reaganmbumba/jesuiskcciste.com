import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Baby, BookOpen, Building2, CalendarHeart, Check, ChevronLeft, ChevronRight, Copy, Expand, Flame,
  GraduationCap, HandHeart, Heart, HeartHandshake, HeartPulse, List, Minus, Moon, Plane, Plus, Scale, ScrollText, Share2, Shield,
  Shrink, Shuffle, Sparkles, Star, Sun, Sunrise, Users, Wheat, X, type LucideIcon,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/format';
import { LanguageSwitch } from '@/components/layout/LanguagePicker';
import {
  AUTHORS, NOTES, OBJECTIVES, PREACHING_TYPES, THEMES, UNKNOWN_AUTHORS, authorIsTraditional, authorOf, parseRef, type VerseTheme,
} from '@/content/versets-themes';
import { BOOKS, LIVRES, SITE, VERSES, refLabel, verseText } from './data';
import { AddShortcutButton } from './AddShortcut';

/** Une icône simple par thème (aucun symbole religieux, règle du site). */
const ICONS: Record<string, LucideIcon> = {
  'c-sabbat': Sun, 'c-oracle': Sunrise, 'c-alliance': ScrollText, 'c-jours-saints': CalendarHeart, 'c-onction': Sparkles,
  'c-mariage': Heart, 'c-deuil': Moon, 'c-naissance': Baby, 'c-consecration': GraduationCap, 'c-inauguration': Building2,
  'c-fin-annee': Star, 'c-moisson': Wheat, 'c-communion': HandHeart, 'c-maladie': HeartPulse, 'c-voyage': Plane,
  'c-visite': Users, 'c-seminaire': BookOpen, 'c-veillee': Flame, 'c-reconciliation': HeartHandshake, 'c-crise': Shield,
  unicite: Sun, nom: Star, idoles: X, alliance: ScrollText, obeissance: Check, sabbat: Sun, crainte: Sparkles, confiance: Shield,
  priere: Sunrise, repentance: HeartHandshake, salut: Heart, prophete: ScrollText, 'fausses-doctrines': Shield, serviteur: BookOpen,
  fraternite: Users, famille: Heart, jeunesse: Sparkles, femmes: Star, offrandes: HandHeart, louange: Star, epreuve: Flame,
  justice: Scale, humilite: Minus, langue: ScrollText, ivresse: X, travail: Wheat, fin: Moon,
};

const PICKS_KEY = 'kcc-versets-choisis';
type Screen = 'intro' | 'choose' | 'deck' | 'chaire';

function usePicks() {
  const [picks, setPicks] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(PICKS_KEY) ?? '[]') as string[]; } catch { return []; }
  });
  useEffect(() => { try { localStorage.setItem(PICKS_KEY, JSON.stringify(picks)); } catch { /* rien */ } }, [picks]);
  const toggle = (ref: string) => setPicks((p) => (p.includes(ref) ? p.filter((r) => r !== ref) : [...p, ref]));
  return { picks, toggle, clear: () => setPicks([]) };
}

function useFullscreen() {
  const [on, setOn] = useState(false);
  const supported = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;
  useEffect(() => {
    const f = () => setOn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  const enter = () => { if (supported && !document.fullscreenElement) void document.documentElement.requestFullscreen().catch(() => undefined); };
  const toggle = () => (document.fullscreenElement ? void document.exitFullscreen() : enter());
  return { on, supported, enter, toggle };
}

/** Poussière dorée qui flotte doucement en fond. */
function GoldDust() {
  const dots = useMemo(() => Array.from({ length: 34 }, (_, i) => ({
    left: (i * 37) % 100, size: 2 + ((i * 7) % 5), delay: -((i * 13) % 20), dur: 14 + ((i * 11) % 14), op: 0.25 + ((i * 3) % 6) / 10,
  })), []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="vg-aurora absolute -left-1/4 -top-1/3 h-[80vh] w-[80vh] rounded-full bg-gold-500/20 blur-3xl" />
      <div className="vg-aurora absolute -bottom-1/3 -right-1/4 h-[70vh] w-[70vh] rounded-full bg-night-500/50 blur-3xl" style={{ animationDelay: '-9s' }} />
      {dots.map((d, i) => (
        <span key={i} className="vg-dust absolute bottom-[-10px] rounded-full bg-gold-300"
          style={{ left: `${d.left}%`, width: d.size, height: d.size, opacity: d.op, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />
      ))}
    </div>
  );
}

function TopBar({ onBack, title, right }: { onBack?: () => void; title?: ReactNode; right?: ReactNode }) {
  const { tx } = useI18n();
  return (
    <div className="relative z-10 flex items-center gap-2 px-3 py-3 sm:px-6">
      {onBack ? (
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/20">
          <ArrowLeft className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">{tx('Retour', 'Back', 'Voltar')}</span>
        </button>
      ) : (
        <Link to="/" className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/20">
          <ArrowLeft className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">{tx('Site', 'Site', 'Site')}</span>
        </Link>
      )}
      <div className="min-w-0 flex-1 truncate text-center font-display text-base font-semibold text-white/90 sm:text-lg">{title}</div>
      {right}
    </div>
  );
}

function PicksButton({ count, onOpen }: { count: number; onOpen: () => void }) {
  const { tx } = useI18n();
  return (
    <button type="button" onClick={onOpen} className={cn('relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition', count ? 'bg-gradient-to-b from-gold-300 to-gold-500 text-night shadow-glow' : 'bg-white/10 text-white hover:bg-white/20')}>
      <Star className={cn('h-4 w-4', count > 0 && 'fill-night')} aria-hidden />
      <span className="hidden sm:inline">{tx('Ma prédication', 'My sermon', 'A minha pregação')}</span>
      <span key={count} className="vg-pop min-w-[1.25rem] rounded-full bg-night/15 px-1.5 text-xs font-bold">{count}</span>
    </button>
  );
}

/** Une carte du jeu : dos doré KCC, face avec la référence. */
function GameCard({ vref: r, index, flipped, highlight, onFlip, onOpen, picked }: {
  vref: string; index: number; flipped: boolean; highlight: boolean; onFlip: () => void; onOpen: () => void; picked: boolean;
}) {
  const { tx } = useI18n();
  const text = verseText(r);
  return (
    <div className={cn('vg-deal vg-perspective relative h-56 w-full sm:h-64', highlight && 'vg-chosen')} style={{ animationDelay: `${index * 70}ms` }}>
      <div className={cn('vg-card-inner relative h-full w-full', flipped && 'vg-flipped')}>
        {/* Dos */}
        <button type="button" onClick={onFlip} aria-label={tx('Retourner la carte', 'Turn the card over', 'Virar a carta')}
          className="vg-face absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-gold-300/50 bg-gradient-to-br from-night-600 via-night-800 to-night-950 shadow-lift">
          <div className="absolute inset-3 rounded-2xl border border-gold-300/25" />
          <div className="vg-shine absolute inset-0" />
          <img src="/images/logo-kcc.png" alt="" className="h-20 w-20 opacity-90 drop-shadow-[0_6px_18px_rgba(214,174,92,.5)] sm:h-24 sm:w-24" />
          <span className="mt-3 text-[11px] font-bold uppercase tracking-[0.3em] text-gold-300/80">{tx('Touchez', 'Tap', 'Toque')}</span>
        </button>
        {/* Face */}
        <div className="vg-face vg-back-face absolute inset-0 flex flex-col rounded-3xl border border-gold-300 bg-gradient-to-b from-gold-50 to-white p-4 text-left shadow-lift">
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-lg font-semibold leading-tight text-night">{refLabel(r)}</p>
            {picked && <Star className="h-5 w-5 shrink-0 fill-gold-400 text-gold-500" aria-hidden />}
          </div>
          <p className="mt-2 line-clamp-5 flex-1 font-display text-[15px] leading-snug text-ink/80">« {text} »</p>
          <button type="button" onClick={onOpen} className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-night px-4 py-2 text-sm font-semibold text-white transition hover:bg-night-600">
            <Expand className="h-4 w-4" aria-hidden />{tx('Lire en grand', 'Read full screen', 'Ler em grande')}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * /versets en mode jeu, plein écran : on choisit l'occasion, les cartes sont distribuées,
 * on les retourne ou on tire au hasard, puis le mode chaire montre un verset à la fois en grand,
 * avec son histoire et son auteur. Les versets gardés forment « Ma prédication ».
 */
export function VersesGame({ onList }: { onList: () => void }) {
  const { tx, pick, locale } = useI18n();
  const fs = useFullscreen();
  const { picks, toggle, clear } = usePicks();
  const [screen, setScreen] = useState<Screen>('intro');
  const [group, setGroup] = useState<VerseTheme['group']>('circonstance');
  const [theme, setTheme] = useState<VerseTheme | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [chosen, setChosen] = useState<string | null>(null);
  const [shuffling, setShuffling] = useState(false);
  const [deal, setDeal] = useState(0);
  const [chaire, setChaire] = useState<{ list: string[]; i: number } | null>(null);
  const [showPicks, setShowPicks] = useState(false);

  useEffect(() => { document.title = `${tx('Versets par thème', 'Verses by theme', 'Versículos por tema')} · JE SUIS KCCiste`; }, [tx]);

  const openTheme = (t: VerseTheme) => {
    setTheme(t); setOrder(t.refs); setFlipped(new Set()); setChosen(null); setDeal((d) => d + 1); setScreen('deck');
  };
  const randomTheme = () => {
    const t = THEMES[Math.floor(Math.random() * THEMES.length)];
    openTheme(t);
    setTimeout(() => drawRandom(t.refs), 900);
  };
  const drawRandom = useCallback((refs: string[]) => {
    setShuffling(true); setChosen(null); setFlipped(new Set());
    setTimeout(() => {
      const shuffled = [...refs].sort(() => Math.random() - 0.5);
      setOrder(shuffled); setDeal((d) => d + 1); setShuffling(false);
      const winner = shuffled[0];
      setTimeout(() => { setChosen(winner); setFlipped(new Set([winner])); }, 650);
    }, 900);
  }, []);
  const openChaire = (list: string[], ref: string) => { setChaire({ list, i: Math.max(0, list.indexOf(ref)) }); setScreen('chaire'); };

  const start = () => { fs.enter(); setScreen('choose'); };
  const fsButton = fs.supported && (
    <button type="button" onClick={fs.toggle} className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20" title={fs.on ? tx('Quitter le plein écran', 'Exit full screen', 'Sair do ecrã inteiro') : tx('Plein écran', 'Full screen', 'Ecrã inteiro')}>
      {fs.on ? <Shrink className="h-5 w-5" aria-hidden /> : <Expand className="h-5 w-5" aria-hidden />}
    </button>
  );
  const right = (
    <div className="flex items-center gap-2">
      <PicksButton count={picks.length} onOpen={() => setShowPicks(true)} />
      {fsButton}
    </div>
  );

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-night-950 text-white">
      <GameStyles />
      <GoldDust />

      {screen === 'intro' && (
        <div className="relative z-10 flex flex-1 flex-col">
          <TopBar right={<div className="flex items-center gap-2"><LanguageSwitch light />{fsButton}</div>} />
          <div className="flex flex-1 flex-col items-center justify-center px-6 pb-10 text-center">
            <div className="vg-float relative mb-6">
              <div className="vg-ring absolute inset-[-18px] rounded-full border-2 border-gold-300/40" />
              <div className="vg-ring absolute inset-[-36px] rounded-full border border-gold-300/20" style={{ animationDelay: '-1.2s' }} />
              <img src="/images/logo-kcc.png" alt="" className="relative h-28 w-28 drop-shadow-[0_10px_30px_rgba(214,174,92,.6)] sm:h-36 sm:w-36" />
            </div>
            <p className="vg-rise text-[12px] font-bold uppercase tracking-[0.35em] text-gold-300" style={{ animationDelay: '.1s' }}>{tx('Pour le serviteur qui prêche', 'For the servant who preaches', 'Para o servo que prega')}</p>
            <h1 className="vg-rise mt-3 font-display text-4xl font-semibold leading-tight sm:text-6xl" style={{ animationDelay: '.25s' }}>
              <span className="text-gold-gradient">{tx('Versets par thème', 'Verses by theme', 'Versículos por tema')}</span>
            </h1>
            <p className="vg-rise mt-4 max-w-xl text-base text-white/75 sm:text-lg" style={{ animationDelay: '.4s' }}>
              {tx('Choisissez l’occasion, retournez les cartes et trouvez le verset de votre prédication, avec son histoire et son auteur.',
                'Choose the occasion, turn over the cards and find the verse for your sermon, with its background and author.',
                'Escolha a ocasião, vire as cartas e encontre o versículo da sua pregação, com o seu contexto e autor.')}
            </p>
            <div className="vg-rise mt-8 flex flex-col items-center gap-3 sm:flex-row" style={{ animationDelay: '.55s' }}>
              <button type="button" onClick={start} className="vg-pulse inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-gold-300 to-gold-500 px-8 py-4 text-lg font-bold text-night shadow-glow transition hover:scale-[1.03]">
                {tx('Commencer', 'Start', 'Começar')}<ArrowRight className="h-5 w-5" aria-hidden />
              </button>
              <button type="button" onClick={() => { fs.enter(); randomTheme(); }} className="inline-flex items-center gap-2 rounded-full border border-gold-300/50 px-6 py-3.5 font-semibold text-gold-100 transition hover:bg-white/10">
                <Shuffle className="h-5 w-5" aria-hidden />{tx('Un verset au hasard', 'A random verse', 'Um versículo ao acaso')}
              </button>
            </div>
            <button type="button" onClick={onList} className="vg-rise mt-6 inline-flex items-center gap-1.5 text-sm text-white/60 underline-offset-4 hover:text-white hover:underline" style={{ animationDelay: '.7s' }}>
              <List className="h-4 w-4" aria-hidden />{tx('Voir la liste complète et chercher', 'See the full list and search', 'Ver a lista completa e procurar')}
            </button>
            <div className="vg-rise mt-5" style={{ animationDelay: '.8s' }}><AddShortcutButton /></div>
            {locale !== 'fr' && <p className="mt-6 max-w-md text-xs text-white/45">{tx('', 'The verses and their background are in French (Torah Bible, Tanakh).', 'Os versículos e o seu contexto estão em francês (Bíblia Torá, Tanakh).')}</p>}
          </div>
        </div>
      )}

      {screen === 'choose' && (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <TopBar onBack={() => setScreen('intro')} title={tx('Pour quelle occasion ?', 'For which occasion?', 'Para que ocasião?')} right={right} />
          <div className="mx-auto flex w-full max-w-md justify-center gap-1 rounded-full bg-white/10 p-1">
            {(['circonstance', 'theme'] as const).map((g) => (
              <button key={g} type="button" onClick={() => setGroup(g)}
                className={cn('flex-1 rounded-full px-4 py-2 text-sm font-semibold transition', group === g ? 'bg-gradient-to-b from-gold-300 to-gold-500 text-night' : 'text-white/75 hover:text-white')}>
                {g === 'circonstance' ? tx('Nos événements', 'Our events', 'Os nossos eventos') : tx('Thèmes de prédication', 'Sermon themes', 'Temas de pregação')}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-10 pt-5 sm:px-6">
            <div key={group} className="mx-auto grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
              {THEMES.filter((t) => t.group === group).map((t, i) => {
                const Icon = ICONS[t.id] ?? BookOpen;
                return (
                  <button key={t.id} type="button" onClick={() => openTheme(t)} style={{ animationDelay: `${i * 35}ms` }}
                    className="vg-tile group relative flex min-h-[124px] flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] p-4 text-left backdrop-blur transition hover:-translate-y-1 hover:border-gold-300/70 hover:bg-white/[0.1] active:scale-[.97]">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-b from-gold-300 to-gold-500 text-night shadow-glow transition group-hover:rotate-6 group-hover:scale-110">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="mt-3 block text-[14px] font-semibold leading-snug text-white sm:text-[15px]">{pick(t.label)}</span>
                    <span className="absolute right-3 top-3 rounded-full bg-white/10 px-2 text-[11px] font-bold text-white/70">{t.refs.length}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {screen === 'deck' && theme && (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <TopBar onBack={() => setScreen('choose')} title={pick(theme.label)} right={right} />
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-28 sm:px-6">
            <div className="mx-auto max-w-6xl">
              <div className="vg-rise flex flex-wrap items-center justify-center gap-2 text-center">
                {theme.types.map((id) => {
                  const t = PREACHING_TYPES.find((x) => x.id === id)!;
                  return <span key={id} className="rounded-full bg-gold-300/15 px-3 py-1 text-xs font-semibold text-gold-200">{pick(t.label)} <i className="font-normal text-gold-200/70">({t.kikongo})</i></span>;
                })}
              </div>
              <p className="vg-rise mx-auto mt-2 max-w-2xl text-center text-sm text-white/65" style={{ animationDelay: '.1s' }}>
                {tx(`Objectif n° ${theme.objectif} : `, `Objective no. ${theme.objectif}: `, `Objetivo n.º ${theme.objectif}: `)}{pick(OBJECTIVES[theme.objectif - 1])}
              </p>
              <p className="mt-1 text-center text-xs text-white/45">
                {tx(`${flipped.size} carte${flipped.size > 1 ? 's' : ''} retournée${flipped.size > 1 ? 's' : ''} sur ${order.length}`, `${flipped.size} of ${order.length} cards turned`, `${flipped.size} de ${order.length} cartas viradas`)}
              </p>
              <div key={deal} className={cn('mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5', shuffling && 'vg-shuffling')}>
                {order.map((r, i) => (
                  <GameCard key={r} vref={r} index={i} flipped={flipped.has(r)} highlight={chosen === r} picked={picks.includes(r)}
                    onFlip={() => setFlipped((f) => new Set(f).add(r))} onOpen={() => openChaire(order, r)} />
                ))}
              </div>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 z-20 flex justify-center gap-2 bg-gradient-to-t from-night-950 via-night-950/90 to-transparent px-3 pb-4 pt-8">
            <button type="button" onClick={() => drawRandom(theme.refs)} disabled={shuffling}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-gold-300 to-gold-500 px-5 py-3 font-bold text-night shadow-glow transition hover:scale-[1.03] disabled:opacity-60">
              <Shuffle className={cn('h-5 w-5', shuffling && 'animate-spin')} aria-hidden />{tx('Mélanger et tirer', 'Shuffle and draw', 'Baralhar e tirar')}
            </button>
            <button type="button" onClick={() => setFlipped(new Set(order))} className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-night-900/80 px-5 py-3 font-semibold text-white transition hover:bg-white/10">
              {tx('Tout retourner', 'Turn all', 'Virar todas')}
            </button>
          </div>
        </div>
      )}

      {screen === 'chaire' && chaire && (
        <Chaire key={chaire.list[chaire.i]} list={chaire.list} index={chaire.i} picks={picks} onToggle={toggle}
          onMove={(i) => setChaire({ ...chaire, i })} onClose={() => setScreen(theme ? 'deck' : 'choose')} right={right} />
      )}

      {showPicks && (
        <PicksPanel picks={picks} onClose={() => setShowPicks(false)} onClear={clear} onRemove={toggle}
          onRead={(r) => { setShowPicks(false); openChaire(picks, r); }} />
      )}
    </div>
  );
}

/** Mode chaire : un verset en grand, puis son histoire, puis son auteur. */
function Chaire({ list, index, picks, onToggle, onMove, onClose, right }: {
  list: string[]; index: number; picks: string[]; onToggle: (r: string) => void; onMove: (i: number) => void; onClose: () => void; right: ReactNode;
}) {
  const { tx, pick } = useI18n();
  const r = list[index];
  const [step, setStep] = useState(0);
  const [size, setSize] = useState(() => Number(localStorage.getItem('kcc-chaire-taille') ?? '1'));
  const [copied, setCopied] = useState(false);
  const touch = useRef<number | null>(null);
  useEffect(() => { try { localStorage.setItem('kcc-chaire-taille', String(size)); } catch { /* rien */ } }, [size]);

  const p = parseRef(r);
  const authorId = authorOf(r);
  const author = AUTHORS[authorId];
  const book = LIVRES[p.book];
  const bookName = BOOKS[p.book]?.name ?? p.book;
  const steps = 3;
  const next = () => (step < steps - 1 ? setStep(step + 1) : index < list.length - 1 && onMove(index + 1));
  const prev = () => (step > 0 ? setStep(step - 1) : index > 0 && onMove(index - 1));

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const text = `*${refLabel(r)}*\n${verseText(r)}\n\n${NOTES[r] ?? ''}\n\n${tx('Versets par thème :', 'Verses by theme:', 'Versículos por tema:')} ${SITE}/versets`;
  const copy = async () => { try { await navigator.clipboard.writeText(text.replace(/\*/g, '')); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* rien */ } };
  const picked = picks.includes(r);
  const labels = [tx('Le verset', 'The verse', 'O versículo'), tx('Bref historique', 'Background', 'Contexto'), tx('L’auteur', 'The author', 'O autor')];
  const fontVerse = [`clamp(1.35rem, 3.2vw + .6rem, 2.6rem)`, `clamp(1.6rem, 3.8vw + .7rem, 3.2rem)`, `clamp(1.9rem, 4.6vw + .8rem, 3.9rem)`][size];
  const fontText = [`clamp(1.05rem, 1.4vw + .6rem, 1.6rem)`, `clamp(1.2rem, 1.8vw + .7rem, 2rem)`, `clamp(1.4rem, 2.2vw + .8rem, 2.4rem)`][size];

  return (
    <div className="relative z-10 flex min-h-0 flex-1 flex-col"
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 60) (dx < 0 ? next() : prev()); }}>
      <TopBar onBack={onClose} title={<span className="text-gold-200">{refLabel(r)}</span>} right={right} />

      {/* Étapes */}
      <div className="flex justify-center gap-2 px-3">
        {labels.map((l, i) => (
          <button key={l} type="button" onClick={() => setStep(i)}
            className={cn('rounded-full px-3 py-1.5 text-xs font-semibold transition sm:text-sm', step === i ? 'bg-gold-400 text-night' : 'bg-white/10 text-white/70 hover:text-white')}>
            {l}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-5 py-6 sm:px-16">
        <div key={`${r}-${step}`} className="vg-slide mx-auto w-full max-w-5xl">
          {step === 0 && (
            <blockquote className="text-center font-display leading-snug text-white" style={{ fontSize: fontVerse }}>
              {VERSES[r]?.map(([n, t]) => (
                <span key={n}><sup className="mr-1 align-super font-sans text-[.4em] font-bold text-gold-300">{n}</sup>{t} </span>
              ))}
              <footer className="mt-6 font-sans text-[.45em] font-semibold uppercase tracking-[0.2em] text-gold-300">{refLabel(r)}</footer>
            </blockquote>
          )}
          {step === 1 && (
            <div className="text-center">
              <p className="text-sm font-bold uppercase tracking-[0.3em] text-gold-300">{tx('Ce qui se passe', 'What is happening', 'O que acontece')}</p>
              <p className="mt-5 leading-relaxed text-white/90" style={{ fontSize: fontText }}>{NOTES[r]}</p>
            </div>
          )}
          {step === 2 && (
            <div className="text-center">
              <p className="text-sm font-bold uppercase tracking-[0.3em] text-gold-300">
                {authorIsTraditional(r) ? tx('Auteur selon la tradition', 'Author according to tradition', 'Autor segundo a tradição') : tx('Auteur', 'Author', 'Autor')}
              </p>
              <p className="mt-3 font-display text-4xl font-semibold text-gold-gradient sm:text-5xl">{pick(author.name)}</p>
              {!UNKNOWN_AUTHORS.has(authorId) && <p className="mt-2 text-white/55">{tx(`Qui était ${author.name.fr} ?`, `Who was ${author.name.en}?`, `Quem foi ${author.name.pt}?`)}</p>}
              <p className="mx-auto mt-5 max-w-3xl leading-relaxed text-white/90" style={{ fontSize: fontText }}>{pick(author.bio)}</p>
              {book && (
                <p className="mx-auto mt-6 max-w-3xl rounded-3xl bg-white/[0.06] px-5 py-4 text-left text-[15px] leading-relaxed text-white/75">
                  <strong className="text-gold-200">{tx(`Le livre : ${bookName}. `, `The book: ${bookName}. `, `O livro: ${bookName}. `)}</strong>{book.quand} {book.pourquoi}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Commandes */}
      <div className="flex flex-wrap items-center justify-center gap-2 px-3 pb-4">
        <button type="button" onClick={prev} disabled={step === 0 && index === 0} aria-label={tx('Précédent', 'Previous', 'Anterior')}
          className="rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 disabled:opacity-30"><ChevronLeft className="h-6 w-6" aria-hidden /></button>
        <button type="button" onClick={() => onToggle(r)}
          className={cn('inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold transition', picked ? 'bg-gradient-to-b from-gold-300 to-gold-500 text-night shadow-glow' : 'border border-gold-300/50 text-gold-100 hover:bg-white/10')}>
          <Star className={cn('h-5 w-5', picked && 'vg-pop fill-night')} aria-hidden />
          {picked ? tx('Gardé', 'Kept', 'Guardado') : tx('Garder pour ma prédication', 'Keep for my sermon', 'Guardar para a pregação')}
        </button>
        <button type="button" onClick={copy} className="rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20" title={tx('Copier', 'Copy', 'Copiar')}>
          {copied ? <Check className="h-5 w-5 text-emerald-300" aria-hidden /> : <Copy className="h-5 w-5" aria-hidden />}
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#25D366] p-3 text-white transition hover:brightness-95" title="WhatsApp">
          <Share2 className="h-5 w-5" aria-hidden />
        </a>
        <div className="inline-flex items-center rounded-full bg-white/10">
          <button type="button" onClick={() => setSize(Math.max(0, size - 1))} className="p-3 text-white disabled:opacity-30" disabled={size === 0} aria-label={tx('Texte plus petit', 'Smaller text', 'Texto mais pequeno')}><Minus className="h-4 w-4" aria-hidden /></button>
          <span className="text-xs font-bold text-white/70">A</span>
          <button type="button" onClick={() => setSize(Math.min(2, size + 1))} className="p-3 text-white disabled:opacity-30" disabled={size === 2} aria-label={tx('Texte plus grand', 'Larger text', 'Texto maior')}><Plus className="h-4 w-4" aria-hidden /></button>
        </div>
        <button type="button" onClick={next} disabled={step === steps - 1 && index === list.length - 1} aria-label={tx('Suivant', 'Next', 'Seguinte')}
          className="rounded-full bg-gold-400 p-3 text-night transition hover:bg-gold-300 disabled:opacity-30"><ChevronRight className="h-6 w-6" aria-hidden /></button>
      </div>
      <p className="pb-3 text-center text-xs text-white/40">{tx(`Passage ${index + 1} sur ${list.length} · glissez ou utilisez les flèches`, `Passage ${index + 1} of ${list.length} · swipe or use the arrows`, `Passagem ${index + 1} de ${list.length} · deslize ou use as setas`)}</p>
    </div>
  );
}

function PicksPanel({ picks, onClose, onClear, onRemove, onRead }: { picks: string[]; onClose: () => void; onClear: () => void; onRemove: (r: string) => void; onRead: (r: string) => void }) {
  const { tx } = useI18n();
  const [copied, setCopied] = useState(false);
  const all = picks.map((r) => `${refLabel(r)}\n${verseText(r)}`).join('\n\n');
  const copy = async () => { try { await navigator.clipboard.writeText(all); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* rien */ } };
  return (
    <div className="absolute inset-0 z-30 flex justify-end bg-night-950/60 backdrop-blur-sm" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="vg-panel flex h-full w-full max-w-md flex-col bg-night-900 shadow-lift">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <p className="font-display text-xl font-semibold text-gold-gradient">{tx('Ma prédication', 'My sermon', 'A minha pregação')}</p>
          <button type="button" onClick={onClose} className="rounded-full bg-white/10 p-2 text-white" aria-label={tx('Fermer', 'Close', 'Fechar')}><X className="h-5 w-5" aria-hidden /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {!picks.length ? (
            <p className="text-white/65">{tx('Aucun verset gardé. En mode lecture, touchez l’étoile « Garder pour ma prédication ».', 'No verse kept yet. In reading mode, tap the star “Keep for my sermon”.', 'Nenhum versículo guardado. No modo de leitura, toque na estrela «Guardar para a pregação».')}</p>
          ) : (
            <ol className="space-y-3">
              {picks.map((r, i) => (
                <li key={r} className="vg-rise rounded-2xl bg-white/[0.06] p-4" style={{ animationDelay: `${i * 50}ms` }}>
                  <div className="flex items-start justify-between gap-2">
                    <button type="button" onClick={() => onRead(r)} className="text-left font-display text-lg font-semibold text-gold-200 hover:underline">{i + 1}. {refLabel(r)}</button>
                    <button type="button" onClick={() => onRemove(r)} className="rounded-full p-1 text-white/50 hover:text-white" aria-label={tx('Retirer', 'Remove', 'Retirar')}><X className="h-4 w-4" aria-hidden /></button>
                  </div>
                  <p className="mt-1 line-clamp-3 text-sm text-white/70">{verseText(r)}</p>
                </li>
              ))}
            </ol>
          )}
        </div>
        {!!picks.length && (
          <div className="flex flex-wrap gap-2 border-t border-white/10 px-5 py-4">
            <button type="button" onClick={() => onRead(picks[0])} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-gold-300 to-gold-500 px-4 py-2 text-sm font-bold text-night"><Expand className="h-4 w-4" aria-hidden />{tx('Prêcher avec', 'Preach with them', 'Pregar com eles')}</button>
            <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white">{copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}{tx('Copier tout', 'Copy all', 'Copiar tudo')}</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(all)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white"><Share2 className="h-4 w-4" aria-hidden />WhatsApp</a>
            <button type="button" onClick={onClear} className="ml-auto text-sm text-white/50 hover:text-white">{tx('Tout effacer', 'Clear all', 'Apagar tudo')}</button>
          </div>
        )}
      </aside>
    </div>
  );
}

function GameStyles() {
  return (
    <style>{`
      .vg-perspective{perspective:1200px}
      .vg-card-inner{transition:transform .7s cubic-bezier(.2,.8,.2,1);transform-style:preserve-3d}
      .vg-flipped{transform:rotateY(180deg)}
      .vg-face{backface-visibility:hidden;-webkit-backface-visibility:hidden}
      .vg-back-face{transform:rotateY(180deg)}
      @keyframes vg-deal{from{opacity:0;transform:translateY(60px) rotate(-8deg) scale(.7)}to{opacity:1;transform:none}}
      .vg-deal{animation:vg-deal .6s cubic-bezier(.2,.9,.3,1.2) both}
      @keyframes vg-shuffle{0%,100%{transform:none}25%{transform:translateX(-14px) rotate(-6deg)}50%{transform:translateX(14px) rotate(6deg)}75%{transform:translateY(-10px) rotate(-3deg)}}
      .vg-shuffling>div{animation:vg-shuffle .3s ease-in-out 3}
      @keyframes vg-chosen{0%,100%{box-shadow:0 0 0 0 rgba(214,174,92,0)}50%{box-shadow:0 0 0 8px rgba(214,174,92,.35),0 0 60px rgba(214,174,92,.6)}}
      .vg-chosen{border-radius:1.75rem;animation:vg-chosen 1.6s ease-in-out infinite;z-index:2}
      @keyframes vg-shine{0%{transform:translateX(-120%) skewX(-20deg)}60%,100%{transform:translateX(220%) skewX(-20deg)}}
      .vg-shine::after{content:'';position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.18),transparent);animation:vg-shine 3.8s ease-in-out infinite}
      @keyframes vg-dust{from{transform:translateY(0)}to{transform:translateY(-110vh)}}
      .vg-dust{animation:vg-dust linear infinite}
      @keyframes vg-aurora{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(6%,4%,0) scale(1.15)}}
      .vg-aurora{animation:vg-aurora 18s ease-in-out infinite}
      @keyframes vg-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
      .vg-float{animation:vg-float 5s ease-in-out infinite}
      @keyframes vg-ring{0%{transform:scale(.9);opacity:.9}100%{transform:scale(1.35);opacity:0}}
      .vg-ring{animation:vg-ring 2.4s ease-out infinite}
      @keyframes vg-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
      .vg-rise{animation:vg-rise .7s cubic-bezier(.2,.7,.2,1) both}
      .vg-tile{animation:vg-rise .5s cubic-bezier(.2,.7,.2,1) both}
      @keyframes vg-pulse{0%,100%{box-shadow:0 10px 40px -10px rgba(214,174,92,.55),0 0 0 0 rgba(214,174,92,.5)}50%{box-shadow:0 10px 40px -10px rgba(214,174,92,.55),0 0 0 14px rgba(214,174,92,0)}}
      .vg-pulse{animation:vg-pulse 2s ease-in-out infinite}
      @keyframes vg-pop{0%{transform:scale(.4)}60%{transform:scale(1.3)}100%{transform:scale(1)}}
      .vg-pop{display:inline-block;animation:vg-pop .4s ease-out}
      @keyframes vg-slide{from{opacity:0;transform:translateX(40px)}to{opacity:1;transform:none}}
      .vg-slide{animation:vg-slide .45s cubic-bezier(.2,.7,.2,1) both}
      @keyframes vg-panel{from{transform:translateX(100%)}to{transform:none}}
      .vg-panel{animation:vg-panel .35s cubic-bezier(.2,.7,.2,1) both}
      @media (prefers-reduced-motion: reduce){.vg-deal,.vg-tile,.vg-rise,.vg-slide,.vg-panel,.vg-dust,.vg-aurora,.vg-float,.vg-ring,.vg-pulse,.vg-shine::after,.vg-shuffling>div,.vg-chosen{animation:none!important}.vg-card-inner{transition:none}}
    `}</style>
  );
}
