import { Link } from 'react-router-dom';
import { CalendarDays, ChevronRight, Coins, Headphones, Mic2, Swords, Trophy, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { Skeleton } from '@/components/ui/Spinner';
import { useAsync } from '@/hooks/useAsync';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/format';
import { isSupabaseConfigured } from '@/config/env';
import {
  autoTick, duelLabel, EXAMPLE_GROUP_ID, forfeit, isWaiting, PHASES, POINTS, PRIZES, RECORD_HOURS, QUALIFIED_PER_GROUP, REGISTRATION, examplePool, listGroupsPublic, standings, type VoiceGroupSummary,
} from '@/features/concours/voices';

const short = (parish: string) => parish.replace(/^(Paroisse|Section autonome)\s+(de\s+|du\s+|des\s+|d[’']\s*)?/i, '').replace(/\s*\(.*\)$/, '');

/** /concours : « La Belle Voix KCC », groupes de 4 et duels 1 contre 1 comme au football. */
export default function ArtistContestPage() {
  const { tx, pick, locale } = useI18n();
  const groups = useAsync(() => (isSupabaseConfigured ? autoTick().then(() => listGroupsPublic()) : Promise.resolve([] as VoiceGroupSummary[])), []);
  const now = Date.now();
  const list = groups.data ?? [];
  const open = list.filter((d) => now >= new Date(d.opensAt).getTime() && now < new Date(d.closesAt).getTime());
  const soon = list.filter((d) => now < new Date(d.opensAt).getTime()).reverse();
  const closed = list.filter((d) => now >= new Date(d.closesAt).getTime());
  const pools = [...new Set(list.map((d) => d.pool).filter(Boolean))].sort((a, b) => a.localeCompare(b));

  const steps = [
    { icon: Swords, text: tx('Groupes de 4 chanteurs, comme au football. Chacun affronte les 3 autres en duel : 1 contre 1.', 'Groups of 4 singers, like in football. Each one faces the other 3 in a duel: 1 on 1.', 'Grupos de 4 cantores, como no futebol. Cada um enfrenta os outros 3 em duelo: 1 contra 1.') },
    { icon: Mic2, text: tx(`Chaque chanteur enregistre sa voix sur le site, 2 minutes au plus, dans les ${RECORD_HOURS} heures. Sinon, il perd le duel par forfait.`, `Each singer records their voice on the site, 2 minutes at most, within ${RECORD_HOURS} hours. Otherwise they lose the duel by forfeit.`, `Cada cantor grava a sua voz no site, 2 minutos no máximo, em ${RECORD_HOURS} horas. Senão perde o duelo por falta de comparência.`) },
    { icon: Headphones, text: tx('Quand les 2 voix sont là, tout le monde écoute et vote avec son nom et sa paroisse pendant 24 heures.', 'Once both voices are in, everyone listens and votes with their name and parish for 24 hours.', 'Quando as 2 vozes estão gravadas, todos ouvem e votam com o nome e a paróquia durante 24 horas.') },
    { icon: Users, text: tx('Tout est automatique : le tirage se fait le 9 janvier, chaque duel s’ouvre tout seul à son jour, et les qualifiés passent tout seuls au tour suivant. Chaque chanteur reçoit un lien personnel où il retrouve tous ses duels.', 'Everything is automatic: the draw is on 9 January, each duel opens by itself on its day, and the qualified singers move on by themselves. Each singer gets a personal link with all their duels.', 'Tudo é automático: o sorteio é a 9 de janeiro, cada duelo abre sozinho no seu dia e os qualificados passam sozinhos à ronda seguinte. Cada cantor recebe um link pessoal com todos os seus duelos.') },
    { icon: Trophy, text: tx(`Victoire ${POINTS.win} points, égalité ${POINTS.draw} point. Les ${QUALIFIED_PER_GROUP} premiers de chaque groupe passent.`, `A win is ${POINTS.win} points, a draw ${POINTS.draw} point. The top ${QUALIFIED_PER_GROUP} of each group go through.`, `Vitória ${POINTS.win} pontos, empate ${POINTS.draw} ponto. Os ${QUALIFIED_PER_GROUP} primeiros de cada grupo passam.`) },
  ];

  const Duels = ({ title, items }: { title: string; items: VoiceGroupSummary[] }) => items.length === 0 ? null : (
    <section className="mt-8">
      <h2 className="mb-3 font-display text-xl font-semibold text-night">{title}</h2>
      <div className="space-y-3">
        {items.map((d) => (
          <Link key={d.id} to={`/concours/${d.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-soft transition hover:-translate-y-0.5">
            <Mic2 className="h-6 w-6 shrink-0 text-gold-600" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-night">{duelLabel(d.label, locale)}{forfeit(d) ? <span className="ml-2 text-xs font-normal text-rose-700">{tx('· forfait', '· forfeit', '· falta de comparência')}</span> : isWaiting(d) && <span className="ml-2 text-xs font-normal text-gold-700">{tx('· en attente des voix', '· waiting for the voices', '· à espera das vozes')}</span>}</p>
              <p className="text-sm text-ink/70">{d.entries.map((e, i) => (
                <span key={e.slot}>{i > 0 && <span className="text-ink/45">{d.entries.length === 2 ? tx(' contre ', ' vs ', ' contra ') : ', '}</span>}<b className="font-semibold text-night">{e.singerName}</b> ({short(e.parish)}){now >= new Date(d.closesAt).getTime() && !isWaiting(d) ? ` ${e.votes}` : ''}</span>
              ))}</p>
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
        title="La Belle Voix KCC"
        description={tx('Des groupes de 4 comme au football, des duels 1 contre 1, et un classement par points. Le nom et la paroisse de chaque chanteur et de chaque votant sont affichés.', 'Groups of 4 like in football, 1-on-1 duels, and a points table. The name and parish of every singer and every voter are shown.', 'Grupos de 4 como no futebol, duelos 1 contra 1 e uma classificação por pontos. O nome e a paróquia de cada cantor e de cada votante são mostrados.')}
        image="/images/concours-artistes-partage.jpg"
      />
      <div className="container-page max-w-2xl pb-16 pt-8">
        <Link to="/concours/inscription" className="mb-6 flex items-center gap-3 rounded-2xl bg-gradient-to-b from-gold-300 to-gold-500 p-4 text-night shadow-glow">
          <Mic2 className="h-7 w-7" aria-hidden />
          <span className="flex-1"><b className="block text-lg">{tx('Tu chantes bien ? Inscris-toi', 'Do you sing well? Sign up', 'Cantas bem? Inscreve-te')}</b>
            <span className="text-sm">{REGISTRATION.fee
              ? tx(`Ouvert à tous · inscription ${REGISTRATION.fee}`, `Open to everyone · sign-up ${REGISTRATION.fee}`, `Aberto a todos · inscrição ${REGISTRATION.fee}`)
              : tx(`Ouvert à tous · inscription gratuite · jusqu’au ${REGISTRATION.deadline.fr}`, `Open to everyone · free sign-up · until ${REGISTRATION.deadline.en}`, `Aberto a todos · inscrição grátis · até ${REGISTRATION.deadline.pt}`)}</span></span>
          <ChevronRight className="h-5 w-5" aria-hidden />
        </Link>
        <ol className="grid gap-3 sm:grid-cols-2">
          {steps.map((s, i) => (
            <li key={i} className="rounded-2xl bg-white p-4 shadow-soft">
              <s.icon className="h-6 w-6 text-gold-600" aria-hidden />
              <p className="mt-2 text-sm text-ink/80"><b className="text-night">{i + 1}.</b> {s.text}</p>
            </li>
          ))}
        </ol>
        {REGISTRATION.matchFee && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-gold-50 p-4 text-sm text-gold-900">
            <Coins className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <span>{tx(`L’inscription est gratuite. Chaque chanteur paie ${REGISTRATION.matchFee} par duel : 6 $ pour les 3 duels de groupe, 14 $ en tout pour un finaliste.`, `Sign-up is free. Each singer pays ${REGISTRATION.matchFee} per duel: $6 for the 3 group duels, $14 in all for a finalist.`, `A inscrição é grátis. Cada cantor paga ${REGISTRATION.matchFee} por duelo: 6 $ pelos 3 duelos de grupo, 14 $ ao todo para um finalista.`)}
              {REGISTRATION.payment.map((m) => <span key={m.number} className="mt-1 block">{tx('Paiement', 'Payment', 'Pagamento')} : {m.method} <b>{m.number}</b> ({m.name})</span>)}</span>
          </p>
        )}
        <section className="mt-4 rounded-2xl bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Trophy className="h-5 w-5 text-gold-600" aria-hidden /> {tx('Les prix', 'The prizes', 'Os prémios')}</h2>
          <ol className="mt-3 grid grid-cols-3 gap-2 text-center">
            {PRIZES.places.map((v, i) => (
              <li key={i} className={cn('rounded-xl p-3', i === 0 ? 'bg-gold-100' : 'bg-mist')}>
                <p className="text-xs font-semibold uppercase text-ink/60">{[tx('1er', '1st', '1.º'), tx('2e', '2nd', '2.º'), tx('3e', '3rd', '3.º')][i]}</p>
                <p className="font-display text-2xl font-semibold text-night">{v} $</p>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-ink/60">{tx(`Avec ${PRIZES.singers} chanteurs : ${PRIZES.total} $ de participations, partagés ${PRIZES.shares.join(' / ')} %. Les prix changent avec le nombre d’inscrits.`, `With ${PRIZES.singers} singers: $${PRIZES.total} of entries, shared ${PRIZES.shares.join(' / ')} %. The prizes change with the number of singers.`, `Com ${PRIZES.singers} cantores: ${PRIZES.total} $ de participações, divididos ${PRIZES.shares.join(' / ')} %. Os prémios mudam com o número de inscritos.`)}</p>
        </section>
        <section className="mt-8 rounded-2xl bg-white p-5 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><CalendarDays className="h-5 w-5 text-gold-600" aria-hidden /> {tx('Le calendrier', 'The calendar', 'O calendário')}</h2>
          <ul className="mt-3 divide-y divide-night/5">
            {PHASES.map((e, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                <b className="shrink-0 text-night">{pick(e.when)}</b>
                <span className="text-right text-ink/70">{pick(e.what)}</span>
              </li>
            ))}
          </ul>
        </section>

        {groups.loading ? <Skeleton className="mt-8 h-32" /> : (
          <>
            {pools.length > 0
              ? pools.map((p) => <PoolTable key={p} pool={p} duels={list.filter((d) => d.pool === p)} />)
              : <PoolTable pool={tx('Groupe A (exemple)', 'Group A (example)', 'Grupo A (exemplo)')} duels={examplePool()} example />}
            <Duels title={tx('Vote ouvert', 'Voting open', 'Votação aberta')} items={open} />
            <Duels title={tx('Bientôt', 'Coming soon', 'Em breve')} items={soon} />
            <Duels title={tx('Résultats', 'Results', 'Resultados')} items={closed} />
          </>
        )}
        <Link to={`/concours/${EXAMPLE_GROUP_ID}`} className="mt-8 flex items-center gap-3 rounded-2xl border-2 border-dashed border-gold-400 bg-gold-50 p-4">
          <Mic2 className="h-6 w-6 text-gold-700" aria-hidden />
          <span className="flex-1 text-sm"><b className="text-night">{tx('Essayer le duel d’exemple', 'Try the example duel', 'Experimentar o duelo de exemplo')}</b><br /><span className="text-ink/65">{tx('Chanteurs inventés : rien n’est compté.', 'Made-up singers: nothing is counted.', 'Cantores inventados: nada é contado.')}</span></span>
          <ChevronRight className="h-5 w-5 text-gold-700" aria-hidden />
        </Link>
      </div>
    </>
  );
}

/** Classement d’un groupe, comme au football. */
function PoolTable({ pool, duels, example }: { pool: string; duels: VoiceGroupSummary[]; example?: boolean }) {
  const { tx, locale } = useI18n();
  const rows = standings(duels);
  const played = duels.filter((d) => Date.now() >= new Date(d.closesAt).getTime()).length;
  return (
    <section id={example ? undefined : encodeURIComponent(pool)} className="mt-8 scroll-mt-20 rounded-2xl bg-white p-5 shadow-soft">
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Trophy className="h-5 w-5 text-gold-600" aria-hidden /> {tx('Classement', 'Table', 'Classificação')} · {duelLabel(pool, locale)}</h2>
      <p className="mt-1 text-xs text-ink/60">
        {example
          ? tx('Exemple avec des chanteurs inventés : le vrai classement apparaîtra ici après le tirage.', 'Example with made-up singers: the real table will appear here after the draw.', 'Exemplo com cantores inventados: a verdadeira classificação aparecerá aqui depois do sorteio.')
          : tx(`${played} duel(s) joué(s) sur ${duels.length}.`, `${played} of ${duels.length} duel(s) played.`, `${played} de ${duels.length} duelo(s) jogado(s).`)}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-ink/50">
              <th className="py-1 pr-2">#</th>
              <th className="py-1 pr-2">{tx('Chanteur', 'Singer', 'Cantor')}</th>
              <th className="px-1 py-1 text-center" title={tx('Joués', 'Played', 'Jogados')}>{tx('J', 'P', 'J')}</th>
              <th className="px-1 py-1 text-center" title={tx('Gagnés', 'Won', 'Vitórias')}>{tx('G', 'W', 'V')}</th>
              <th className="px-1 py-1 text-center" title={tx('Nuls', 'Drawn', 'Empates')}>{tx('N', 'D', 'E')}</th>
              <th className="px-1 py-1 text-center" title={tx('Perdus', 'Lost', 'Derrotas')}>{tx('P', 'L', 'D')}</th>
              <th className="px-1 py-1 text-center" title={tx('Votes pour et contre', 'Votes for and against', 'Votos a favor e contra')}>{tx('Votes', 'Votes', 'Votos')}</th>
              <th className="py-1 pl-1 text-right">{tx('Pts', 'Pts', 'Pts')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.key} className={cn('border-t border-night/5', i < QUALIFIED_PER_GROUP && played > 0 && 'bg-emerald-50')}>
                <td className="py-2 pr-2 font-semibold text-night">{i + 1}</td>
                <td className="py-2 pr-2"><b className="block font-semibold text-night">{r.singerName}</b><span className="text-xs text-ink/60">{short(r.parish)}</span></td>
                <td className="px-1 py-2 text-center">{r.played}</td>
                <td className="px-1 py-2 text-center">{r.won}</td>
                <td className="px-1 py-2 text-center">{r.drawn}</td>
                <td className="px-1 py-2 text-center">{r.lost}</td>
                <td className="whitespace-nowrap px-1 py-2 text-center text-ink/70">{r.votesFor}-{r.votesAgainst}</td>
                <td className="py-2 pl-1 text-right font-display text-base font-semibold text-night">{r.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-ink/55">{tx(`En vert : les ${QUALIFIED_PER_GROUP} qualifiés. À égalité de points : la différence de votes, puis le nombre de votes. Un forfait compte comme une défaite.`, `In green: the ${QUALIFIED_PER_GROUP} who qualify. If points are equal: vote difference, then number of votes. A forfeit counts as a defeat.`, `A verde: os ${QUALIFIED_PER_GROUP} qualificados. Em caso de empate em pontos: a diferença de votos, depois o número de votos. Uma falta de comparência conta como derrota.`)}</p>
    </section>
  );
}
