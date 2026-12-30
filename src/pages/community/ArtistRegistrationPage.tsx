import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Camera, Check, CheckCircle2, ImagePlus, Loader2, MessageCircle, Mic2, Send, X } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useI18n } from '@/i18n';
import type { DuelParish } from '@/features/games/duel';
import { ParishPicker } from '@/features/concours/ParishPicker';
import { compressPhoto, dataUrlToBlob } from '@/features/report/culteReports';
import { cn } from '@/utils/format';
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
  const [photo, setPhoto] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [tried, setTried] = useState(false);
  const galleryInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  // Plein écran, comme le compte rendu : la page du site derrière ne défile plus.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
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
    photo: tx('Ajoutez votre photo.', 'Add your photo.', 'Junte a sua foto.'),
    busy: tx('Beaucoup d’inscriptions en ce moment : réessayez dans une minute.', 'Many sign-ups right now: try again in a minute.', 'Muitas inscrições neste momento: tente de novo dentro de um minuto.'),
  };

  const cleanName = name.trim().replace(/\s+/g, ' ');
  const whatsapp = buildWhatsapp(dial, phone);
  const steps = [cleanName.length >= 2, !!parish, !!photo, !!whatsapp];
  const progress = Math.round((steps.filter(Boolean).length / steps.length) * 100);
  const ready = steps.every(Boolean);

  const pickPhoto = async (list: FileList | null) => {
    const file = Array.from(list ?? []).find((x) => x.type.startsWith('image/'));
    if (!file) return;
    setPreparing(true);
    try { setPhoto((await compressPhoto(file, 900, 0.85)).dataUrl); setError(''); }
    catch { setError(tx('Cette photo n’a pas pu être lue. Essayez une autre.', 'This photo could not be read. Try another one.', 'Esta foto não pôde ser lida. Tente outra.')); }
    finally { setPreparing(false); }
  };

  const submit = async () => {
    setTried(true);
    if (cleanName.length < 2) return setError(messages.invalid);
    if (!parish) return setError(messages.parish);
    if (!photo) return setError(messages.photo);
    if (!whatsapp) return setError(messages.whatsapp);
    setError('');
    setBusy(true);
    try {
      const { result: r, key } = await registerArtistKey({ name: cleanName, whatsapp, parish: parish.value, song: '', photo: dataUrlToBlob(photo) });
      if (r === 'ok') {
        setDone({ name: cleanName, whatsapp, key }); document.getElementById('bv-plein-ecran')?.scrollTo({ top: 0 });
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
    <div id="bv-plein-ecran" className="fixed inset-0 z-[55] h-[100dvh] w-screen overflow-y-auto overscroll-contain bg-[#fbf8f5] pb-16">
      {/* Bandeau */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#b8452a] to-[#8f3320] px-5 pb-20 pt-9 text-white">
        <div className="pointer-events-none absolute -right-16 -top-12 h-56 w-56 animate-[spin_18s_linear_infinite] rounded-full border-[28px] border-white/10" aria-hidden />
        <Link to="/concours" aria-label={tx('Fermer et revenir au concours', 'Close and go back to the contest', 'Fechar e voltar ao concurso')}
          className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/25"><X className="h-5 w-5" aria-hidden /></Link>
        <div className="relative mx-auto max-w-2xl pr-10">
          <p className="flex items-center gap-2 text-[13px] font-semibold opacity-90"><Mic2 className="h-4 w-4" aria-hidden />{tx('La Belle Voix KCC · Concours de chant', 'La Belle Voix KCC · Singing contest', 'La Belle Voix KCC · Concurso de canto')}</p>
          <h1 className="mt-2 text-[2rem] font-extrabold leading-[1.08] sm:text-[2.6rem]">{tx('Tu chantes bien\u00a0? Inscris-toi', 'Do you sing well? Sign up', 'Cantas bem? Inscreve-te')}</h1>
          <p className="mt-3 max-w-xl text-[15px] opacity-90">
            {free
              ? tx(`Ouvert à tous les KCCistes du monde, artistes ou non. Votre nom, votre paroisse, votre photo\u00a0: c’est tout. Inscription gratuite jusqu’au ${deadline}.${fee}`,
                `Open to all KCCistes around the world, artists or not. Your name, your parish, your photo: that’s all. Free sign-up until ${deadline}.${feeEn}`,
                `Aberto a todos os KCCistas do mundo, artistas ou não. O seu nome, a sua paróquia, a sua foto: é tudo. Inscrição grátis até ${deadline}.${feePt}`)
              : tx(`Ouvert à tous, artistes ou non. Inscription : ${REGISTRATION.fee}, jusqu’au ${deadline}.`, `Open to everyone, artists or not. Sign-up: ${REGISTRATION.fee}, until ${deadline}.`, `Aberto a todos, artistas ou não. Inscrição: ${REGISTRATION.fee}, até ${deadline}.`)}
          </p>
          <p className="mt-2 text-[13px] font-semibold text-white/85">{tx('Votre groupe dès l’inscription · duels 1 contre 1 du 11 au 31 janvier.', 'Your group as soon as you sign up · 1-on-1 duels from 11 to 31 January.', 'O seu grupo logo na inscrição · duelos 1 contra 1 de 11 a 31 de janeiro.')}</p>
        </div>
      </header>

      <main className="relative mx-auto -mt-12 max-w-2xl px-3.5">
        {done ? (
          <section className="rounded-[20px] border border-[#e6ddd5] bg-white p-6 text-center shadow-sm">
            {photo ? <img src={photo} alt="" className="mx-auto h-24 w-24 rounded-full object-cover ring-4 ring-[#25d366]" /> : <CheckCircle2 className="mx-auto h-14 w-14 text-[#1f9d55]" aria-hidden />}
            <h2 className="mt-3 text-2xl font-extrabold text-[#1b1a17]">{tx('Inscription reçue !', 'Sign-up received!', 'Inscrição recebida!')}</h2>
            {free ? (
              <>
              <p className="mt-2 text-[15px] text-[#6b625b]">
                {tx(`Merci ${done.name}. Vous recevrez aussi sur WhatsApp au ${formatWhatsapp(done.whatsapp)} votre lien personnel : chaque duel y apparaît tout seul, le jour venu, pour enregistrer votre voix sur le site : 2 minutes au plus, sans musique, dans les 24 heures (sinon le duel est perdu). Personne ne peut écouter votre voix avant que les 2 chanteurs aient enregistré.`,
                  `Thank you ${done.name}. You will also receive on WhatsApp at ${formatWhatsapp(done.whatsapp)} your personal link: each duel appears there by itself on its day, to record your voice on the site: 2 minutes at most, without music, within 24 hours (otherwise the duel is lost). Nobody can listen to your voice before both singers have recorded.`,
                  `Obrigado ${done.name}. Também receberá no WhatsApp no ${formatWhatsapp(done.whatsapp)} o seu link pessoal: cada duelo aparece lá sozinho no seu dia, para gravar a sua voz no site: 2 minutos no máximo, sem música, em 24 horas (senão o duelo está perdido). Ninguém pode ouvir a sua voz antes de os 2 cantores gravarem.`)}
              </p>
              {done.key && (
                <div className="mt-4 rounded-2xl bg-[#fbf3ee] p-4 text-left">
                  {space && <>
                    <p className="text-lg font-extrabold text-[#1b1a17]">{tx(`Votre groupe : ${space.pool}`, `Your group: ${duelLabel(space.pool, locale)}`, `O seu grupo: ${duelLabel(space.pool, locale)}`)}</p>
                    <ul className="mt-1 text-sm text-[#6b625b]">{space.group.map((g) => <li key={g.singerName + g.parish}>• <b className="text-[#1b1a17]">{g.singerName}</b> ({g.parish})</li>)}</ul>
                    {space.group.length < 4 && <p className="mt-1 text-xs text-[#6b625b]">{tx('Les autres chanteurs du groupe arrivent avec les prochaines inscriptions.', 'The other singers of the group will come with the next sign-ups.', 'Os outros cantores do grupo chegam com as próximas inscrições.')}</p>}
                  </>}
                  <p className="mt-3 text-[15px] font-semibold text-[#1b1a17]">{tx('Votre lien personnel (gardez-le, ne le partagez pas) :', 'Your personal link (keep it, do not share it):', 'O seu link pessoal (guarde-o, não o partilhe):')}</p>
                  <p className="mt-1 break-all text-xs text-[#6b625b]">{myUrl(done.key)}</p>
                  <Link to={`/concours/moi/${done.key}`} className="mt-3 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#b8452a] px-5 text-sm font-bold text-white">{tx('Ouvrir mon espace', 'Open my space', 'Abrir o meu espaço')}</Link>
                </div>
              )}
              {m && <p className="mt-4 rounded-2xl bg-[#fff6e0] px-3 py-2 text-xs text-[#7a5a12]">
                {tx(`L’inscription est gratuite. Chaque chanteur paie ${m} par duel, par ${pay}.`,
                  `Sign-up is free. Each singer pays ${m} per duel, by ${pay}.`,
                  `A inscrição é grátis. Cada cantor paga ${m} por duelo, por ${pay}.`)}
              </p>}
              </>
            ) : (
              <>
                <p className="mt-2 text-[15px] text-[#6b625b]">
                  {tx(`Merci ${done.name}. Pour valider votre place, payez l’inscription de ${REGISTRATION.fee} et envoyez la preuve sur WhatsApp au ${formatWhatsapp(REGISTRATION.contact)}.`,
                    `Thank you ${done.name}. To confirm your place, pay the ${REGISTRATION.fee} sign-up fee and send the proof on WhatsApp to ${formatWhatsapp(REGISTRATION.contact)}.`,
                    `Obrigado ${done.name}. Para validar o seu lugar, pague a inscrição de ${REGISTRATION.fee} e envie a prova pelo WhatsApp para ${formatWhatsapp(REGISTRATION.contact)}.`)}
                </p>
                <a href={`${whatsappLink(REGISTRATION.contact)}?text=${proof}`} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[#25d366] px-5 font-bold text-white hover:brightness-95">
                  <MessageCircle className="h-5 w-5" aria-hidden /> {tx('Envoyer la preuve de paiement', 'Send the proof of payment', 'Enviar a prova de pagamento')}
                </a>
              </>
            )}
            <p className="mt-5"><Link to="/concours" className="text-sm font-semibold text-[#b8452a] hover:underline">{tx('Voir le concours', 'See the contest', 'Ver o concurso')}</Link></p>
          </section>
        ) : (
          <>
            <div className="sticky top-2 z-20 mb-3.5 rounded-2xl border border-[#e6ddd5] bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur">
              <div className="flex justify-between text-xs font-semibold text-[#6b625b]"><span>{tx('Votre inscription', 'Your sign-up', 'A sua inscrição')}</span><span className="tabular-nums">{progress} %</span></div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#efe7e0]"><div className="h-full rounded-full bg-gradient-to-r from-[#b8452a] to-[#25d366] transition-all duration-500" style={{ width: `${progress}%` }} /></div>
            </div>

            <Step n={1} ok={steps[0]} title={tx('Votre nom', 'Your name', 'O seu nome')}>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" aria-label={tx('Votre nom', 'Your name', 'O seu nome')}
                aria-invalid={(tried && !steps[0]) || undefined} placeholder={tx('Ex. Prédi Jean MAKIESE', 'E.g. Jean MAKIESE', 'Ex. João MAKIESE')} className={inputCls} />
              <p className="mt-1.5 text-[13px] text-[#6b625b]">{tx('Il sera affiché à côté de votre voix pendant les duels.', 'It will be shown next to your voice during the duels.', 'Será mostrado ao lado da sua voz durante os duelos.')}</p>
            </Step>

            <Step n={2} ok={steps[1]} title={tx('Votre paroisse', 'Your parish', 'A sua paróquia')}>
              <p className="mb-1 text-[13px] text-[#6b625b]">{tx('Pas de paroisse dans votre pays ? Choisissez la plus proche, ou votre paroisse d’origine.', 'No parish in your country? Choose the nearest one, or your home parish.', 'Não há paróquia no seu país? Escolha a mais próxima, ou a sua paróquia de origem.')}</p>
              <ParishPicker value={parish} onChange={(p) => { setParish(p); setError(''); const c = p && dialCodeForParish(p.value); if (c && !dialTouched) setDial(c); }} />
            </Step>

            <Step n={3} ok={steps[2]} title={tx('Votre photo', 'Your photo', 'A sua foto')}>
              <input ref={galleryInput} type="file" accept="image/*" hidden onChange={(e) => { void pickPhoto(e.target.files); e.target.value = ''; }} />
              <input ref={cameraInput} type="file" accept="image/*" capture="user" hidden onChange={(e) => { void pickPhoto(e.target.files); e.target.value = ''; }} />
              {photo ? (
                <div className="flex items-center gap-4">
                  <img src={photo} alt={tx('Votre photo', 'Your photo', 'A sua foto')} className="h-28 w-28 shrink-0 rounded-full object-cover ring-4 ring-[#25d366]/70" />
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-[#1b1a17]">{tx('Belle photo !', 'Nice photo!', 'Bela foto!')}</p>
                    <button type="button" onClick={() => galleryInput.current?.click()} className="inline-flex min-h-[42px] items-center gap-2 rounded-full border-[1.5px] border-[#b8452a] px-4 text-sm font-bold text-[#b8452a]"><ImagePlus className="h-4 w-4" aria-hidden />{tx('Changer', 'Change', 'Mudar')}</button>
                  </div>
                </div>
              ) : (
                <div className={cn('rounded-2xl border-2 border-dashed px-4 py-5 text-center', tried ? 'border-red-400 bg-red-50/60' : 'border-[#b8452a]/50 bg-[#b8452a]/[0.05]')}>
                  {preparing ? <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#b8452a]" aria-hidden /> : <Camera className="mx-auto h-9 w-9 text-[#b8452a]" aria-hidden />}
                  <p className="mt-1.5 text-base font-bold text-[#b8452a]">{tx('Ajoutez une photo de vous', 'Add a photo of yourself', 'Junte uma foto sua')}</p>
                  <p className="text-[13px] text-[#6b625b]">{tx('Votre visage bien visible : elle sera montrée avec votre nom dans le concours.', 'Your face clearly visible: it will be shown with your name in the contest.', 'O seu rosto bem visível: será mostrada com o seu nome no concurso.')}</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <button type="button" onClick={() => cameraInput.current?.click()} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#b8452a] px-5 text-sm font-bold text-white"><Camera className="h-4 w-4" aria-hidden />{tx('Prendre une photo', 'Take a photo', 'Tirar uma foto')}</button>
                    <button type="button" onClick={() => galleryInput.current?.click()} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-[1.5px] border-[#b8452a] px-5 text-sm font-bold text-[#b8452a]"><ImagePlus className="h-4 w-4" aria-hidden />{tx('Galerie', 'Gallery', 'Galeria')}</button>
                  </div>
                </div>
              )}
            </Step>

            <Step n={4} ok={steps[3]} title={tx('Votre numéro WhatsApp', 'Your WhatsApp number', 'O seu número WhatsApp')}>
              <div className="flex gap-2">
                <select value={dial} onChange={(e) => { setDial(e.target.value); setDialTouched(true); }} aria-label={tx('Indicatif du pays', 'Country code', 'Indicativo do país')}
                  className="w-[7.5rem] shrink-0 rounded-xl border-[1.5px] border-[#e6ddd5] bg-white px-2 py-3 text-sm focus:border-[#b8452a] focus:outline-none focus:ring-4 focus:ring-[#b8452a]/20">
                  {DIAL_CODES.map((d) => <option key={d.code + d.country} value={d.code}>{d.flag} {d.code} {d.country}</option>)}
                </select>
                <input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20}
                  placeholder={tx('Ex. : 812 345 678', 'E.g. 812 345 678', 'Ex.: 812 345 678')} aria-label={tx('Numéro WhatsApp', 'WhatsApp number', 'Número WhatsApp')}
                  aria-invalid={(tried && !steps[3]) || undefined} className={cn(inputCls, 'min-w-0 flex-1')} />
              </div>
              <p className="mt-1.5 text-[13px] text-[#6b625b]">{tx('Pour recevoir votre lien de duel. Seule l’organisation le voit, il n’est jamais publié. Pays hors liste : écrivez le numéro complet avec + (ex. +33 6 12 34 56 78).', 'To receive your duel link. Only the organisers see it, it is never published. Country not listed: write the full number with + (e.g. +33 6 12 34 56 78).', 'Para receber o link do duelo. Só a organização o vê, nunca é publicado. País fora da lista: escreva o número completo com + (ex. +33 6 12 34 56 78).')}</p>
            </Step>

            {error && <p className="mb-3 flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700" role="alert"><AlertCircle className="h-4 w-4 shrink-0" aria-hidden />{error}</p>}

            <button type="button" onClick={() => void submit()} disabled={busy || preparing}
              className={cn('flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-full px-6 text-[17px] font-extrabold text-white shadow-[0_12px_30px_-12px_rgba(37,211,102,.8)] transition disabled:opacity-70',
                ready ? 'bg-[#25d366] hover:brightness-95' : 'bg-[#25d366]/60')}>
              {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
              {busy ? tx('Envoi…', 'Sending…', 'A enviar…') : tx('Je m’inscris', 'Sign me up', 'Inscrever-me')}
            </button>
            <p className="mt-2 text-center text-xs text-[#6b625b]">{tx('Gratuit. Votre nom, votre paroisse et votre photo seront visibles dans le concours.', 'Free. Your name, parish and photo will be visible in the contest.', 'Grátis. O seu nome, a sua paróquia e a sua foto serão visíveis no concurso.')}</p>
          </>
        )}
      </main>
    </div>
  );
}

function Step({ n, ok, title, children }: { n: number; ok: boolean; title: string; children: ReactNode }) {
  return (
    <section className="mb-3.5 rounded-[18px] border border-[#e6ddd5] bg-white px-4 py-[18px] shadow-[0_1px_2px_rgba(0,0,0,.03)]">
      <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold text-[#1b1a17]">
        <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-[15px] text-white transition', ok ? 'scale-105 bg-[#25d366]' : 'bg-[#b8452a]')}>{ok ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> : n}</span>
        {title} <i className="not-italic text-[#b8452a]">*</i>
      </h2>
      {children}
    </section>
  );
}

const inputCls = 'w-full rounded-xl border-[1.5px] border-[#e6ddd5] bg-white px-3 py-3 text-base text-[#1b1a17] placeholder:text-[#b9aea5] transition focus:border-[#b8452a] focus:outline-none focus:ring-4 focus:ring-[#b8452a]/20 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-100';
