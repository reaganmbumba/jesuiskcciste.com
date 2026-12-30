import { useState } from 'react';
import { Check, Search } from 'lucide-react';
import { searchParishes, type DuelParish } from '@/features/games/duel';
import { useI18n } from '@/i18n';

/** Choix de la paroisse dans la liste officielle (recherche + liste). */
export function ParishPicker({ value, onChange }: { value: DuelParish | null; onChange: (p: DuelParish | null) => void }) {
  const { tx } = useI18n();
  const [query, setQuery] = useState('');
  const results = searchParishes(query).slice(0, 60);
  if (value) {
    return (
      <p className="mt-1 flex items-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900">
        <Check className="h-4 w-4 shrink-0" aria-hidden /> <span className="flex-1">{value.value}</span>
        <button type="button" onClick={() => onChange(null)} className="text-xs font-semibold text-gold-700 hover:underline">{tx('changer', 'change', 'mudar')}</button>
      </p>
    );
  }
  return (
    <>
      <label className="relative mt-1 block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx('Cherchez : Matete, Pika Pende, Luanda…', 'Search: Matete, Pika Pende, Luanda…', 'Procure: Matete, Pika Pende, Luanda…')} className="w-full rounded-2xl border border-night/15 py-2.5 pl-9 pr-3 text-sm focus:border-gold-500 focus:outline-none" aria-label={tx('Chercher ma paroisse', 'Search my parish', 'Procurar a minha paróquia')} />
      </label>
      <ul className="mt-2 max-h-52 overflow-y-auto rounded-2xl border border-night/[0.08]">
        {results.length === 0 && <li className="p-3 text-sm text-ink/60">{tx('Aucune paroisse trouvée. Essayez un autre mot.', 'No parish found. Try another word.', 'Nenhuma paróquia encontrada. Tente outra palavra.')}</li>}
        {results.map((p) => (
          <li key={p.n}>
            <button type="button" onClick={() => onChange(p)} className="flex w-full items-baseline gap-2 border-b border-night/[0.05] px-3 py-2 text-left text-sm hover:bg-gold-50">
              <span className="flex-1 font-medium text-night">{p.name}</span><span className="text-xs text-ink/55">{p.place}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
