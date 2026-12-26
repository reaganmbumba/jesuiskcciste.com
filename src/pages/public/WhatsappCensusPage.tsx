import { useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Pencil, Search, Send, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { ShareButtons } from '@/components/common/ShareButtons';
import {
  cleanName, getWaTotal, readWaLocal, saveWaLocal, searchWaParishes, submitWaCensus, WA_PARISHES, type WaLocal, type WaParish, type WaResult, type WaSex,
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
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<WaResult | null>(null);
  const [last, setLast] = useState<{ name: string; parish: string; sex: WaSex } | null>(null);
  const total = useAsync(() => getWaTotal(), [done]);
  const results = searchWaParishes(query);

  const startEdit = () => {
    if (!saved) return;
    setName(saved.name);
    setSex(saved.sex);
    setChosen(WA_PARISHES.find((p) => p.value === saved.parish) ?? null);
    setEditing(true);
    setForOther(false);
    setDone(null);
  };

  const startOther = () => {
    setName(''); setSex(''); setChosen(null); setQuery(''); setError('');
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
    setError('');
    setBusy(true);
    try {
      const res = await submitWaCensus({ name: n, parish: chosen.value, sex }, editing ? saved?.token : null);
      if (res.token && !forOther) {
        const v = { token: res.token, name: n, parish: chosen.value, sex };
        saveWaLocal(v);
        setSaved(v);
      }
      setDone(res.status);
      setLast({ name: n, parish: chosen.value, sex });
      setEditing(false);
      setForOther(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : tx('L’envoi a échoué. Réessayez.', 'Sending failed. Try again.', 'O envio falhou. Tente de novo.'));
    } finally { setBusy(false); }
  };

  const showForm = editing || forOther || (!saved && done !== 'duplicate');
  const shown = last ?? saved;
  const people = total.data?.people ?? 0;

  return (
    <>
      <PageHeader
        eyebrow={tx('Groupe WhatsApp Je suis KCCiste', 'Je suis KCCiste WhatsApp group', 'Grupo WhatsApp Je suis KCCiste')}
        title={tx('Recensement : combien sommes-nous ?', 'Census: how many are we?', 'Recenseamento: quantos somos?')}
        description={tx(
          'Choisissez votre paroisse, écrivez votre nom, touchez Homme ou Femme : c’est tout. Nous saurons combien nous sommes dans chaque paroisse.',
          'Choose your parish, write your name, tap Male or Female: that’s all. We will know how many we are in each parish.',
          'Escolha a sua paróquia, escreva o seu nome, toque em Homem ou Mulher: é tudo. Saberemos quantos somos em cada paróquia.')} />

      <section className="container-page py-8 sm:py-12">
        <div className="mx-auto max-w-lg">
          {people > 0 && (
            <p className="mb-4 flex items-center justify-center gap-2 rounded-2xl bg-gold-50 px-4 py-2.5 text-sm text-night">
              <Users className="h-4 w-4 text-gold-700" aria-hidden />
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
                  {shown && <p className="mt-2 text-sm text-ink/70"><b>{shown.name}</b> · {shown.sex === 'M' ? tx('Homme', 'Male', 'Homem') : tx('Femme', 'Female', 'Mulher')} · {shown.parish}</p>}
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
                          <button type="button" onClick={() => { setChosen(p); setError(''); }} className="flex w-full items-baseline gap-2 border-b border-night/[0.05] px-3 py-2.5 text-left text-sm hover:bg-gold-50">
                            <span className="flex-1 font-medium text-night">{p.name}</span>
                            <span className="text-xs text-ink/55">{p.place}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              {error && <p className="text-sm font-medium text-red-600" role="alert">{error}</p>}
              <Button type="submit" variant="gold" size="lg" className="w-full" loading={busy} icon={<Send className="h-4 w-4" />}>
                {editing ? tx('Enregistrer la correction', 'Save the correction', 'Guardar a correção') : tx('Je me fais recenser', 'Count me in', 'Quero ser recenseado')}
              </Button>
              <p className="text-center text-[11px] text-ink/55">{tx('Seule l’administration du site voit les noms. Le public voit seulement le total.', 'Only the site administration sees names. The public only sees the total.', 'Só a administração do site vê os nomes. O público vê apenas o total.')}</p>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
