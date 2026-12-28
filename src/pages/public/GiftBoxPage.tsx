import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Gift } from 'lucide-react';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useI18n } from '@/i18n';
import { GIFT_EXAMPLE, type GiftBoxData } from '@/content/coffrets';
import { GiftBoxExperience } from '@/features/coffrets/GiftBoxExperience';
import { openGiftBox } from '@/features/coffrets/coffrets';

/** /coffret/<code> : ouvre le coffret d’une personne ; /coffret/exemple montre l’exemple aux clients. */
export default function GiftBoxPage() {
  const { id = '' } = useParams();
  const { locale, tx } = useI18n();
  const example = id === 'exemple';
  const [box, setBox] = useState<GiftBoxData | null | 'missing' | 'error'>(example ? GIFT_EXAMPLE[locale] : null);

  usePageMeta({ title: tx('🎁 Un coffret-cadeau pour toi', '🎁 A gift box for you', '🎁 Um cofre-presente para ti'), description: tx('Ouvre ton coffret : un verset, des vœux cachés et un message rien que pour toi.', 'Open your box: a verse, hidden wishes and a message just for you.', 'Abre o teu cofre: um versículo, votos escondidos e uma mensagem só para ti.'), image: '/images/coffret-partage.jpg' });

  useEffect(() => {
    if (example) { setBox(GIFT_EXAMPLE[locale]); return; }
    if (!/^[a-z0-9]{10}$/.test(id)) { setBox('missing'); return; }
    let alive = true;
    openGiftBox(id).then((b) => { if (alive) setBox(b ?? 'missing'); }).catch(() => { if (alive) setBox('error'); });
    return () => { alive = false; };
  }, [id, example, locale]);

  if (box && typeof box === 'object') {
    // Le coffret garde la langue choisie par l’acheteur, sauf l’exemple qui suit la langue du site.
    return <GiftBoxExperience key={`${box.id}-${box.lang}`} box={box} example={example} />;
  }

  return (
    <div className="fixed inset-0 z-[55] grid h-[100dvh] place-items-center bg-night-950 px-6 text-center text-white">
      {box === null ? (
        <Gift className="h-14 w-14 animate-bounce text-gold-300" aria-label={tx('Chargement…', 'Loading…', 'A carregar…')} />
      ) : (
        <div className="max-w-sm">
          <Gift className="mx-auto h-14 w-14 text-gold-300" aria-hidden />
          <h1 className="mt-4 font-display text-2xl font-semibold">
            {box === 'missing' ? tx('Ce coffret est introuvable', 'This gift box cannot be found', 'Este cofre não foi encontrado') : tx('Le coffret ne s’ouvre pas pour le moment', 'The box cannot open right now', 'O cofre não abre por agora')}
          </h1>
          <p className="mt-2 text-sm text-white/70">
            {box === 'missing'
              ? tx('Vérifie que le lien est complet, ou demande-le de nouveau à la personne qui te l’a envoyé.', 'Check that the link is complete, or ask the sender for it again.', 'Verifica se o link está completo, ou pede-o de novo a quem to enviou.')
              : tx('Vérifie ta connexion internet puis réessaie.', 'Check your internet connection and try again.', 'Verifica a tua ligação à internet e tenta de novo.')}
          </p>
          <Link to="/coffret" className="mt-6 inline-block rounded-full bg-gold-300 px-5 py-2.5 font-semibold text-night">{tx('Découvrir le coffret de l’alliance', 'Discover the covenant gift box', 'Descobrir o cofre da aliança')}</Link>
        </div>
      )}
    </div>
  );
}
