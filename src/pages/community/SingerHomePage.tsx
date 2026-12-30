import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Clock, Lock, Mic, Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/Spinner';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useI18n } from '@/i18n';
import { autoTick, duelLabel, getMySpace, RECORD_HOURS, REGISTRATION, type MyDuel, type MySpace } from '@/features/concours/voices';

const short = (parish: string) => parish.replace(/^(Paroisse|Section autonome)\s+(de\s+|du\s+|des\s+|d[’']\s*)?/i, '').replace(/\s*\(.*\)$/, '');

/** /concours/moi/<clé> : l'espace personnel du chanteur, avec tous ses duels (créés tout seuls). */
export default function SingerHomePage() {
  const { key = '' } = useParams();
  const { tx, locale } = useI18n();
  const [space, setSpace] = useState<MySpace | null | 'missing' | 'error'>(null);
  const [now, setNow] = useState(() => Date.now());

  usePageMeta({
    title: tx('🎤 La Belle Voix KCC · Mon espace', '🎤 La Belle Voix KCC · My space', '🎤 La Belle Voix KCC · O meu espaço'),
    description: tx('Lien personnel du chanteur : ne le partagez pas.', 'Singer’s personal link: do not share it.', 'Link pessoal do cantor: não o partilhe.'),
  });

  useEffect(() => {
    let stop = false;
    const load = () => autoTick().then(() => getMySpace(key)).then((s) => { if (!stop) setSpace(s ?? 'missing'); }).catch(() => { if (!stop) setSpace('error'); });
    void load();
    const t = window.setInterval(() => { setNow(Date.now()); }, 30_000);
    const r = window.setInterval(() => { void load(); }, 5 * 60_000);
    return () => { stop = true; window.clearInterval(t); window.clearInterval(r); };
  }, [key]);

  if (space === null) return <div className="mx-auto max-w-xl px-4 py-10"><Skeleton className="h-48" /></div>;
  if (space === 'missing' || space === 'error') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Lock className="mx-auto h-10 w-10 text-ink/40" aria-hidden />
        <p className="mt-3 text-ink/70">{space === 'error'
          ? tx('Impossible de charger votre espace. Vérifiez votre connexion et réessayez.', 'Your space could not be loaded. Check your connection and try again.', 'Não foi possível carregar o seu espaço. Verifique a ligação e tente de novo.')
          : tx('Ce lien n’est pas valable.', 'This link is not valid.', 'Este link não é válido.')}</p>
        <Link to="/concours" className="mt-4 inline-block font-semibold text-gold-700 hover:underline">La Belle Voix KCC</Link>
      </div>
    );
  }

  const fmtH = (ms: number) => { const m = Math.max(0, Math.floor(ms / 60000)); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
  const state = (d: MyDuel) => {
    const until = new Date(d.recordUntil).getTime();
    if (!d.recorded && now >= until) return 'lost';
    if (!d.recorded) return 'record';
    if (d.opponent && !d.opponent.recorded && now < until) return 'waiting';
    if (now < new Date(d.closesAt).getTime() && now >= new Date(d.opensAt).getTime()) return 'vote';
    return 'done';
  };
  const todo = space.duels.filter((d) => state(d) === 'record');

  return (
    <div className="bg-mist pb-16">
      <header className="relative overflow-hidden bg-night-900 px-4 pb-8 pt-8 text-white">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold/25 blur-[90px]" aria-hidden />
        <div className="relative mx-auto max-w-xl">
          <p className="eyebrow text-gold-300">La Belle Voix KCC · {duelLabel(space.pool, locale)}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight">{tx(`Paix à vous, ${space.singerName}`, `Peace be with you, ${space.singerName}`, `A paz esteja consigo, ${space.singerName}`)}</h1>
          <p className="mt-2 text-sm text-white/80">{short(space.parish)}</p>
          <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-xs text-white/85">{tx('Votre lien pour tout le concours : ouvrez-le chaque jour et ne le donnez à personne.', 'Your link for the whole contest: open it every day and do not give it to anyone.', 'O seu link para todo o concurso: abra-o todos os dias e não o dê a ninguém.')}</p>
        </div>
      </header>

      <div className="mx-auto max-w-xl space-y-5 px-4 pt-6">
        <section className={`rounded-3xl p-5 shadow-soft ${todo.length ? 'bg-gold-100' : 'bg-white'}`}>
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Mic className="h-5 w-5 text-gold-600" aria-hidden /> {todo.length
            ? tx(`À enregistrer maintenant : ${todo.length}`, `To record now: ${todo.length}`, `Para gravar agora: ${todo.length}`)
            : tx('Rien à enregistrer pour le moment', 'Nothing to record for now', 'Nada para gravar por agora')}</h2>
          <p className="mt-1 text-sm text-ink/70">{tx(`Chaque nouveau duel apparaît ici tout seul, le jour venu. Vous avez ${RECORD_HOURS} heures pour l’enregistrer, sinon il est perdu par forfait.`, `Each new duel appears here by itself on its day. You have ${RECORD_HOURS} hours to record it, otherwise it is lost by forfeit.`, `Cada novo duelo aparece aqui sozinho no seu dia. Tem ${RECORD_HOURS} horas para o gravar, senão perde por falta de comparência.`)}</p>
          {REGISTRATION.matchFee && <p className="mt-2 text-xs text-ink/60">{tx(`Participation : ${REGISTRATION.matchFee} par duel.`, `Entry: ${REGISTRATION.matchFee} per duel.`, `Participação: ${REGISTRATION.matchFee} por duelo.`)}</p>}
        </section>

        {space.duels.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-night">{tx('Mes duels', 'My duels', 'Os meus duelos')}</h2>
            {[...space.duels].reverse().map((d) => {
              const s = state(d);
              const to = s === 'record' ? `/concours/${d.id}/chanter/${key}` : `/concours/${d.id}`;
              return (
                <Link key={d.id} to={to} className={`flex items-center gap-3 rounded-2xl p-4 shadow-soft transition hover:-translate-y-0.5 ${s === 'record' ? 'bg-night text-white' : 'bg-white'}`}>
                  {s === 'record' ? <Mic className="h-6 w-6 shrink-0 text-gold-300" aria-hidden /> : s === 'lost' ? <Clock className="h-6 w-6 shrink-0 text-rose-600" aria-hidden /> : <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" aria-hidden />}
                  <div className="min-w-0 flex-1">
                    <p className={`font-semibold ${s === 'record' ? 'text-white' : 'text-night'}`}>{duelLabel(d.label, locale)}</p>
                    {d.opponent && <p className={`text-sm ${s === 'record' ? 'text-white/80' : 'text-ink/70'}`}>{tx('contre', 'against', 'contra')} <b>{d.opponent.singerName}</b> ({short(d.opponent.parish)})</p>}
                    <p className={`mt-0.5 text-xs font-semibold ${s === 'record' ? 'text-gold-300' : s === 'lost' ? 'text-rose-700' : 'text-ink/55'}`}>{
                      s === 'record' ? tx(`Enregistrer ma voix · il reste ${fmtH(new Date(d.recordUntil).getTime() - now)}`, `Record my voice · ${fmtH(new Date(d.recordUntil).getTime() - now)} left`, `Gravar a minha voz · faltam ${fmtH(new Date(d.recordUntil).getTime() - now)}`)
                      : s === 'lost' ? tx('Pas de voix dans les 24 heures · perdu par forfait', 'No voice within 24 hours · lost by forfeit', 'Sem voz em 24 horas · perdido por falta de comparência')
                      : s === 'waiting' ? tx('Voix enregistrée · on attend l’autre chanteur', 'Voice saved · waiting for the other singer', 'Voz gravada · à espera do outro cantor')
                      : s === 'vote' ? tx('Vote ouvert : partagez le lien du duel', 'Voting open: share the duel link', 'Votação aberta: partilhe o link do duelo')
                      : tx('Voir le résultat', 'See the result', 'Ver o resultado')}</p>
                  </div>
                  <ChevronRight className={`h-5 w-5 ${s === 'record' ? 'text-white/60' : 'text-ink/40'}`} aria-hidden />
                </Link>
              );
            })}
          </section>
        )}

        {space.group.length > 0 && (
          <section className="rounded-3xl bg-white p-5 shadow-soft">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Users className="h-5 w-5 text-gold-600" aria-hidden /> {duelLabel(space.pool, locale)}</h2>
            <ul className="mt-2 divide-y divide-night/5 text-sm">
              {space.group.map((g) => <li key={g.singerName + g.parish} className="py-2"><b className="text-night">{g.singerName}</b> <span className="text-ink/60">({short(g.parish)})</span></li>)}
            </ul>
            <Link to={`/concours#${encodeURIComponent(space.pool)}`} className="mt-3 inline-block text-sm font-semibold text-gold-700 hover:underline">{tx('Voir le classement', 'See the table', 'Ver a classificação')}</Link>
          </section>
        )}
      </div>
    </div>
  );
}
