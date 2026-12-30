/**
 * Initiative « 2027 avec Yawe » : textes du sujet (bonté de l’Éternel envers l’homme),
 * choix proposés pour la carte et versets (Bible du Rabbinat pour le français,
 * anglais et portugais traduits du français, mêmes références).
 */

export type Tri = readonly [string, string, string];

export const AVEC_YAWE_PATH = '/2027-avec-yawe';
export const AVEC_YAWE_YEAR = 2027;

export interface AvecYaweVerse { code: string; ref: Tri; text: Tri }

/** Versets du sujet, cités dans la page. */
export const TOPIC_VERSES: Record<string, AvecYaweVerse> = {
  deu7: {
    code: 'deu7',
    ref: ['Deutéronome 7:7-8', 'Deuteronomy 7:7-8', 'Deuteronómio 7:7-8'],
    text: [
      'Si l’Éternel vous a préférés, vous a distingués, ce n’est pas que vous soyez plus nombreux que les autres peuples, car vous êtes le moindre de tous ; c’est parce que l’Éternel vous aime, parce qu’il est fidèle au serment qu’il a fait à vos aïeux.',
      'If the Eternal preferred you and set you apart, it is not because you are more numerous than other peoples, for you are the least of all; it is because the Eternal loves you, because he is faithful to the oath he made to your forefathers.',
      'Se o Eterno vos preferiu e vos distinguiu, não é por serdes mais numerosos do que os outros povos, pois sois o menor de todos; é porque o Eterno vos ama, porque é fiel ao juramento que fez aos vossos antepassados.',
    ],
  },
  jer31: {
    code: 'jer31',
    ref: ['Jérémie 31:3', 'Jeremiah 31:3', 'Jeremias 31:3'],
    text: [
      'Je t’aime d’un amour impérissable, aussi t’ai-je attirée à moi avec bienveillance.',
      'I love you with an everlasting love, so I have drawn you to me with kindness.',
      'Amo-te com um amor imperecível, por isso te atraí a mim com bondade.',
    ],
  },
  psa145: {
    code: 'psa145',
    ref: ['Psaumes 145:9', 'Psalms 145:9', 'Salmos 145:9'],
    text: [
      'L’Éternel est bon pour tous, sa pitié s’étend à toutes ses créatures.',
      'The Eternal is good to all, his compassion extends to all his creatures.',
      'O Eterno é bom para todos, a sua compaixão estende-se a todas as suas criaturas.',
    ],
  },
  lam3: {
    code: 'lam3',
    ref: ['Lamentations 3:22-23', 'Lamentations 3:22-23', 'Lamentações 3:22-23'],
    text: [
      'Les bontés de l’Éternel ne sont pas taries et sa miséricorde n’est pas épuisée. Elles se renouvellent chaque matin, infinie est ta bienveillance.',
      'The kindnesses of the Eternal have not run dry and his mercy is not exhausted. They are renewed every morning, boundless is your goodness.',
      'As bondades do Eterno não se esgotaram e a sua misericórdia não acabou. Renovam-se cada manhã, infinita é a tua benevolência.',
    ],
  },
  psa103: {
    code: 'psa103',
    ref: ['Psaumes 103:2', 'Psalms 103:2', 'Salmos 103:2'],
    text: [
      'Bénis, mon âme, l’Éternel, et n’oublie aucun de ses bienfaits.',
      'Bless the Eternal, O my soul, and forget none of his benefits.',
      'Bendize, ó minha alma, o Eterno, e não esqueças nenhum dos seus benefícios.',
    ],
  },
  psa116: {
    code: 'psa116',
    ref: ['Psaumes 116:12', 'Psalms 116:12', 'Salmos 116:12'],
    text: [
      'Que ferai-je pour l’Éternel en retour de toutes ses bontés pour moi ?',
      'What shall I do for the Eternal in return for all his kindness to me?',
      'Que farei pelo Eterno em troca de todas as suas bondades para comigo?',
    ],
  },
  jos24: {
    code: 'jos24',
    ref: ['Josué 24:15', 'Joshua 24:15', 'Josué 24:15'],
    text: [
      'Pour moi et ma famille, c’est l’Éternel que nous servons !',
      'As for me and my family, it is the Eternal we serve!',
      'Quanto a mim e à minha família, é ao Eterno que servimos!',
    ],
  },
  psa37: {
    code: 'psa37',
    ref: ['Psaumes 37:5', 'Psalms 37:5', 'Salmos 37:5'],
    text: [
      'Remets ta destinée à l’Éternel ; confie-toi à lui : il fera le nécessaire.',
      'Commit your destiny to the Eternal; trust in him: he will do what is needed.',
      'Entrega o teu destino ao Eterno; confia nele: ele fará o necessário.',
    ],
  },
};

/** Le sujet en trois questions, remis en ordre à partir du sujet « Bolamu na Yawe pona moto ». */
export const TOPIC_QUESTIONS: { n: number; title: Tri; body: Tri; verses: string[] }[] = [
  {
    n: 1,
    title: ['Pourquoi l’Éternel aime-t-il l’homme ?', 'Why does the Eternal love man?', 'Porque é que o Eterno ama o homem?'],
    body: [
      'Ce n’est pas parce que nous sommes nombreux, forts ou meilleurs que les autres. L’Éternel nous aime parce que c’est lui qui nous a créés, et parce qu’il est fidèle à sa parole. Son amour ne s’achète pas : il le donne.',
      'It is not because we are many, strong or better than others. The Eternal loves us because he is the one who created us, and because he is faithful to his word. His love cannot be bought: he gives it.',
      'Não é por sermos muitos, fortes ou melhores do que os outros. O Eterno ama-nos porque foi ele que nos criou e porque é fiel à sua palavra. O seu amor não se compra: ele dá-o.',
    ],
    verses: ['deu7', 'jer31'],
  },
  {
    n: 2,
    title: ['Pourquoi l’Éternel fait-il du bien à l’homme ?', 'Why does the Eternal do good to man?', 'Porque é que o Eterno faz bem ao homem?'],
    body: [
      'Parce qu’il est bon. Sa bonté ne dépend pas de nos mérites : elle se renouvelle chaque matin. Il fait du bien pour que l’homme vive, le connaisse et marche dans ses voies.',
      'Because he is good. His goodness does not depend on our merits: it is renewed every morning. He does good so that man may live, know him and walk in his ways.',
      'Porque ele é bom. A sua bondade não depende dos nossos méritos: renova-se cada manhã. Ele faz o bem para que o homem viva, o conheça e ande nos seus caminhos.',
    ],
    verses: ['psa145', 'lam3'],
  },
  {
    n: 3,
    title: [
      'De janvier à décembre 2026, qu’a-t-il fait pour toi ? Et pour 2027, que lui dis-tu ?',
      'From January to December 2026, what has he done for you? And for 2027, what do you say to him?',
      'De janeiro a dezembro de 2026, o que fez ele por ti? E para 2027, o que lhe dizes?',
    ],
    body: [
      'Chacun regarde son année, mois après mois, et témoigne d’un bienfait de l’Éternel. Puis chacun lui dit, avec ses propres mots, ce qu’il veut faire pour lui en 2027. Écris-le ci-dessous : tu recevras une carte à ton nom à mettre en statut.',
      'Each one looks back at the year, month by month, and testifies to one blessing from the Eternal. Then each one tells him, in their own words, what they want to do for him in 2027. Write it below: you will receive a card with your name to post as a status.',
      'Cada um olha para o seu ano, mês após mês, e testemunha um benefício do Eterno. Depois cada um diz-lhe, com as suas palavras, o que quer fazer por ele em 2027. Escreve abaixo: receberás um cartão com o teu nome para pôr no estado.',
    ],
    verses: ['psa103', 'psa116'],
  },
];

/** Bienfaits de 2026 proposés (un toucher les met dans la case). */
export const BLESSINGS: Tri[] = [
  ['Il m’a gardé en vie et en bonne santé.', 'He kept me alive and in good health.', 'Ele guardou-me vivo e com saúde.'],
  ['Il a protégé ma famille.', 'He protected my family.', 'Ele protegeu a minha família.'],
  ['Il m’a guéri de ma maladie.', 'He healed me of my illness.', 'Ele curou-me da minha doença.'],
  ['Il m’a donné du travail.', 'He gave me work.', 'Ele deu-me trabalho.'],
  ['Il a pourvu à mon pain chaque jour.', 'He provided my bread every day.', 'Ele deu-me o pão de cada dia.'],
  ['Il m’a fait réussir mes études.', 'He made me succeed in my studies.', 'Ele fez-me ter sucesso nos estudos.'],
  ['Il m’a gardé sur la route.', 'He kept me safe on the road.', 'Ele guardou-me na estrada.'],
  ['Il m’a donné la paix dans l’épreuve.', 'He gave me peace in hard times.', 'Ele deu-me paz na provação.'],
];

/** Engagements pour 2027 proposés. « te, ton, ta » en minuscules (règle de Reagan). */
export const PROMISES: Tri[] = [
  ['Je te servirai fidèlement, Éternel.', 'I will serve you faithfully, Eternal.', 'Servir-te-ei fielmente, Eterno.'],
  ['Je prierai chaque jour, matin et soir.', 'I will pray every day, morning and evening.', 'Orarei todos os dias, de manhã e à noite.'],
  ['Je lirai ta Parole chaque jour.', 'I will read your Word every day.', 'Lerei a tua Palavra todos os dias.'],
  ['Je serai fidèle au culte du dimanche.', 'I will be faithful to the Sunday service.', 'Serei fiel ao culto de domingo.'],
  ['Je garderai tes commandements.', 'I will keep your commandments.', 'Guardarei os teus mandamentos.'],
  ['J’aiderai mon prochain dans le besoin.', 'I will help my neighbour in need.', 'Ajudarei o meu próximo necessitado.'],
  ['Moi et ma famille, nous te servirons.', 'My family and I will serve you.', 'Eu e a minha família te serviremos.'],
];

/** Versets au choix pour la carte. */
export const CARD_VERSES = ['psa103', 'psa116', 'jos24', 'psa37', 'lam3'] as const;

export const MAX_NAME = 40;
export const MAX_PARISH = 50;
export const MAX_BLESSING = 140;
export const MAX_PROMISE = 160;
