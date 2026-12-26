import { officialParishValue } from '@/components/common/OfficialParishList';
import { OFFICIAL_PARISHES } from '@/content/paroisses';

/** Numéro WhatsApp avec l’indicatif du pays (formulaires des jeux, recensement…). */

/** Indicatifs proposés : pays des paroisses d'abord, puis voisins et pays de la diaspora. */
export const DIAL_CODES: { code: string; flag: string; country: string; parishCountry?: string }[] = [
  { code: '+243', flag: '🇨🇩', country: 'RD Congo', parishCountry: 'rdc' },
  { code: '+244', flag: '🇦🇴', country: 'Angola', parishCountry: 'angola' },
  { code: '+242', flag: '🇨🇬', country: 'Congo-Brazzaville', parishCountry: 'congo' },
  { code: '+241', flag: '🇬🇦', country: 'Gabon', parishCountry: 'gabon' },
  { code: '+27', flag: '🇿🇦', country: 'Afrique du Sud', parishCountry: 'south-africa' },
  { code: '+33', flag: '🇫🇷', country: 'France', parishCountry: 'france' },
  { code: '+32', flag: '🇧🇪', country: 'Belgique', parishCountry: 'belgium' },
  { code: '+44', flag: '🇬🇧', country: 'Royaume-Uni', parishCountry: 'uk' },
  { code: '+353', flag: '🇮🇪', country: 'Irlande', parishCountry: 'ireland' },
  { code: '+49', flag: '🇩🇪', country: 'Allemagne', parishCountry: 'germany' },
  { code: '+31', flag: '🇳🇱', country: 'Pays-Bas', parishCountry: 'netherlands' },
  { code: '+41', flag: '🇨🇭', country: 'Suisse', parishCountry: 'switzerland' },
  { code: '+90', flag: '🇹🇷', country: 'Turquie', parishCountry: 'turkey' },
  { code: '+1', flag: '🇺🇸', country: 'États-Unis / Canada', parishCountry: 'usa' },
  { code: '+55', flag: '🇧🇷', country: 'Brésil', parishCountry: 'brazil' },
  { code: '+351', flag: '🇵🇹', country: 'Portugal' },
  { code: '+237', flag: '🇨🇲', country: 'Cameroun' },
  { code: '+236', flag: '🇨🇫', country: 'Centrafrique' },
  { code: '+260', flag: '🇿🇲', country: 'Zambie' },
  { code: '+256', flag: '🇺🇬', country: 'Ouganda' },
  { code: '+250', flag: '🇷🇼', country: 'Rwanda' },
  { code: '+257', flag: '🇧🇮', country: 'Burundi' },
  { code: '+255', flag: '🇹🇿', country: 'Tanzanie' },
  { code: '+254', flag: '🇰🇪', country: 'Kenya' },
  { code: '+264', flag: '🇳🇦', country: 'Namibie' },
  { code: '+225', flag: '🇨🇮', country: 'Côte d’Ivoire' },
  { code: '+221', flag: '🇸🇳', country: 'Sénégal' },
  { code: '+39', flag: '🇮🇹', country: 'Italie' },
  { code: '+34', flag: '🇪🇸', country: 'Espagne' },
];

/** Indicatif du pays d'une paroisse officielle (« canada » partage le +1 des États-Unis). */
export function dialCodeForParish(value: string): string | null {
  const p = OFFICIAL_PARISHES.find((x) => officialParishValue(x) === value);
  if (!p) return null;
  const c = p.country === 'canada' ? 'usa' : p.country;
  return DIAL_CODES.find((d) => d.parishCountry === c)?.code ?? null;
}

/**
 * Numéro international : « +243 » + « 0812 345 678 » → « +243812345678 ».
 * Le 0 du début (numéro national) est retiré. Renvoie null si le numéro est trop court ou trop long.
 */
export function buildWhatsapp(code: string, local: string): string | null {
  let digits = local.replace(/\D/g, '');
  const cc = code.replace(/\D/g, '');
  if (local.trim().startsWith('+') || (digits.startsWith('00'))) {
    // La personne a déjà écrit l'indicatif.
    digits = digits.replace(/^00/, '');
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }
  if (digits.startsWith(cc) && digits.length - cc.length >= 8) digits = digits.slice(cc.length);
  digits = digits.replace(/^0+/, '');
  const full = cc + digits;
  return digits.length >= 6 && full.length <= 15 ? `+${full}` : null;
}

/** « +243812345678 » → « +243 812 345 678 » pour l'affichage. */
export function formatWhatsapp(v?: string | null): string {
  if (!v) return '';
  const d = DIAL_CODES.map((x) => x.code).sort((a, b) => b.length - a.length).find((c) => v.startsWith(c));
  if (!d) return v;
  return `${d} ${v.slice(d.length).replace(/(\d{3})(?=\d)/g, '$1 ')}`;
}

/** Indicatif déjà écrit au début d’un numéro international, s’il est connu. */
export function splitWhatsapp(v?: string | null): { code: string; local: string } | null {
  if (!v) return null;
  const d = DIAL_CODES.map((x) => x.code).sort((a, b) => b.length - a.length).find((c) => v.startsWith(c));
  return d ? { code: d, local: v.slice(d.length) } : null;
}

export const isWhatsapp = (v?: string | null): v is string => !!v && /^\+[0-9]{7,15}$/.test(v);

/** Lien pour écrire à ce numéro sur WhatsApp. */
export const whatsappLink = (v: string) => `https://wa.me/${v.replace(/\D/g, '')}`;
