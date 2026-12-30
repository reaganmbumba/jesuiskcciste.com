import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { BookOpen, Check, Download, HeartHandshake, PenLine, Share2, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui/Misc';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Form';
import {
  AVEC_YAWE_PATH, AVEC_YAWE_YEAR, BLESSINGS, CARD_VERSES, MAX_BLESSING, MAX_NAME, MAX_PARISH, MAX_PROMISE, PROMISES, TOPIC_QUESTIONS, TOPIC_VERSES, type Tri,
} from '@/content/annee-avec-yawe';
import { canvasToBlob, drawAvecYaweCard, type AvecYaweCard, type L } from '@/features/avec-yawe/card';
import { PUBLIC_SITE_URL, WHATSAPP_GROUP_URL } from '@/config/site';
import { useI18n, type Locale } from '@/i18n';
import { cn } from '@/utils/format';

const STORE = 'kcc-2027-avec-yawe';
const SHARE_IMAGE = '/images/2027-avec-yawe-partage.jpg';
const idx = (l: Locale): L => ({ fr: 0, en: 1, pt: 2 } as const)[l];
const oneLine = (v: string, max: number) => v.replace(/\s+/g, ' ').trim().slice(0, max);

function readSaved(): AvecYaweCard | null {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return null;
    const c = JSON.parse(raw) as Partial<AvecYaweCard>;
    if (!c.name || !c.promise) return null;
    return { name: c.name, parish: c.parish ?? '', blessing: c.blessing ?? '', promise: c.promise, verse: c.verse ?? 'psa103' };
  } catch { return null; }
}

/** Message WhatsApp : invitation à écrire son engagement (site + lien du groupe). */
export function inviteMessage(locale: Locale, name?: string): string {
  const l = idx(locale);
  const url = `${PUBLIC_SITE_URL}${AVEC_YAWE_PATH}?lang=${locale}`;
  return [
    [`*${AVEC_YAWE_YEAR} avec Yawe*`, `*${AVEC_YAWE_YEAR} with Yawe*`, `*${AVEC_YAWE_YEAR} com Yawe*`][l],
    [
      name ? `${name} a écrit son engagement pour ${AVEC_YAWE_YEAR} envers l’Éternel. Et toi, que lui dis-tu ?` : `Qu’a fait l’Éternel pour toi en 2026 ? Et pour ${AVEC_YAWE_YEAR}, que lui dis-tu ?`,
      name ? `${name} has written their commitment to the Eternal for ${AVEC_YAWE_YEAR}. What do you say to him?` : `What has the Eternal done for you in 2026? And for ${AVEC_YAWE_YEAR}, what do you say to him?`,
      name ? `${name} escreveu o seu compromisso com o Eterno para ${AVEC_YAWE_YEAR}. E tu, o que lhe dizes?` : `O que fez o Eterno por ti em 2026? E para ${AVEC_YAWE_YEAR}, o que lhe dizes?`,
    ][l],
    ['Écris ton engagement et reçois ta carte à ton nom :', 'Write your commitment and get your card with your name:', 'Escreve o teu compromisso e recebe o teu cartão com o teu nome:'][l],
    url,
    '',
    'Je suis KCCiste · https://jesuiskcciste.com',
    [`Groupe WhatsApp : ${WHATSAPP_GROUP_URL}`, `WhatsApp group: ${WHATSAPP_GROUP_URL}`, `Grupo WhatsApp: ${WHATSAPP_GROUP_URL}`][l],
  ].join('\n');
}

function Chips({ items, value, onPick, T }: { items: Tri[]; value: string; onPick: (v: string) => void; T: (t: Tri) => string }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {items.map((it) => {
        const label = T(it);
        const on = value === label;
        return (
          <button key={it[0]} type="button" onClick={() => onPick(on ? '' : label)}
            className={cn('rounded-full border px-3 py-1.5 text-left text-[13px] font-medium transition',
              on ? 'border-gold-500 bg-gold-100 text-night' : 'border-night/12 bg-white text-ink/75 hover:border-gold-400 hover:bg-gold-50')}>
            {on && <Check className="-ml-0.5 mr-1 inline h-3.5 w-3.5" aria-hidden />}{label}
          </button>
        );
      })}
    </div>
  );
}

export default function AvecYawePage() {
  const { tx, locale } = useI18n();
  const T = useCallback((t: Tri) => tx(t[0], t[1], t[2]), [tx]);
  const l = idx(locale);
  const saved = useRef(readSaved()).current;
  const [name, setName] = useState(saved?.name ?? '');
  const [parish, setParish] = useState(saved?.parish ?? '');
  const [blessing, setBlessing] = useState(saved?.blessing ?? '');
  const [promise, setPromise] = useState(saved?.promise ?? '');
  const [verse, setVerse] = useState(saved?.verse ?? 'psa103');
  const [error, setError] = useState('');
  const [card, setCard] = useState<AvecYaweCard | null>(saved);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Redessine la carte (aussi quand la langue change).
  useEffect(() => {
    if (!card || !canvasRef.current) return;
    let alive = true;
    void drawAvecYaweCard(canvasRef.current, card, l).then(() => {
      if (alive && canvasRef.current) setPreview(canvasRef.current.toDataURL('image/jpeg', 0.85));
    });
    return () => { alive = false; };
  }, [card, l]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const c: AvecYaweCard = {
      name: oneLine(name, MAX_NAME), parish: oneLine(parish, MAX_PARISH),
      blessing: oneLine(blessing, MAX_BLESSING), promise: oneLine(promise, MAX_PROMISE), verse,
    };
    if (c.name.length < 2) return setError(tx('Écris ton nom.', 'Write your name.', 'Escreve o teu nome.'));
    if (c.promise.length < 3) return setError(tx(`Écris ce que tu dis à l’Éternel pour ${AVEC_YAWE_YEAR}, ou touche une phrase proposée.`, `Write what you say to the Eternal for ${AVEC_YAWE_YEAR}, or tap a suggested sentence.`, `Escreve o que dizes ao Eterno para ${AVEC_YAWE_YEAR}, ou toca numa frase proposta.`));
    setError(''); setNote('');
    try { localStorage.setItem(STORE, JSON.stringify(c)); } catch { /* navigation privée */ }
    setCard(c);
    window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  };

  const fileName = `2027-avec-yawe-${(card?.name ?? 'kcciste').toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '')}.jpg`;

  const download = async () => {
    if (!canvasRef.current) return;
    const blob = await canvasToBlob(canvasRef.current);
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    setNote(tx('Image enregistrée. Ouvre WhatsApp, Statut, puis choisis cette image.', 'Image saved. Open WhatsApp, Status, then pick this image.', 'Imagem guardada. Abre o WhatsApp, Estado, e escolhe esta imagem.'));
  };

  const shareImage = async () => {
    if (!canvasRef.current) return;
    setBusy(true);
    try {
      const blob = await canvasToBlob(canvasRef.current);
      const file = blob ? new File([blob], fileName, { type: 'image/jpeg' }) : null;
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: inviteMessage(locale, card?.name) });
        return;
      }
      await download();
    } catch { /* partage annulé */ } finally { setBusy(false); }
  };

  const waInvite = `https://wa.me/?text=${encodeURIComponent(inviteMessage(locale, card?.name))}`;

  return (
    <>
      <PageHeader
        eyebrow={tx('Initiative Je suis KCCiste · Nouvel an', 'Je suis KCCiste initiative · New Year', 'Iniciativa Je suis KCCiste · Ano Novo')}
        title={tx(`${AVEC_YAWE_YEAR} avec Yawe`, `${AVEC_YAWE_YEAR} with Yawe`, `${AVEC_YAWE_YEAR} com Yawe`)}
        description={tx(
          `L’Éternel est bon envers l’homme. Remercie-le pour ce qu’il a fait pour toi en 2026, dis-lui ce que tu veux faire pour lui en ${AVEC_YAWE_YEAR}, et reçois ta carte à ton nom à mettre en statut.`,
          `The Eternal is good to man. Thank him for what he did for you in 2026, tell him what you want to do for him in ${AVEC_YAWE_YEAR}, and get your card with your name to post as a status.`,
          `O Eterno é bom para com o homem. Agradece-lhe o que fez por ti em 2026, diz-lhe o que queres fazer por ele em ${AVEC_YAWE_YEAR}, e recebe o teu cartão com o teu nome para pôr no estado.`)}
        image={SHARE_IMAGE}>
        <a href="#mon-engagement" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-gold-300 to-gold-500 px-6 py-3 text-sm font-semibold text-night shadow-glow">
          <PenLine className="h-4 w-4" aria-hidden />{tx('Écrire mon engagement', 'Write my commitment', 'Escrever o meu compromisso')}
        </a>
      </PageHeader>

      <section className="container-page py-10 sm:py-14">
        <p className="eyebrow text-gold-600">{tx('Le sujet', 'The topic', 'O tema')}</p>
        <h2 className="mt-2 font-display text-3xl font-medium text-night sm:text-4xl">{tx('La bonté de l’Éternel envers l’homme', 'The goodness of the Eternal toward man', 'A bondade do Eterno para com o homem')}</h2>
        <p className="mt-1 text-sm italic text-ink/55">Bolamu na Yawe mpo na moto</p>
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {TOPIC_QUESTIONS.map((q) => (
            <article key={q.n} className="flex flex-col rounded-3xl border border-night/10 bg-white p-6 shadow-[0_1px_2px_rgba(14,24,48,.04)]">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-night font-display text-lg text-gold-200">{q.n}</span>
              <h3 className="mt-4 font-display text-xl font-medium leading-snug text-night">{T(q.title)}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-ink/75">{T(q.body)}</p>
              <div className="mt-auto space-y-3 pt-5">
                {q.verses.map((code) => {
                  const v = TOPIC_VERSES[code];
                  return (
                    <blockquote key={code} className="rounded-2xl bg-gold-50 px-4 py-3 text-[14px] leading-relaxed text-ink/80">
                      <BookOpen className="mb-1 h-4 w-4 text-gold-600" aria-hidden />
                      <p className="italic">{T(v.text)}</p>
                      <footer className="mt-1 text-xs font-semibold text-gold-700">{T(v.ref)}</footer>
                    </blockquote>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="mon-engagement" className="scroll-mt-20 bg-mist/60 py-10 sm:py-14">
        <div className="container-page grid gap-10 lg:grid-cols-[1.05fr_.95fr]">
          <form onSubmit={submit} className="rounded-3xl border border-night/10 bg-white p-6 shadow-soft sm:p-8" noValidate>
            <p className="eyebrow text-gold-600">{tx('Ma carte', 'My card', 'O meu cartão')}</p>
            <h2 className="mt-2 font-display text-3xl font-medium text-night">{tx(`Mon engagement pour ${AVEC_YAWE_YEAR}`, `My commitment for ${AVEC_YAWE_YEAR}`, `O meu compromisso para ${AVEC_YAWE_YEAR}`)}</h2>
            <p className="mt-2 text-sm text-ink/60">{tx('Rien n’est envoyé sur internet : la carte est fabriquée sur ton téléphone.', 'Nothing is sent online: the card is made on your phone.', 'Nada é enviado pela internet: o cartão é feito no teu telemóvel.')}</p>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label={tx('Ton nom', 'Your name', 'O teu nome')} required>
                {(p) => <Input {...p} value={name} maxLength={MAX_NAME} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={tx('Ex. : Maman Marie NSIMBA', 'E.g.: Mama Marie NSIMBA', 'Ex.: Mamã Marie NSIMBA')} />}
              </Field>
              <Field label={tx('Ta paroisse (facultatif)', 'Your parish (optional)', 'A tua paróquia (opcional)')}>
                {(p) => <Input {...p} value={parish} maxLength={MAX_PARISH} onChange={(e) => setParish(e.target.value)} placeholder={tx('Ex. : Paroisse de Muanda', 'E.g.: Muanda parish', 'Ex.: Paróquia de Muanda')} />}
              </Field>
            </div>

            <div className="mt-6">
              <Field label={tx('En 2026, l’Éternel a fait pour moi… (facultatif)', 'In 2026, the Eternal did this for me… (optional)', 'Em 2026, o Eterno fez por mim… (opcional)')} hint={`${blessing.length}/${MAX_BLESSING}`}>
                {(p) => <Textarea {...p} rows={2} value={blessing} maxLength={MAX_BLESSING} onChange={(e) => setBlessing(e.target.value)} placeholder={tx('Touche une phrase ou écris la tienne', 'Tap a sentence or write your own', 'Toca numa frase ou escreve a tua')} />}
              </Field>
              <Chips items={BLESSINGS} value={blessing} onPick={setBlessing} T={T} />
            </div>

            <div className="mt-6">
              <Field label={tx(`Pour ${AVEC_YAWE_YEAR}, je dis à l’Éternel…`, `For ${AVEC_YAWE_YEAR}, I say to the Eternal…`, `Para ${AVEC_YAWE_YEAR}, digo ao Eterno…`)} required hint={`${promise.length}/${MAX_PROMISE}`}>
                {(p) => <Textarea {...p} rows={3} value={promise} maxLength={MAX_PROMISE} onChange={(e) => setPromise(e.target.value)} placeholder={tx('Touche une phrase ou écris la tienne', 'Tap a sentence or write your own', 'Toca numa frase ou escreve a tua')} />}
              </Field>
              <Chips items={PROMISES} value={promise} onPick={setPromise} T={T} />
            </div>

            <fieldset className="mt-6">
              <legend className="text-sm font-semibold text-night">{tx('Le verset de ma carte', 'The verse on my card', 'O versículo do meu cartão')}</legend>
              <div className="mt-2 grid gap-2">
                {CARD_VERSES.map((code) => {
                  const v = TOPIC_VERSES[code];
                  const on = verse === code;
                  return (
                    <label key={code} className={cn('flex cursor-pointer gap-3 rounded-2xl border px-4 py-3 text-[14px] transition', on ? 'border-gold-500 bg-gold-50' : 'border-night/10 bg-white hover:border-gold-300')}>
                      <input type="radio" name="verse" className="mt-1 accent-[#C49643]" checked={on} onChange={() => setVerse(code)} />
                      <span><span className="italic text-ink/80">{T(v.text)}</span> <span className="whitespace-nowrap text-xs font-semibold text-gold-700">{T(v.ref)}</span></span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {error && <p role="alert" className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            <Button type="submit" variant="gold" size="lg" className="mt-6 w-full" icon={<Sparkles className="h-4 w-4" />}>
              {card ? tx('Refaire ma carte', 'Remake my card', 'Refazer o meu cartão') : tx('Créer ma carte', 'Create my card', 'Criar o meu cartão')}
            </Button>
          </form>

          <div ref={resultRef} className="scroll-mt-20">
            <canvas ref={canvasRef} className="hidden" aria-hidden />
            {card && preview ? (
              <div className="lg:sticky lg:top-24">
                <img src={preview} alt={tx(`Carte ${AVEC_YAWE_YEAR} avec Yawe de ${card.name}`, `${AVEC_YAWE_YEAR} with Yawe card of ${card.name}`, `Cartão ${AVEC_YAWE_YEAR} com Yawe de ${card.name}`)}
                  className="mx-auto w-full max-w-[22rem] rounded-3xl shadow-lift ring-1 ring-night/10" />
                <div className="mx-auto mt-5 grid max-w-[22rem] gap-3">
                  <Button variant="gold" size="lg" onClick={shareImage} loading={busy} icon={<Share2 className="h-4 w-4" />}>
                    {tx('Mettre en statut', 'Post as status', 'Pôr no estado')}
                  </Button>
                  <Button variant="outline" onClick={download} icon={<Download className="h-4 w-4" />}>
                    {tx('Enregistrer l’image', 'Save the image', 'Guardar a imagem')}
                  </Button>
                  <a href={waInvite} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-semibold text-white">
                    <HeartHandshake className="h-4 w-4" aria-hidden />{tx('Inviter mes amis sur WhatsApp', 'Invite my friends on WhatsApp', 'Convidar os meus amigos no WhatsApp')}
                  </a>
                  {note && <p className="rounded-2xl bg-gold-50 px-4 py-3 text-center text-sm text-ink/75">{note}</p>}
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[18rem] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-night/12 p-8 text-center">
                <p className="font-display text-6xl text-gold-500">{AVEC_YAWE_YEAR}</p>
                <p className="mt-1 font-display text-2xl italic text-night">{tx('avec Yawe', 'with Yawe', 'com Yawe')}</p>
                <p className="mt-4 max-w-xs text-sm text-ink/60">{tx('Ta carte apparaîtra ici, prête à mettre en statut WhatsApp.', 'Your card will appear here, ready to post as a WhatsApp status.', 'O teu cartão aparecerá aqui, pronto para pôr no estado do WhatsApp.')}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="container-page py-10 text-center">
        <p className="text-sm text-ink/60">{tx('Tu veux aussi souhaiter la bonne année à tes proches ?', 'Want to wish your loved ones a happy New Year too?', 'Queres também desejar bom ano aos teus?')}</p>
        <Link to="/bonne-annee" className="mt-2 inline-block font-semibold text-gold-700 underline underline-offset-4">{tx('Envoyer une carte de vœux surprise', 'Send a surprise greeting card', 'Enviar um cartão de votos surpresa')}</Link>
      </section>
    </>
  );
}
