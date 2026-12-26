/**
 * Jeu « Le duel des paroisses » (/jeux/duel-paroisses) : 10 questions rapides
 * sur la Bible et la foi KCC.
 *
 * 100 questions en 6 thèmes : la Bible (20, ci-dessous : récits connus de
 * l’Ancien Testament, avec la référence du passage), le KCCisme (20),
 * « Mon Appel » (16), l’Oracle (14), la personnalité civile (15) et la vie du
 * Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac (15), dans jeu-duel-questions-kcc.ts.
 * Aucune doctrine nouvelle.
 *
 * Dans chaque question, la PREMIÈRE réponse est la bonne : la page les mélange.
 */
import type { Tri } from '@/i18n';
import { APPEL_QUESTIONS, CIVIL_QUESTIONS, KCCISME_QUESTIONS, ORACLE_QUESTIONS, VIE_QUESTIONS, type DuelQuestion, type DuelTheme } from './jeu-duel-questions-kcc';

export type { DuelQuestion, DuelTheme } from './jeu-duel-questions-kcc';

const l = (fr: string, en: string, pt: string): Tri => ({ fr, en, pt });

/** Une partie = les 100 questions, dans le désordre. On peut s’arrêter et reprendre plus tard. */
export const QUESTIONS_PER_GAME = 100;
/** Le score est enregistré en ligne toutes les 10 questions, à l’arrêt et à la fin. */
export const SAVE_EVERY = 10;
/** Secondes pour répondre à chaque question. */
export const SECONDS_PER_QUESTION = 15;
/** Bonne réponse : 10 points, plus 1 point par seconde restante (10 au plus). */
export const BASE_POINTS = 10;
export const MAX_SPEED_BONUS = 10;
export const MAX_SCORE = QUESTIONS_PER_GAME * (BASE_POINTS + MAX_SPEED_BONUS);

export const pointsFor = (secondsLeft: number) => BASE_POINTS + Math.max(0, Math.min(MAX_SPEED_BONUS, Math.floor(secondsLeft)));

export const BIBLE_QUESTIONS: DuelQuestion[] = [
  {
    theme: 'bible',
    q: l('Qui a conduit le peuple d’Israël hors d’Égypte ?', 'Who led the people of Israel out of Egypt?', 'Quem conduziu o povo de Israel para fora do Egito?'),
    options: [l('Moïse', 'Moses', 'Moisés'), l('Abraham', 'Abraham', 'Abraão'), l('Salomon', 'Solomon', 'Salomão')],
    explain: l('L’Éternel a fait sortir son peuple d’Égypte par la main de Moïse.', 'The Eternal brought his people out of Egypt by the hand of Moses.', 'O Eterno tirou o seu povo do Egito pela mão de Moisés.'),
    ref: l('Exode 3 : 10', 'Exodus 3:10', 'Êxodo 3:10'),
  },
  {
    theme: 'bible',
    q: l('Sur quelle montagne Moïse a-t-il reçu les dix commandements ?', 'On which mountain did Moses receive the ten commandments?', 'Em que monte Moisés recebeu os dez mandamentos?'),
    options: [l('Le mont Sinaï', 'Mount Sinai', 'O monte Sinai'), l('Le mont Carmel', 'Mount Carmel', 'O monte Carmelo'), l('Le mont des Oliviers', 'The Mount of Olives', 'O monte das Oliveiras')],
    explain: l('L’Éternel a donné les dix paroles à Moïse sur le mont Sinaï.', 'The Eternal gave the ten words to Moses on Mount Sinai.', 'O Eterno deu as dez palavras a Moisés no monte Sinai.'),
    ref: l('Exode 19 – 20', 'Exodus 19 – 20', 'Êxodo 19 – 20'),
  },
  {
    theme: 'bible',
    q: l('Qui a construit l’arche pour échapper au déluge ?', 'Who built the ark to escape the flood?', 'Quem construiu a arca para escapar do dilúvio?'),
    options: [l('Noé', 'Noah', 'Noé'), l('Jacob', 'Jacob', 'Jacó'), l('Josué', 'Joshua', 'Josué')],
    explain: l('Noé trouva grâce aux yeux de l’Éternel et construisit l’arche.', 'Noah found favour in the eyes of the Eternal and built the ark.', 'Noé achou graça aos olhos do Eterno e construiu a arca.'),
    ref: l('Genèse 6 : 8-14', 'Genesis 6:8-14', 'Génesis 6:8-14'),
  },
  {
    theme: 'bible',
    q: l('Quel jeune berger a vaincu le géant Goliath ?', 'Which young shepherd defeated the giant Goliath?', 'Que jovem pastor venceu o gigante Golias?'),
    options: [l('David', 'David', 'David'), l('Saül', 'Saul', 'Saul'), l('Samuel', 'Samuel', 'Samuel')],
    explain: l('David a vaincu Goliath avec une fronde et une pierre, « au nom de l’Éternel des armées ».', 'David defeated Goliath with a sling and a stone, “in the name of the Eternal of hosts”.', 'David venceu Golias com uma funda e uma pedra, «em nome do Eterno dos exércitos».'),
    ref: l('1 Samuel 17 : 45-50', '1 Samuel 17:45-50', '1 Samuel 17:45-50'),
  },
  {
    theme: 'bible',
    q: l('Qui a été jeté dans la fosse aux lions et en est sorti vivant ?', 'Who was thrown into the lions’ den and came out alive?', 'Quem foi lançado na cova dos leões e saiu vivo?'),
    options: [l('Daniel', 'Daniel', 'Daniel'), l('Jonas', 'Jonah', 'Jonas'), l('Élie', 'Elijah', 'Elias')],
    explain: l('Dieu a fermé la gueule des lions : Daniel était resté fidèle et priait chaque jour.', 'God shut the lions’ mouths: Daniel had stayed faithful and prayed every day.', 'Deus fechou a boca dos leões: Daniel tinha ficado fiel e orava todos os dias.'),
    ref: l('Daniel 6', 'Daniel 6', 'Daniel 6'),
  },
  {
    theme: 'bible',
    q: l('Combien de jeunes hommes ont été jetés dans la fournaise sans être brûlés ?', 'How many young men were thrown into the furnace without being burnt?', 'Quantos jovens foram lançados na fornalha sem se queimarem?'),
    options: [l('Trois', 'Three', 'Três'), l('Deux', 'Two', 'Dois'), l('Sept', 'Seven', 'Sete')],
    explain: l('Chadrac, Méchac et Abed-Nego ont refusé d’adorer la statue d’or.', 'Shadrach, Meshach and Abednego refused to worship the golden statue.', 'Sadraque, Mesaque e Abede-Nego recusaram adorar a estátua de ouro.'),
    ref: l('Daniel 3', 'Daniel 3', 'Daniel 3'),
  },
  {
    theme: 'bible',
    q: l('Quel prophète a passé trois jours dans le ventre d’un grand poisson ?', 'Which prophet spent three days in the belly of a great fish?', 'Que profeta passou três dias no ventre de um grande peixe?'),
    options: [l('Jonas', 'Jonah', 'Jonas'), l('Ésaïe', 'Isaiah', 'Isaías'), l('Jérémie', 'Jeremiah', 'Jeremias')],
    explain: l('Jonas avait fui l’ordre de l’Éternel d’aller à Ninive.', 'Jonah had fled from the Eternal’s command to go to Nineveh.', 'Jonas tinha fugido da ordem do Eterno de ir a Nínive.'),
    ref: l('Jonas 1 – 2', 'Jonah 1 – 2', 'Jonas 1 – 2'),
  },
  {
    theme: 'bible',
    q: l('Quel prophète a fait descendre le feu du ciel sur le mont Carmel ?', 'Which prophet called down fire from heaven on Mount Carmel?', 'Que profeta fez descer fogo do céu no monte Carmelo?'),
    options: [l('Élie', 'Elijah', 'Elias'), l('Élisée', 'Elisha', 'Eliseu'), l('Amos', 'Amos', 'Amós')],
    explain: l('Le peuple s’écria : « C’est l’Éternel qui est Dieu ! »', 'The people cried: “The Eternal, he is God!”', 'O povo exclamou: «O Eterno é Deus!»'),
    ref: l('1 Rois 18 : 38-39', '1 Kings 18:38-39', '1 Reis 18:38-39'),
  },
  {
    theme: 'bible',
    q: l('Quand Élie n’en pouvait plus, qu’a fait l’ange sous le genêt ?', 'When Elijah could go on no more, what did the angel do under the broom tree?', 'Quando Elias já não aguentava mais, o que fez o anjo debaixo do zimbro?'),
    options: [l('Il l’a nourri et lui a dit de se lever', 'He fed him and told him to get up', 'Alimentou-o e disse-lhe que se levantasse'), l('Il l’a renvoyé en Égypte', 'He sent him back to Egypt', 'Mandou-o de volta para o Egito'), l('Il l’a fait roi', 'He made him king', 'Fê-lo rei')],
    explain: l('« Lève-toi, mange, car le chemin est trop long pour toi. »', '“Arise and eat, for the journey is too great for you.”', '«Levanta-te e come, porque o caminho é longo demais para ti.»'),
    ref: l('1 Rois 19 : 5-8', '1 Kings 19:5-8', '1 Reis 19:5-8'),
  },
  {
    theme: 'bible',
    q: l('Qui a été vendu par ses frères et est devenu gouverneur en Égypte ?', 'Who was sold by his brothers and became governor in Egypt?', 'Quem foi vendido pelos irmãos e se tornou governador no Egito?'),
    options: [l('Joseph', 'Joseph', 'José'), l('Benjamin', 'Benjamin', 'Benjamim'), l('Esaü', 'Esau', 'Esaú')],
    explain: l('« Vous aviez médité de me faire du mal ; Dieu l’a changé en bien. »', '“You meant evil against me; God meant it for good.”', '«Vós intentastes o mal contra mim; Deus o tornou em bem.»'),
    ref: l('Genèse 37 ; 50 : 20', 'Genesis 37; 50:20', 'Génesis 37; 50:20'),
  },
  {
    theme: 'bible',
    q: l('Quels murs sont tombés après que le peuple en a fait le tour sept jours ?', 'Which walls fell after the people marched around them for seven days?', 'Que muralhas caíram depois de o povo as rodear durante sete dias?'),
    options: [l('Les murs de Jéricho', 'The walls of Jericho', 'As muralhas de Jericó'), l('Les murs de Ninive', 'The walls of Nineveh', 'As muralhas de Nínive'), l('Les murs de Sodome', 'The walls of Sodom', 'As muralhas de Sodoma')],
    explain: l('Josué et le peuple ont obéi à l’Éternel, et les murailles se sont écroulées.', 'Joshua and the people obeyed the Eternal, and the walls fell down.', 'Josué e o povo obedeceram ao Eterno, e as muralhas caíram.'),
    ref: l('Josué 6', 'Joshua 6', 'Josué 6'),
  },
  {
    theme: 'bible',
    q: l('Quel roi d’Israël était connu pour sa grande sagesse ?', 'Which king of Israel was known for his great wisdom?', 'Que rei de Israel era conhecido pela sua grande sabedoria?'),
    options: [l('Salomon', 'Solomon', 'Salomão'), l('Saül', 'Saul', 'Saul'), l('Achab', 'Ahab', 'Acabe')],
    explain: l('Salomon a demandé à l’Éternel un cœur intelligent pour juger son peuple.', 'Solomon asked the Eternal for an understanding heart to judge his people.', 'Salomão pediu ao Eterno um coração entendido para julgar o seu povo.'),
    ref: l('1 Rois 3 : 9-12', '1 Kings 3:9-12', '1 Reis 3:9-12'),
  },
  {
    theme: 'bible',
    q: l('Quel enfant a entendu l’Éternel l’appeler la nuit dans le temple ?', 'Which child heard the Eternal calling him at night in the temple?', 'Que criança ouviu o Eterno chamá-la de noite no templo?'),
    options: [l('Samuel', 'Samuel', 'Samuel'), l('David', 'David', 'David'), l('Isaac', 'Isaac', 'Isaque')],
    explain: l('« Parle, car ton serviteur écoute. »', '“Speak, for your servant is listening.”', '«Fala, porque o teu servo ouve.»'),
    ref: l('1 Samuel 3 : 10', '1 Samuel 3:10', '1 Samuel 3:10'),
  },
  {
    theme: 'bible',
    q: l('Quelle reine a risqué sa vie pour sauver son peuple ?', 'Which queen risked her life to save her people?', 'Que rainha arriscou a vida para salvar o seu povo?'),
    options: [l('Esther', 'Esther', 'Ester'), l('Jézabel', 'Jezebel', 'Jezabel'), l('La reine de Saba', 'The queen of Sheba', 'A rainha de Sabá')],
    explain: l('« Si je dois périr, je périrai. » Esther a jeûné puis parlé au roi.', '“If I perish, I perish.” Esther fasted and then spoke to the king.', '«Se perecer, pereci.» Ester jejuou e depois falou ao rei.'),
    ref: l('Esther 4 : 16', 'Esther 4:16', 'Ester 4:16'),
  },
  {
    theme: 'bible',
    q: l('Quelle femme a dit à sa belle-mère : « Ton Dieu sera mon Dieu » ?', 'Which woman told her mother-in-law: “Your God shall be my God”?', 'Que mulher disse à sogra: «O teu Deus será o meu Deus»?'),
    options: [l('Ruth', 'Ruth', 'Rute'), l('Sara', 'Sarah', 'Sara'), l('Rachel', 'Rachel', 'Raquel')],
    explain: l('Ruth la Moabite est restée fidèle à Naomi et à l’Éternel.', 'Ruth the Moabite stayed faithful to Naomi and to the Eternal.', 'Rute, a moabita, ficou fiel a Noemi e ao Eterno.'),
    ref: l('Ruth 1 : 16', 'Ruth 1:16', 'Rute 1:16'),
  },
  {
    theme: 'bible',
    q: l('Quel homme fidèle a tout perdu, puis a été rétabli par l’Éternel ?', 'Which faithful man lost everything, then was restored by the Eternal?', 'Que homem fiel perdeu tudo e depois foi restaurado pelo Eterno?'),
    options: [l('Job', 'Job', 'Job'), l('Jonas', 'Jonah', 'Jonas'), l('Néhémie', 'Nehemiah', 'Neemias')],
    explain: l('« L’Éternel a donné, l’Éternel a ôté ; que le nom de l’Éternel soit béni ! »', '“The Eternal gave, the Eternal has taken away; blessed be the name of the Eternal!”', '«O Eterno o deu, o Eterno o tomou; bendito seja o nome do Eterno!»'),
    ref: l('Job 1 : 21 ; 42 : 10', 'Job 1:21; 42:10', 'Job 1:21; 42:10'),
  },
  {
    theme: 'bible',
    q: l('Quel prophète a vu une vallée d’ossements desséchés reprendre vie ?', 'Which prophet saw a valley of dry bones come back to life?', 'Que profeta viu um vale de ossos secos voltar à vida?'),
    options: [l('Ézéchiel', 'Ezekiel', 'Ezequiel'), l('Osée', 'Hosea', 'Oseias'), l('Michée', 'Micah', 'Miqueias')],
    explain: l('« Ossements desséchés, écoutez la parole de l’Éternel ! »', '“O dry bones, hear the word of the Eternal!”', '«Ossos secos, ouvi a palavra do Eterno!»'),
    ref: l('Ézéchiel 37', 'Ezekiel 37', 'Ezequiel 37'),
  },
  {
    theme: 'bible',
    q: l('Que demande l’Éternel selon le prophète Michée ?', 'What does the Eternal require, according to the prophet Micah?', 'O que pede o Eterno, segundo o profeta Miqueias?'),
    options: [
      l('Pratiquer la justice, aimer la miséricorde, marcher humblement avec Dieu', 'To do justice, love mercy and walk humbly with God', 'Praticar a justiça, amar a misericórdia e andar humildemente com Deus'),
      l('Offrir beaucoup de sacrifices', 'To offer many sacrifices', 'Oferecer muitos sacrifícios'),
      l('Construire de grandes statues', 'To build great statues', 'Construir grandes estátuas'),
    ],
    explain: l('L’Éternel ne cherche pas des milliers de béliers, mais un cœur juste et humble.', 'The Eternal does not seek thousands of rams, but a just and humble heart.', 'O Eterno não procura milhares de carneiros, mas um coração justo e humilde.'),
    ref: l('Michée 6 : 6-8', 'Micah 6:6-8', 'Miqueias 6:6-8'),
  },
  {
    theme: 'bible',
    q: l('Quel est le premier des dix commandements ?', 'What is the first of the ten commandments?', 'Qual é o primeiro dos dez mandamentos?'),
    options: [
      l('Tu n’auras pas d’autres dieux devant moi', 'You shall have no other gods before me', 'Não terás outros deuses diante de mim'),
      l('Tu ne voleras point', 'You shall not steal', 'Não furtarás'),
      l('Honore ton père et ta mère', 'Honour your father and your mother', 'Honra teu pai e tua mãe'),
    ],
    explain: l('« Je suis l’Éternel, ton Dieu… tu n’auras pas d’autres dieux devant ma face. »', '“I am the Eternal your God… you shall have no other gods before me.”', '«Eu sou o Eterno, teu Deus… não terás outros deuses diante de mim.»'),
    ref: l('Exode 20 : 2-3', 'Exodus 20:2-3', 'Êxodo 20:2-3'),
  },
  {
    theme: 'bible',
    q: l('« L’Éternel est mon berger : je ne manquerai de rien. » Dans quel livre ?', '“The Eternal is my shepherd; I shall not want.” In which book?', '«O Eterno é o meu pastor; nada me faltará.» Em que livro?'),
    options: [l('Les Psaumes', 'Psalms', 'Salmos'), l('Les Proverbes', 'Proverbs', 'Provérbios'), l('La Genèse', 'Genesis', 'Génesis')],
    explain: l('C’est le Psaume 23, un chant de confiance de David.', 'It is Psalm 23, a song of trust by David.', 'É o Salmo 23, um cântico de confiança de David.'),
    ref: l('Psaume 23 : 1', 'Psalm 23:1', 'Salmo 23:1'),
  },
];

/** Les 6 thèmes, dans l’ordre d’affichage. */
export const DUEL_THEMES: { id: DuelTheme; label: Tri }[] = [
  { id: 'bible', label: l('La Bible', 'The Bible', 'A Bíblia') },
  { id: 'kccisme', label: l('Le KCCisme', 'KCCism', 'O KCCismo') },
  { id: 'appel', label: l('Mon Appel', 'Mon Appel (My Calling)', 'Mon Appel (O meu chamamento)') },
  { id: 'oracle', label: l('L’Oracle du 15 avril', 'The Oracle of 15 April', 'O Oráculo de 15 de abril') },
  { id: 'civil', label: l('La personnalité civile', 'Legal recognition', 'A personalidade civil') },
  { id: 'vie', label: l('La vie du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'The life of the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'A vida do Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac') },
];

/** Les 100 questions du duel. */
export const ALL_QUESTIONS: DuelQuestion[] = [...BIBLE_QUESTIONS, ...KCCISME_QUESTIONS, ...APPEL_QUESTIONS, ...ORACLE_QUESTIONS, ...CIVIL_QUESTIONS, ...VIE_QUESTIONS];

function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Une question prête à jouer : réponses mélangées, index de la bonne réponse. */
export interface DuelRound { id: number; question: DuelQuestion; options: Tri[]; correct: number; order: number[] }

export function roundFor(id: number, order: number[]): DuelRound {
  const question = ALL_QUESTIONS[id];
  return { id, question, options: order.map((i) => question.options[i]), correct: order.indexOf(0), order };
}

/** Les questions d’une partie (toutes, dans le désordre, les thèmes mélangés). */
export function drawRounds(rand: () => number = Math.random): DuelRound[] {
  const ids = shuffle(ALL_QUESTIONS.map((_, i) => i), rand).slice(0, QUESTIONS_PER_GAME);
  return ids.map((id) => roundFor(id, shuffle(ALL_QUESTIONS[id].options.map((_, i) => i), rand)));
}

/** Partie gardée dans le téléphone pour reprendre plus tard. */
export interface SavedDuel { player: string; rounds: { id: number; order: number[] }[]; answers: ({ chosen: number | null; correct: boolean; points: number } | null)[] }

/** Recrée les questions d’une partie gardée ; null si elle ne correspond plus aux questions du site. */
export function restoreRounds(saved: SavedDuel): DuelRound[] | null {
  try {
    if (!Array.isArray(saved.rounds) || saved.rounds.length !== QUESTIONS_PER_GAME) return null;
    const seen = new Set<number>();
    const rounds = saved.rounds.map(({ id, order }) => {
      const q = ALL_QUESTIONS[id];
      if (!q || seen.has(id) || !Array.isArray(order) || order.length !== q.options.length || [...order].sort().join() !== q.options.map((_, i) => i).join()) throw new Error('partie invalide');
      seen.add(id);
      return roundFor(id, order);
    });
    return rounds;
  } catch { return null; }
}
