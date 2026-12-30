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
import { ContestHero } from '@/features/concours/ContestHero';
import { duelLabel, getMySpace, myUrl, REGISTRATION, registerArtistKey, type MySpace, type RegisterResult } from '@/features/concours/voices';
import { buildWhatsapp, dialCodeForParish, DIAL_CODES, formatWhatsapp, whatsappLink } from '@/lib/whatsappNumber';

/** /concours/inscription : un artiste s'inscrit lui-même au concours. */
export default function ArtistRegistrationPage() {
  const { tx, locale } = useI18n();
  const { notify } = useToast();
  const [name, setName] = useState('');
  const [parish, setParish] = useState<DuelParish | null>(null);
  const [dial, setDial] = useState('+243');
  const [dialTouched, setDialTouched] = useState(false);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ name: string; whatsapp: string; key: string | null } | null>(null);
  const [space, setSpace] = useState<MySpace | null>(null);
  const free = !REGISTRATION.fee;
  const deadline = tx(REGISTRATION.deadline.fr, REGISTRATION.deadline.en, REGISTRATION.deadline.pt);
  const m = REGISTRATION.matchFee;
  const fee = m ? ` Participation : ${m} par duel.` : '';
  const feeEn = m ? ` Entry: ${m} per duel.` : '';
  const feePt = m ? ` Participação: ${m} por duelo.` : '';
  const pay = REGISTRATION.payment.map((x) => `${x.method} ${formatWhatsapp(x.number)} (${x.name})`).join(' / ');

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
      const { result: r, key } = await registerArtistKey({ name: n, whatsapp, parish: parish.value, song: '' });
      if (r === 'ok') {
        setDone({ name: n, whatsapp, key }); window.scrollTo({ top: 0 });
        if (key) getMySpace(key).then(setSpace).catch(() => undefined);
      } else setError(messages[r]);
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

  return (
    <div className="bg-mist pb-16">
      <ContestHero
        eyebrow={tx('La Belle Voix KCC · Concours de chant', 'La Belle Voix KCC · Singing contest', 'La Belle Voix KCC · Concurso de canto')}
        title={tx('Tu chantes bien ? Inscris-toi et chante pour ta paroisse', 'Do you sing well? Sign up and sing for your parish', 'Cantas bem? Inscreve-te e canta pela tua paróquia')}
        text={free
            ? tx(`Ouvert à tous les KCCistes du monde, artistes ou non, dans tous les pays. Inscription gratuite jusqu’au ${deadline}. Groupes de 4 et duels 1 contre 1, comme au football.${fee}`, `Open to all KCCistes around the world, artists or not, in every country. Free sign-up until ${deadline}. Groups of 4 and 1-on-1 duels, like in football.${feeEn}`, `Aberto a todos os KCCistas do mundo, artistas ou não, em todos os países. Inscrição grátis até ${deadline}. Grupos de 4 e duelos 1 contra 1, como no futebol.${feePt}`)
            : tx(`Ouvert à tous, artistes ou non. Inscription : ${REGISTRATION.fee}, jusqu’au ${deadline}.`, `Open to everyone, artists or not. Sign-up: ${REGISTRATION.fee}, until ${deadline}.`, `Aberto a todos, artistas ou não. Inscrição: ${REGISTRATION.fee}, até ${deadline}.`)}
        chips={[tx('KCCistes du monde entier', 'KCCistes worldwide', 'KCCistas do mundo inteiro'), tx('Gratuit', 'Free', 'Grátis'), tx('Groupe tout de suite', 'Group right away', 'Grupo logo'), tx('Voix enregistrée en ligne', 'Voice recorded online', 'Voz gravada online')]}
      />

      <div className="mx-auto max-w-xl px-4 pt-6">
        {done ? (
          <section className="rounded-3xl bg-white p-6 text-center shadow-soft">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden />
            <h2 className="mt-3 font-display text-2xl font-semibold text-night">{tx('Inscription reçue !', 'Sign-up received!', 'Inscrição recebida!')}</h2>
            {free ? (
              <>
              <p className="mt-2 text-sm text-ink/75">
                {tx(`Merci ${done.name}. Vous recevrez aussi sur WhatsApp au ${formatWhatsapp(done.whatsapp)} votre lien personnel : chaque duel y apparaît tout seul, le jour venu, pour enregistrer votre voix sur le site : 2 minutes au plus, sans musique, dans les 24 heures (sinon le duel est perdu). Personne ne peut écouter votre voix avant que les 2 chanteurs aient enregistré.`,
                  `Thank you ${done.name}. You will also receive on WhatsApp at ${formatWhatsapp(done.whatsapp)} your personal link: each duel appears there by itself on its day, to record your voice on the site: 2 minutes at most, without music, within 24 hours (otherwise the duel is lost). Nobody can listen to your voice before both singers have recorded.`,
                  `Obrigado ${done.name}. Também receberá no WhatsApp no ${formatWhatsapp(done.whatsapp)} o seu link pessoal: cada duelo aparece lá sozinho no seu dia, para gravar a sua voz no site: 2 minutos no máximo, sem música, em 24 horas (senão o duelo está perdido). Ninguém pode ouvir a sua voz antes de os 2 cantores gravarem.`)}
              </p>
              {done.key && (
                <div className="mt-4 rounded-2xl bg-mist p-4 text-left">
                  {space && <>
                    <p className="font-display text-lg font-semibold text-night">{tx(`Votre groupe : ${space.pool}`, `Your group: ${duelLabel(space.pool, locale)}`, `O seu grupo: ${duelLabel(space.pool, locale)}`)}</p>
                    <ul className="mt-1 text-sm text-ink/75">{space.group.map((g) => <li key={g.singerName + g.parish}>• <b className="text-night">{g.singerName}</b> ({g.parish})</li>)}</ul>
                    {space.group.length < 4 && <p className="mt-1 text-xs text-ink/60">{tx('Les autres chanteurs du groupe arrivent avec les prochaines inscriptions.', 'The other singers of the group will come with the next sign-ups.', 'Os outros cantores do grupo chegam com as próximas inscrições.')}</p>}
                  </>}
                  <p className="mt-3 text-[15px] font-semibold text-night">{tx('Votre lien personnel (gardez-le, ne le partagez pas) :', 'Your personal link (keep it, do not share it):', 'O seu link pessoal (guarde-o, não o partilhe):')}</p>
                  <p className="mt-1 break-all text-xs text-ink/70">{myUrl(done.key)}</p>
                  <Link to={`/concours/moi/${done.key}`} className="mt-3 inline-flex items-center gap-2 rounded-full bg-night px-4 py-2 text-sm font-semibold text-white">{tx('Ouvrir mon espace', 'Open my space', 'Abrir o meu espaço')}</Link>
                </div>
              )}
              {m && <p className="mt-4 rounded-2xl bg-gold-50 px-3 py-2 text-xs text-gold-900">
                {tx(`L’inscription est gratuite. Chaque chanteur paie ${m} par duel, par ${pay}.`,
                  `Sign-up is free. Each singer pays ${m} per duel, by ${pay}.`,
                  `A inscrição é grátis. Cada cantor paga ${m} por duelo, por ${pay}.`)}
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
          <form onSubmit={submit} className="-mt-4 relative space-y-5 rounded-3xl border-t-4 border-gold-400 bg-white p-5 shadow-soft">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-night"><Mic2 className="h-5 w-5 text-gold-600" aria-hidden /> {tx('Mon inscription', 'My sign-up', 'A minha inscrição')}</h2>
            <label className="block">
              <span className="text-[15px] font-semibold text-night">{tx('Votre nom', 'Your name', 'O seu nome')} <span className="text-rose-600">*</span></span>
              <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" />
            </label>
            <div>
              <p className="text-[15px] font-semibold text-night">{tx('Numéro WhatsApp', 'WhatsApp number', 'Número WhatsApp')} <span className="text-rose-600">*</span></p>
              <div className="mt-1 flex gap-2">
                <select value={dial} onChange={(e) => { setDial(e.target.value); setDialTouched(true); }} aria-label={tx('Indicatif du pays', 'Country code', 'Indicativo do país')}
                  className="w-[7.5rem] shrink-0 rounded-2xl border-2 border-night/20 bg-white px-2 py-2.5 text-sm focus:border-gold-500 focus:outline-none">
                  {DIAL_CODES.map((d) => <option key={d.code + d.country} value={d.code}>{d.flag} {d.code} {d.country}</option>)}
                </select>
                <input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20}
                  placeholder={tx('Ex. : 812 345 678', 'E.g. 812 345 678', 'Ex.: 812 345 678')} aria-label={tx('Numéro WhatsApp', 'WhatsApp number', 'Número WhatsApp')}
                  className="min-w-0 flex-1 rounded-2xl border-2 border-night/20 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none" />
              </div>
              <p className="mt-1 text-xs text-ink/75">{tx('Votre pays n’est pas dans la liste ? Écrivez votre numéro complet avec + et l’indicatif (ex. : +33 6 12 34 56 78). Seule l’organisation voit votre numéro, pour vous contacter. Il n’est jamais publié.', 'Your country is not in the list? Write your full number with + and the country code (e.g. +33 6 12 34 56 78). Only the organisers see your number, to contact you. It is never published.', 'O seu país não está na lista? Escreva o número completo com + e o indicativo (ex.: +33 6 12 34 56 78). Só a organização vê o seu número, para o contactar. Nunca é publicado.')}</p>
            </div>
            <div>
              <p className="text-[15px] font-semibold text-night">{tx('Votre paroisse', 'Your parish', 'A sua paróquia')} <span className="text-rose-600">*</span></p>
              <p className="mt-0.5 text-xs text-ink/75">{tx('Pas de paroisse dans votre pays ? Choisissez la plus proche, ou votre paroisse d’origine.', 'No parish in your country? Choose the nearest one, or your home parish.', 'Não há paróquia no seu país? Escolha a mais próxima, ou a sua paróquia de origem.')}</p>
              <ParishPicker value={parish} onChange={(p) => { setParish(p); setError(''); const c = p && dialCodeForParish(p.value); if (c && !dialTouched) setDial(c); }} />
            </div>
            <p className="rounded-2xl border border-gold-300 bg-gold-50 px-4 py-3 text-sm leading-relaxed text-night">
              {free
                ? tx(`Inscription gratuite jusqu’au ${deadline}. Vous enregistrerez votre voix sur le site, avec un lien personnel (2 minutes au plus, sans musique).${fee} Votre groupe dès l’inscription, duels du 11 au 31 janvier.`,
                  `Free sign-up until ${deadline}. You will record your voice on the site with a personal link (2 minutes at most, without music).${feeEn} Your group as soon as you sign up, duels from 11 to 31 January.`,
                  `Inscrição grátis até ${deadline}. Vai gravar a sua voz no site, com um link pessoal (2 minutos no máximo, sem música).${feePt} O seu grupo logo na inscrição, duelos de 11 a 31 de janeiro.`)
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
