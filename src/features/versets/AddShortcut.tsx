import { useEffect, useState } from 'react';
import { Check, MoreVertical, Smartphone, Share, SquarePlus, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/utils/format';
import { resetInstallPrompt, useInstallApp } from '@/features/pwa/install';

const MANIFEST = '/versets.webmanifest';

/**
 * Sur la page des versets, le navigateur doit lire le manifeste propre à /versets :
 * l'icône ajoutée ouvre alors directement les versets, et non l'accueil du site.
 */
function useVersesManifest() {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) return;
    const before = link.getAttribute('href');
    if (before === MANIFEST) return;
    link.setAttribute('href', MANIFEST);
    resetInstallPrompt();
    return () => { if (before) link.setAttribute('href', before); resetInstallPrompt(); };
  }, []);
}

/** Vrai dans le navigateur intégré de WhatsApp, Facebook ou Instagram : il ne sait pas ajouter d'icône. */
const inAppBrowser = () => typeof navigator !== 'undefined' && /WhatsApp|FBAN|FBAV|Instagram/i.test(navigator.userAgent);

/** Bouton « Ajouter à l'écran d'accueil » : une icône « Versets KCC » sur le téléphone, qui ouvre directement cette page. */
export function AddShortcutButton({ className }: { className?: string }) {
  const { tx } = useI18n();
  useVersesManifest();
  const { platform, installed, canPrompt, install } = useInstallApp();
  const [help, setHelp] = useState(false);
  const [done, setDone] = useState(false);

  if (installed) return null;

  const onClick = async () => {
    if (canPrompt) {
      if (await install()) setDone(true);
      return;
    }
    setHelp(true);
  };

  return (
    <>
      <button type="button" onClick={onClick}
        className={cn('inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20', className)}>
        {done ? <Check className="h-4 w-4 text-gold-300" aria-hidden /> : <Smartphone className="h-4 w-4 text-gold-300" aria-hidden />}
        {done
          ? tx('Raccourci ajouté sur votre téléphone', 'Shortcut added to your phone', 'Atalho adicionado ao seu telemóvel')
          : tx('Ajouter un raccourci sur mon téléphone', 'Add a shortcut to my phone', 'Adicionar um atalho ao meu telemóvel')}
      </button>
      {help && <ShortcutHelp platform={platform} onClose={() => setHelp(false)} />}
    </>
  );
}

function ShortcutHelp({ platform, onClose }: { platform: 'ios' | 'android' | 'desktop'; onClose: () => void }) {
  const { tx } = useI18n();
  const inApp = inAppBrowser();
  const steps: { icon: typeof Share; text: string }[] = [];
  if (inApp) {
    steps.push({ icon: MoreVertical, text: tx(
      'Vous êtes dans WhatsApp : touchez les 3 points en haut à droite, puis « Ouvrir dans Chrome » (sur iPhone : « Ouvrir dans Safari »).',
      'You are inside WhatsApp: tap the 3 dots at the top right, then “Open in Chrome” (on iPhone: “Open in Safari”).',
      'Está dentro do WhatsApp: toque nos 3 pontos no canto superior direito e depois em «Abrir no Chrome» (no iPhone: «Abrir no Safari»).') });
  }
  if (platform === 'ios') {
    steps.push(
      { icon: Share, text: tx('Dans Safari, touchez le bouton Partager (le carré avec une flèche vers le haut), en bas de l’écran.', 'In Safari, tap the Share button (the square with an arrow pointing up) at the bottom of the screen.', 'No Safari, toque no botão Partilhar (o quadrado com uma seta para cima), em baixo no ecrã.') },
      { icon: SquarePlus, text: tx('Descendez et touchez « Sur l’écran d’accueil », puis « Ajouter ».', 'Scroll down and tap “Add to Home Screen”, then “Add”.', 'Desça e toque em «Adicionar ao ecrã principal» e depois em «Adicionar».') },
    );
  } else {
    steps.push(
      { icon: MoreVertical, text: platform === 'android'
        ? tx('Dans Chrome, touchez les 3 points en haut à droite.', 'In Chrome, tap the 3 dots at the top right.', 'No Chrome, toque nos 3 pontos no canto superior direito.')
        : tx('Dans Chrome ou Edge, ouvrez le menu (les 3 points en haut à droite).', 'In Chrome or Edge, open the menu (the 3 dots at the top right).', 'No Chrome ou Edge, abra o menu (os 3 pontos no canto superior direito).') },
      { icon: SquarePlus, text: tx('Touchez « Ajouter à l’écran d’accueil » (ou « Installer l’application »), puis « Ajouter ».', 'Tap “Add to Home screen” (or “Install app”), then “Add”.', 'Toque em «Adicionar ao ecrã principal» (ou «Instalar aplicação») e depois em «Adicionar».') },
    );
  }
  steps.push({ icon: Check, text: tx(
    'L’icône « Versets KCC » apparaît sur votre téléphone. Un seul toucher, et la page des versets s’ouvre directement.',
    'The “Versets KCC” icon appears on your phone. One tap and the verses page opens straight away.',
    'O ícone «Versets KCC» aparece no seu telemóvel. Um toque e a página dos versículos abre logo.') });

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-night-950/70 p-4 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="vg-rise w-full max-w-md rounded-3xl bg-white p-6 text-left text-ink shadow-lift" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/icon-192.png" alt="" className="h-12 w-12 rounded-2xl" />
            <div>
              <p className="font-display text-lg font-semibold">{tx('Raccourci « Versets KCC »', '“Versets KCC” shortcut', 'Atalho «Versets KCC»')}</p>
              <p className="text-sm text-ink/60">{tx('Pour trouver un verset en quelques secondes', 'To find a verse in seconds', 'Para encontrar um versículo em segundos')}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 text-ink/50 hover:bg-mist" aria-label={tx('Fermer', 'Close', 'Fechar')}><X className="h-5 w-5" /></button>
        </div>
        <ol className="mt-5 space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-100 text-sm font-bold text-gold-700">{i + 1}</span>
              <p className="flex-1 pt-1 text-[15px] leading-snug"><s.icon className="mr-1.5 inline h-4 w-4 text-gold-600" aria-hidden />{s.text}</p>
            </li>
          ))}
        </ol>
        <button type="button" onClick={onClose} className="mt-6 w-full rounded-full bg-night px-5 py-3 font-semibold text-white">{tx('J’ai compris', 'Got it', 'Entendi')}</button>
      </div>
    </div>
  );
}
