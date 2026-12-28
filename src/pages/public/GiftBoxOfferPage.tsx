import { Link } from 'react-router-dom';
import { BookOpen, Camera, Gift, Image as ImageIcon, MessageCircle, Mic, PenLine, Sparkles } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useI18n } from '@/i18n';
import { ViewCount } from '@/features/views/ViewCount';
import { GIFT_OCCASIONS, GIFT_ORDER_PHONE, GIFT_TIERS, triOf } from '@/content/coffrets';

/** /coffret : présentation du coffret de l’alliance, exemple et commande sur WhatsApp. */
export default function GiftBoxOfferPage() {
  const { locale, tx } = useI18n();
  usePageMeta({
    title: tx('Le coffret de l’alliance : un cadeau à ouvrir sur le téléphone', 'The covenant gift box: a gift to open on the phone', 'O cofre da aliança: um presente para abrir no telemóvel'),
    description: tx('Pour un anniversaire, un mariage, une naissance, un voyage ou la nouvelle année : sa photo, un verset de la Torah, 3 vœux cachés et ta voix, dans un lien rien que pour lui.', 'For a birthday, a wedding, a birth, a journey or the New Year: their photo, a verse of the Torah, 3 hidden wishes and your voice, in a link just for them.', 'Para um aniversário, casamento, nascimento, viagem ou Ano Novo: a sua foto, um versículo da Torá, 3 votos escondidos e a tua voz, num link só para essa pessoa.'),
    image: '/images/coffret-partage.jpg',
  });

  const order = (tier: string) => {
    const text = tx(
      `Paix à vous, je voudrais commander un ${tier} « Le coffret de l’alliance » (jesuiskcciste.com/coffret).\nPour qui :\nOccasion :\nDe la part de :`,
      `Peace be with you, I would like to order a ${tier} "The covenant gift box" (jesuiskcciste.com/coffret).\nFor whom:\nOccasion:\nFrom:`,
      `A paz esteja convosco, gostaria de encomendar um ${tier} «O cofre da aliança» (jesuiskcciste.com/coffret).\nPara quem:\nOcasião:\nDa parte de:`,
    );
    return `https://wa.me/${GIFT_ORDER_PHONE}?text=${encodeURIComponent(text)}`;
  };

  const inside = [
    { icon: Camera, text: tx('« Paix à toi ! » avec sa photo dans un cadre doré', '“Peace be with you!” with their photo in a golden frame', '«Paz para ti!» com a sua foto numa moldura dourada') },
    { icon: BookOpen, text: tx('Un verset de la Torah choisi pour sa situation', 'A verse of the Torah chosen for their situation', 'Um versículo da Torá escolhido para a sua situação') },
    { icon: Gift, text: tx('3 vœux cachés à découvrir, en français, en lingala ou en kikongo', '3 hidden wishes to discover, in French, Lingala or Kikongo', '3 votos escondidos para descobrir, em francês, lingala ou kikongo') },
    { icon: Mic, text: tx('Ta voix dans un vocal de 30 secondes', 'Your voice in a 30-second voice note', 'A tua voz numa mensagem de 30 segundos') },
    { icon: PenLine, text: tx('Ton mot personnel, comme une lettre', 'Your personal word, like a letter', 'A tua palavra pessoal, como uma carta') },
    { icon: ImageIcon, text: tx('Une image à son nom, à garder et à mettre en statut', 'A picture with their name, to keep and post as a status', 'Uma imagem com o seu nome, para guardar e pôr no estado') },
  ];

  return (
    <div className="bg-gradient-to-b from-night-950 via-night-900 to-night-800 text-white">
      <section className="mx-auto max-w-3xl px-5 pb-10 pt-12 text-center sm:pt-16">
        <Sparkles className="mx-auto h-10 w-10 text-gold-300" aria-hidden />
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">{tx('Le coffret de l’alliance', 'The covenant gift box', 'O cofre da aliança')}</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-white/80">{tx('Un cadeau à ouvrir sur le téléphone, fait pour une seule personne. Elle le découvre pas à pas, avec le son.', 'A gift to open on the phone, made for one person. They discover it step by step, with sound.', 'Um presente para abrir no telemóvel, feito para uma só pessoa. Ela descobre-o passo a passo, com som.')}</p>
        <Link to="/coffret/exemple" className="mt-7 inline-flex items-center gap-2 rounded-full bg-gold-300 px-6 py-3.5 text-lg font-semibold text-night shadow-lift hover:bg-gold-200">
          <Gift className="h-5 w-5" aria-hidden /> {tx('Ouvrir l’exemple', 'Open the example', 'Abrir o exemplo')}
        </Link>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-10">
        <h2 className="font-display text-2xl font-semibold text-gold-200">{tx('Ce qu’il y a dedans', 'What is inside', 'O que há dentro')}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {inside.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" aria-hidden /> <span>{text}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-white/65">
          {tx('Pour : ', 'For: ', 'Para: ')}{GIFT_OCCASIONS.map((o) => triOf(o.label, locale).toLowerCase()).join(', ')}.
        </p>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-10">
        <h2 className="font-display text-2xl font-semibold text-gold-200">{tx('Les formules', 'Packages', 'As opções')}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {GIFT_TIERS.map((t) => (
            <div key={t.id} className={`flex flex-col rounded-2xl border p-5 ${t.id === 'complet' ? 'border-gold-300 bg-gold-300/10' : 'border-white/15 bg-white/5'}`}>
              <h3 className="font-display text-xl font-semibold">{triOf(t.label, locale)}</h3>
              <p className="mt-1 text-lg font-bold text-gold-200">{t.price}</p>
              <p className="mt-3 flex-1 text-sm text-white/75">{triOf(t.includes, locale)}</p>
              <a href={order(triOf(t.label, locale).toLowerCase())} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-night">
                <MessageCircle className="h-4 w-4" aria-hidden /> {tx('Commander sur WhatsApp', 'Order on WhatsApp', 'Encomendar no WhatsApp')}
              </a>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 pb-16">
        <h2 className="font-display text-2xl font-semibold text-gold-200">{tx('Comment ça marche', 'How it works', 'Como funciona')}</h2>
        <ol className="mt-4 space-y-2.5 text-white/85">
          <li>1. {tx('Écris-nous sur WhatsApp et choisis ta formule.', 'Write to us on WhatsApp and choose your package.', 'Escreve-nos no WhatsApp e escolhe a tua opção.')}</li>
          <li>2. {tx('Paie par mobile money (M-Pesa, Orange Money, Airtel Money).', 'Pay by mobile money (M-Pesa, Orange Money, Airtel Money).', 'Paga por dinheiro móvel (M-Pesa, Orange Money, Airtel Money).')}</li>
          <li>3. {tx('Envoie les noms, l’occasion, la photo et ton vocal.', 'Send the names, the occasion, the photo and your voice note.', 'Envia os nomes, a ocasião, a foto e a tua mensagem de voz.')}</li>
          <li>4. {tx('Tu reçois le lien du coffret, à envoyer à la personne. Il n’est visible que par ceux qui ont le lien.', 'You receive the box link to send to the person. Only those with the link can see it.', 'Recebes o link do cofre, para enviar à pessoa. Só quem tem o link o pode ver.')}</li>
        </ol>
        <p className="mt-5 text-sm text-white/60">{tx('Tu paies le travail de création du coffret. La prière et la bénédiction ne se vendent pas.', 'You pay for the work of creating the box. Prayer and blessing are never sold.', 'Pagas o trabalho de criação do cofre. A oração e a bênção não se vendem.')}</p>
        <div className="mt-6"><ViewCount path="/coffret" record tone="dark" /></div>
      </section>
    </div>
  );
}
