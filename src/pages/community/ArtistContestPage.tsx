import { Link } from 'react-router-dom';
import { CalendarDays, ChevronRight, EyeOff, Headphones, Mic2, Sparkles, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { Skeleton } from '@/components/ui/Spinner';
import { useAsync } from '@/hooks/useAsync';
import { useI18n } from '@/i18n';
import { isSupabaseConfigured } from '@/config/env';
import { EVENINGS, EXAMPLE_GROUP_ID, REGISTRATION, listGroupsPublic, type VoiceGroupSummary } from '@/features/concours/voices';

/** /concours : « La Voix cachée », les soirées, les groupes et le groupe d’exemple. */
export default function ArtistContestPage() {
  const { tx, pick } = useI18n();
  const groups = useAsync(() => (isSupabaseConfigured ? listGroupsPublic() : Promise.resolve([] as VoiceGroupSummary[])), []);
  const now = Date.now();
  const list = groups.data ?? [];
  const open = list.filter((d) => now >= new Date(d.opensAt).getTime() && now < new Date(d.closesAt).getTime());
  const soon = list.filter((d) => now < new Date(d.opensAt).getTime()).reverse();
  const closed = list.filter((d) => now >= new Date(d.closesAt).getTime());

  const steps = [
    { icon: EyeOff, text: tx('Aucun nom, aucune paroisse : on vote pour la voix, pas pour la personne.', 'No names, no parishes: you vote for the voice, not the person.', 'Nenhum nome, nenhuma paróquia: vota-se na voz, não na pessoa.') },
    { icon: Headphones, text: tx('Écoutez les 4 voix du groupe, puis votez avec votre nom et votre paroisse.', 'Listen to the group’s 4 voices, then vote with your name and parish.', 'Ouça as 4 vozes do grupo e depois vote com o seu nome e a sua paróquia.') },
    { icon: Sparkles, text: tx('À la fin du vote, les chanteurs sont révélés. Les 2 premières voix passent.', 'When voting ends, the singers are revealed. The top 2 voices go through.', 'No fim da votação, os cantores são revelados. As 2 primeiras vozes passam.') },
  ];

  const Section = ({ title, items }: { title: string; items: VoiceGroupSummary[] }) => items.length === 0 ? null : (
    <section className="mt-8">
      <h2 className="mb-3 font-display text-xl font-semibold text-night">{title}</h2>
      <div className="space-y-3">
        {items.map((d) => (
          <Link key={d.id} to={`/concours/${d.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-soft transition hover:-translate-y-0.5">
            <Mic2 className="h-6 w-6 shrink-0 text-gold-600" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-night">{d.label}</p>
              <p className="text-xs text-ink/60">{tx(`${d.voices} voix cachées`, `${d.voices} hidden voices`, `${d.voices} vozes escondidas`)}</p>
            </div>
            <ChevronRight className="h-5 w-5 text-ink/40" aria-hidden />
          </Link>
        ))}
      </div>
    </section>
  );

  return (
    <>
      <PageHeader
        eyebrow={tx('Concours de chant KCC · Janvier 2027', 'KCC singing contest · January 2027', 'Concurso de canto KCC · Janeiro 2027')}
        title={tx('La Voix cachée', 'The Hidden Voice', 'A Voz escondida')}
        description={tx('On vote pour la voix, pas pour la personne. Une petite paroisse a les mêmes chances qu’une grande, et tout le monde attend la révélation.', 'You vote for the voice, not the person. A small parish has the same chance as a big one, and everyone waits for the reveal.', 'Vota-se na voz, não na pessoa. Uma paróquia pequena tem as mesmas hipóteses que uma grande, e todos esperam a revelação.')}
        image="/images/concours-artistes-partage.jpg"
      />
      <div className="container-page max-w-2xl pb-16 pt-8">
        <Link to="/concours/inscription" className="mb-6 flex items-center gap-3 rounded-2xl bg-gradient-to-b from-gold-300 to-gold-500 p-4 text-night shadow-glow">
          <Mic2 className="h-7 w-7" aria-hidden />
          <span className="flex-1"><b className="block text-lg">{tx('Tu chantes bien ? Inscris-toi', 'Do you sing well? Sign up', 'Cantas bem? Inscreve-te')}</b>
            <span className="text-sm">{REGISTRATION.fee
              ? tx(`Ouvert à tous · inscription ${REGISTRATION.fee}`, `Open to everyone · sign-up ${REGISTRATION.fee}`, `Aberto a todos · inscrição ${REGISTRATION.fee}`)
              : tx(`Ouvert à tous · gratuit · jusqu’au ${REGISTRATION.deadline.fr}`, `Open to everyone · free · until ${REGISTRATION.deadline.en}`, `Aberto a todos · grátis · até ${REGISTRATION.deadline.pt}`)}</span></span>
          <ChevronRight className="h-5 w-5" aria-hidden />
        </Link>
        <ol className="grid gap-3 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={i} className="rounded-2xl bg-white p-4 shadow-soft">
              <s.icon className="h-6 w-6 text-gold-600" aria-hidden />
              <p className="mt-2 text-sm text-ink/80"><b className="text-night">{i + 1}.</b> {s.text}</p>
            </li>
          ))}
        </ol>
        <section className="mt-8 rounded-2xl bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><CalendarDays className="h-5 w-5 text-gold-600" aria-hidden /> {tx('4 grandes soirées, à 20 h (heure de Kinshasa)', '4 big evenings, at 8 pm (Kinshasa time)', '4 grandes serões, às 20 h (hora de Kinshasa)')}</h2>
          <ul className="mt-3 divide-y divide-night/5">
            {EVENINGS.map((e) => (
              <li key={e.date} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                <b className="text-night">{pick({ fr: e.fr, en: e.en, pt: e.pt })}</b>
                <span className="text-right text-ink/70">{pick(e.round)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex items-center gap-2 text-xs text-ink/60"><Users className="h-4 w-4" aria-hidden /> {tx('Groupes de 4 voix, 2 qualifiées par groupe.', 'Groups of 4 voices, 2 qualify per group.', 'Grupos de 4 vozes, 2 qualificadas por grupo.')}</p>
        </section>
        {groups.loading ? <Skeleton className="mt-8 h-32" /> : (
          <>
            <Section title={tx('Vote ouvert', 'Voting open', 'Votação aberta')} items={open} />
            <Section title={tx('Bientôt', 'Coming soon', 'Em breve')} items={soon} />
            <Section title={tx('Résultats et révélations', 'Results and reveals', 'Resultados e revelações')} items={closed} />
          </>
        )}
        <Link to={`/concours/${EXAMPLE_GROUP_ID}`} className="mt-8 flex items-center gap-3 rounded-2xl border-2 border-dashed border-gold-400 bg-gold-50 p-4">
          <Mic2 className="h-6 w-6 text-gold-700" aria-hidden />
          <span className="flex-1 text-sm"><b className="text-night">{tx('Essayer le groupe d’exemple', 'Try the example group', 'Experimentar o grupo de exemplo')}</b><br /><span className="text-ink/65">{tx('Chanteurs inventés : rien n’est compté.', 'Made-up singers: nothing is counted.', 'Cantores inventados: nada é contado.')}</span></span>
          <ChevronRight className="h-5 w-5 text-gold-700" aria-hidden />
        </Link>
      </div>
    </>
  );
}
