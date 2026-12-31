import { useMemo, useState } from 'react';
import { Check, Copy, Search, Share2 } from 'lucide-react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { usePageMeta } from '@/hooks/usePageMeta';
import { OFFICIAL_PARISHES, PARISH_COUNTRIES, type ParishCountry } from '@/content/paroisses';
import { useI18n, type Locale } from '@/i18n';
import { buildWishesMessage, buildWishesUrl } from './BestWishesPage';

/**
 * « Un cadeau pour chaque paroisse » : la liste officielle des paroisses, chacune
 * avec « 👉 ici » qui ouvre son enveloppe de vœux 2027 (/meilleurs-voeux?p=<numéro>).
 */

const MAX_NAME = 40;

/** Message WhatsApp avec toutes les paroisses, un lien après chaque nom. */
/** Lien court d'une paroisse : jesuiskcciste.com/v/41 (redirige vers son enveloppe). */
export function shortWishesUrl(n: number, locale: Locale): string {
  return `jesuiskcciste.com/v/${n}${locale === 'fr' ? '' : locale === 'en' ? 'e' : 'p'}`;
}

export function buildParishListMessage(from: string, locale: Locale): string {
  const t = { fr: 0, en: 1, pt: 2 }[locale];
  const head = [
    ['🎁 *UN CADEAU POUR CHAQUE PAROISSE*', '🎁 *A GIFT FOR EVERY PARISH*', '🎁 *UM PRESENTE PARA CADA PARÓQUIA*'][t],
    ['Bonne année 2027 ! Cherchez votre paroisse et touchez le lien pour ouvrir son enveloppe : une parole pour 2027, une bénédiction et une image pour votre statut.', 'Happy New Year 2027! Find your parish and tap the link to open its envelope: a word for 2027, a blessing and an image for your status.', 'Feliz Ano Novo 2027! Procure a sua paróquia e toque no link para abrir o envelope: uma palavra para 2027, uma bênção e uma imagem para o seu estado.'][t],
    '',
  ];
  // Lien court (WhatsApp ne permet pas de cacher un lien derrière « clique ici »).
  const rows = OFFICIAL_PARISHES.map((p) => `${p.name} 👉 ${shortWishesUrl(p.n, locale)}`);
  const foot = ['', from ? [`De la part de ${from}`, `From ${from}`, `Da parte de ${from}`][t] : '', 'Je suis KCCiste · https://jesuiskcciste.com'].filter((l, i) => l || i === 0);
  return [...head, ...rows, ...foot].join('\n');
}

export default function ParishGiftsPage() {
  const { locale, tx } = useI18n();
  const [params] = useSearchParams();
  const [from, setFrom] = useState((params.get('de') ?? '').trim().slice(0, MAX_NAME));
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState(false);

  usePageMeta({
    title: tx('🎁 Un cadeau de vœux pour chaque paroisse', '🎁 A New Year gift for every parish', '🎁 Um presente de Ano Novo para cada paróquia'),
    description: tx(
      'Cherchez votre paroisse et ouvrez son enveloppe KCC : une parole pour 2027, une bénédiction et une image pour votre statut.',
      'Find your parish and open its KCC envelope: a word for 2027, a blessing and an image for your status.',
      'Procure a sua paróquia e abra o envelope KCC: uma palavra para 2027, uma bênção e uma imagem para o seu estado.',
    ),
    image: '/images/meilleurs-voeux-2027-enveloppe.jpg',
  });

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const map = new Map<ParishCountry, typeof OFFICIAL_PARISHES>();
    for (const p of OFFICIAL_PARISHES) {
      if (needle && !p.name.toLowerCase().includes(needle)) continue;
      map.set(p.country, [...(map.get(p.country) ?? []), p]);
    }
    return (Object.keys(PARISH_COUNTRIES) as ParishCountry[]).filter((c) => map.has(c)).map((c) => ({ c, list: map.get(c) ?? [] }));
  }, [q]);

  const name = from.trim();
  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(buildParishListMessage(name, locale));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* presse-papiers refusé */
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[linear-gradient(180deg,#2b4d8f_0%,#1a3268_30%,#0e1d42_70%,#070f24_100%)] px-4 pb-16 pt-10 text-white">
      <div className="mx-auto max-w-xl">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.22em] text-gold-200">{tx('Bonne année 2027', 'Happy New Year 2027', 'Feliz Ano Novo 2027')}</p>
        <h1 className="mt-1 text-center font-display text-3xl font-bold text-gold-100">{tx('🎁 Un cadeau pour chaque paroisse', '🎁 A gift for every parish', '🎁 Um presente para cada paróquia')}</h1>
        <p className="mx-auto mt-2 max-w-md text-center text-sm text-white/80">
          {tx('Touchez « 👉 clique ici » après le nom de votre paroisse : son enveloppe KCC s’ouvre avec une parole pour 2027, une bénédiction et une image pour votre statut.', 'Tap “👉 tap here” after your parish name: its KCC envelope opens with a word for 2027, a blessing and an image for your status.', 'Toque em «👉 toque aqui» depois do nome da sua paróquia: o envelope KCC abre com uma palavra para 2027, uma bênção e uma imagem para o seu estado.')}
        </p>

        <div className="mt-6 grid gap-2 rounded-3xl border border-gold-300/30 bg-white/[0.06] p-4">
          <label className="text-xs font-semibold text-white/70" htmlFor="pg-from">{tx('De la part de (facultatif)', 'From (optional)', 'Da parte de (opcional)')}</label>
          <input id="pg-from" value={from} maxLength={MAX_NAME} onChange={(e) => setFrom(e.target.value)} placeholder={tx('Votre nom', 'Your name', 'O seu nome')} className="rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-gold-300 focus:outline-none" />
          <button type="button" onClick={copyAll} className="mt-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white hover:brightness-110">
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? tx('Liste copiée ! Collez-la dans WhatsApp', 'List copied! Paste it in WhatsApp', 'Lista copiada! Cole-a no WhatsApp') : tx('Copier la liste complète pour WhatsApp', 'Copy the full list for WhatsApp', 'Copiar a lista completa para o WhatsApp')}
          </button>
        </div>

        <div className="relative mt-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('Chercher ma paroisse…', 'Find my parish…', 'Procurar a minha paróquia…')} className="w-full rounded-2xl border border-white/15 bg-white/10 py-3 pl-9 pr-3 text-sm text-white placeholder:text-white/40 focus:border-gold-300 focus:outline-none" />
        </div>

        {groups.map(({ c, list }) => (
          <section key={c} className="mt-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-200">{PARISH_COUNTRIES[c][locale]}</h2>
            <ul className="mt-2 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05]">
              {list.map((p) => {
                const path = new URL(buildWishesUrl(name, locale, p.n)).search;
                return (
                  <li key={p.n} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="min-w-0 flex-1 text-sm text-white/90">{p.name}</span>
                    <Link to={`/meilleurs-voeux${path}`} className="shrink-0 rounded-full bg-gold-300 px-3 py-1 text-sm font-bold text-night-950 hover:brightness-110">
                      👉 {tx('clique ici', 'tap here', 'toque aqui')}
                    </Link>
                    <a href={`https://wa.me/?text=${encodeURIComponent(buildWishesMessage(name, locale, p.n))}`} target="_blank" rel="noopener noreferrer" aria-label={tx(`Envoyer le cadeau de ${p.name} sur WhatsApp`, `Send the ${p.name} gift on WhatsApp`, `Enviar o presente de ${p.name} no WhatsApp`)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#25D366] text-white">
                      <Share2 className="h-4 w-4" aria-hidden />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {groups.length === 0 && <p className="mt-8 text-center text-sm text-white/70">{tx('Aucune paroisse trouvée.', 'No parish found.', 'Nenhuma paróquia encontrada.')}</p>}

        <p className="mt-10 text-center text-xs text-white/50">Je suis KCCiste · <Link to="/" className="underline">jesuiskcciste.com</Link></p>
      </div>
    </div>
  );
}

/** /v/:code → /meilleurs-voeux?p=… (code = numéro, suivi de e pour anglais ou p pour portugais). */
export function ShortWishesRedirect() {
  const { code = '' } = useParams();
  const m = /^(\d{1,3})([ep]?)$/.exec(code);
  if (!m) return <Navigate to="/meilleurs-voeux/paroisses" replace />;
  const lang = m[2] === 'e' ? 'en' : m[2] === 'p' ? 'pt' : 'fr';
  return <Navigate to={`/meilleurs-voeux?p=${m[1]}&lang=${lang}&v=2`} replace />;
}
