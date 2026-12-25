import { useState } from 'react';
import { Check, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { PUBLIC_SITE_URL, WHATSAPP_GROUP_URLS } from '@/config/site';
import { absoluteShareUrl } from '@/components/common/ShareButtons';

const JOINED_KEY = 'kcc-groupe-whatsapp-rejoint';

function readJoined(): boolean {
  try { return localStorage.getItem(JOINED_KEY) === '1'; } catch { return false; }
}

/**
 * Fin de partie : 1) rejoindre le groupe WhatsApp « Je suis KCCiste » de sa
 * langue, 2) envoyer son score (WhatsApp s'ouvre avec le message prêt, on
 * choisit le groupe). WhatsApp ne permet ni d'ajouter quelqu'un à un groupe
 * automatiquement, ni d'envoyer directement dans un groupe donné.
 */
export function GroupScoreShare({ text, path }: { text: string; path: string }) {
  const { tx, locale } = useI18n();
  const [joined, setJoined] = useState(readJoined);
  const group = WHATSAPP_GROUP_URLS[locale] ?? WHATSAPP_GROUP_URLS.fr;
  const message = [
    text,
    absoluteShareUrl(path),
    '',
    tx(`Site Je suis KCCiste : ${PUBLIC_SITE_URL}`, `Je suis KCCiste website: ${PUBLIC_SITE_URL}`, `Site Je suis KCCiste: ${PUBLIC_SITE_URL}`),
    tx(`Groupe WhatsApp Je suis KCCiste : ${group}`, `Je suis KCCiste WhatsApp group: ${group}`, `Grupo WhatsApp Je suis KCCiste: ${group}`),
  ].join('\n');
  const sendHref = `https://wa.me/?text=${encodeURIComponent(message)}`;
  const markJoined = () => {
    try { localStorage.setItem(JOINED_KEY, '1'); } catch { /* navigation privée */ }
    setJoined(true);
  };

  return (
    <div className="mt-4 space-y-2 text-left">
      <a
        href={group}
        target="_blank"
        rel="noopener noreferrer"
        onClick={markJoined}
        className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2.5 transition ${joined ? 'border-emerald-200 bg-emerald-50' : 'border-[#25D366] bg-white hover:bg-emerald-50'}`}
      >
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${joined ? 'bg-emerald-500 text-white' : 'bg-[#25D366] text-white'}`}>
          {joined ? <Check className="h-4 w-4" aria-hidden /> : '1'}
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-night">{tx('Rejoindre le groupe Je suis KCCiste', 'Join the Je suis KCCiste group', 'Entrar no grupo Je suis KCCiste')}</span>
          <span className="block text-xs text-ink/60">
            {joined
              ? tx('Fait. Si vous êtes déjà membre, passez à l’étape 2.', 'Done. If you are already a member, go to step 2.', 'Feito. Se já é membro, passe ao passo 2.')
              : tx('WhatsApp s’ouvre : touchez « Rejoindre le groupe ».', 'WhatsApp opens: tap “Join group”.', 'O WhatsApp abre-se: toque em «Entrar no grupo».')}
          </span>
        </span>
        <Users className="ml-auto h-5 w-5 shrink-0 text-[#1EBE5A]" aria-hidden />
      </a>
      <a
        href={sendHref}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 rounded-2xl bg-[#25D366] px-3 py-2.5 text-white shadow-[0_10px_24px_-12px_rgba(37,211,102,.9)] transition hover:-translate-y-0.5 hover:bg-[#1EBE5A]"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/25 text-sm font-bold">2</span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold">{tx('Envoyer mon score au groupe', 'Send my score to the group', 'Enviar a minha pontuação ao grupo')}</span>
          <span className="block text-xs text-white/85">{tx('Choisissez le groupe « Je suis KCCiste » dans WhatsApp.', 'Pick the “Je suis KCCiste” group in WhatsApp.', 'Escolha o grupo «Je suis KCCiste» no WhatsApp.')}</span>
        </span>
        <WhatsAppGlyph className="ml-auto h-6 w-6 shrink-0" />
      </a>
    </div>
  );
}

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3c-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.3Z" />
    </svg>
  );
}
