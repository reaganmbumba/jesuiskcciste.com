import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, EyeOff, FileText, Lock, LockOpen, Phone } from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { Button, buttonClass } from '@/components/ui/Button';
import { useI18n } from '@/i18n';

/**
 * Documents officiels de l'Église (Statuts, Règlement intérieur) lisibles avec LE MÊME code
 * d'accès que le livre « Le KCCisme ». Le PDF n'est publié que chiffré
 * (public/livres/*.enc.json, AES-GCM, clé dérivée du code par PBKDF2-SHA256)
 * et n'est déchiffré que dans le navigateur. Le code n'est écrit nulle part dans le dépôt.
 * Si le code du livre change, il faut aussi rechiffrer ces fichiers (et les renommer v1 → v2).
 */

type T3 = [fr: string, en: string, pt: string];
interface Doc { dataUrl: string; fileName: string; cover: string; share: string; eyebrow: T3; title: T3; description: T3; meta: T3; other: { to: string; label: T3 } }

export const DOCS: Record<'statuts' | 'reglement', Doc> = {
  statuts: {
    dataUrl: '/livres/statuts-ebnm-v1.enc.json',
    fileName: 'Statuts-Eglise-Bon-Nouveau-Message-KCC-9-mars-2024.pdf',
    cover: '/images/livres/statuts-couverture.jpg',
    share: '/images/livres/statuts-annonce.jpg',
    eyebrow: ['Document officiel', 'Official document', 'Documento oficial'],
    title: ['Les Statuts de l’Église', 'The Statutes of the Church', 'Os Estatutos da Igreja'],
    description: [
      'Les Statuts de l’Association sans but lucratif Église Bon Nouveau Message (KCC), E.B.N.M., modifiés par les Membres Effectifs réunis à Kinshasa le 9 mars 2024 (22 pages). Lecture avec le même code d’accès que le livre « Le KCCisme ».',
      'The Statutes of the non-profit association Église Bon Nouveau Message (KCC), E.B.N.M., as amended by the Effective Members meeting in Kinshasa on 9 March 2024 (22 pages, in French). Reading with the same access code as the book “Le KCCisme”.',
      'Os Estatutos da Associação sem fins lucrativos Église Bon Nouveau Message (KCC), E.B.N.M., modificados pelos Membros Efetivos reunidos em Kinshasa a 9 de março de 2024 (22 páginas, em francês). Leitura com o mesmo código de acesso do livro «Le KCCisme».',
    ],
    meta: ['Statuts de l’Église Bon Nouveau Message (KCC) · 9 mars 2024 · 22 pages', 'Statutes of the Église Bon Nouveau Message (KCC) · 9 March 2024 · 22 pages (in French)', 'Estatutos da Église Bon Nouveau Message (KCC) · 9 de março de 2024 · 22 páginas (em francês)'],
    other: { to: '/reglement-interieur', label: ['le Règlement intérieur', 'the Internal Regulations', 'o Regulamento interno'] },
  },
  reglement: {
    dataUrl: '/livres/reglement-interieur-ebnm-v1.enc.json',
    fileName: 'Reglement-interieur-Eglise-Bon-Nouveau-Message-KCC-mars-2024.pdf',
    cover: '/images/actualites/reglement-interieur-ebnm-2024.jpg',
    share: '/images/actualites/reglement-interieur-ebnm-2024.jpg',
    eyebrow: ['Document officiel', 'Official document', 'Documento oficial'],
    title: ['Le Règlement intérieur de l’Église', 'The Internal Regulations of the Church', 'O Regulamento interno da Igreja'],
    description: [
      'Le Règlement intérieur de l’Église Bon Nouveau Message (KCC), E.B.N.M., adopté à Kinshasa le 9 mars 2024 et authentifié par le Ministère de la Justice (41 pages). Lecture avec le même code d’accès que le livre « Le KCCisme ».',
      'The Internal Regulations of the Église Bon Nouveau Message (KCC), E.B.N.M., adopted in Kinshasa on 9 March 2024 and authenticated by the Ministry of Justice (41 pages, in French). Reading with the same access code as the book “Le KCCisme”.',
      'O Regulamento interno da Église Bon Nouveau Message (KCC), E.B.N.M., adotado em Kinshasa a 9 de março de 2024 e autenticado pelo Ministério da Justiça (41 páginas, em francês). Leitura com o mesmo código de acesso do livro «Le KCCisme».',
    ],
    meta: ['Règlement intérieur de l’Église Bon Nouveau Message (KCC) · mars 2024 · 41 pages', 'Internal Regulations of the Église Bon Nouveau Message (KCC) · March 2024 · 41 pages (in French)', 'Regulamento interno da Église Bon Nouveau Message (KCC) · março de 2024 · 41 páginas (em francês)'],
    other: { to: '/statuts-eglise', label: ['les Statuts de l’Église', 'the Statutes of the Church', 'os Estatutos da Igreja'] },
  },
};

const STORE_KEY = 'kcc.kccisme.code'; // même clé que le livre : un code déjà saisi ouvre tout
const CONTACT_NAME = 'Reagan MBUMBA';
const CONTACT_PHONE = '+243 840 238 592';
const CONTACT_TEL = '+243840238592';

interface Sealed { v: number; iter: number; salt: string; iv: string; data: string }

const fromB64 = (s: string): ArrayBuffer => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer as ArrayBuffer;

async function openPdf(dataUrl: string, code: string): Promise<string> {
  const res = await fetch(dataUrl, { cache: 'force-cache' });
  if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) throw new Error('missing');
  const sealed = (await res.json()) as Sealed;
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(sealed.salt), iterations: sealed.iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
  );
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(sealed.iv) }, key, fromB64(sealed.data));
  return URL.createObjectURL(new Blob([plain], { type: 'application/pdf' }));
}

function readStored() {
  try { return localStorage.getItem(STORE_KEY) ?? ''; } catch { return ''; }
}
function store(code: string | null) {
  try {
    if (code) localStorage.setItem(STORE_KEY, code);
    else localStorage.removeItem(STORE_KEY);
  } catch { /* stockage indisponible */ }
}

export default function ProtectedDocPage({ doc: which }: { doc: keyof typeof DOCS }) {
  const { tx } = useI18n();
  const doc = DOCS[which];
  const [url, setUrl] = useState<string | null>(null);
  const [checking, setChecking] = useState(() => !!readStored());

  // Code déjà saisi sur cet appareil (ici ou dans le livre Le KCCisme) : les Statuts s'ouvrent directement.
  useEffect(() => {
    const saved = readStored();
    if (!saved) return;
    openPdf(doc.dataUrl, saved).then(setUrl).catch(() => { /* code d'un autre fichier : on redemande */ }).finally(() => setChecking(false));
  }, [doc.dataUrl]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  return (
    <>
      <PageHeader eyebrow={tx(...doc.eyebrow)} title={tx(...doc.title)} description={tx(...doc.description)} image={doc.share} />
      {url
        ? <Reader doc={doc} url={url} onLock={() => { store(null); setUrl(null); }} />
        : <Gate doc={doc} checking={checking} onOpen={(u, code) => { store(code); setUrl(u); }} />}
    </>
  );
}

function Gate({ doc, checking, onOpen }: { doc: Doc; checking: boolean; onOpen: (url: string, code: string) => void }) {
  const { tx } = useI18n();
  const [code, setCode] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const c = code.trim();
    if (!c) return;
    setBusy(true);
    setError('');
    try {
      onOpen(await openPdf(doc.dataUrl, c), c);
    } catch (err) {
      if (err instanceof Error && err.message === 'missing') setError(tx('Ce document sera disponible ici très bientôt. Revenez un peu plus tard.', 'This document will be available here very soon. Please come back a little later.', 'Este documento estará disponível aqui muito em breve. Volte um pouco mais tarde.'));
      else setError(tx('Code incorrect. Vérifiez les majuscules et les signes, ou appelez le contact ci-dessous.', 'Wrong code. Check capital letters and symbols, or call the contact below.', 'Código incorreto. Verifique as maiúsculas e os sinais, ou ligue para o contacto abaixo.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container-page py-12">
      <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <img src={doc.cover} alt={tx(...doc.title)} className="mx-auto w-full max-w-sm rounded-md shadow-lift" />
        <div className="rounded-3xl border border-night/10 bg-white p-7 shadow-soft">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-night text-gold"><Lock className="h-6 w-6" aria-hidden /></span>
          <h2 className="mt-4 font-display text-3xl font-semibold text-night">{tx('Lecture avec code d’accès', 'Reading with an access code', 'Leitura com código de acesso')}</h2>
          <p className="mt-2 text-ink/70">{tx(
            'Entrez le même code que pour le livre « Le KCCisme ». Sur cet appareil, il ne vous sera plus demandé.',
            'Enter the same code as for the book “Le KCCisme”. It will not be asked again on this device.',
            'Introduza o mesmo código do livro «Le KCCisme». Neste aparelho, não voltará a ser pedido.',
          )}</p>
          {checking ? (
            <p className="mt-6 text-sm text-ink/60">{tx('Ouverture du document…', 'Opening the document…', 'A abrir o documento…')}</p>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-3">
              <label htmlFor="statuts-code" className="block text-sm font-semibold text-night">{tx('Code d’accès', 'Access code', 'Código de acesso')}</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input id="statuts-code" type={show ? 'text' : 'password'} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false}
                    className="w-full rounded-xl border border-night/15 bg-white px-4 py-3 pr-11 text-night outline-none focus:border-gold focus:ring-2 focus:ring-gold/30" />
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink/50 hover:text-night" aria-label={show ? tx('Masquer le code', 'Hide the code', 'Ocultar o código') : tx('Afficher le code', 'Show the code', 'Mostrar o código')}>
                    {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                <Button type="submit" variant="gold" loading={busy} icon={<LockOpen className="h-4 w-4" />}>{tx('Ouvrir', 'Open', 'Abrir')}</Button>
              </div>
              {error && <p className="text-sm font-medium text-red-600" role="alert">{error}</p>}
            </form>
          )}
          <div className="mt-7 rounded-2xl bg-gold/10 p-4">
            <p className="text-sm font-semibold text-night">{tx('Vous n’avez pas le code ?', 'No code yet?', 'Não tem o código?')}</p>
            <p className="mt-1 text-sm text-ink/70">{tx(`Appelez ${CONTACT_NAME} au`, `Call ${CONTACT_NAME} on`, `Ligue para ${CONTACT_NAME}:`)} <span className="font-semibold text-night">{CONTACT_PHONE}</span></p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={`tel:${CONTACT_TEL}`} className={buttonClass('outline', 'sm')}><Phone className="h-4 w-4" aria-hidden />{tx('Appeler', 'Call', 'Ligar')}</a>
              <a href={`https://wa.me/${CONTACT_TEL.slice(1)}?text=${encodeURIComponent('Bonjour, je souhaite le code d’accès pour lire les documents officiels de l’Église et le livre « Le KCCisme » sur jesuiskcciste.com.')}`} target="_blank" rel="noopener noreferrer" className={buttonClass('outline', 'sm')}>WhatsApp</a>
            </div>
          </div>
          <p className="mt-5 text-sm text-ink/60">{tx('Avec ce code, lisez aussi', 'With this code, also read', 'Com este código, leia também')} <Link to="/livre-kccisme" className="font-semibold text-gold-700 underline">{tx('le livre « Le KCCisme »', 'the book “Le KCCisme”', 'o livro «Le KCCisme»')}</Link> {tx('et', 'and', 'e')} <Link to={doc.other.to} className="font-semibold text-gold-700 underline">{tx(...doc.other.label)}</Link>.</p>
        </div>
      </div>
    </section>
  );
}

function Reader({ doc, url, onLock }: { doc: Doc; url: string; onLock: () => void }) {
  const { tx } = useI18n();
  return (
    <section className="container-page py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-night p-5 text-white">
          <FileText className="h-6 w-6 shrink-0 text-gold" aria-hidden />
          <p className="flex-1 text-sm text-white/80">{tx(...doc.meta)}</p>
          <a href={url} download={doc.fileName} className={buttonClass('gold', 'sm')}><Download className="h-4 w-4" aria-hidden />{tx('Télécharger le PDF', 'Download the PDF', 'Descarregar o PDF')}</a>
          <a href={url} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">{tx('Ouvrir en plein écran', 'Open full screen', 'Abrir em ecrã inteiro')}</a>
        </div>
        <p className="mt-4 text-sm text-ink/60 md:hidden">{tx('Sur téléphone, appuyez sur « Télécharger le PDF » : il s’ouvrira dans votre lecteur de PDF.', 'On a phone, tap “Download the PDF”: it will open in your PDF reader.', 'No telemóvel, toque em «Descarregar o PDF»: abrirá no seu leitor de PDF.')}</p>
        <iframe src={url} title={tx(...doc.title)} className="mt-6 hidden h-[80vh] w-full rounded-2xl border border-night/10 bg-white shadow-soft md:block" />
        <button type="button" onClick={onLock} className="mt-4 inline-flex items-center gap-1.5 text-xs text-ink/50 hover:text-night"><Lock className="h-3.5 w-3.5" aria-hidden />{tx('Fermer sur cet appareil', 'Close on this device', 'Fechar neste aparelho')}</button>
      </div>
    </section>
  );
}
