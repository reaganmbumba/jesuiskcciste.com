import { useParams } from 'react-router-dom';
import { ArrowLeft, Download, Lock } from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { ShareButtons } from '@/components/common/ShareButtons';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/States';
import { PageLoader } from '@/components/ui/Spinner';
import { ButtonLink, buttonClass } from '@/components/ui/Button';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/features/auth/AuthContext';
import { ArticleComments } from '@/features/news/ArticleComments';
import { MatriculeGate } from '@/features/news/MatriculeGate';
import { excerptLength, getReaderStatus, isPublicArticle } from '@/features/news/readerAccess';
import { can } from '@/lib/permissions';
import { listPublishedAnnouncements } from '@/services';
import { useI18n } from '@/i18n';
import { formatDate } from '@/utils/format';

/** Une publication privée n'est pas accessible par lien public (filtrage par audience, RLS en production). */

/** Une ligne courte entièrement en majuscules est un intertitre. */
const isHeading = (p: string) => p.length > 3 && p.length < 90 && /\p{L}/u.test(p) && p === p.toUpperCase();
/** Un paragraphe entièrement entre guillemets est une citation. */
const isQuote = (p: string) => { const t = p.trim(); return t.length > 40 && /^[«“]/.test(t) && /[»”]\s*(\([^)]*\))?\.?$/.test(t); };
/** Une ligne qui commence par « • » est un élément de liste. */
const isBullet = (p: string) => p.trim().startsWith('• ');
function renderParagraph(p: string, i: number) {
  if (isHeading(p)) return <h3 key={i} className="!mt-7 text-sm font-bold tracking-wide text-night">{p}</h3>;
  if (isQuote(p)) return <blockquote key={i} className="my-5 rounded-r-2xl border-l-4 border-gold-400 bg-gold-50/60 px-5 py-4 font-display text-[1.05rem] italic leading-relaxed text-night">{p}</blockquote>;
  if (isBullet(p)) return <p key={i} className="!mb-2 flex gap-3 pl-1"><span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" /><span>{p.trim().slice(2)}</span></p>;
  return <p key={i}>{p}</p>;
}
export default function NewsDetailPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const { locale, tx } = useI18n();
  const { data, loading } = useAsync(async () => (await listPublishedAnnouncements({ signedIn: !!profile })).find((a) => a.id === id) ?? null, [id, profile?.id]);
  // Les communiqués sont pour tout le monde ; le reste demande le matricule sur cet appareil.
  const isPublic = !data || isPublicArticle(data);
  const reader = useAsync(
    () => (isPublic ? Promise.resolve('ok' as const) : getReaderStatus(!!profile, can(profile, 'announcements.create'), profile?.status === 'active' || profile?.status === 'pending').catch(() => 'matricule_requis' as const)),
    [isPublic, profile?.id, profile?.status],
  );
  if (loading || (!isPublic && reader.loading && !reader.data)) return <PageLoader />;
  if (!data) return (
    <div className="container-page py-16">
      <EmptyState icon={<Lock className="h-6 w-6" />} title={tx('Annonce introuvable ou réservée', 'Announcement not found or restricted', 'Anúncio não encontrado ou reservado')} description={profile ? tx('Cette annonce n’existe pas ou ne vous est pas destinée.', 'This announcement does not exist or is not meant for you.', 'Este anúncio não existe ou não se destina a si.') : tx('Cette annonce est peut-être réservée aux membres. Connectez-vous pour y accéder.', 'This announcement may be for members only. Log in to view it.', 'Este anúncio pode estar reservado aos membros. Inicie sessão para aceder.')} action={<ButtonLink to={profile ? '/actualites' : '/connexion'} variant="outline">{profile ? tx('Toutes les annonces', 'All announcements', 'Todos os anúncios') : tx('Se connecter', 'Log in', 'Iniciar sessão')}</ButtonLink>} />
    </div>
  );
  const paragraphs = data.content.split('\n');
  const locked = !isPublic && reader.data !== 'ok';
  let shown = paragraphs;
  if (locked) {
    const keep = excerptLength(paragraphs);
    let seen = 0;
    const cut = paragraphs.findIndex((p) => p.trim() && !isHeading(p) && ++seen > keep);
    shown = cut === -1 ? paragraphs.slice(0, 1) : paragraphs.slice(0, cut);
    // Ne pas finir l'extrait sur un intertitre.
    while (shown.length > 1 && (!shown[shown.length - 1].trim() || isHeading(shown[shown.length - 1]))) shown = shown.slice(0, -1);
  }
  return (
    <>
      <PageHeader image={data.imageUrl} eyebrow={data.category} title={data.title} description={data.summary}>
        <p className="text-sm text-white/65">{tx('Publié le', 'Published on', 'Publicado a')} {formatDate(data.publishedAt, locale)} · {data.author}</p>
      </PageHeader>
      <article className="container-page max-w-3xl py-12">
        {data.videoUrl
          ? <video src={data.videoUrl} poster={data.imageUrl ?? undefined} controls playsInline preload="metadata" className="mb-6 w-full rounded-2xl bg-black" />
          : data.gallery?.length
            ? <div className={data.gallery.length > 6 ? 'mb-6 grid grid-cols-3 gap-2 sm:gap-3' : 'mb-6 grid gap-3 sm:grid-cols-3'}>{data.gallery.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt="" className={data.gallery!.length > 6 ? 'aspect-square w-full rounded-xl object-cover sm:aspect-[3/4] sm:rounded-2xl' : 'aspect-[3/4] w-full rounded-2xl object-cover'} loading="lazy" /></a>)}</div>
            : data.imageUrl && <img src={data.imageUrl} alt="" className="mb-6 w-full rounded-2xl object-cover" loading="lazy" />}
        {data.pageLink && (
          <ButtonLink to={data.pageLink.to} variant="primary" className="mb-6 w-full !justify-start text-left !whitespace-normal" icon={<Lock className="h-5 w-5 shrink-0" aria-hidden />}>{data.pageLink.label}</ButtonLink>
        )}
        {data.download && !data.downloads?.length && (
          <a href={data.download.url} download={data.download.name} className={buttonClass('primary', 'md', 'mb-6 w-full !justify-start text-left !whitespace-normal')}>
            <Download className="h-5 w-5 shrink-0" aria-hidden />{data.download.label}
          </a>
        )}
        {!!data.downloads?.length && (
          <div className="mb-6 grid gap-2 sm:grid-cols-2">
            {[...(data.download ? [data.download] : []), ...data.downloads].map((d) => (
              <a key={d.url} href={d.url} download={d.name} className={buttonClass('primary', 'sm', '!h-auto min-h-9 w-full !justify-start py-2 text-left !text-[13px] !font-medium !whitespace-normal leading-snug')}>
                <Download className="h-4 w-4 shrink-0" aria-hidden />{d.label}
              </a>
            ))}
          </div>
        )}
        <Card className={locked ? 'relative overflow-hidden' : undefined}>
          <CardBody className="prose-kcc [overflow-wrap:anywhere]">{shown.map(renderParagraph)}</CardBody>
          {locked && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" aria-hidden />}
        </Card>
        {locked && reader.data && <MatriculeGate status={reader.data} onUnlocked={reader.reload} />}
        <ShareButtons title={data.title} text={data.summary} image={data.imageUrl} className="mt-6" />
        <ArticleComments articleId={data.id} />
        <ButtonLink to="/actualites" variant="ghost" className="mt-6" icon={<ArrowLeft className="h-4 w-4" />}>{tx('Toutes les annonces', 'All announcements', 'Todos os anúncios')}</ButtonLink>
      </article>
    </>
  );
}
