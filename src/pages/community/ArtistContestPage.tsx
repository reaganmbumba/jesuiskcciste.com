import { Link } from 'react-router-dom';
import { ChevronRight, Headphones, Mic2, Users, Vote } from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { Skeleton } from '@/components/ui/Spinner';
import { useAsync } from '@/hooks/useAsync';
import { useI18n } from '@/i18n';
import { isSupabaseConfigured } from '@/config/env';
import { EXAMPLE_DUEL_ID, REGISTRATION, listDuels, type ArtistDuel } from '@/features/concours/artistDuels';

const short = (parish: string) => parish.replace(/^(Paroisse|Section autonome)\s+(de\s+|du\s+|des\s+|d[’']\s*)?/i, '').replace(/\s*\(.*\)$/, '');

/** /concours : les duels du concours des artistes, et le duel d’exemple. */
export default function ArtistContestPage() {
  const { tx } = useI18n();
  const duels = useAsync(() => (isSupabaseConfigured ? listDuels() : Promise.resolve([] as ArtistDuel[])), []);
  const now = Date.now();
  const list = duels.data ?? [];
  const open = list.filter((d) => now >= new Date(d.opensAt).getTime() && now < new Date(d.closesAt).getTime());
  const soon = list.filter((d) => now < new Date(d.opensAt).getTime()).reverse();
  const closed = list.filter((d) => now >= new Date(d.closesAt).getTime());

  const steps = [
    { icon: Headphones, text: tx('Écoutez l’artiste 1, puis l’artiste 2.', 'Listen to artist 1, then artist 2.', 'Ouça o artista 1, depois o artista 2.') },
    { icon: Vote, text: tx('Votez avec votre nom et votre paroisse.', 'Vote with your name and parish.', 'Vote com o seu nome e a sua paróquia.') },
    { icon: Users, text: tx('Les noms des votants sont affichés : un vote par personne.', 'Voters’ names are shown: one vote per person.', 'Os nomes dos votantes são mostrados: um voto por pessoa.') },
  ];

  const Section = ({ title, items }: { title: string; items: ArtistDuel[] }) => items.length === 0 ? null : (
    <section className="mt-8">
      <h2 className="mb-3 font-display text-xl font-semibold text-night">{title}</h2>
      <div className="space-y-3">
        {items.map((d) => (
          <Link key={d.id} to={`/concours/${d.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-soft transition hover:-translate-y-0.5">
            <Mic2 className="h-6 w-6 shrink-0 text-gold-600" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-gold-700">{d.label}</p>
              <p className="truncate font-semibold text-night">{d.a.name} ({short(d.a.parish)}) {tx('contre', 'vs', 'contra')} {d.b.name} ({short(d.b.parish)})</p>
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
        eyebrow={tx('Janvier 2027', 'January 2027', 'Janeiro 2027')}
        title={tx('Concours des artistes KCC', 'KCC artists contest', 'Concurso de artistas KCC')}
        description={tx('Des duels de chant entre paroisses, en groupes de 4 : les deux premiers de chaque groupe passent au tour suivant. C’est vous qui votez.', 'Singing duels between parishes, in groups of 4: the top two of each group go through to the next round. You vote.', 'Duelos de canto entre paróquias, em grupos de 4: os dois primeiros de cada grupo passam à fase seguinte. É você quem vota.')}
        image="/images/concours-artistes-partage.jpg"
      />
      <div className="container-page max-w-2xl pb-16 pt-8">
        <Link to="/concours/inscription" className="mb-6 flex items-center gap-3 rounded-2xl bg-gradient-to-b from-gold-300 to-gold-500 p-4 text-night shadow-glow">
          <Mic2 className="h-7 w-7" aria-hidden />
          <span className="flex-1"><b className="block text-lg">{tx('Tu chantes bien ? Inscris-toi', 'Do you sing well? Sign up', 'Cantas bem? Inscreve-te')}</b><span className="text-sm">{tx(`Ouvert à tous · inscription ${REGISTRATION.fee}, puis ${REGISTRATION.matchFee} par match`, `Open to everyone · sign-up ${REGISTRATION.fee}, then ${REGISTRATION.matchFee} per match`, `Aberto a todos · inscrição ${REGISTRATION.fee}, depois ${REGISTRATION.matchFee} por jogo`)}</span></span>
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
        {duels.loading ? <Skeleton className="mt-8 h-32" /> : (
          <>
            <Section title={tx('Vote ouvert', 'Voting open', 'Votação aberta')} items={open} />
            <Section title={tx('Bientôt', 'Coming soon', 'Em breve')} items={soon} />
            <Section title={tx('Résultats', 'Results', 'Resultados')} items={closed} />
            {list.length === 0 && <p className="mt-8 rounded-2xl bg-white p-5 text-sm text-ink/70 shadow-soft">{tx('Les premiers duels arrivent bientôt. En attendant, essayez le duel d’exemple.', 'The first duels are coming soon. Meanwhile, try the example duel.', 'Os primeiros duelos chegam em breve. Entretanto, experimente o duelo de exemplo.')}</p>}
          </>
        )}
        <Link to={`/concours/${EXAMPLE_DUEL_ID}`} className="mt-8 flex items-center gap-3 rounded-2xl border-2 border-dashed border-gold-400 bg-gold-50 p-4">
          <Mic2 className="h-6 w-6 text-gold-700" aria-hidden />
          <span className="flex-1 text-sm"><b className="text-night">{tx('Essayer le duel d’exemple', 'Try the example duel', 'Experimentar o duelo de exemplo')}</b><br /><span className="text-ink/65">{tx('Artistes inventés : rien n’est compté.', 'Made-up artists: nothing is counted.', 'Artistas inventados: nada é contado.')}</span></span>
          <ChevronRight className="h-5 w-5 text-gold-700" aria-hidden />
        </Link>
      </div>
    </>
  );
}
