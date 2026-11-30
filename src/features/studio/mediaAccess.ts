/**
 * Accès à la caméra et au micro sur téléphone (page « Invité du direct ») :
 * essais successifs quand le téléphone n'accepte pas la qualité demandée,
 * et messages clairs selon le navigateur quand l'accès est bloqué.
 */

export type Browser = 'edge' | 'chrome' | 'samsung' | 'firefox' | 'opera' | 'safari' | 'inapp' | 'autre';

export function detectBrowser(ua: string): Browser {
  if (/FBAN|FBAV|FB_IAB|Instagram|Line\/|; wv\)/i.test(ua)) return 'inapp';
  if (/EdgA|EdgiOS|Edg\//i.test(ua)) return 'edge';
  if (/SamsungBrowser/i.test(ua)) return 'samsung';
  if (/OPR\/|Opera|OPT\//i.test(ua)) return 'opera';
  if (/Firefox|FxiOS/i.test(ua)) return 'firefox';
  if (/CriOS|Chrome\//i.test(ua)) return 'chrome';
  if (/Safari/i.test(ua)) return 'safari';
  return 'autre';
}
export const isAndroid = (ua: string) => /Android/i.test(ua);

export type MediaProblem = 'refuse' | 'occupe' | 'absent' | 'securite' | 'inconnu';

export function classify(e: unknown): MediaProblem {
  const name = (e as { name?: string })?.name ?? '';
  const msg = e instanceof Error ? e.message : String(e ?? '');
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || /Permission|NotAllowed|denied/i.test(msg)) return 'refuse';
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError' || /Could not start|in use/i.test(msg)) return 'occupe';
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'absent';
  if (name === 'SecurityError' || name === 'TypeError') return 'securite';
  return 'inconnu';
}

/**
 * Ouvre caméra + micro. Si le téléphone refuse la qualité demandée (OverconstrainedError,
 * caméra lente à démarrer…), on réessaie avec des réglages plus simples. Un vrai refus
 * de l'utilisateur arrête tout de suite (inutile de redemander).
 */
export async function openMedia(facing: 'user' | 'environment'): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) { const e = new Error('Ce navigateur ne donne pas accès à la caméra.'); e.name = 'SecurityError'; throw e; }
  const audio: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  const tries: MediaStreamConstraints[] = [
    { video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } }, audio },
    { video: { facingMode: facing }, audio: true },
    { video: true, audio: true },
  ];
  let last: unknown = null;
  for (const c of tries) {
    try { return await navigator.mediaDevices.getUserMedia(c); }
    catch (e) {
      last = e;
      const p = classify(e);
      if (p === 'refuse' || p === 'securite') throw e;
    }
  }
  throw last;
}

/** État de l'autorisation (Chrome, Edge, Samsung) : « denied » = le navigateur ne redemandera plus. */
export async function permissionState(): Promise<'granted' | 'denied' | 'prompt' | 'inconnu'> {
  try {
    const q = (n: string) => navigator.permissions.query({ name: n as PermissionName }).then((r) => r.state);
    const [c, m] = await Promise.all([q('camera'), q('microphone')]);
    if (c === 'denied' || m === 'denied') return 'denied';
    if (c === 'granted' && m === 'granted') return 'granted';
    return 'prompt';
  } catch { return 'inconnu'; }
}

/** Lien qui rouvre la même page dans Chrome (Android). */
export function chromeLink(href: string): string {
  const u = new URL(href);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}

/** Étapes pour réautoriser caméra et micro, selon le navigateur. */
export function helpSteps(b: Browser, android: boolean, p: MediaProblem): { title: string; steps: string[] } {
  if (p === 'occupe') return { title: 'La caméra est déjà utilisée par une autre application.', steps: ['Fermez WhatsApp, l’appareil photo ou tout appel vidéo en cours.', 'Revenez ici et touchez « Rejoindre le direct ».', 'Si cela continue, redémarrez le téléphone.'] };
  if (p === 'absent') return { title: 'Aucune caméra ou aucun micro trouvé sur cet appareil.', steps: ['Vérifiez que le téléphone a bien une caméra qui fonctionne.', 'Essayez avec un autre téléphone.'] };
  if (p === 'securite' || b === 'inapp') return { title: 'Cette page ne peut pas utiliser la caméra ici.', steps: ['Ouvrez le lien dans Chrome (bouton ci-dessous), ou copiez le lien dans Chrome.', 'Les fenêtres ouvertes depuis Facebook, Instagram ou une autre application bloquent souvent la caméra.'] };
  const site = 'jesuiskcciste.com';
  const app = { edge: 'Microsoft Edge', chrome: 'Chrome', samsung: 'Samsung Internet', firefox: 'Firefox', opera: 'Opera', safari: 'Safari', inapp: 'le navigateur', autre: 'le navigateur' }[b];
  const steps: string[] = [];
  if (b === 'edge') steps.push(`Touchez le cadenas 🔒 à gauche de « ${site} » en bas de l’écran, puis « Autorisations » (ou « Paramètres du site »).`, 'Mettez Caméra et Micro sur « Autoriser ».', `Si le cadenas ne propose rien : menu ☰ en bas à droite › Paramètres › Confidentialité et sécurité › Autorisations de site › Caméra puis Micro › retirez ${site} de « Bloqué ».`);
  else if (b === 'chrome') steps.push(`Touchez le cadenas 🔒 (ou l’icône de réglages) à gauche de « ${site} » en haut.`, 'Touchez « Autorisations » et mettez Caméra et Micro sur « Autoriser ».', `Ou : menu ⋮ › Paramètres › Paramètres des sites › Caméra puis Micro › retirez ${site} de « Bloqués ».`);
  else if (b === 'samsung') steps.push('Menu ☰ › Paramètres › Sites et téléchargements › Autorisations des sites.', `Caméra puis Micro : autorisez ${site}.`);
  else if (b === 'firefox') steps.push(`Touchez le cadenas 🔒 à gauche de « ${site} ».`, 'Retirez le blocage de la caméra et du micro.');
  else if (b === 'safari') steps.push('Touchez « aA » à gauche de l’adresse › Réglages du site web.', 'Mettez Caméra et Micro sur « Autoriser ».');
  else steps.push(`Dans les réglages de ${app}, autorisez la caméra et le micro pour ${site}.`);
  if (android) steps.push(`Vérifiez aussi le téléphone : Paramètres Android › Applications › ${app} › Autorisations › Appareil photo et Micro sur « Autoriser » (ou « Pendant l’utilisation »).`);
  steps.push('Revenez ici, rechargez la page ↻ et touchez « Rejoindre le direct » : le téléphone demande l’accès, répondez « Autoriser ».');
  return { title: 'La caméra ou le micro est bloqué pour ce site.', steps };
}
