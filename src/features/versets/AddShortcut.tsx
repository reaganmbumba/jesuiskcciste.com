import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Chrome, Menu, MoreVertical, Smartphone, Share, SquarePlus, X } from 'lucide-react';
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

type Browser = 'chrome' | 'samsung' | 'opera' | 'operamini' | 'firefox' | 'inapp' | 'other';

/**
 * Le navigateur utilisé, pour donner les bons gestes. Beaucoup ouvrent le lien depuis WhatsApp :
 * la page s'ouvre alors dans une fenêtre de WhatsApp (ou de Facebook) qui ne sait pas ajouter d'icône.
 */
export function detectBrowser(ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''): Browser {
  if (/WhatsApp|FBAN|FBAV|FB_IAB|Instagram|Line\/|; wv\)/i.test(ua)) return 'inapp';
  if (/Opera Mini|OPiOS.*Mini/i.test(ua)) return 'operamini';
  if (/SamsungBrowser/i.test(ua)) return 'samsung';
  if (/OPR\/|Opera|OPT\//i.test(ua)) return 'opera';
  if (/Firefox|FxiOS/i.test(ua)) return 'firefox';
  if (/Chrome|CriOS/i.test(ua) && !/Edg|PHX|Phoenix|UCBrowser|YaBrowser|MiuiBrowser|HeyTap|VivoBrowser/i.test(ua)) return 'chrome';
  return 'other';
}

/** Lien qui rouvre cette page dans Chrome (Android), depuis WhatsApp ou un autre navigateur. */
const CHROME_INTENT = 'intent://jesuiskcciste.com/versets?source=raccourci#Intent;scheme=https;package=com.android.chrome;end';

/** Attend un peu la proposition d'installation : Chrome l'envoie parfois quelques secondes après l'ouverture. */
function waitForPrompt(has: () => boolean, ms = 2500) {
  return new Promise<boolean>((resolve) => {
    if (has()) return resolve(true);
    const t0 = Date.now();
    const id = window.setInterval(() => {
      if (has()) { window.clearInterval(id); resolve(true); }
      else if (Date.now() - t0 > ms) { window.clearInterval(id); resolve(false); }
    }, 200);
  });
}

/** Bouton « Ajouter à l'écran d'accueil » : une icône « Versets KCC » sur le téléphone, qui ouvre directement cette page. */
export function AddShortcutButton({ className }: { className?: string }) {
  const { tx } = useI18n();
  useVersesManifest();
  const app = useInstallApp();
  const { platform, install } = app;
  const [help, setHelp] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const canRef = useRef(app.canPrompt);
  canRef.current = app.canPrompt;

  // Déjà ouvert depuis l'icône, ou dans l'appli Android du site : rien à ajouter.
  const fromIcon = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
  if (fromIcon || /KCCisteApp|KCCisteRadio/.test(typeof navigator !== 'undefined' ? navigator.userAgent : '')) return null;

  const onClick = async () => {
    setBusy(true);
    const ready = await waitForPrompt(() => canRef.current);
    setBusy(false);
    if (ready) {
      try { if (await install()) { setDone(true); return; } } catch { /* on montre les gestes */ }
    }
    setHelp(true);
  };

  return (
    <>
      <button type="button" onClick={onClick} disabled={busy}
        className={cn('inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20', className)}>
        {done ? <Check className="h-4 w-4 text-gold-300" aria-hidden /> : <Smartphone className="h-4 w-4 text-gold-300" aria-hidden />}
        {done
          ? tx('Raccourci ajouté sur votre téléphone', 'Shortcut added to your phone', 'Atalho adicionado ao seu telemóvel')
          : tx('Ajouter un raccourci sur mon téléphone', 'Add a shortcut to my phone', 'Adicionar um atalho ao meu telemóvel')}
      </button>
      {/* Hors de la page : un parent animé (transform) décalerait la fenêtre. */}
      {help && createPortal(<ShortcutHelp platform={platform} onClose={() => setHelp(false)} />, document.body)}
    </>
  );
}

function ShortcutHelp({ platform, onClose }: { platform: 'ios' | 'android' | 'desktop'; onClose: () => void }) {
  const { tx } = useI18n();
  const browser = detectBrowser();
  const steps: { icon: typeof Share; text: string }[] = [];
  // Sur Android, hors de Chrome, le plus simple est de rouvrir la page dans Chrome d'un toucher.
  const offerChrome = platform === 'android' && browser !== 'samsung';
  const otherBrowser = offerChrome && browser !== 'chrome';

  if (platform === 'ios') {
    if (browser === 'inapp') {
      steps.push({ icon: MoreVertical, text: tx(
        'Vous êtes dans WhatsApp : touchez le bouton de partage ou les 3 points, puis « Ouvrir dans Safari ».',
        'You are inside WhatsApp: tap the share button or the 3 dots, then “Open in Safari”.',
        'Está dentro do WhatsApp: toque no botão de partilha ou nos 3 pontos e depois em «Abrir no Safari».') });
    }
    steps.push(
      { icon: Share, text: tx('Touchez le bouton Partager (le carré avec une flèche vers le haut), en bas ou en haut de l’écran.', 'Tap the Share button (the square with an arrow pointing up), at the bottom or top of the screen.', 'Toque no botão Partilhar (o quadrado com uma seta para cima), em baixo ou em cima no ecrã.') },
      { icon: SquarePlus, text: tx('Descendez et touchez « Sur l’écran d’accueil », puis « Ajouter ».', 'Scroll down and tap “Add to Home Screen”, then “Add”.', 'Desça e toque em «Adicionar ao ecrã principal» e depois em «Adicionar».') },
    );
  } else if (otherBrowser) {
    steps.push(
      { icon: Chrome, text: browser === 'inapp'
        ? tx('La page est ouverte dans WhatsApp, qui ne sait pas ajouter d’icône. Touchez le bouton vert ci-dessous « Ouvrir dans Chrome ». (Ou bien : les 3 points en haut à droite, puis « Ouvrir dans Chrome ».)', 'The page is open inside WhatsApp, which cannot add an icon. Tap the green button below, “Open in Chrome”. (Or: the 3 dots at the top right, then “Open in Chrome”.)', 'A página está aberta dentro do WhatsApp, que não consegue adicionar um ícone. Toque no botão verde abaixo, «Abrir no Chrome». (Ou: os 3 pontos no canto superior direito e depois «Abrir no Chrome».)')
        : tx('Ce navigateur ajoute mal les icônes. Touchez le bouton vert ci-dessous « Ouvrir dans Chrome ».', 'This browser does not add icons well. Tap the green button below, “Open in Chrome”.', 'Este navegador não adiciona bem os ícones. Toque no botão verde abaixo, «Abrir no Chrome».') },
      { icon: SquarePlus, text: tx('Dans Chrome, touchez à nouveau « Ajouter un raccourci sur mon téléphone ». Si rien ne s’ouvre : 3 points en haut à droite, puis « Ajouter à l’écran d’accueil », puis « Ajouter ».', 'In Chrome, tap “Add a shortcut to my phone” again. If nothing opens: 3 dots at the top right, then “Add to Home screen”, then “Add”.', 'No Chrome, toque de novo em «Adicionar um atalho ao meu telemóvel». Se nada abrir: 3 pontos no canto superior direito, «Adicionar ao ecrã principal» e «Adicionar».') },
    );
    if (browser === 'opera') steps.push({ icon: MoreVertical, text: tx('Vous préférez rester dans Opera ? Touchez les 3 points, puis « Écran d’accueil ».', 'Prefer to stay in Opera? Tap the 3 dots, then “Home screen”.', 'Prefere ficar no Opera? Toque nos 3 pontos e depois em «Ecrã principal».') });
    if (browser === 'firefox') steps.push({ icon: MoreVertical, text: tx('Vous préférez rester dans Firefox ? Touchez les 3 points, puis « Ajouter à l’écran d’accueil ».', 'Prefer to stay in Firefox? Tap the 3 dots, then “Add to Home screen”.', 'Prefere ficar no Firefox? Toque nos 3 pontos e depois em «Adicionar ao ecrã principal».') });
  } else if (browser === 'samsung') {
    steps.push(
      { icon: Menu, text: tx('Touchez le menu (les 3 traits) en bas à droite de l’écran.', 'Tap the menu (the 3 lines) at the bottom right of the screen.', 'Toque no menu (os 3 traços) no canto inferior direito do ecrã.') },
      { icon: SquarePlus, text: tx('Touchez « Ajouter la page à », puis « Écran d’accueil », puis « Ajouter ».', 'Tap “Add page to”, then “Home screen”, then “Add”.', 'Toque em «Adicionar página a», depois «Ecrã principal» e «Adicionar».') },
    );
  } else {
    // Un lien ouvert depuis WhatsApp s'affiche souvent dans une fenêtre de Chrome sans le menu complet.
    if (platform === 'android') steps.push({ icon: Chrome, text: tx('Si vous avez ouvert le lien depuis WhatsApp, touchez d’abord le bouton vert « Ouvrir dans Chrome » ci-dessous.', 'If you opened the link from WhatsApp, first tap the green “Open in Chrome” button below.', 'Se abriu a ligação a partir do WhatsApp, toque primeiro no botão verde «Abrir no Chrome» abaixo.') });
    steps.push(
      { icon: MoreVertical, text: platform === 'android'
        ? tx('Dans Chrome, touchez les 3 points en haut à droite.', 'In Chrome, tap the 3 dots at the top right.', 'No Chrome, toque nos 3 pontos no canto superior direito.')
        : tx('Dans Chrome ou Edge, ouvrez le menu (les 3 points en haut à droite).', 'In Chrome or Edge, open the menu (the 3 dots at the top right).', 'No Chrome ou Edge, abra o menu (os 3 pontos no canto superior direito).') },
      { icon: SquarePlus, text: tx('Touchez « Ajouter à l’écran d’accueil » (ou « Installer l’application »). Si Chrome propose « Installer » ou « Créer un raccourci », les deux marchent. Puis « Ajouter ».', 'Tap “Add to Home screen” (or “Install app”). If Chrome offers “Install” or “Create shortcut”, both work. Then “Add”.', 'Toque em «Adicionar ao ecrã principal» (ou «Instalar aplicação»). Se o Chrome propuser «Instalar» ou «Criar atalho», ambos funcionam. Depois «Adicionar».') },
    );
  }
  steps.push({ icon: Check, text: tx(
    'L’icône « Versets KCC » apparaît sur votre téléphone. Un seul toucher, et la page des versets s’ouvre directement.',
    'The “Versets KCC” icon appears on your phone. One tap and the verses page opens straight away.',
    'O ícone «Versets KCC» aparece no seu telemóvel. Um toque e a página dos versículos abre logo.') });

  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center bg-night-950/70 p-4 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="vg-rise max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 text-left text-ink shadow-lift" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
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
        {offerChrome && (
          <a href={CHROME_INTENT} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3 font-semibold text-white">
            <Chrome className="h-5 w-5" aria-hidden />{tx('Ouvrir dans Chrome', 'Open in Chrome', 'Abrir no Chrome')}
          </a>
        )}
        <button type="button" onClick={onClose} className={cn(offerChrome ? 'mt-3 bg-mist text-night' : 'mt-6 bg-night text-white', 'w-full rounded-full px-5 py-3 font-semibold')}>{tx('J’ai compris', 'Got it', 'Entendi')}</button>
      </div>
    </div>
  );
}
