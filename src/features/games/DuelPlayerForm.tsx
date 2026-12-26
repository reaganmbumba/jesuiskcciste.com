import { useState, type FormEvent } from 'react';
import { Check, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { cleanPlayer, type Player } from '@/features/games/scores';
import { guessParish, searchParishes, type DuelParish } from '@/features/games/duel';
import { buildWhatsapp, dialCodeForParish, DIAL_CODES, splitWhatsapp } from '@/lib/whatsappNumber';
import { useI18n } from '@/i18n';

/**
 * Avant de jouer : nom, paroisse (liste officielle) et numéro WhatsApp avec
 * l'indicatif. Utilisé par le duel des paroisses et l'aventure du messager.
 */
export function DuelPlayerForm({ initial, onSave, onCancel }: { initial: Player | null; onSave: (p: Player) => void; onCancel: () => void }) {
  const { tx } = useI18n();
  const guessed = guessParish(initial?.parish);
  const known = splitWhatsapp(initial?.whatsapp);
  const [dial, setDial] = useState(known?.code ?? (guessed && dialCodeForParish(guessed.value)) ?? '+243');
  const [dialTouched, setDialTouched] = useState(!!known);
  const [phone, setPhone] = useState(known?.local ?? '');
  const [name, setName] = useState(initial?.name ?? '');
  const [chosen, setChosen] = useState<DuelParish | null>(guessed);
  const [query, setQuery] = useState(guessed || !initial?.parish ? '' : initial.parish.replace(/^paroisse\s+(de\s+|du\s+|d[’']\s*)?/i, '').replace(/\(.*\)/, '').trim());
  const [error, setError] = useState('');
  const results = searchParishes(query);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = cleanPlayer({ name, parish: chosen?.value ?? '' });
    if (n.name.length < 2) return setError(tx('Écrivez votre nom (2 lettres au moins).', 'Enter your name (at least 2 letters).', 'Escreva o seu nome (2 letras pelo menos).'));
    if (!chosen) return setError(tx('Touchez votre paroisse dans la liste.', 'Tap your parish in the list.', 'Toque na sua paróquia na lista.'));
    const whatsapp = buildWhatsapp(dial, phone);
    if (!whatsapp) return setError(tx('Écrivez votre numéro WhatsApp complet (après l’indicatif du pays).', 'Enter your full WhatsApp number (after the country code).', 'Escreva o seu número WhatsApp completo (depois do indicativo do país).'));
    onSave({ ...n, whatsapp });
  };
  return (
    <div className="fixed inset-0 z-[58] flex items-end justify-center bg-night/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <form onSubmit={submit} className="flex max-h-[94dvh] w-full flex-col rounded-t-3xl bg-white p-5 pb-6 shadow-lift animate-fade-up sm:max-w-sm sm:rounded-3xl">
        <h2 className="text-center font-display text-2xl font-semibold text-night">{tx('Qui joue, pour quelle paroisse ?', 'Who is playing, for which parish?', 'Quem joga, por que paróquia?')}</h2>
        <div className="mt-3">
          <Field label={tx('Votre nom', 'Your name', 'O seu nome')} required>
            {(f) => <Input {...f} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder={tx('Ex. : Reagan M.', 'E.g. Reagan M.', 'Ex.: Reagan M.')} />}
          </Field>
        </div>
        <p className="mt-3 text-sm font-semibold text-night">{tx('Votre paroisse', 'Your parish', 'A sua paróquia')} <span className="text-rose-600">*</span></p>
        {chosen ? (
          <p className="mt-1 flex items-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900">
            <Check className="h-4 w-4 shrink-0" aria-hidden /> <span className="flex-1">{chosen.value}</span>
            <button type="button" onClick={() => setChosen(null)} className="text-xs font-semibold text-gold-700 underline-offset-4 hover:underline">{tx('changer', 'change', 'mudar')}</button>
          </p>
        ) : (
          <>
            <label className="relative mt-1 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx('Cherchez : Matete, Pika Pende, Luanda…', 'Search: Matete, Pika Pende, Luanda…', 'Procure: Matete, Pika Pende, Luanda…')} className="w-full rounded-2xl border border-night/15 py-2.5 pl-9 pr-3 text-sm focus:border-gold-500 focus:outline-none" aria-label={tx('Chercher ma paroisse', 'Search my parish', 'Procurar a minha paróquia')} />
            </label>
            <ul className="mt-2 min-h-[8rem] flex-1 overflow-y-auto rounded-2xl border border-night/[0.08]">
              {results.length === 0 && <li className="p-3 text-sm text-ink/60">{tx('Aucune paroisse trouvée. Essayez un autre mot.', 'No parish found. Try another word.', 'Nenhuma paróquia encontrada. Tente outra palavra.')}</li>}
              {results.map((p) => (
                <li key={p.n}>
                  <button type="button" onClick={() => { setChosen(p); setError(''); const c = dialCodeForParish(p.value); if (c && !dialTouched) setDial(c); }} className="flex w-full items-baseline gap-2 border-b border-night/[0.05] px-3 py-2 text-left text-sm hover:bg-gold-50">
                    <span className="flex-1 font-medium text-night">{p.name}</span>
                    <span className="text-xs text-ink/55">{p.place}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[11px] text-ink/55">{tx('Liste officielle des paroisses de l’Église. Choisir dans la liste permet de bien additionner les points de chaque paroisse.', 'Official list of the Church’s parishes. Picking from the list makes sure each parish’s points add up correctly.', 'Lista oficial das paróquias da Igreja. Escolher na lista permite somar bem os pontos de cada paróquia.')}</p>
          </>
        )}
        <p className="mt-3 text-sm font-semibold text-night">{tx('Votre numéro WhatsApp', 'Your WhatsApp number', 'O seu número WhatsApp')} <span className="text-rose-600">*</span></p>
        <div className="mt-1 flex gap-2">
          <select value={dial} onChange={(e) => { setDial(e.target.value); setDialTouched(true); }} aria-label={tx('Indicatif du pays', 'Country code', 'Indicativo do país')}
            className="w-[7.5rem] shrink-0 rounded-2xl border border-night/15 bg-white px-2 py-2.5 text-sm focus:border-gold-500 focus:outline-none">
            {DIAL_CODES.map((d) => <option key={d.code + d.country} value={d.code}>{d.flag} {d.code} {d.country}</option>)}
          </select>
          <input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20}
            placeholder={tx('Ex. : 812 345 678', 'E.g. 812 345 678', 'Ex.: 812 345 678')} aria-label={tx('Numéro WhatsApp', 'WhatsApp number', 'Número WhatsApp')}
            className="min-w-0 flex-1 rounded-2xl border border-night/15 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none" />
        </div>
        <p className="mt-1 text-[11px] text-ink/55">{tx('Seule l’administration voit votre numéro, pour vous contacter (par exemple si vous gagnez). Il n’apparaît jamais dans le classement.', 'Only the administration sees your number, to contact you (for example if you win). It never appears in the ranking.', 'Só a administração vê o seu número, para o contactar (por exemplo se ganhar). Nunca aparece na classificação.')}</p>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <Button type="submit" variant="gold" className="mt-3 w-full">{tx('C’est moi !', 'That’s me!', 'Sou eu!')}</Button>
        <button type="button" onClick={onCancel} className="mt-2 w-full text-sm text-ink/60 hover:text-night">{tx('Annuler', 'Cancel', 'Cancelar')}</button>
      </form>
    </div>
  );
}
