import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { LanguageSwitch } from '@/components/layout/LanguagePicker';
import { copyText } from '@/components/common/ShareButtons';
import { GROUP_EDITIONS, groupEdition, type GroupEdition, type GroupMessage } from '@/content/groupe';
import { useI18n, type Locale } from '@/i18n';

/** Date lisible dans la langue du visiteur. */
export function editionDate(date: string, locale: Locale) {
  const d = new Date(`${date}T12:00:00Z`);
  const tag = locale === 'pt' ? 'pt-PT' : locale === 'en' ? 'en-GB' : 'fr-FR';
  return d.toLocaleDateString(tag, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

const textOf = (m: GroupMessage, locale: Locale) => (locale === 'pt' ? m.pt : locale === 'en' ? m.en ?? m.fr : m.fr);
const titleOf = (m: GroupMessage, locale: Locale) => (locale === 'pt' ? m.titre.pt : locale === 'en' ? m.titre.en ?? m.titre.fr : m.titre.fr);

/** Mise en forme WhatsApp : *gras*, _italique_ et liens cliquables. */
function inline(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(https?:\/\/[^\s]+)|\*([^*\n]+)\*|(?<![\w/])_([^_\n]+)_(?![\w])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(line))) {
    if (m.index > last) out.push(line.slice(last, m.index));
    if (m[1]) {
      const href = m[1].replace(/[).,;!?]+$/, '');
      out.push(<a key={k++} href={href} className="break-all font-medium text-gold-700 underline underline-offset-2" target={href.includes('jesuiskcciste.com') ? undefined : '_blank'} rel="noopener noreferrer">{href}</a>);
      if (href.length < m[1].length) out.push(m[1].slice(href.length));
    } else if (m[2]) out.push(<strong key={k++} className="font-semibold text-night">{m[2]}</strong>);
    else if (m[3]) out.push(<em key={k++}>{m[3]}</em>);
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

export function WhatsAppText({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-ink/85">
      {text.split(/\n\s*\n/).map((para, i) => (
        <p key={i}>{para.split('\n').map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l)}</Fragment>)}</p>
      ))}
    </div>
  );
}

function MessageCard({ m, index }: { m: GroupMessage; index: number }) {
  const { locale, tx } = useI18n();
  const [copied, setCopied] = useState(false);
  const text = textOf(m, locale);
  const copy = async () => {
    if (await copyText(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };
  return (
    <article id={`m${index + 1}`} className="scroll-mt-24 rounded-3xl border border-night/[0.06] bg-white p-5 shadow-soft target:ring-2 target:ring-gold sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="eyebrow text-gold-600">{m.heure} · {titleOf(m, locale)}</p>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full border border-night/10 px-3 py-1.5 text-xs font-semibold text-night/70 hover:bg-night/[0.04]">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? tx('Copié', 'Copied', 'Copiado') : tx('Copier le message', 'Copy the message', 'Copiar a mensagem')}
        </button>
      </div>
      <div lang={locale}><WhatsAppText text={text} /></div>
    </article>
  );
}

function OtherEditions({ current }: { current?: GroupEdition | null }) {
  const { locale, tx } = useI18n();
  const list = GROUP_EDITIONS.filter((e) => e.date !== current?.date).slice(0, 14);
  if (!list.length) return null;
  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl font-semibold text-night">{tx('Autres journées', 'Other days', 'Outros dias')}</h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {list.map((e) => (
          <li key={e.date}>
            <Link to={`/groupe/${e.date}`} className="block rounded-2xl border border-night/[0.06] bg-white px-4 py-3 text-[15px] capitalize text-night hover:border-gold/40">{editionDate(e.date, locale)}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** /groupe et /groupe/:date : l'émission du groupe WhatsApp, en français ou en portugais. */
export default function GroupEditionPage() {
  const { date } = useParams();
  const { tx } = useI18n();
  const edition = date ? groupEdition(date) : GROUP_EDITIONS[0] ?? null;

  // Le lien WhatsApp vise un message précis (#m3) : on le fait défiler une fois la page affichée.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    return () => clearTimeout(t);
  }, [edition?.date]);

  const title = edition
    ? tx(`Le rendez-vous du jour : ${editionDate(edition.date, 'fr')}`, `Today's programme: ${editionDate(edition.date, 'en')}`, `O encontro do dia: ${editionDate(edition.date, 'pt')}`)
    : tx('Journée introuvable', 'Day not found', 'Dia não encontrado');

  return (
    <>
      <PageHeader
        eyebrow={tx('Groupe WhatsApp Je suis KCCiste', 'Je suis KCCiste WhatsApp group', 'Grupo WhatsApp Je suis KCCiste')}
        title={title}
        description={tx(
          'Les messages publiés dans le groupe WhatsApp, à lire dans votre langue.',
          'The messages posted in the WhatsApp group, to read in your language.',
          'As mensagens publicadas no grupo WhatsApp, para ler na sua língua.',
        )}
      >
        <LanguageSwitch light />
      </PageHeader>
      <section className="container-page max-w-3xl py-12">
        {edition ? (
          <div className="space-y-5">{edition.messages.map((m, i) => <MessageCard key={i} m={m} index={i} />)}</div>
        ) : (
          <p className="text-ink/70">{tx('Cette journée n’est pas encore en ligne.', 'This day is not online yet.', 'Este dia ainda não está disponível.')}</p>
        )}
        <OtherEditions current={edition} />
      </section>
    </>
  );
}
