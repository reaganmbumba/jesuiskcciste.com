import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, ChevronRight, Copy, Expand, Info, Search, Share2, Shrink, UserRound, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/format';
import { LanguageSwitch } from '@/components/layout/LanguagePicker';
import { ViewCount } from '@/features/views/ViewCount';
import {
  AUTHORS, NOTES, OBJECTIVES, PREACHING_TYPES, THEMES, UNKNOWN_AUTHORS, authorIsTraditional, authorOf, parseRef,
  type PreachingType, type Tri, type VerseTheme,
} from '@/content/versets-themes';
import { BOOKS, LIVRES, SITE, VERSES, norm, refLabel, verseText } from '@/features/versets/data';
import { AddShortcutButton } from '@/features/versets/AddShortcut';
import { VersesGame } from '@/features/versets/VersesGame';

type Hit = { ref: string; theme: VerseTheme };

/** Recherche simple : tous les mots doivent se trouver dans la référence, le texte, l'histoire, l'auteur ou le thème. */
function searchVerses(q: string, pick: (t: Tri) => string): Hit[] {
  const words = norm(q).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const seen = new Set<string>();
  const out: Hit[] = [];
  for (const theme of THEMES) {
    const themeText = norm(`${theme.label.fr} ${pick(theme.label)} ${theme.desc.fr} ${pick(theme.desc)}`);
    for (const ref of theme.refs) {
      if (seen.has(ref)) continue;
      const a = AUTHORS[authorOf(ref)];
      const hay = `${themeText} ${norm(refLabel(ref))} ${norm(verseText(ref))} ${norm(NOTES[ref] ?? '')} ${norm(a.name.fr)} ${norm(pick(a.name))}`;
      if (words.every((w) => hay.includes(w))) { seen.add(ref); out.push({ ref, theme }); }
    }
  }
  return out.slice(0, 80);
}

function useFullscreen() {
  const [on, setOn] = useState(false);
  const supported = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;
  useEffect(() => {
    const f = () => setOn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  return { on, supported, toggle };
}

function TypeBadge({ id }: { id: PreachingType }) {
  const { pick } = useI18n();
  const t = PREACHING_TYPES.find((x) => x.id === id)!;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2.5 py-0.5 text-[11px] font-semibold text-gold-700">
      {pick(t.label)} <span className="font-normal italic text-gold-700/70">({t.kikongo})</span>
    </span>
  );
}

function VerseCard({ vref: refId, theme, showTheme, onTheme }: { vref: string; theme: VerseTheme; showTheme?: boolean; onTheme?: (id: string) => void }) {
  const { tx, pick } = useI18n();
  const [copied, setCopied] = useState(false);
  const p = parseRef(refId);
  const label = refLabel(refId);
  const verses = VERSES[refId] ?? [];
  const authorId = authorOf(refId);
  const author = AUTHORS[authorId];
  const book = LIVRES[p.book];
  const bookName = BOOKS[p.book]?.name ?? p.book;
  const link = `${SITE}/versets?t=${theme.id}`;
  const shareText = `*${label}*\n${verses.map(([, t]) => t).join(' ')}\n\n${NOTES[refId] ?? ''}\n\n$${tx('Versets par thème :', 'Verses by theme:', 'Versículos por tema:')} ${link}`;

  const copy = async () => {
    try { await navigator.clipboard.writeText(shareText.replace(/\*/g, '')); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* rien */ }
  };

  return (
    <article className="rounded-3xl border border-night/5 bg-white p-5 shadow-soft sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {showTheme && (
            <button type="button" onClick={() => onTheme?.(theme.id)} className="mb-1 text-[11px] font-bold uppercase tracking-wider text-gold-700 hover:underline">
              {pick(theme.label)}
            </button>
          )}
          <h3 className="font-display text-xl font-semibold text-night sm:text-2xl">{label}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink/65"><UserRound className="h-4 w-4" aria-hidden />{authorIsTraditional(refId) ? tx('Auteur selon la tradition :', 'Author according to tradition:', 'Autor segundo a tradição:') : tx('Auteur :', 'Author:', 'Autor:')} <strong className="font-semibold text-ink/80">{pick(author.name)}</strong></p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full border border-night/10 px-3 py-1.5 text-xs font-semibold text-night transition hover:border-gold">
            {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? tx('Copié', 'Copied', 'Copiado') : tx('Copier', 'Copy', 'Copiar')}
          </button>
          <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-95">
            <Share2 className="h-4 w-4" aria-hidden />WhatsApp
          </a>
        </div>
      </header>

      <blockquote className="mt-4 border-l-4 border-gold-400 pl-4 font-display text-[17px] leading-relaxed text-night sm:text-lg">
        {verses.map(([n, t]) => (
          <span key={n}><sup className="mr-1 font-sans text-[11px] font-bold text-gold-600">{n}</sup>{t} </span>
        ))}
      </blockquote>

      {NOTES[refId] && (
        <div className="mt-4 rounded-2xl bg-mist px-4 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-night/60">{tx('Bref historique', 'Brief background', 'Breve contexto')}</p>
          <p className="mt-1 text-[15px] leading-relaxed text-ink/85">{NOTES[refId]}</p>
        </div>
      )}

      <div className="mt-3 grid items-start gap-2 sm:grid-cols-2">
        <details className="group rounded-2xl border border-night/10 px-4 py-2.5 open:bg-gold-50/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-night">
            {UNKNOWN_AUTHORS.has(authorId)
              ? tx('À propos de l’auteur', 'About the author', 'Sobre o autor')
              : tx(`Qui était ${author.name.fr} ?`, `Who was ${author.name.en}?`, `Quem foi ${author.name.pt}?`)}
            <ChevronRight className="h-4 w-4 transition group-open:rotate-90" aria-hidden />
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-ink/80">{pick(author.bio)}</p>
        </details>
        {book && (
          <details className="group rounded-2xl border border-night/10 px-4 py-2.5 open:bg-gold-50/60">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-night">
              {tx(`Le livre : ${bookName}`, `The book: ${bookName}`, `O livro: ${bookName}`)}
              <ChevronRight className="h-4 w-4 transition group-open:rotate-90" aria-hidden />
            </summary>
            <dl className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink/80">
              <div><dt className="inline font-semibold">{tx('Qui l’a écrit : ', 'Who wrote it: ', 'Quem o escreveu: ')}</dt><dd className="inline">{book.qui}</dd></div>
              <div><dt className="inline font-semibold">{tx('Quand : ', 'When: ', 'Quando: ')}</dt><dd className="inline">{book.quand}</dd></div>
              <div><dt className="inline font-semibold">{tx('Pour qui : ', 'For whom: ', 'Para quem: ')}</dt><dd className="inline">{book.aQui}</dd></div>
              <div><dt className="inline font-semibold">{tx('Pourquoi : ', 'Why: ', 'Porquê: ')}</dt><dd className="inline">{book.pourquoi}</dd></div>
            </dl>
          </details>
        )}
      </div>
    </article>
  );
}

function ThemeList({ group, title, filter, current, onPick }: { group: VerseTheme['group']; title: string; filter: PreachingType | null; current: string | null; onPick: (id: string) => void }) {
  const { pick } = useI18n();
  const items = THEMES.filter((t) => t.group === group && (!filter || t.types.includes(filter)));
  if (!items.length) return null;
  return (
    <div>
      <p className="px-3 pb-1.5 pt-4 text-[11px] font-bold uppercase tracking-wider text-white/45">{title}</p>
      <ul className="space-y-0.5">
        {items.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => onPick(t.id)} aria-current={current === t.id ? 'page' : undefined}
              className={cn('flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition',
                current === t.id ? 'bg-gradient-to-r from-gold-300 to-gold-500 font-semibold text-night' : 'text-white/85 hover:bg-white/[0.07]')}>
              <span>{pick(t.label)}</span>
              <span className={cn('shrink-0 rounded-full px-2 text-[11px] font-bold', current === t.id ? 'bg-night/15' : 'bg-white/10 text-white/60')}>{t.refs.length}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Versets bibliques par thème et par circonstance, en plein écran, pour préparer
 * vite une prédication : texte de la Bible Torah (Tanakh), bref historique, auteur.
 */
export default function VersesByThemePage() {
  const [params, setParams] = useSearchParams();
  // Par défaut : le jeu plein écran. La liste s'ouvre avec ?vue=liste (et pour les anciens liens ?t= / ?q=).
  const listMode = params.get('vue') === 'liste' || params.has('t') || params.has('q');
  if (!listMode) return <VersesGame onList={() => setParams({ vue: 'liste' })} />;
  return <VersesList />;
}

function VersesList() {
  const { tx, pick, locale } = useI18n();
  const [params, setParams] = useSearchParams();
  const themeId = params.get('t');
  const q = params.get('q') ?? '';
  const [draft, setDraft] = useState(q);
  const [filter, setFilter] = useState<PreachingType | null>(null);
  const fs = useFullscreen();
  const mainRef = useRef<HTMLDivElement>(null);

  const theme = THEMES.find((t) => t.id === themeId) ?? null;
  const hits = useMemo(() => (q.trim() ? searchVerses(q, pick) : null), [q, pick]);
  const total = useMemo(() => new Set(THEMES.flatMap((t) => t.refs)).size, []);

  useEffect(() => { document.title = `${theme ? `${pick(theme.label)} · ` : ''}${tx('Versets par thème', 'Verses by theme', 'Versículos por tema')} · JE SUIS KCCiste`; }, [theme, pick, tx]);
  useEffect(() => { setDraft(q); }, [q]);
  useEffect(() => { mainRef.current?.scrollTo({ top: 0 }); }, [themeId, q]);

  const go = (next: { t?: string | null; q?: string | null }) => {
    const p = new URLSearchParams({ vue: 'liste' });
    if (next.t) p.set('t', next.t);
    if (next.q) p.set('q', next.q);
    setParams(p);
  };
  // Recherche au fil de la frappe (petite pause pour ne pas chercher à chaque lettre)
  useEffect(() => {
    if (draft === q) return;
    const id = setTimeout(() => go({ q: draft.trim() || null, t: draft.trim() ? null : themeId }), 250);
    return () => clearTimeout(id);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps

  const showMain = !!theme || !!hits;
  const frOnly = locale !== 'fr';

  return (
    <div className="flex h-[100dvh] flex-col bg-mist text-ink">
      {/* Barre du haut */}
      <header className="z-10 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 bg-night px-3 py-2.5 text-white shadow-lift sm:px-5">
        <Link to="/versets" className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm text-white/70 transition hover:text-white" title={tx('Retour au jeu des cartes', 'Back to the card game', 'Voltar ao jogo das cartas')}>
          <ArrowLeft className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">{tx('Cartes', 'Cards', 'Cartas')}</span>
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          <BookOpen className="h-5 w-5 shrink-0 text-gold-300" aria-hidden />
          <h1 className="truncate font-display text-lg font-semibold sm:text-xl">{tx('Versets par thème', 'Verses by theme', 'Versículos por tema')}</h1>
        </div>
        <div className="order-last flex w-full items-center sm:order-none sm:ml-auto sm:w-auto sm:min-w-[320px] lg:min-w-[420px]">
          <label className="relative w-full">
            <span className="sr-only">{tx('Chercher un verset', 'Search for a verse', 'Procurar um versículo')}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" aria-hidden />
            <input value={draft} onChange={(e) => setDraft(e.target.value)} type="search"
              placeholder={tx('Chercher : pardon, Psaume 23, Moïse, deuil…', 'Search: pardon, Psaumes 23, Moïse, deuil…', 'Procurar: pardon, Psaumes 23, Moïse, deuil…')}
              className="w-full rounded-full border border-white/15 bg-white/[0.08] py-2 pl-9 pr-9 text-[15px] text-white placeholder:text-white/45 outline-none transition focus:border-gold-300 focus:bg-white/[0.12]" />
            {draft && (
              <button type="button" onClick={() => { setDraft(''); go({ t: themeId }); }} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/60 hover:text-white" aria-label={tx('Effacer', 'Clear', 'Apagar')}>
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </label>
        </div>
        <div className="ml-auto flex items-center gap-2 sm:ml-0">
          <LanguageSwitch light />
          {fs.supported && (
            <button type="button" onClick={fs.toggle} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/85 transition hover:border-gold-300 hover:text-white">
              {fs.on ? <Shrink className="h-4 w-4" aria-hidden /> : <Expand className="h-4 w-4" aria-hidden />}
              <span className="hidden md:inline">{fs.on ? tx('Quitter le plein écran', 'Exit full screen', 'Sair do ecrã inteiro') : tx('Plein écran', 'Full screen', 'Ecrã inteiro')}</span>
            </button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Liste des thèmes */}
        <aside className={cn('min-h-0 w-full shrink-0 overflow-y-auto bg-night-900 px-2 pb-10 text-white lg:block lg:w-[320px] xl:w-[360px]', showMain ? 'hidden' : 'block')}>
          <div className="px-3 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/45">{tx('Type de prédication', 'Type of sermon', 'Tipo de pregação')}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setFilter(null)} className={cn('rounded-full px-3 py-1 text-xs font-semibold transition', !filter ? 'bg-gold-400 text-night' : 'bg-white/10 text-white/75 hover:bg-white/15')}>{tx('Tous', 'All', 'Todos')}</button>
              {PREACHING_TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => setFilter(filter === t.id ? null : t.id)} title={t.kikongo}
                  className={cn('rounded-full px-3 py-1 text-xs font-semibold transition', filter === t.id ? 'bg-gold-400 text-night' : 'bg-white/10 text-white/75 hover:bg-white/15')}>
                  {pick(t.label)}
                </button>
              ))}
            </div>
          </div>
          <ThemeList group="circonstance" title={tx('Circonstances de nos événements', 'Occasions of our events', 'Circunstâncias dos nossos eventos')} filter={filter} current={themeId} onPick={(t) => go({ t })} />
          <ThemeList group="theme" title={tx('Thèmes souvent prêchés', 'Themes often preached', 'Temas muito pregados')} filter={filter} current={themeId} onPick={(t) => go({ t })} />
          <p className="px-3 pt-6 text-xs leading-relaxed text-white/45">
            {tx(`${total} passages, tous tirés de la Torah (Genèse à 2 Chroniques), texte de la Bible Torah (Tanakh).`, `${total} passages, all from the Torah (Genesis to 2 Chronicles), text of the Torah Bible (Tanakh), in French.`, `${total} passagens, todas tiradas da Torá (Génesis a 2 Crónicas), texto da Bíblia Torá (Tanakh), em francês.`)}
          </p>
        </aside>

        {/* Contenu */}
        <main ref={mainRef} className={cn('min-h-0 flex-1 overflow-y-auto', showMain ? 'block' : 'hidden lg:block')}>
          <div className="mx-auto max-w-4xl px-4 pb-16 pt-5 sm:px-6 lg:pt-8">
            {showMain && (
              <button type="button" onClick={() => { setDraft(''); go({}); }} className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-night shadow-soft lg:hidden">
                <ArrowLeft className="h-4 w-4" aria-hidden />{tx('Tous les thèmes', 'All themes', 'Todos os temas')}
              </button>
            )}

            {frOnly && (
              <p className="mb-4 flex gap-2 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-950">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {tx('', 'The verses, their background and the book notes are in French, from the Torah Bible (Tanakh) used by the Church.', 'Os versículos, o seu contexto e as notas dos livros estão em francês, da Bíblia Torá (Tanakh) usada pela Igreja.')}
              </p>
            )}

            {hits ? (
              <section aria-live="polite">
                <h2 className="font-display text-2xl font-semibold text-night">
                  {hits.length
                    ? tx(`${hits.length} passage${hits.length > 1 ? 's' : ''} pour « ${q} »`, `${hits.length} passage${hits.length > 1 ? 's' : ''} for “${q}”`, `${hits.length} passage${hits.length > 1 ? 'ns' : 'm'} para «${q}»`)
                    : tx(`Aucun passage pour « ${q} »`, `No passage for “${q}”`, `Nenhuma passagem para «${q}»`)}
                </h2>
                {!hits.length && <p className="mt-2 text-ink/70">{tx('Essayez un autre mot, par exemple : alliance, prière, jeunesse, mariage.', 'Try another word, for example: alliance, prière, jeunesse, mariage.', 'Experimente outra palavra, por exemplo: alliance, prière, jeunesse, mariage.')}</p>}
                <div className="mt-5 space-y-5">
                  {hits.map((h) => <VerseCard key={h.ref} vref={h.ref} theme={h.theme} showTheme onTheme={(t) => { setDraft(''); go({ t }); }} />)}
                </div>
              </section>
            ) : theme ? (
              <section>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gold-700">
                  {theme.group === 'theme' ? tx('Thème de prédication', 'Sermon theme', 'Tema de pregação') : tx('Circonstance', 'Occasion', 'Circunstância')}
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-night sm:text-4xl">{pick(theme.label)}</h2>
                <p className="mt-2 text-[16px] text-ink/75">{pick(theme.desc)}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{theme.types.map((t) => <TypeBadge key={t} id={t} />)}</div>
                <p className="mt-3 rounded-2xl border border-gold/30 bg-gold-50 px-4 py-2.5 text-sm text-ink/80">
                  <strong className="text-night">{tx(`Objectif n° ${theme.objectif} : `, `Objective no. ${theme.objectif}: `, `Objetivo n.º ${theme.objectif}: `)}</strong>{pick(OBJECTIVES[theme.objectif - 1])}
                </p>
                <div className="mt-6 space-y-5">
                  {theme.refs.map((r) => <VerseCard key={r} vref={r} theme={theme} />)}
                </div>
              </section>
            ) : (
              <Welcome total={total} onPick={(t) => go({ t })} />
            )}

            <div className="mt-10 flex justify-center"><ViewCount path="/versets" record /></div>
          </div>
        </main>
      </div>
    </div>
  );
}

function Welcome({ total, onPick }: { total: number; onPick: (id: string) => void }) {
  const { tx, pick } = useI18n();
  const circ = THEMES.filter((t) => t.group === 'circonstance');
  return (
    <section>
      <h2 className="font-display text-3xl font-semibold text-night sm:text-4xl">{tx('Trouver vite un verset pour sa prédication', 'Quickly find a verse for your sermon', 'Encontrar depressa um versículo para a pregação')}</h2>
      <p className="mt-3 text-[16px] leading-relaxed text-ink/75">
        {tx(
          `Pour les Apôtres, Prédicateurs, Disciples et Diaconesses : ${total} passages classés par thème et par circonstance. Pour chacun : le texte, un bref historique (qui parle, à qui, dans quelle situation), l’auteur et qui il était.`,
          `For Apostles, Preachers, Disciples and Deaconesses: ${total} passages sorted by theme and by occasion. For each one: the text, a brief background (who is speaking, to whom, in what situation), the author and who he was.`,
          `Para Apóstolos, Pregadores, Discípulos e Diaconisas: ${total} passagens classificadas por tema e por circunstância. Para cada uma: o texto, um breve contexto (quem fala, a quem, em que situação), o autor e quem ele era.`,
        )}
      </p>
      <AddShortcutButton className="mt-4 border-night/15 bg-night text-white hover:bg-night/90" />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-5 shadow-soft">
          <p className="font-display text-lg font-semibold text-night">{tx('La règle de l’EBNM', 'The EBNM rule', 'A regra da EBNM')}</p>
          <p className="mt-2 text-sm leading-relaxed text-ink/80">
            {tx(
              'Toute prédication tire sa source dans la Bible. L’Église a adopté la Torah, la Bible des Hébreux, qui commence par la Genèse et se termine au 2e livre des Chroniques (séminaire des serviteurs, 26 avril 2014). Tous les versets de cette page en viennent.',
              'Every sermon draws its source from the Bible. The Church adopted the Torah, the Hebrew Bible, which begins with Genesis and ends with 2 Chronicles (servants’ seminar, 26 April 2014). All the verses on this page come from it.',
              'Toda a pregação tem a sua fonte na Bíblia. A Igreja adotou a Torá, a Bíblia dos Hebreus, que começa no Génesis e termina no 2.º livro das Crónicas (seminário dos servos, 26 de abril de 2014). Todos os versículos desta página vêm dela.',
            )}
          </p>
        </div>
        <div className="rounded-3xl bg-white p-5 shadow-soft">
          <p className="font-display text-lg font-semibold text-night">{tx('Les cinq types de prédication', 'The five types of sermon', 'Os cinco tipos de pregação')}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">{PREACHING_TYPES.map((t) => <TypeBadge key={t.id} id={t.id} />)}</div>
          <p className="mt-3 text-sm leading-relaxed text-ink/80">{tx('Selon la circonstance du culte (Le KCCisme, chapitre « Le Culte »). Chaque prédication vise aussi l’un des cinq objectifs de l’enseignement.', 'According to the occasion of the service (Le KCCisme, chapter “Worship”). Each sermon also aims at one of the five objectives of the teaching.', 'Conforme a circunstância do culto (Le KCCisme, capítulo «O Culto»). Cada pregação visa também um dos cinco objetivos do ensino.')}</p>
        </div>
      </div>

      <h3 className="mt-8 font-display text-xl font-semibold text-night">{tx('Par circonstance', 'By occasion', 'Por circunstância')}</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {circ.map((t) => (
          <button key={t.id} type="button" onClick={() => onPick(t.id)} className="card-hover rounded-2xl bg-white p-4 text-left shadow-soft">
            <span className="block font-semibold text-night">{pick(t.label)}</span>
            <span className="mt-1 block text-sm text-ink/65">{pick(t.desc)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
