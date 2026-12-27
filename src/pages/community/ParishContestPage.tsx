import { useEffect, useMemo, useState } from 'react';
import { Coins, Medal, Swords, Trophy, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { ButtonLink } from '@/components/ui/Button';
import { CONTEST, prizePlan, REGISTERED_PARISHES } from '@/content/concours-paroisses';
import { DUEL_PARISHES, parishRanking, type ParishRankRow } from '@/features/games/duel';
import { useI18n } from '@/i18n';

const ALL = DUEL_PARISHES.length;
const usd = (v: number) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} $`;
const pct = (v: number) => `${Math.round(v * 100)} %`;

/** Concours payant des paroisses : inscription par paroisse, cagnotte partagée entre les 3 premières du duel. */
export default function ParishContestPage() {
  const { tx } = useI18n();
  const [count, setCount] = useState(ALL);
  const plan = useMemo(() => prizePlan(count), [count]);
  const full = prizePlan(ALL);
  const places = [
    tx('1re place', '1st place', '1.º lugar'),
    tx('2e place', '2nd place', '2.º lugar'),
    tx('3e place', '3rd place', '3.º lugar'),
  ];
  const medal = ['text-gold-500', 'text-slate-400', 'text-amber-700'];
  const scenarios = [10, 25, 50, 100, ALL];

  return (
    <>
      <PageHeader
        eyebrow={tx('Jeux', 'Games', 'Jogos')}
        title={tx('Le concours des paroisses', 'The parish contest', 'O concurso das paróquias')}
        description={tx(
          `Chaque paroisse qui veut concourir s’inscrit pour ${usd(CONTEST.entryFee)}. Les membres jouent au duel des paroisses, et les 3 premières paroisses inscrites se partagent la cagnotte. Si les ${ALL} paroisses participent : ${usd(full.prizes[0])} pour la 1re, ${usd(full.prizes[1])} pour la 2e et ${usd(full.prizes[2])} pour la 3e.`,
          `Each parish that wants to compete registers for ${usd(CONTEST.entryFee)}. Members play the parish duel, and the top 3 registered parishes share the prize pot. If all ${ALL} parishes take part: ${usd(full.prizes[0])} for 1st, ${usd(full.prizes[1])} for 2nd and ${usd(full.prizes[2])} for 3rd.`,
          `Cada paróquia que quer concorrer inscreve-se por ${usd(CONTEST.entryFee)}. Os membros jogam o duelo das paróquias, e as 3 primeiras paróquias inscritas partilham o prémio. Se as ${ALL} paróquias participarem: ${usd(full.prizes[0])} para a 1.ª, ${usd(full.prizes[1])} para a 2.ª e ${usd(full.prizes[2])} para a 3.ª.`,
        )}
        image="/images/jeux/duel-paroisses-partage.jpg"
      >
        <ButtonLink to="/jeux/duel-paroisses" icon={<Swords className="h-4 w-4" aria-hidden />}>{tx('Jouer au duel des paroisses', 'Play the parish duel', 'Jogar o duelo das paróquias')}</ButtonLink>
      </PageHeader>

      <section className="container-page grid gap-6 py-10 lg:grid-cols-2 lg:py-14">
        <div className="rounded-3xl border border-night/[0.06] bg-white p-6 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-2xl font-medium text-night"><Coins className="h-6 w-6 text-gold-600" aria-hidden />{tx('Calculer les prix', 'Work out the prizes', 'Calcular os prémios')}</h2>
          <label className="mt-5 block text-sm font-semibold text-night" htmlFor="nb-paroisses">
            {tx('Nombre de paroisses inscrites', 'Number of registered parishes', 'Número de paróquias inscritas')}
          </label>
          <div className="mt-2 flex items-center gap-3">
            <input id="nb-paroisses" type="range" min={1} max={ALL} value={count} onChange={(e) => setCount(Number(e.target.value))} className="flex-1 accent-gold-600" />
            <input type="number" min={1} max={ALL} value={count} onChange={(e) => setCount(Math.min(ALL, Math.max(1, Number(e.target.value) || 1)))} className="w-20 rounded-xl border border-night/10 px-2 py-1.5 text-right font-semibold tabular-nums" aria-label={tx('Nombre de paroisses', 'Number of parishes', 'Número de paróquias')} />
          </div>
          <button type="button" onClick={() => setCount(ALL)} className="mt-2 text-xs font-semibold text-gold-700 underline">{tx(`Toutes les paroisses (${ALL})`, `All parishes (${ALL})`, `Todas as paróquias (${ALL})`)}</button>

          <p className="mt-5 rounded-2xl bg-night-900 px-4 py-3 text-white">
            <span className="block text-xs uppercase tracking-[0.18em] text-gold-300">{tx('Cagnotte', 'Prize pot', 'Prémio total')}</span>
            <span className="font-display text-3xl font-semibold tabular-nums">{usd(plan.pot)}</span>
            <span className="block text-xs text-white/60">{`${plan.parishes} × ${usd(CONTEST.entryFee)}`}</span>
          </p>
          {plan.organizer > 0 && (
            <p className="mt-2 text-sm text-ink/70">{tx(`Organisation (${pct(CONTEST.organizerShare)}) : ${usd(plan.organizer)}. À partager : ${usd(plan.distributed)}.`, `Organisation (${pct(CONTEST.organizerShare)}): ${usd(plan.organizer)}. To share: ${usd(plan.distributed)}.`, `Organização (${pct(CONTEST.organizerShare)}): ${usd(plan.organizer)}. A partilhar: ${usd(plan.distributed)}.`)}</p>
          )}
          <ol className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {plan.prizes.map((v, i) => (
              <li key={i} className="rounded-2xl border border-night/[0.06] bg-gold-50/60 px-1 py-3 text-center sm:p-4">
                <Medal className={`mx-auto h-7 w-7 ${medal[i]}`} aria-hidden />
                <p className="mt-1 text-sm font-semibold text-night">{places[i]}</p>
                <p className="whitespace-nowrap font-display text-lg font-semibold tabular-nums text-night sm:text-2xl">{usd(v)}</p>
                <p className="text-xs text-ink/60">{pct(CONTEST.prizeShares[i])}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-3xl border border-night/[0.06] bg-white p-6 shadow-soft">
          <h2 className="font-display text-2xl font-medium text-night">{tx('Selon le nombre de paroisses', 'Depending on the number of parishes', 'Conforme o número de paróquias')}</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full whitespace-nowrap text-xs tabular-nums sm:text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-ink/60">
                  <th className="py-2 pr-2">{tx('Paroisses', 'Parishes', 'Paróquias')}</th>
                  <th className="py-2 pr-2 text-right">{tx('Cagnotte', 'Pot', 'Total')}</th>
                  <th className="py-2 pr-2 text-right">1re</th>
                  <th className="py-2 pr-2 text-right">2e</th>
                  <th className="py-2 text-right">3e</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-night/[0.06]">
                {scenarios.map((n) => {
                  const p = prizePlan(n);
                  return (
                    <tr key={n} className={n === ALL ? 'font-semibold text-night' : ''}>
                      <td className="py-2 pr-2">{n === ALL ? tx(`Toutes (${n})`, `All (${n})`, `Todas (${n})`) : n}</td>
                      <td className="py-2 pr-2 text-right">{usd(p.pot)}</td>
                      <td className="py-2 pr-2 text-right">{usd(p.prizes[0])}</td>
                      <td className="py-2 pr-2 text-right">{usd(p.prizes[1])}</td>
                      <td className="py-2 text-right">{usd(p.prizes[2])}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h2 className="mt-8 font-display text-2xl font-medium text-night">{tx('Règlement', 'Rules', 'Regulamento')}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink/80">
            <li>{tx(`Chaque paroisse ou section autonome qui veut concourir paie ${usd(CONTEST.entryFee)} d’inscription, une seule fois.`, `Each parish or autonomous section that wants to compete pays a ${usd(CONTEST.entryFee)} registration fee, once.`, `Cada paróquia ou secção autónoma que quer concorrer paga ${usd(CONTEST.entryFee)} de inscrição, uma só vez.`)}</li>
            <li>{tx('Les membres de la paroisse jouent au duel des paroisses. Les points de chaque joueur s’ajoutent à sa paroisse (seul son meilleur score compte).', 'Parish members play the parish duel. Each player’s points add to their parish (only their best score counts).', 'Os membros da paróquia jogam o duelo das paróquias. Os pontos de cada jogador somam-se à sua paróquia (só conta a sua melhor pontuação).')}</li>
            <li>{tx('Seules les paroisses inscrites entrent au classement du concours.', 'Only registered parishes enter the contest ranking.', 'Só as paróquias inscritas entram na classificação do concurso.')}</li>
            <li>{tx(`À la fin du concours, la cagnotte est partagée : ${pct(CONTEST.prizeShares[0])} pour la 1re paroisse, ${pct(CONTEST.prizeShares[1])} pour la 2e et ${pct(CONTEST.prizeShares[2])} pour la 3e.`, `At the end of the contest, the pot is shared: ${pct(CONTEST.prizeShares[0])} for the 1st parish, ${pct(CONTEST.prizeShares[1])} for the 2nd and ${pct(CONTEST.prizeShares[2])} for the 3rd.`, `No fim do concurso, o prémio é partilhado: ${pct(CONTEST.prizeShares[0])} para a 1.ª paróquia, ${pct(CONTEST.prizeShares[1])} para a 2.ª e ${pct(CONTEST.prizeShares[2])} para a 3.ª.`)}</li>
            <li>{CONTEST.startDate && CONTEST.endDate
              ? tx(`Dates : du ${CONTEST.startDate} au ${CONTEST.endDate}.`, `Dates: from ${CONTEST.startDate} to ${CONTEST.endDate}.`, `Datas: de ${CONTEST.startDate} a ${CONTEST.endDate}.`)
              : tx('Les dates et la façon de payer l’inscription seront annoncées dans le groupe WhatsApp.', 'Dates and how to pay the registration will be announced in the WhatsApp group.', 'As datas e a forma de pagar a inscrição serão anunciadas no grupo WhatsApp.')}</li>
          </ol>
        </div>
      </section>

      <section className="container-page pb-14">
        <ContestBoard />
      </section>
    </>
  );
}

/** Paroisses inscrites, rangées selon le classement du duel. */
function ContestBoard() {
  const { tx } = useI18n();
  const [rows, setRows] = useState<ParishRankRow[] | null>(null);
  useEffect(() => {
    if (REGISTERED_PARISHES.length === 0) return;
    let alive = true;
    parishRanking(ALL).then((r) => { if (alive) setRows(r); }).catch(() => { if (alive) setRows([]); });
    return () => { alive = false; };
  }, []);
  const registered = REGISTERED_PARISHES;
  const ranked = useMemo(() => {
    const byParish = new Map((rows ?? []).map((r) => [r.parish, r]));
    return registered
      .map((p) => ({ parish: p, total: byParish.get(p)?.total ?? 0, players: byParish.get(p)?.players ?? 0 }))
      .sort((a, b) => b.total - a.total || b.players - a.players || a.parish.localeCompare(b.parish));
  }, [rows, registered]);
  const medal = ['text-gold-500', 'text-slate-400', 'text-amber-700'];
  return (
    <div className="rounded-3xl border border-night/[0.06] bg-white p-6 shadow-soft">
      <h2 className="flex items-center gap-2 font-display text-2xl font-medium text-night"><Trophy className="h-6 w-6 text-gold-600" aria-hidden />{tx('Paroisses inscrites', 'Registered parishes', 'Paróquias inscritas')}</h2>
      {registered.length === 0 ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink/70"><Users className="h-4 w-4" aria-hidden />{tx('Les inscriptions vont bientôt ouvrir. Aucune paroisse inscrite pour le moment.', 'Registration opens soon. No parish registered yet.', 'As inscrições abrem em breve. Nenhuma paróquia inscrita por enquanto.')}</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-ink/60">{tx(`${registered.length} paroisse(s) inscrite(s), cagnotte ${usd(prizePlan(registered.length).pot)}.`, `${registered.length} parish(es) registered, pot ${usd(prizePlan(registered.length).pot)}.`, `${registered.length} paróquia(s) inscrita(s), prémio ${usd(prizePlan(registered.length).pot)}.`)}</p>
          <ol className="mt-3 divide-y divide-night/[0.06]">
            {ranked.map((r, i) => (
              <li key={r.parish} className="flex items-center gap-3 py-2.5">
                <span className="grid w-7 place-items-center font-display text-lg font-semibold text-night/50">{i < 3 ? <Medal className={`h-5 w-5 ${medal[i]}`} aria-label={`${i + 1}`} /> : i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-night">{r.parish}</span>
                <span className="font-display text-lg font-semibold tabular-nums text-night">{r.total}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
