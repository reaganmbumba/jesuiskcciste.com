/**
 * Jeu « Le duel des paroisses » (/jeux/duel-paroisses) : 10 questions rapides
 * sur la Bible et la foi KCC.
 *
 * Questions de la foi KCC : reprises telles quelles du parcours néophyte
 * (parcours-neophyte.ts) et du jeu « Un seul Dieu » (jeu-unicite-dieu.ts),
 * déjà publiés sur le site. Questions bibliques ci-dessous : récits connus
 * de l’Ancien Testament (Bible du Rabbinat), avec la référence du passage.
 * Aucune doctrine nouvelle.
 *
 * Dans chaque question, la PREMIÈRE réponse est la bonne : la page les mélange.
 */
import type { Tri } from '@/i18n';
import { NEOPHYTE_LESSONS } from './parcours-neophyte';
import { UNICITE_QUESTIONS } from './jeu-unicite-dieu';

const l = (fr: string, en: string, pt: string): Tri => ({ fr, en, pt });

export type DuelTheme = 'bible' | 'kcc';

export interface DuelQuestion {
  theme: DuelTheme;
  q: Tri;
  options: Tri[];
  explain: Tri;
  ref?: Tri;
}

/** Nombre de questions par partie, dont combien sur la Bible. */
export const QUESTIONS_PER_GAME = 10;
export const BIBLE_PER_GAME = 4;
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
    q: l('Quel signe l’Éternel a-t-il donné à Noé après le déluge ?', 'What sign did the Eternal give Noah after the flood?', 'Que sinal o Eterno deu a Noé depois do dilúvio?'),
    options: [l('L’arc-en-ciel', 'The rainbow', 'O arco-íris'), l('Une étoile', 'A star', 'Uma estrela'), l('Une colombe d’or', 'A golden dove', 'Uma pomba de ouro')],
    explain: l('L’arc dans la nuée est le signe de l’alliance entre l’Éternel et la terre.', 'The bow in the cloud is the sign of the covenant between the Eternal and the earth.', 'O arco nas nuvens é o sinal da aliança entre o Eterno e a terra.'),
    ref: l('Genèse 9 : 13', 'Genesis 9:13', 'Génesis 9:13'),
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
    q: l('Vers quelle ville Jonas a-t-il été envoyé ?', 'To which city was Jonah sent?', 'A que cidade foi Jonas enviado?'),
    options: [l('Ninive', 'Nineveh', 'Nínive'), l('Babylone', 'Babylon', 'Babilónia'), l('Jéricho', 'Jericho', 'Jericó')],
    explain: l('Ninive s’est repentie et l’Éternel l’a épargnée.', 'Nineveh repented and the Eternal spared it.', 'Nínive arrependeu-se e o Eterno poupou-a.'),
    ref: l('Jonas 3', 'Jonah 3', 'Jonas 3'),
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
    q: l('Combien de fils avait Jacob, pères des tribus d’Israël ?', 'How many sons did Jacob have, fathers of the tribes of Israel?', 'Quantos filhos teve Jacó, pais das tribos de Israel?'),
    options: [l('Douze', 'Twelve', 'Doze'), l('Sept', 'Seven', 'Sete'), l('Dix', 'Ten', 'Dez')],
    explain: l('Les douze fils de Jacob (Israël) sont à l’origine des douze tribus.', 'The twelve sons of Jacob (Israel) are the origin of the twelve tribes.', 'Os doze filhos de Jacó (Israel) estão na origem das doze tribos.'),
    ref: l('Genèse 35 : 22-26', 'Genesis 35:22-26', 'Génesis 35:22-26'),
  },
  {
    theme: 'bible',
    q: l('Quel nouveau nom l’Éternel a-t-il donné à Jacob ?', 'What new name did the Eternal give Jacob?', 'Que novo nome o Eterno deu a Jacó?'),
    options: [l('Israël', 'Israel', 'Israel'), l('Abraham', 'Abraham', 'Abraão'), l('Juda', 'Judah', 'Judá')],
    explain: l('« Ton nom ne sera plus Jacob, mais Israël. »', '“Your name shall no longer be Jacob, but Israel.”', '«O teu nome já não será Jacó, mas Israel.»'),
    ref: l('Genèse 32 : 28', 'Genesis 32:28', 'Génesis 32:28'),
  },
  {
    theme: 'bible',
    q: l('Qui l’Éternel a-t-il appelé à quitter son pays pour une terre promise ?', 'Whom did the Eternal call to leave his country for a promised land?', 'Quem o Eterno chamou a deixar a sua terra por uma terra prometida?'),
    options: [l('Abraham', 'Abraham', 'Abraão'), l('Isaac', 'Isaac', 'Isaque'), l('Lot', 'Lot', 'Ló')],
    explain: l('« Va-t’en de ton pays… je ferai de toi une grande nation. »', '“Go from your country… I will make of you a great nation.”', '«Sai da tua terra… farei de ti uma grande nação.»'),
    ref: l('Genèse 12 : 1-2', 'Genesis 12:1-2', 'Génesis 12:1-2'),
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
    q: l('Qui a succédé à Moïse pour conduire Israël dans le pays promis ?', 'Who succeeded Moses to lead Israel into the promised land?', 'Quem sucedeu a Moisés para levar Israel à terra prometida?'),
    options: [l('Josué', 'Joshua', 'Josué'), l('Aaron', 'Aaron', 'Arão'), l('Gédéon', 'Gideon', 'Gideão')],
    explain: l('« Fortifie-toi et prends courage… l’Éternel ton Dieu est avec toi. »', '“Be strong and of good courage… the Eternal your God is with you.”', '«Sê forte e corajoso… o Eterno teu Deus está contigo.»'),
    ref: l('Josué 1 : 9', 'Joshua 1:9', 'Josué 1:9'),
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
    q: l('Qui a construit le premier Temple de Jérusalem ?', 'Who built the first Temple in Jerusalem?', 'Quem construiu o primeiro Templo de Jerusalém?'),
    options: [l('Le roi Salomon', 'King Solomon', 'O rei Salomão'), l('Le roi David', 'King David', 'O rei David'), l('Le prophète Samuel', 'The prophet Samuel', 'O profeta Samuel')],
    explain: l('David l’avait préparé, mais c’est son fils Salomon qui a bâti la maison de l’Éternel.', 'David prepared it, but it was his son Solomon who built the house of the Eternal.', 'David preparou-o, mas foi o seu filho Salomão quem edificou a casa do Eterno.'),
    ref: l('1 Rois 6', '1 Kings 6', '1 Reis 6'),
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
    q: l('En combien de jours l’Éternel a-t-il créé le ciel et la terre, avant de se reposer ?', 'In how many days did the Eternal make heaven and earth before resting?', 'Em quantos dias o Eterno fez o céu e a terra antes de descansar?'),
    options: [l('Six jours', 'Six days', 'Seis dias'), l('Trois jours', 'Three days', 'Três dias'), l('Quarante jours', 'Forty days', 'Quarenta dias')],
    explain: l('Il a créé en six jours et s’est reposé le septième jour.', 'He created in six days and rested on the seventh day.', 'Criou em seis dias e descansou no sétimo dia.'),
    ref: l('Genèse 1 – 2 : 2', 'Genesis 1 – 2:2', 'Génesis 1 – 2:2'),
  },
  {
    theme: 'bible',
    q: l('Comment s’appelaient le premier homme et la première femme ?', 'What were the first man and woman called?', 'Como se chamavam o primeiro homem e a primeira mulher?'),
    options: [l('Adam et Ève', 'Adam and Eve', 'Adão e Eva'), l('Abraham et Sara', 'Abraham and Sarah', 'Abraão e Sara'), l('Caïn et Abel', 'Cain and Abel', 'Caim e Abel')],
    explain: l('L’Éternel Dieu forma l’homme de la poussière de la terre.', 'The Eternal God formed man of the dust of the ground.', 'O Eterno Deus formou o homem do pó da terra.'),
    ref: l('Genèse 2 – 3', 'Genesis 2 – 3', 'Génesis 2 – 3'),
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
  {
    theme: 'bible',
    q: l('Qui a rebâti les murailles de Jérusalem en 52 jours ?', 'Who rebuilt the walls of Jerusalem in 52 days?', 'Quem reconstruiu as muralhas de Jerusalém em 52 dias?'),
    options: [l('Néhémie', 'Nehemiah', 'Neemias'), l('Daniel', 'Daniel', 'Daniel'), l('Élie', 'Elijah', 'Elias')],
    explain: l('Néhémie a prié l’Éternel puis le peuple s’est mis au travail.', 'Nehemiah prayed to the Eternal, then the people set to work.', 'Neemias orou ao Eterno e depois o povo pôs-se a trabalhar.'),
    ref: l('Néhémie 6 : 15', 'Nehemiah 6:15', 'Neemias 6:15'),
  },
];

/** Questions de la foi KCC, reprises du parcours néophyte et du jeu « Un seul Dieu » (sans doublons). */
export const KCC_QUESTIONS: DuelQuestion[] = (() => {
  const seen = new Set<string>();
  const out: DuelQuestion[] = [];
  const add = (q: DuelQuestion) => {
    const key = q.q.fr.trim().toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(q);
  };
  for (const lesson of NEOPHYTE_LESSONS) for (const q of lesson.questions) add({ theme: 'kcc', q: q.q, options: q.options, explain: q.explain });
  for (const q of UNICITE_QUESTIONS) add({ theme: 'kcc', q: q.q, options: q.options, explain: q.explain, ref: q.ref });
  return out;
})();

function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Une question prête à jouer : réponses mélangées, index de la bonne réponse. */
export interface DuelRound { question: DuelQuestion; options: Tri[]; correct: number }

/** Les 10 questions d’une partie : 4 sur la Bible, 6 sur la foi KCC, dans le désordre. */
export function drawRounds(rand: () => number = Math.random): DuelRound[] {
  const picked = [
    ...shuffle(BIBLE_QUESTIONS, rand).slice(0, BIBLE_PER_GAME),
    ...shuffle(KCC_QUESTIONS, rand).slice(0, QUESTIONS_PER_GAME - BIBLE_PER_GAME),
  ];
  return shuffle(picked, rand).map((question) => {
    const order = shuffle(question.options.map((_, i) => i), rand);
    return { question, options: order.map((i) => question.options[i]), correct: order.indexOf(0) };
  });
}
