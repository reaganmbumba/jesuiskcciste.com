import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MessageCircle, Mic2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { useToast } from '@/components/ui/Toast';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useI18n } from '@/i18n';
import type { DuelParish } from '@/features/games/duel';
import { ParishPicker } from '@/features/concours/ParishPicker';
import { REGISTRATION, registerArtist, type RegisterResult } from '@/features/concours/voices';
import { buildWhatsapp, dialCodeForParish, DIAL_CODES, formatWhatsapp, whatsappLink } from '@/lib/whatsappNumber';

/** /concours/inscription : un artiste s'inscrit lui-même au concours. */
export default function ArtistRegistrationPage() {
  const { tx } = useI18n();
  const { notify } = useToast();
  const [name, setName] = useState('');
  const [parish, setParish] = useState<DuelParish | null>(null);
  const [dial, setDial] = useState('+243');
  const [dialTouched, setDialTouched] = useState(false);
  const [phone, setPhone] = useState('');
  const [song, setSong] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ name: string; whatsapp: string } | null>(null);
  const free = !REGISTRATION.fee;
  const deadline = tx(REGISTRATION.deadline.fr, REGISTRATION.deadline.en, REGISTRATION.deadline.pt);
  const m = REGISTRATION.matchFee;
  const fee = m ? ` Participation : ${m} par duel.` : '';
  const feeEn = m ? ` Entry: ${m} per duel.` : '';
  const feePt = m ? ` Participação: ${m} por duelo.` : '';

  usePageMeta({
    title: tx('🎤 La Belle Voix KCC : tu chantes bien ? Inscris-toi', '🎤 La Belle Voix KCC: do you sing well? Sign up', '🎤 La Belle Voix KCC: cantas bem? Inscreve-te'),
    description: tx(`Artiste ou simple fidèle : groupes de 4 et duels 1 contre 1 comme au football. Inscription gratuite jusqu’au ${deadline}.`, `Artist or simply a believer: groups of 4 and 1-on-1 duels like in football. Free sign-up until ${deadline}.`, `Artista ou simples fiel: grupos de 4 e duelos 1 contra 1 como no futebol. Inscrição grátis até ${deadline}.`),
    image: '/images/concours-artistes-partage.jpg',
  });

  const messages: Record<Exclude<RegisterResult, 'ok'>, string> = {
    already: tx('Ce numéro WhatsApp est déjà inscrit.', 'This WhatsApp number is already registered.', 'Este número WhatsApp já está inscrito.'),
    invalid: tx('Écrivez votre nom (2 lettres au moins).', 'Enter your name (at least 2 letters).', 'Escreva o seu nome (2 letras pelo menos).'),
    whatsapp: tx('Écrivez votre numéro WhatsApp complet.', 'Enter your full WhatsApp number.', 'Escreva o seu número WhatsApp completo.'),
    parish: tx('Choisissez votre paroisse dans la liste.', 'Choose your parish from the list.', 'Escolha a sua paróquia na lista.'),
    busy: tx('Beaucoup d’inscriptions en ce moment : réessayez dans une minute.', 'Many sign-ups right now: try again in a minute.', 'Muitas inscrições neste momento: tente de novo dentro de um minuto.'),
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' ');
    if (n.length < 2) return setError(messages.invalid);
    const whatsapp = buildWhatsapp(dial, phone);
    if (!whatsapp) return setError(messages.whatsapp);
    if (!parish) return setError(messages.parish);
    setError('');
    setBusy(true);
    try {
      const r = await registerArtist({ name: n, whatsapp, parish: parish.value, song });
      if (r === 'ok') { setDone({ name: n, whatsapp }); window.scrollTo({ top: 0 }); } else setError(messages[r]);
    } catch {
      notify(tx('L’inscription n’a pas pu être envoyée. Vérifiez votre connexion.', 'The sign-up could not be sent. Check your connection.', 'Não foi possível enviar a inscrição. Verifique a sua ligação.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const proof = done ? encodeURIComponent(tx(
    `Paix à vous. Je suis ${done.name} (${parish?.value}), inscrit au concours des artistes KCC. Voici ma preuve de paiement de l’inscription, ${REGISTRATION.fee}.`,
    `Peace be with you. I am ${done.name} (${parish?.value}), registered for the KCC artists contest. Here is my proof of payment for the sign-up, ${REGISTRATION.fee}.`,
    `Paz convosco. Sou ${done.name} (${parish?.value}), inscrito no concurso de artistas KCC. Eis a minha prova de pagamento da inscrição, ${REGISTRATION.fee}.`,
  )) : '';
  const vocalMsg = done ? encodeURIComponent(tx(
    `Paix à vous. Je suis ${done.name} (${parish?.value}), inscrit à « La Belle Voix KCC ». Voici mon vocal.`,
    `Peace be with you. I am ${done.name} (${parish?.value}), signed up for "La Belle Voix KCC". Here is my recording.`,
    `Paz convosco. Sou ${done.name} (${parish?.value}), inscrito em «La Belle Voix KCC». Eis o meu áudio.`,
  )) : '';

  return (
    <div className="bg-mist pb-16">
      <header className="relative overflow-hidden bg-night-900 px-4 pb-8 pt-8 text-white">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold/25 blur-[90px]" aria-hidden />
        <div className="relative mx-auto max-w-xl">
          <p className="eyebrow text-gold-300">{tx('La Belle Voix KCC · Concours de chant', 'La Belle Voix KCC · Singing contest', 'La Belle Voix KCC · Concurso de canto')}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight">{tx('Tu chantes bien ? Inscris-toi et chante pour ta paroisse', 'Do you sing well? Sign up and sing for your parish', 'Cantas bem? Inscreve-te e canta pela tua paróquia')}</h1>
          <p className="mt-2 text-sm text-white/80">{free
            ? tx(`Ouvert à tous, artistes ou non. Inscription gratuite jusqu’au ${deadline}. Groupes de 4 et duels 1 contre 1, comme au football.${fee}`, `Open to everyone, artists or not. Free sign-up until ${deadline}. Groups of 4 and 1-on-1 duels, like in football.${feeEn}`, `Aberto a todos, artistas ou não. Inscrição grátis até ${deadline}. Grupos de 4 e duelos 1 contra 1, como no futebol.${feePt}`)
            : tx(`Ouvert à tous, artistes ou non. Inscription : ${REGISTRATION.fee}, jusqu’au ${deadline}.`, `Open to everyone, artists or not. Sign-up: ${REGISTRATION.fee}, until ${deadline}.`, `Aberto a todos, artistas ou não. Inscrição: ${REGISTRATION.fee}, até ${deadline}.`)}</p>
        </div>
      </header>

      <div className="mx-auto max-w-xl px-4 pt-6">
        {done ? (
          <section className="rounded-3xl bg-white p-6 text-center shadow-soft">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden />
            <h2 className="mt-3 font-display text-2xl font-semibold text-night">{tx('Inscription reçue !', 'Sign-up received!', 'Inscrição recebida!')}</h2>
            {free ? (
              <>
              <p className="mt-2 text-sm text-ink/75">
                {tx(`Merci ${done.name}. Dernière étape : envoyez votre vocal en privé sur WhatsApp au ${formatWhatsapp(REGISTRATION.contact)}, 2 minutes au maximum, sans musique, avant le ${deadline}.`,
                  `Thank you ${done.name}. Last step: send your voice recording privately on WhatsApp to ${formatWhatsapp(REGISTRATION.contact)}, 2 minutes at most, without music, before ${deadline}.`,
                  `Obrigado ${done.name}. Último passo: envie o seu áudio em privado pelo WhatsApp para ${formatWhatsapp(REGISTRATION.contact)}, 2 minutos no máximo, sem música, antes de ${deadline}.`)}
              </p>
              <a href={`${whatsappLink(REGISTRATION.contact)}?text=${vocalMsg}`} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
                <MessageCircle className="h-5 w-5" aria-hidden /> {tx('Envoyer mon vocal sur WhatsApp', 'Send my recording on WhatsApp', 'Enviar o meu áudio pelo WhatsApp')}
              </a>
              {m && <p className="mt-4 rounded-2xl bg-gold-50 px-3 py-2 text-xs text-gold-900">
                {tx(`L’inscription est gratuite. Chaque chanteur paie ${m} par duel ; nous vous dirons comment payer avant votre premier duel.`,
                  `Sign-up is free. Each singer pays ${m} per duel; we will tell you how to pay before your first duel.`,
                  `A inscrição é grátis. Cada cantor paga ${m} por duelo; diremos como pagar antes do seu primeiro duelo.`)}
              </p>}
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-ink/75">
                  {tx(`Merci ${done.name}. Pour valider votre place, payez l’inscription de ${REGISTRATION.fee} et envoyez la preuve sur WhatsApp au ${formatWhatsapp(REGISTRATION.contact)}.`,
                    `Thank you ${done.name}. To confirm your place, pay the ${REGISTRATION.fee} sign-up fee and send the proof on WhatsApp to ${formatWhatsapp(REGISTRATION.contact)}.`,
                    `Obrigado ${done.name}. Para validar o seu lugar, pague a inscrição de ${REGISTRATION.fee} e envie a prova pelo WhatsApp para ${formatWhatsapp(REGISTRATION.contact)}.`)}
                </p>
                <a href={`${whatsappLink(REGISTRATION.contact)}?text=${proof}`} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
                  <MessageCircle className="h-5 w-5" aria-hidden /> {tx('Envoyer la preuve de paiement', 'Send the proof of payment', 'Enviar a prova de pagamento')}
                </a>
              </>
            )}
            <p className="mt-5"><Link to="/concours" className="text-sm font-semibold text-gold-700 hover:underline">{tx('Voir le concours', 'See the contest', 'Ver o concurso')}</Link></p>
          </section>
        ) : (
          <form onSubmit={submit} className="space-y-4 rounded-3xl bg-white p-5 shadow-soft">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Mic2 className="h-5 w-5 text-gold-600" aria-hidden /> {tx('Mon inscription', 'My sign-up', 'A minha inscrição')}</h2>
            <label className="block">
              <span className="text-sm font-semibold text-night">{tx('Votre nom', 'Your name', 'O seu nome')} <span className="text-rose-600">*</span></span>
              <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" />
            </label>
            <div>
              <p className="text-sm font-semibold text-night">{tx('Numéro WhatsApp', 'WhatsApp number', 'Número WhatsApp')} <span className="text-rose-600">*</span></p>
              <div className="mt-1 flex gap-2">
                <select value={dial} onChange={(e) => { setDial(e.target.value); setDialTouched(true); }} aria-label={tx('Indicatif du pays', 'Country code', 'Indicativo do país')}
                  className="w-[7.5rem] shrink-0 rounded-2xl border border-night/15 bg-white px-2 py-2.5 text-sm focus:border-gold-500 focus:outline-none">
                  {DIAL_CODES.map((d) => <option key={d.code + d.country} value={d.code}>{d.flag} {d.code} {d.country}</option>)}
                </select>
                <input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20}
                  placeholder={tx('Ex. : 812 345 678', 'E.g. 812 345 678', 'Ex.: 812 345 678')} aria-label={tx('Numéro WhatsApp', 'WhatsApp number', 'Número WhatsApp')}
                  className="min-w-0 flex-1 rounded-2xl border border-night/15 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none" />
              </div>
              <p className="mt-1 text-[11px] text-ink/55">{tx('Seule l’organisation voit votre numéro, pour vous contacter. Il n’est jamais publié.', 'Only the organisers see your number, to contact you. It is never published.', 'Só a organização vê o seu número, para o contactar. Nunca é publicado.')}</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-night">{tx('Votre paroisse', 'Your parish', 'A sua paróquia')} <span className="text-rose-600">*</span></p>
              <ParishPicker value={parish} onChange={(p) => { setParish(p); setError(''); const c = p && dialCodeForParish(p.value); if (c && !dialTouched) setDial(c); }} />
            </div>
            <label className="block">
              <span className="text-sm font-semibold text-night">{tx('Titre du chant (si vous le savez déjà)', 'Song title (if you already know it)', 'Título do cântico (se já souber)')}</span>
              <Input className="mt-1" value={song} onChange={(e) => setSong(e.target.value)} maxLength={80} />
            </label>
            <p className="rounded-2xl bg-gold-50 px-3 py-2 text-xs text-gold-900">
              {free
                ? tx(`Inscription gratuite jusqu’au ${deadline}. Ensuite, envoyez votre vocal en privé sur WhatsApp (2 minutes au maximum, sans musique).${fee} Tirage des groupes le 9 janvier, duels du 11 au 31 janvier.`,
                  `Free sign-up until ${deadline}. Then send your voice recording privately on WhatsApp (2 minutes at most, without music).${feeEn} Group draw on 9 January, duels from 11 to 31 January.`,
                  `Inscrição grátis até ${deadline}. Depois envie o seu áudio em privado pelo WhatsApp (2 minutos no máximo, sem música).${feePt} Sorteio dos grupos a 9 de janeiro, duelos de 11 a 31 de janeiro.`)
                : tx(`Inscription : ${REGISTRATION.fee}. Après l’inscription, envoyez la preuve de paiement sur WhatsApp au ${formatWhatsapp(REGISTRATION.contact)}.`,
                  `Sign-up: ${REGISTRATION.fee}. After signing up, send the proof of payment on WhatsApp to ${formatWhatsapp(REGISTRATION.contact)}.`,
                  `Inscrição: ${REGISTRATION.fee}. Depois da inscrição, envie a prova de pagamento pelo WhatsApp para ${formatWhatsapp(REGISTRATION.contact)}.`)}
            </p>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" variant="gold" size="lg" className="w-full" loading={busy}>{tx('Je m’inscris', 'Sign me up', 'Inscrever-me')}</Button>
          </form>
        )}
      </div>
    </div>
  );
}
