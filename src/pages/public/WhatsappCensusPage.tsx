import { useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Pencil, Search, Send, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ShareButtons } from '@/components/common/ShareButtons';
import {
  buildWhatsapp, cleanName, DIAL_CODES, dialCodeForParish, formatWhatsapp, getWaTotal, readWaLocal, saveWaLocal, searchWaParishes, submitWaCensus, WA_PARISHES, type WaLocal, type WaParish, type WaResult, type WaSex,
} from '@/features/census/whatsappCensus';
import { useAsync } from '@/hooks/useAsync';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/format';

const PATH = '/recensement-whatsapp';

/** Recensement rapide du groupe WhatsApp : paroisse, nom, sexe, un clic. */
export default function WhatsappCensusPage() {
  const { tx } = useI18n();
  const [saved, setSaved] = useState<WaLocal | null>(() => readWaLocal());
  const [editing, setEditing] = useState(false);
  /** Inscription d’une autre personne depuis ce téléphone (famille sans téléphone). */
  const [forOther, setForOther] = useState(false);
  const [name, setName] = useState('');
  const [sex, setSex] = useState<WaSex | ''>('');
  const [chosen, setChosen] = useState<WaParish | null>(null);
  const [dial, setDial] = useState('+243');
  const [dialTouched, setDialTouched] = useState(false);
  const [phone, setPhone] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<WaResult | null>(null);
  const [last, setLast] = useState<{ name: string; parish: string; sex: WaSex; whatsapp?: string | null } | null>(null);
  const total = useAsync(() => getWaTotal(), [done]);
  const results = searchWaParishes(query);

  const choose = (p: WaParish) => {
    setChosen(p);
    setError('');
    const code = dialCodeForParish(p.value);
    if (code && !dialTouched) setDial(code);
  };

  const startEdit = () => {
    if (!saved) return;
    setName(saved.name);
    setSex(saved.sex);
    const d = saved.whatsapp ? DIAL_CODES.map((x) => x.code).sort((a, b) => b.length - a.length).find((c) => saved.whatsapp!.startsWith(c)) : undefined;
    if (d) { setDial(d); setDialTouched(true); setPhone(saved.whatsapp!.slice(d.length)); }
    setChosen(WA_PARISHES.find((p) => p.value === saved.parish) ?? null);
    setEditing(true);
    setForOther(false);
    setDone(null);
  };

  const startOther = () => {
    setName(''); setSex(''); setChosen(null); setQuery(''); setError(''); setPhone('');
    setForOther(true);
    setEditing(false);
    setDone(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = cleanName(name);
    if (n.length < 2) return setError(tx('Écrivez votre nom.', 'Enter your name.', 'Escreva o seu nome.'));
    if (!sex) return setError(tx('Touchez Homme ou Femme.', 'Tap Male or Female.', 'Toque em Homem ou Mulher.'));
    if (!chosen) return setError(tx('Touchez votre paroisse dans la liste.', 'Tap your parish in the list.', 'Toque na sua paróquia na lista.'));
    const whatsapp = buildWhatsapp(dial, phone);
    if (!whatsapp) return setError(tx('Écrivez votre numéro WhatsApp complet (après l’indicatif du pays).', 'Enter your full WhatsApp number (after the country code).', 'Escreva o seu número WhatsApp completo (depois do indicativo do país).'));
    setError('');
    setBusy(true);
    try {
      const res = await submitWaCensus({ name: n, parish: chosen.value, sex, whatsapp }, editing ? saved?.token : null);
      if (res.token && !forOther) {
        const v = { token: res.token, name: n, parish: chosen.value, sex, whatsapp };
        saveWaLocal(v);
        setSaved(v);
      }
      setDone(res.status);
      setLast({ name: n, parish: chosen.value, sex, whatsapp });
      setEditing(false);
      setForOther(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : tx('L’envoi a échoué. Réessayez.', 'Sending failed. Try again.', 'O envio falhou. Tente de novo.'));
    } finally { setBusy(false); }
  };

  const title = tx('Recensement : combien sommes-nous ?', 'Census: how many are we?', 'Recenseamento: quantos somos?');
  const intro = tx(
    'Votre nom, Homme ou Femme, votre paroisse et votre numéro WhatsApp : c’est tout. Nous saurons combien nous sommes dans chaque paroisse.',
    'Your name, male or female, your parish and your WhatsApp number: that’s all. We will know how many we are in each parish.',
    'O seu nome, homem ou mulher, a sua paróquia e o seu número WhatsApp: é tudo. Saberemos quantos somos em cada paróquia.');
  usePageMeta({ title, description: intro });

  const showForm = editing || forOther || (!saved && done !== 'duplicate');
  const shown = last ?? saved;
  const people = total.data?.people ?? 0;

  return (
    <>
      <main className="min-h-[100dvh] bg-gradient-to-b from-night-950 via-night to-night-800 px-4 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <header className="mx-auto mb-5 max-w-lg text-center text-white">
          <a href="/" aria-label="Je suis KCCiste"><img src="/images/logo-kcc.png" alt="" className="mx-auto h-16 w-16 rounded-full ring-2 ring-gold-400/60" /></a>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">{tx('Groupe WhatsApp Je suis KCCiste', 'Je suis KCCiste WhatsApp group', 'Grupo WhatsApp Je suis KCCiste')}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold leading-tight">{title}</h1>
          <p className="mt-2 text-sm text-white/75">{intro}</p>
        </header>
        <div className="mx-auto max-w-lg">
          {people > 0 && (
            <p className="mb-4 flex items-center justify-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 text-sm text-white">
              <Users className="h-4 w-4 text-gold-300" aria-hidden />
              <span><b className="tabular-nums">{people.toLocaleString('fr-FR')}</b> {tx('KCCistes déjà recensés', 'KCCistes counted so far', 'KCCistas já recenseados')}</span>
            </p>
          )}

          {!showForm ? (
            <div className="rounded-3xl border border-night/[0.08] bg-white p-6 text-center shadow-sm">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden />
              {done === 'duplicate' && !editing ? (
                <>
                  <h2 className="mt-3 font-display text-2xl font-semibold text-night">{tx('Déjà recensé', 'Already counted', 'Já recenseado')}</h2>
                  <p className="mt-2 text-sm text-ink/70">{tx('Ce nom est déjà inscrit dans cette paroisse. Merci, vous êtes compté une seule fois.', 'This name is already listed in this parish. Thank you, you are counted only once.', 'Este nome já está inscrito nesta paróquia. Obrigado, é contado uma só vez.')}</p>
                </>
              ) : (
                <>
                  <h2 className="mt-3 font-display text-2xl font-semibold text-night">{done === 'updated' ? tx('Inscription corrigée', 'Entry corrected', 'Inscrição corrigida') : tx('Merci, vous êtes recensé !', 'Thank you, you are counted!', 'Obrigado, está recenseado!')}</h2>
                  {shown && <p className="mt-2 text-sm text-ink/70"><b>{shown.name}</b> · {shown.sex === 'M' ? tx('Homme', 'Male', 'Homem') : tx('Femme', 'Female', 'Mulher')} · {shown.parish}{shown.whatsapp && <><br />{formatWhatsapp(shown.whatsapp)}</>}</p>}
                </>
              )}
              <p className="mt-4 text-sm text-ink/70">{tx('Invitez les autres membres du groupe à se faire recenser :', 'Invite the other group members to be counted:', 'Convide os outros membros do grupo a recensear-se:')}</p>
              <ShareButtons className="mt-3 justify-center" url={PATH}
                title={tx('Recensement du groupe Je suis KCCiste', 'Je suis KCCiste group census', 'Recenseamento do grupo Je suis KCCiste')}
                text={tx('Combien sommes-nous dans chaque paroisse ? Un clic pour vous faire recenser : votre paroisse, votre nom, Homme ou Femme.', 'How many are we in each parish? One click to be counted: your parish, your name, male or female.', 'Quantos somos em cada paróquia? Um clique para se recensear: a sua paróquia, o seu nome, homem ou mulher.')} />
              {saved && (
                <button type="button" onClick={startEdit} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700 underline-offset-4 hover:underline">
                  <Pencil className="h-4 w-4" aria-hidden />{tx('Corriger mon inscription', 'Correct my entry', 'Corrigir a minha inscrição')}
                </button>
              )}
              <button type="button" onClick={startOther} className="mt-4 block w-full text-sm text-ink/60 hover:text-night">{tx('Inscrire une autre personne (un parent sans téléphone…)', 'Register someone else (a relative without a phone…)', 'Inscrever outra pessoa (um familiar sem telefone…)')}</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-5 rounded-3xl border border-night/[0.08] bg-white p-5 shadow-sm sm:p-7">
              {editing && <p className="rounded-2xl border border-gold-300 bg-gold-50 px-4 py-2.5 text-sm text-night">{tx('Vous corrigez votre inscription.', 'You are correcting your entry.', 'Está a corrigir a sua inscrição.')}</p>}
              {forOther && <p className="rounded-2xl border border-gold-300 bg-gold-50 px-4 py-2.5 text-sm text-night">{tx('Vous inscrivez une autre personne : écrivez son nom à elle.', 'You are registering someone else: write their name.', 'Está a inscrever outra pessoa: escreva o nome dela.')}</p>}

              <Field label={tx('1. Votre nom', '1. Your name', '1. O seu nome')} required hint={tx('NOM Postnom Prénom', 'SURNAME Middle name First name', 'APELIDO Nome do meio Nome')}>
                {(f) => <Input {...f} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" placeholder={tx('Ex. : MBUMBA Reagan', 'E.g. MBUMBA Reagan', 'Ex.: MBUMBA Reagan')} />}
              </Field>

              <div>
                <p className="mb-2 text-sm font-semibold text-night">{tx('2. Vous êtes', '2. You are', '2. É')} <span className="text-rose-600">*</span></p>
                <div className="grid grid-cols-2 gap-3" role="radiogroup">
                  {(['M', 'F'] as const).map((s) => (
                    <button key={s} type="button" role="radio" aria-checked={sex === s} onClick={() => { setSex(s); setError(''); }}
                      className={cn('rounded-2xl border-2 px-4 py-3 text-base font-semibold transition', sex === s ? 'border-gold-500 bg-gold-50 text-night' : 'border-night/10 text-ink/75 hover:border-gold-300')}>
                      {sex === s && <Check className="mr-1.5 inline h-4 w-4" aria-hidden />}
                      {s === 'M' ? tx('Homme', 'Male', 'Homem') : tx('Femme', 'Female', 'Mulher')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1 text-sm font-semibold text-night">{tx('3. Votre paroisse', '3. Your parish', '3. A sua paróquia')} <span className="text-rose-600">*</span></p>
                {chosen ? (
                  <p className="flex items-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-900">
                    <Check className="h-4 w-4 shrink-0" aria-hidden /> <span className="flex-1">{chosen.value}</span>
                    <button type="button" onClick={() => setChosen(null)} className="text-xs font-semibold text-gold-700 underline-offset-4 hover:underline">{tx('changer', 'change', 'mudar')}</button>
                  </p>
                ) : (
                  <>
                    <label className="relative block">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden />
                      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tx('Cherchez : Matete, Pika Pende, Luanda…', 'Search: Matete, Pika Pende, Luanda…', 'Procure: Matete, Pika Pende, Luanda…')}
                        className="w-full rounded-2xl border border-night/15 py-2.5 pl-9 pr-3 text-sm focus:border-gold-500 focus:outline-none" aria-label={tx('Chercher ma paroisse', 'Search my parish', 'Procurar a minha paróquia')} />
                    </label>
                    <ul className="mt-2 max-h-64 overflow-y-auto rounded-2xl border border-night/[0.08]">
                      {results.length === 0 && <li className="p-3 text-sm text-ink/60">{tx('Aucune paroisse trouvée. Essayez un autre mot.', 'No parish found. Try another word.', 'Nenhuma paróquia encontrada. Tente outra palavra.')}</li>}
                      {results.map((p) => (
                        <li key={p.n}>
                          <button type="button" onClick={() => choose(p)} className="flex w-full items-baseline gap-2 border-b border-night/[0.05] px-3 py-2.5 text-left text-sm hover:bg-gold-50">
                            <span className="flex-1 font-medium text-night">{p.name}</span>
                            <span className="text-xs text-ink/55">{p.place}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              <div>
                <p className="mb-1 text-sm font-semibold text-night">{tx('4. Votre numéro WhatsApp', '4. Your WhatsApp number', '4. O seu número WhatsApp')} <span className="text-rose-600">*</span></p>
                <div className="flex gap-2">
                  <select value={dial} onChange={(e) => { setDial(e.target.value); setDialTouched(true); }} aria-label={tx('Indicatif du pays', 'Country code', 'Indicativo do país')}
                    className="w-[7.5rem] shrink-0 rounded-2xl border border-night/15 bg-white px-2 py-2.5 text-sm focus:border-gold-500 focus:outline-none">
                    {DIAL_CODES.map((d) => <option key={d.code + d.country} value={d.code}>{d.flag} {d.code} {d.country}</option>)}
                  </select>
                  <input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20}
                    placeholder={dial === '+243' ? '812 345 678' : tx('Numéro', 'Number', 'Número')} aria-label={tx('Numéro WhatsApp', 'WhatsApp number', 'Número WhatsApp')}
                    className="min-w-0 flex-1 rounded-2xl border border-night/15 px-3 py-2.5 text-base tracking-wide focus:border-gold-500 focus:outline-none" />
                </div>
                <p className="mt-1 text-[11px] text-ink/55">{tx('Choisissez l’indicatif de votre pays, puis écrivez votre numéro (sans le 0 du début).', 'Choose your country code, then write your number (without the leading 0).', 'Escolha o indicativo do seu país e escreva o seu número (sem o 0 inicial).')}</p>
              </div>

              {error && <p className="text-sm font-medium text-red-600" role="alert">{error}</p>}
              <Button type="submit" variant="gold" size="lg" className="w-full" loading={busy} icon={<Send className="h-4 w-4" />}>
                {editing ? tx('Enregistrer la correction', 'Save the correction', 'Guardar a correção') : tx('Je me fais recenser', 'Count me in', 'Quero ser recenseado')}
              </Button>
              <p className="text-center text-[11px] text-ink/55">{tx('Seule l’administration du site voit les noms et les numéros. Le public voit seulement le total.', 'Only the site administration sees names and numbers. The public only sees the total.', 'Só a administração do site vê os nomes e os números. O público vê apenas o total.')}</p>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
