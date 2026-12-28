/**
 * Jeu « Les cartes KCC : devinez la suite » (/jeux/cartes-kcc).
 *
 * Un jeu de 54 cartes où chaque valeur représente un rang de l'Église, du plus
 * haut au plus bas. Demande de Reagan (2026-12-28) : le Joker est le Prophète
 * DIZOLELE-MPUNGU WAFIDUSWA Isaac, le Roi (K) les Révérends Apôtres, la Dame (Q)
 * les Prédicateurs ; la suite est à proposer.
 *
 * Proposition pour la suite, tirée des rangs cités dans les textes du site
 * (« le disciple … fut élevé au rang de prédicateur », « Maman Diaconesse »,
 * « le sage MPUKU », néophytes, Chef Spirituel) :
 *   As = le Chef Spirituel, Valet (J) = les Disciples, 10 = les Diaconesses,
 *   9 = les Sages, 3 à 8 = les fidèles KCCistes, 2 = les Néophytes.
 */
import type { Tri } from '@/i18n';

export type CardRank = 'JOKER' | 'A' | 'K' | 'Q' | 'J' | '10' | '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2';

export interface RankInfo {
  rank: CardRank;
  /** Force de la carte : plus elle est grande, plus la carte est haute. */
  value: number;
  /** Ce que la carte représente. */
  who: Tri<string>;
  /** Nom court écrit au milieu de la carte. */
  short: Tri<string>;
  /** Une phrase courte pour apprendre le rôle. */
  role: Tri<string>;
}

const FIDELES: Tri<string> = { fr: 'Les fidèles KCCistes', en: 'The KCCist faithful', pt: 'Os fiéis KCCistas' };
const FIDELES_SHORT: Tri<string> = { fr: 'Fidèles', en: 'Faithful', pt: 'Fiéis' };
const FIDELES_ROLE: Tri<string> = {
  fr: 'Frères et sœurs de la paroisse : ils prient, chantent et vivent la Parole chaque jour.',
  en: 'Brothers and sisters of the parish: they pray, sing and live the Word every day.',
  pt: 'Irmãos e irmãs da paróquia: rezam, cantam e vivem a Palavra todos os dias.',
};

/** Du plus haut au plus bas. */
export const RANKS: RankInfo[] = [
  {
    rank: 'JOKER', value: 15, short: { fr: 'Le Prophète', en: 'The Prophet', pt: 'O Profeta' },
    who: { fr: 'Le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac', en: 'The Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac', pt: 'O Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac' },
    role: {
      fr: 'L’envoyé de l’Éternel, Fondateur visible de l’Église Bon Nouveau Message (KCC). La carte la plus forte du jeu.',
      en: 'The messenger of the Eternal, visible Founder of the Good New Message Church (KCC). The strongest card in the game.',
      pt: 'O enviado do Eterno, Fundador visível da Igreja Bom Novo Mensagem (KCC). A carta mais forte do jogo.',
    },
  },
  {
    rank: 'A', value: 14, short: { fr: 'Chef Spirituel', en: 'Spiritual Head', pt: 'Chefe Espiritual' },
    who: { fr: 'Son Éminence le Chef Spirituel', en: 'His Eminence the Spiritual Head', pt: 'Sua Eminência o Chefe Espiritual' },
    role: {
      fr: 'Le chef actuel de l’Église : il guide les Apôtres et tous les fidèles.',
      en: 'The current head of the Church: he guides the Apostles and all the faithful.',
      pt: 'O chefe atual da Igreja: guia os Apóstolos e todos os fiéis.',
    },
  },
  {
    rank: 'K', value: 13, short: { fr: 'Apôtres', en: 'Apostles', pt: 'Apóstolos' },
    who: { fr: 'Les Révérends Apôtres', en: 'The Reverend Apostles', pt: 'Os Reverendos Apóstolos' },
    role: {
      fr: 'Ils veillent sur les paroisses et transmettent l’enseignement reçu du Prophète.',
      en: 'They watch over the parishes and pass on the teaching received from the Prophet.',
      pt: 'Velam pelas paróquias e transmitem o ensino recebido do Profeta.',
    },
  },
  {
    rank: 'Q', value: 12, short: { fr: 'Prédicateurs', en: 'Preachers', pt: 'Pregadores' },
    who: { fr: 'Les Prédicateurs', en: 'The Preachers', pt: 'Os Pregadores' },
    role: {
      fr: 'Ils annoncent la Parole de l’Éternel pendant les cultes.',
      en: 'They proclaim the Word of the Eternal during the services.',
      pt: 'Anunciam a Palavra do Eterno durante os cultos.',
    },
  },
  {
    rank: 'J', value: 11, short: { fr: 'Disciples', en: 'Disciples', pt: 'Discípulos' },
    who: { fr: 'Les Disciples', en: 'The Disciples', pt: 'Os Discípulos' },
    role: {
      fr: 'Ils servent la paroisse et peuvent un jour être élevés au rang de prédicateur.',
      en: 'They serve the parish and may one day be raised to the rank of preacher.',
      pt: 'Servem a paróquia e podem um dia ser elevados ao grau de pregador.',
    },
  },
  {
    rank: '10', value: 10, short: { fr: 'Diaconesses', en: 'Deaconesses', pt: 'Diaconisas' },
    who: { fr: 'Les Mamans Diaconesses', en: 'The Mother Deaconesses', pt: 'As Mães Diaconisas' },
    role: {
      fr: 'Elles soutiennent les femmes, les familles et la vie de la paroisse.',
      en: 'They support the women, the families and the life of the parish.',
      pt: 'Apoiam as mulheres, as famílias e a vida da paróquia.',
    },
  },
  {
    rank: '9', value: 9, short: { fr: 'Sages', en: 'Elders', pt: 'Sábios' },
    who: { fr: 'Les Sages', en: 'The Elders', pt: 'Os Sábios' },
    role: {
      fr: 'Les anciens écoutés pour leurs conseils et leur exemple.',
      en: 'The elders listened to for their advice and their example.',
      pt: 'Os anciãos ouvidos pelos seus conselhos e pelo seu exemplo.',
    },
  },
  ...(['8', '7', '6', '5', '4', '3'] as const).map((rank) => ({ rank, value: Number(rank), who: FIDELES, short: FIDELES_SHORT, role: FIDELES_ROLE })),
  {
    rank: '2', value: 2, short: { fr: 'Néophytes', en: 'Neophytes', pt: 'Neófitos' },
    who: { fr: 'Les Néophytes', en: 'The Neophytes', pt: 'Os Neófitos' },
    role: {
      fr: 'Les nouveaux venus qui apprennent les bases du KCCisme. Tout commence ici !',
      en: 'The newcomers learning the basics of KCCism. Everything starts here!',
      pt: 'Os recém-chegados que aprendem as bases do KCCismo. Tudo começa aqui!',
    },
  },
];

export const RANK_INFO: Record<CardRank, RankInfo> = Object.fromEntries(RANKS.map((r) => [r.rank, r])) as Record<CardRank, RankInfo>;

/** Lignes du tableau « La suite des cartes » (3 à 8 regroupés). */
export const LEGEND: { label: string; info: RankInfo }[] = [
  { label: 'Joker', info: RANK_INFO.JOKER },
  { label: 'A', info: RANK_INFO.A },
  { label: 'K', info: RANK_INFO.K },
  { label: 'Q', info: RANK_INFO.Q },
  { label: 'J', info: RANK_INFO.J },
  { label: '10', info: RANK_INFO['10'] },
  { label: '9', info: RANK_INFO['9'] },
  { label: '3 – 8', info: RANK_INFO['8'] },
  { label: '2', info: RANK_INFO['2'] },
];

export const CARD_RANK_TITLES: { min: number; t: Tri<string> }[] = [
  { min: 30, t: { fr: 'Digne d’un Révérend Apôtre !', en: 'Worthy of a Reverend Apostle!', pt: 'Digno de um Reverendo Apóstolo!' } },
  { min: 20, t: { fr: 'Prédicateur confirmé', en: 'Confirmed preacher', pt: 'Pregador confirmado' } },
  { min: 12, t: { fr: 'Bon disciple', en: 'Good disciple', pt: 'Bom discípulo' } },
  { min: 6, t: { fr: 'Fidèle qui progresse', en: 'Faithful and improving', pt: 'Fiel em progresso' } },
  { min: 0, t: { fr: 'Néophyte courageux', en: 'Brave neophyte', pt: 'Neófito corajoso' } },
];

export function cardsTitle(correct: number): Tri<string> {
  return (CARD_RANK_TITLES.find((r) => correct >= r.min) ?? CARD_RANK_TITLES[CARD_RANK_TITLES.length - 1]).t;
}
