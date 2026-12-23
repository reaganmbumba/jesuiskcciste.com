/**
 * Émission quotidienne du groupe WhatsApp « Je suis KCCiste » : une édition par jour,
 * avec chaque message en français et sa traduction portugaise (et anglaise si on l'a).
 * Page publique : /groupe/<date>?lang=pt#m<numéro>, le lien « Em português » ajouté
 * sous chaque message publié dans WhatsApp.
 *
 * Pour ajouter une journée : créer `src/content/groupe/AAAA-MM-JJ.ts` qui exporte `edition`
 * (même forme que les fichiers existants). Le texte reste celui de WhatsApp :
 * *gras*, _italique_, une ligne vide entre les paragraphes, liens en clair.
 */
export interface GroupMessage {
  /** Heure de publication, par ex. « 06 h 00 ». */
  heure: string;
  titre: { fr: string; pt: string; en?: string };
  fr: string;
  pt: string;
  en?: string;
}

export interface GroupEdition {
  /** AAAA-MM-JJ */
  date: string;
  messages: GroupMessage[];
}

const FOOTER = '*Je suis KCCiste* : https://jesuiskcciste.com\nGroupe : https://chat.whatsapp.com/K30ogMwHp0Z7qmQwBhgKvH?mode=gi_t';
const FOOTER_PT = '*Je suis KCCiste* : https://jesuiskcciste.com\nGrupo : https://chat.whatsapp.com/K30ogMwHp0Z7qmQwBhgKvH?mode=gi_t';

/** Ajoute la signature habituelle (nom du site, lien du site, lien du groupe). */
export const fr = (s: string) => `${s.trim()}\n\n${FOOTER}`;
export const pt = (s: string) => `${s.trim()}\n\n${FOOTER_PT}`;
