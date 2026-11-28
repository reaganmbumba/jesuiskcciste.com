import type { Locale } from '@/i18n';

type L = Record<Locale, string>;
const L = (fr: string, en: string, pt: string): L => ({ fr, en, pt });

/**
 * Fiches du Mémorial livrées avec le site : elles s'affichent même avant le
 * collage du SQL dans Supabase. Une fiche ajoutée dans l'administration avec
 * le même « slug » la remplace (pour la compléter ou la corriger).
 */
export interface ShippedMemorial {
  slug: string;
  fullName: string;
  honorific: L;
  parish: string;
  city: string;
  birthDate?: string | null;
  deathDate?: string | null;
  burialDate?: string | null;
  photoUrl: string;
  /** Image d'aperçu au format 16:9 pour les partages (sinon la photo). */
  shareImage?: string;
  epitaph: L;
  biography: L;
  articleUrl?: string | null;
  /** Date d'ajout, pour l'ordre d'affichage. */
  createdAt: string;
}

export const SHIPPED_MEMORIALS: ShippedMemorial[] = [
  {
    slug: 'edouard-ndandu',
    fullName: 'Édouard NDANDU',
    honorific: L('Prédicateur', 'Preacher', 'Pregador'),
    parish: 'EBNM KCC, Ville de Muanda',
    city: 'Muanda',
    deathDate: '2026-11-28',
    photoUrl: '/images/memorial/edouard-ndandu.jpg',
    shareImage: '/images/actualites/partage-deces-edouard-ndandu-16-9.jpg',
    epitaph: L('Merci, Papa Nlongi, pour tes conseils et tes prédications. Pema na kimia, mosali na Yahwe.', 'Thank you, Papa Nlongi, for your advice and your preaching. Rest in peace, servant of Yahweh.', 'Obrigado, Papa Nlongi, pelos teus conselhos e pelas tuas pregações. Descansa em paz, servo de Yahweh.'),
    biography: L(
      'Le Prédicateur Édouard NDANDU, que tous appelaient Papa Nlongi, servait l’Église EBNM KCC dans la ville de Muanda, au Kongo Central. Grand serviteur et vaillant combattant dans l’œuvre de l’Éternel, il a été pour beaucoup un vrai père : sérieux, sage, humble, doux, joyeux et courageux.\n\nPar ses prédications et ses conseils, il a affermi la foi de nombreux fidèles et les a guidés sur le chemin de Yahwe.\n\nIl a été rappelé à Dieu le samedi 28 novembre 2026, à Muanda.\n\n« Vundila mu yenge, Papa Nlongi. »',
      'Preacher Édouard NDANDU, whom everyone called Papa Nlongi, served the EBNM KCC Church in the city of Muanda, Kongo Central. A great servant and a valiant fighter in the work of the Eternal, he was a true father to many: serious, wise, humble, gentle, joyful and courageous.\n\nThrough his preaching and his advice, he strengthened the faith of many believers and guided them on the path of Yahweh.\n\nHe was called home to God on Saturday 28 November 2026, in Muanda.\n\n“Vundila mu yenge, Papa Nlongi.” (Rest in peace, Papa Nlongi.)',
      'O Pregador Édouard NDANDU, a quem todos chamavam Papa Nlongi, servia a Igreja EBNM KCC na cidade de Muanda, no Kongo Central. Grande servo e valente combatente na obra do Eterno, foi para muitos um verdadeiro pai: sério, sábio, humilde, meigo, alegre e corajoso.\n\nPelas suas pregações e pelos seus conselhos, fortaleceu a fé de numerosos fiéis e guiou-os no caminho de Yahweh.\n\nFoi chamado para junto de Deus no sábado, 28 de novembro de 2026, em Muanda.\n\n« Vundila mu yenge, Papa Nlongi. » (Descansa em paz, Papa Nlongi.)',
    ),
    articleUrl: '/actualites/edito-ann-communique-deces-edouard-ndandu',
    createdAt: '2026-11-28T18:15:00Z',
  },
  {
    slug: 'malonda-mvumbi-ruth',
    fullName: 'MALONDA MVUMBI Ruth',
    honorific: L('Maman Diaconesse', 'Mother Deaconess', 'Mamã Diaconisa'),
    parish: 'Paroisse de Mbungu',
    city: 'Boma',
    burialDate: '2026-11-14',
    photoUrl: '/images/memorial/malonda-mvumbi-ruth.jpg',
    epitaph: L('Ton amour et ta bonté resteront à jamais dans nos cœurs.', 'Your love and kindness will remain in our hearts forever.', 'O teu amor e a tua bondade ficarão para sempre nos nossos corações.'),
    biography: L(
      'Maman Diaconesse MALONDA MVUMBI Ruth servait l’Église Bon Nouveau Message (KCC) à la Paroisse de Mbungu, à Boma. Mère, tante et grand-mère aimée de la Famille DINASIA, elle laisse le souvenir d’une femme de foi, douce et dévouée.\n\nElle a été conduite à sa dernière demeure le samedi 14 novembre 2026, au cimetière Ciel Ouvert de Boma, après la veillée et le recueillement à la Salle Mont Sinaï.\n\n« Que son âme repose en paix ! »',
      'Mother Deaconess MALONDA MVUMBI Ruth served the Bon Nouveau Message Church (KCC) at the Mbungu Parish in Boma. A beloved mother, aunt and grandmother of the DINASIA Family, she is remembered as a gentle and devoted woman of faith.\n\nShe was laid to rest on Saturday 14 November 2026 at the Ciel Ouvert cemetery in Boma, after the wake and time of contemplation at the Mont Sinaï Hall.\n\n“May her soul rest in peace!”',
      'A Mamã Diaconisa MALONDA MVUMBI Ruth servia a Igreja Bon Nouveau Message (KCC) na Paróquia de Mbungu, em Boma. Mãe, tia e avó amada da Família DINASIA, deixa a memória de uma mulher de fé, meiga e dedicada.\n\nFoi sepultada no sábado, 14 de novembro de 2026, no cemitério Ciel Ouvert de Boma, após o velório e o recolhimento na Sala Mont Sinaï.\n\n« Que a sua alma descanse em paz! »',
    ),
    articleUrl: '/actualites/edito-ann-communique-deces-malonda-mvumbi-ruth',
    createdAt: '2026-11-08T17:30:00Z',
  },
];
