/**
 * Questions du « duel des paroisses » sur la foi KCC : le KCCisme, « Mon Appel »,
 * l’Oracle, la personnalité civile et la vie du Prophète DIZOLELE-MPUNGU
 * WAFIDUSWA Isaac.
 *
 * Chaque réponse vient d’un texte de l’Église déjà publié sur le site :
 * - doctrine.ts (documents officiels de la Direction du Siège, 2004-2015 :
 *   KCC, Oracle, Profession de foi, commandements, sacrements, note
 *   biographique du Prophète, Serment) ;
 * - mon-appel.ts (livre « Mon Appel », juillet 2010) ;
 * - eglise.ts (récits de la préparation spirituelle du Prophète) ;
 * - personnalite-civile.ts (document historique sur la reconnaissance
 *   juridique, 1966-1980) ;
 * - tournee-bas-congo-2012.ts.
 * Les faits encore à confirmer (date du décès du Prophète, entrée en
 * fonction du Chef actuel, date du nom « Bon Nouveau Message ») ne sont pas
 * utilisés.
 *
 * Dans chaque question, la PREMIÈRE réponse est la bonne : la page les mélange.
 */
import type { Tri } from '@/i18n';

export type DuelTheme = 'bible' | 'kccisme' | 'appel' | 'oracle' | 'civil' | 'vie';

export interface DuelQuestion {
  theme: DuelTheme;
  q: Tri;
  options: Tri[];
  explain: Tri;
  ref?: Tri;
}

type T3 = [string, string, string];
const t = ([fr, en, pt]: T3): Tri => ({ fr, en, pt });
const Q = (theme: DuelTheme, q: T3, options: [T3, T3, T3], explain: T3, ref: Tri): DuelQuestion => ({ theme, q: t(q), options: options.map(t), explain: t(explain), ref });

const P: T3 = ['le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac'];
const [PF, PE, PP] = P;

const DOCTRINE = t(['Documents officiels de l’Église (page Doctrine)', 'Official Church documents (Doctrine page)', 'Documentos oficiais da Igreja (página Doutrina)']);
const COMMANDEMENTS = t(['Les sept commandements de l’Église (18 février 2015)', 'The seven commandments of the Church (18 February 2015)', 'Os sete mandamentos da Igreja (18 de fevereiro de 2015)']);
const PROFESSION = t(['La Profession de foi', 'The Profession of faith', 'A Profissão de fé']);
const APPEL = t(['Livre « Mon Appel » (2010)', 'Book “Mon Appel” (2010)', 'Livro «Mon Appel» (2010)']);
const ORACLE = t(['L’Oracle du 15 avril 2003 (page Doctrine)', 'The Oracle of 15 April 2003 (Doctrine page)', 'O Oráculo de 15 de abril de 2003 (página Doutrina)']);
const CIVIL = t(['Le chemin de la reconnaissance juridique (document historique)', 'The road to legal recognition (historical document)', 'O caminho do reconhecimento jurídico (documento histórico)']);
const BIO = t(['Note biographique officielle du Prophète', 'Official biographical note of the Prophet', 'Nota biográfica oficial do Profeta']);
const RECITS = t(['Récits de la préparation du Prophète', 'Accounts of the Prophet’s preparation', 'Relatos da preparação do Profeta']);
const SERMENT = t(['Le Serment du Prophète (page Doctrine)', 'The Prophet’s Oath (Doctrine page)', 'O Juramento do Profeta (página Doutrina)']);
const TOURNEE = t(['Tournée du Prophète au Bas-Congo (2012)', 'The Prophet’s tour of Bas-Congo (2012)', 'Digressão do Profeta no Baixo Congo (2012)']);

export const KCCISME_QUESTIONS: DuelQuestion[] = [
  Q('kccisme', ['Que veut dire KCC ?', 'What does KCC mean?', 'O que quer dizer KCC?'],
    [['Nkanda Wambote Wampa : Bon Nouveau Message', 'Nkanda Wambote Wampa: Good New Message', 'Nkanda Wambote Wampa: Boa Nova Mensagem'], ['Communauté des Croyants du Congo', 'Community of Believers of Congo', 'Comunidade dos Crentes do Congo'], ['Kongo Central Chrétien', 'Christian Kongo Central', 'Kongo Central Cristão']],
    ['KCC = « Nkanda Wambote Wampa » : le Bon Nouveau Message.', 'KCC = “Nkanda Wambote Wampa”: the Good New Message.', 'KCC = «Nkanda Wambote Wampa»: a Boa Nova Mensagem.'], DOCTRINE),
  Q('kccisme', ['Dans quelle langue l’Éternel a-t-il lu et interprété les signes KCC ?', 'In which language did the Eternal read and interpret the KCC signs?', 'Em que língua o Eterno leu e interpretou os sinais KCC?'],
    [['Le kikongo', 'Kikongo', 'O kikongo'], ['Le lingala', 'Lingala', 'O lingala'], ['Le français', 'French', 'O francês']],
    ['La voix les a lus et interprétés dans la langue maternelle du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac, le kikongo.', 'The voice read and interpreted them in the mother tongue of the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac, Kikongo.', 'A voz leu-os e interpretou-os na língua materna do Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac, o kikongo.'], DOCTRINE),
  Q('kccisme', ['Que veut dire le K de KCC, « Nkanda » ?', 'What does the K of KCC, “Nkanda”, mean?', 'O que quer dizer o K de KCC, «Nkanda»?'],
    [['Lettre, livre, message', 'Letter, book, message', 'Carta, livro, mensagem'], ['Bon', 'Good', 'Bom'], ['Nouveau', 'New', 'Novo']],
    ['K = Nkanda (le message) ; C = Wambote (bon) ; C = Wampa (nouveau).', 'K = Nkanda (the message); C = Wambote (good); C = Wampa (new).', 'K = Nkanda (a mensagem); C = Wambote (bom); C = Wampa (novo).'], DOCTRINE),
  Q('kccisme', ['Que veut dire « Wambote », le premier C ?', 'What does “Wambote”, the first C, mean?', 'O que quer dizer «Wambote», o primeiro C?'],
    [['Bon', 'Good', 'Bom'], ['Nouveau', 'New', 'Novo'], ['Saint', 'Holy', 'Santo']],
    ['Le message a deux qualités : il est BON (Wambote) et NOUVEAU (Wampa).', 'The message has two qualities: it is GOOD (Wambote) and NEW (Wampa).', 'A mensagem tem duas qualidades: é BOA (Wambote) e NOVA (Wampa).'], DOCTRINE),
  Q('kccisme', ['De quelle couleur étaient les trois signes KCC apparus dans le ciel ?', 'What colour were the three KCC signs that appeared in the sky?', 'De que cor eram os três sinais KCC que apareceram no céu?'],
    [['En or', 'Gold', 'Dourados'], ['Rouges', 'Red', 'Vermelhos'], ['Blancs', 'White', 'Brancos']],
    ['La couleur dorée exprime la valeur de ce message.', 'The golden colour expresses the value of this message.', 'A cor dourada exprime o valor desta mensagem.'], DOCTRINE),
  Q('kccisme', ['Comment s’appellent la doctrine et la religion de l’Église ?', 'What are the doctrine and religion of the Church called?', 'Como se chamam a doutrina e a religião da Igreja?'],
    [['Le KCCisme', 'KCCism', 'O KCCismo'], ['Le christianisme', 'Christianity', 'O cristianismo'], ['Le kimbanguisme', 'Kimbanguism', 'O kimbanguismo']],
    ['Le KCCisme émane du KCC ; celui qui y adhère est un KCCiste.', 'KCCism comes from the KCC; whoever adheres to it is a KCCist.', 'O KCCismo emana do KCC; quem a ele adere é um KCCista.'], DOCTRINE),
  Q('kccisme', ['Quelle est la ligne maîtresse du KCCisme ?', 'What is the guiding line of KCCism?', 'Qual é a linha mestra do KCCismo?'],
    [['Le monothéisme radical', 'Radical monotheism', 'O monoteísmo radical'], ['La Trinité', 'The Trinity', 'A Trindade'], ['Le culte des ancêtres', 'Ancestor worship', 'O culto dos antepassados']],
    ['Un seul Dieu : l’Éternel, l’unique vrai Dieu.', 'One God only: the Eternal, the only true God.', 'Um só Deus: o Eterno, o único Deus verdadeiro.'], DOCTRINE),
  Q('kccisme', ['Quel est le livre de travail de l’Église ?', 'What is the Church’s working book?', 'Qual é o livro de trabalho da Igreja?'],
    [['La Bible (Torah)', 'The Bible (Torah)', 'A Bíblia (Torá)'], ['Le Coran', 'The Quran', 'O Alcorão'], ['Un livre de rêves', 'A book of dreams', 'Um livro de sonhos']],
    ['Les spécificités doctrinales de l’Église : livre de travail, la Bible (Torah).', 'The Church’s doctrinal specifics: working book, the Bible (Torah).', 'As especificidades doutrinais da Igreja: livro de trabalho, a Bíblia (Torá).'], DOCTRINE),
  Q('kccisme', ['Combien l’Église a-t-elle de commandements ?', 'How many commandments does the Church have?', 'Quantos mandamentos tem a Igreja?'],
    [['Sept', 'Seven', 'Sete'], ['Douze', 'Twelve', 'Doze'], ['Trois', 'Three', 'Três']],
    ['Les sept commandements de l’Église ont été arrêtés par le Chef Spirituel à Kinshasa, le 18 février 2015.', 'The seven commandments of the Church were set by the Spiritual Leader in Kinshasa on 18 February 2015.', 'Os sete mandamentos da Igreja foram fixados pelo Chefe Espiritual em Kinshasa, a 18 de fevereiro de 2015.'], COMMANDEMENTS),
  Q('kccisme', ['Quel est le premier commandement de l’Église ?', 'What is the first commandment of the Church?', 'Qual é o primeiro mandamento da Igreja?'],
    [['Ne pas boire de boissons enivrantes ni fumer', 'Do not drink intoxicating drinks or smoke', 'Não beber bebidas embriagantes nem fumar'], ['Ne pas manger de viande', 'Do not eat meat', 'Não comer carne'], ['Ne pas voyager le sabbat', 'Do not travel on the sabbath', 'Não viajar ao sábado']],
    ['L’Éternel l’avait ordonné au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac dès 1955 : « Tu ne boiras plus de boissons enivrantes. »', 'The Eternal had commanded it to the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac as early as 1955: “You shall no longer drink intoxicating drinks.”', 'O Eterno ordenou-o ao Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac já em 1955: «Não beberás mais bebidas embriagantes.»'], COMMANDEMENTS),
  Q('kccisme', ['Selon les commandements de l’Église, qui ne faut-il jamais consulter ?', 'According to the Church’s commandments, whom must one never consult?', 'Segundo os mandamentos da Igreja, quem nunca se deve consultar?'],
    [['Les féticheurs, les devins et les morts', 'Fetish priests, diviners and the dead', 'Os feiticeiros, os adivinhos e os mortos'], ['Les anciens de l’Église', 'The elders of the Church', 'Os anciãos da Igreja'], ['Les médecins', 'Doctors', 'Os médicos']],
    ['Deuxième commandement : ne point consulter les féticheurs, les devins ni les morts.', 'Second commandment: do not consult fetish priests, diviners or the dead.', 'Segundo mandamento: não consultar feiticeiros, adivinhos nem mortos.'], COMMANDEMENTS),
  Q('kccisme', ['Combien y a-t-il de Paroles de l’Alliance ?', 'How many Words of the Covenant are there?', 'Quantas Palavras da Aliança há?'],
    [['Dix', 'Ten', 'Dez'], ['Sept', 'Seven', 'Sete'], ['Cinq', 'Five', 'Cinco']],
    ['La première : « C’est moi l’Éternel qui suis votre Dieu : tu n’auras point d’autres dieux que moi. »', 'The first: “I am the Eternal your God: you shall have no other gods but me.”', 'A primeira: «Eu sou o Eterno, vosso Deus: não terás outros deuses além de mim.»'], DOCTRINE),
  Q('kccisme', ['Selon la Profession de foi, l’Église est une, sainte et…', 'According to the Profession of faith, the Church is one, holy and…', 'Segundo a Profissão de fé, a Igreja é una, santa e…'],
    [['… prophétique', '… prophetic', '… profética'], ['… universelle', '… universal', '… universal'], ['… apostolique', '… apostolic', '… apostólica']],
    ['Prophétique, parce que son fondateur est Prophète et que ses enseignements viennent de la lignée des prophètes de l’Éternel.', 'Prophetic, because its founder is a Prophet and its teachings come from the line of the prophets of the Eternal.', 'Profética, porque o seu fundador é Profeta e os seus ensinamentos vêm da linhagem dos profetas do Eterno.'], PROFESSION),
  Q('kccisme', ['Pourquoi dit-on que l’Église est « une » ?', 'Why is the Church called “one”?', 'Porque se diz que a Igreja é «una»?'],
    [['Son fondateur invisible, l’Éternel, est un, et son fondateur visible est un', 'Its invisible founder, the Eternal, is one, and its visible founder is one', 'O seu fundador invisível, o Eterno, é um, e o seu fundador visível é um'], ['Elle n’a qu’une seule paroisse', 'It has only one parish', 'Tem uma só paróquia'], ['Elle n’a qu’une seule langue', 'It has only one language', 'Tem uma só língua']],
    ['C’est ce qu’enseigne la Profession de foi.', 'This is what the Profession of faith teaches.', 'É o que ensina a Profissão de fé.'], PROFESSION),
  Q('kccisme', ['Combien de fois reçoit-on la Première Onction ?', 'How many times is the First Anointing received?', 'Quantas vezes se recebe a Primeira Unção?'],
    [['Une seule fois', 'Only once', 'Uma só vez'], ['Chaque année', 'Every year', 'Todos os anos'], ['À chaque sabbat', 'At every sabbath', 'Em cada sábado']],
    ['Par la Première Onction, on reconnaît l’Éternel comme son unique Dieu. Elle est irréversible.', 'By the First Anointing one recognises the Eternal as one’s only God. It is irreversible.', 'Pela Primeira Unção reconhece-se o Eterno como único Deus. É irreversível.'], DOCTRINE),
  Q('kccisme', ['Que demande l’Éternel pour pardonner les péchés ?', 'What does the Eternal ask in order to forgive sins?', 'O que pede o Eterno para perdoar os pecados?'],
    [['La décision de ne plus pécher et un aveu sincère', 'The decision to sin no more and a sincere confession', 'A decisão de não pecar mais e uma confissão sincera'], ['Le sacrifice d’un animal', 'The sacrifice of an animal', 'O sacrifício de um animal'], ['Une grosse somme d’argent', 'A large sum of money', 'Uma grande soma de dinheiro']],
    ['L’Éternel ne demande aucun sacrifice pour pardonner. Il pardonne en son propre Nom.', 'The Eternal asks no sacrifice to forgive. He forgives in his own Name.', 'O Eterno não pede nenhum sacrifício para perdoar. Perdoa em seu próprio Nome.'], DOCTRINE),
  Q('kccisme', ['Quel est le premier des cinq objectifs de l’enseignement religieux ?', 'What is the first of the five goals of religious teaching?', 'Qual é o primeiro dos cinco objetivos do ensino religioso?'],
    [['Révéler à l’humanité l’unique vrai Dieu, l’Éternel', 'To reveal to humanity the only true God, the Eternal', 'Revelar à humanidade o único Deus verdadeiro, o Eterno'], ['Construire de grands temples', 'To build great temples', 'Construir grandes templos'], ['Faire des miracles', 'To perform miracles', 'Fazer milagres']],
    ['Toute prédication doit viser l’un des cinq objectifs (circulaire du Chef Spirituel, 2014).', 'Every sermon must aim at one of the five goals (Spiritual Leader’s circular, 2014).', 'Toda a pregação deve visar um dos cinco objetivos (circular do Chefe Espiritual, 2014).'], DOCTRINE),
  Q('kccisme', ['Au culte du sabbat, que chante-t-on juste avant la prédication ?', 'At the sabbath service, what is sung just before the sermon?', 'No culto do sábado, o que se canta logo antes da pregação?'],
    [['Le Serment du Prophète', 'The Prophet’s Oath', 'O Juramento do Profeta'], ['L’hymne national', 'The national anthem', 'O hino nacional'], ['Un chant de mariage', 'A wedding song', 'Um cântico de casamento']],
    ['Le Serment rappelle à chaque serviteur de ne prêcher que la vérité de la Bible.', 'The Oath reminds every servant to preach only the truth of the Bible.', 'O Juramento lembra a cada servo que pregue só a verdade da Bíblia.'], SERMENT),
  Q('kccisme', ['Comment l’assemblée se tient-elle pour dire la Profession de foi ?', 'How does the assembly stand to say the Profession of faith?', 'Como se coloca a assembleia para dizer a Profissão de fé?'],
    [['Debout, la main droite levée', 'Standing, right hand raised', 'De pé, com a mão direita levantada'], ['Assise, les yeux fermés', 'Seated, eyes closed', 'Sentada, de olhos fechados'], ['À genoux, les bras croisés', 'Kneeling, arms crossed', 'De joelhos, de braços cruzados']],
    ['« L’assemblée se lève, la main droite levée, et déclare : Je crois en l’Éternel Dieu… »', '“The assembly stands, right hand raised, and declares: I believe in the Eternal God…”', '«A assembleia levanta-se, com a mão direita levantada, e declara: Creio no Eterno Deus…»'], PROFESSION),
  Q('kccisme', ['Que dit la Profession de foi de l’Église Bon Nouveau Message (KCC) ?', 'What does the Profession of faith say about the Église Bon Nouveau Message (KCC)?', 'O que diz a Profissão de fé sobre a Église Bon Nouveau Message (KCC)?'],
    [['Qu’elle vient de Dieu', 'That it comes from God', 'Que vem de Deus'], ['Qu’elle vient des ancêtres', 'That it comes from the ancestors', 'Que vem dos antepassados'], ['Qu’elle vient d’une autre Église', 'That it comes from another Church', 'Que vem de outra Igreja']],
    ['« Je crois que l’Église Bon Nouveau Message (KCC) vient de Dieu, qu’elle est une, sainte et prophétique. »', '“I believe that the Église Bon Nouveau Message (KCC) comes from God, that it is one, holy and prophetic.”', '«Creio que a Église Bon Nouveau Message (KCC) vem de Deus, que é una, santa e profética.»'], PROFESSION),
];

export const APPEL_QUESTIONS: DuelQuestion[] = [
  Q('appel', [`Où ${PF} a-t-il reçu son appel ?`, `Where did ${PE} receive his calling?`, `Onde ${PP} recebeu o seu chamamento?`],
    [['Au camp Teli de la FORAKAM (Seke-Banza)', 'At the Teli camp of FORAKAM (Seke-Banza)', 'No acampamento Teli da FORAKAM (Seke-Banza)'], ['À Kinshasa, dans un temple', 'In Kinshasa, in a temple', 'Em Kinshasa, num templo'], ['À Luanda, au bord de la mer', 'In Luanda, by the sea', 'Em Luanda, à beira-mar']],
    ['La FORAKAM était une grande scierie du territoire de Seke-Banza.', 'FORAKAM was a large sawmill in Seke-Banza territory.', 'A FORAKAM era uma grande serração do território de Seke-Banza.'], APPEL),
  Q('appel', ['Quand a eu lieu la première apparition ?', 'When did the first apparition take place?', 'Quando teve lugar a primeira aparição?'],
    [['Dans la nuit du 7 au 8 mars 1955', 'On the night of 7 to 8 March 1955', 'Na noite de 7 para 8 de março de 1955'], ['Le 15 avril 2003', '15 April 2003', 'A 15 de abril de 2003'], ['Le 30 avril 1980', '30 April 1980', 'A 30 de abril de 1980']],
    ['Vers une heure du matin, une voix l’appelle : « Isaac ! » Le 8 mars est la date de naissance de l’Église.', 'Around one in the morning, a voice calls him: “Isaac!” 8 March is the Church’s birth date.', 'Por volta da uma da manhã, uma voz chama-o: «Isaac!» O 8 de março é a data de nascimento da Igreja.'], APPEL),
  Q('appel', [`Quel âge avait ${PF} à son appel ?`, `How old was ${PE} at his calling?`, `Que idade tinha ${PP} no seu chamamento?`],
    [['25 ans', '25', '25 anos'], ['40 ans', '40', '40 anos'], ['12 ans', '12', '12 anos']],
    ['Né en 1930, il est appelé en mars 1955, à 25 ans.', 'Born in 1930, he was called in March 1955, at 25.', 'Nascido em 1930, foi chamado em março de 1955, aos 25 anos.'], BIO),
  Q('appel', ['Quel psaume la voix lui a-t-elle ordonné de lire ?', 'Which psalm did the voice tell him to read?', 'Que salmo a voz lhe ordenou que lesse?'],
    [['Le Psaume 136', 'Psalm 136', 'O Salmo 136'], ['Le Psaume 23', 'Psalm 23', 'O Salmo 23'], ['Le Psaume 1', 'Psalm 1', 'O Salmo 1']],
    ['« Louez l’Éternel, car il est bon ; car sa miséricorde dure à toujours. » C’est ainsi que Dieu lui indiqua son nom.', '“Praise the Eternal, for he is good; for his mercy endures forever.” This is how God showed him his name.', '«Louvai o Eterno, porque ele é bom; porque a sua misericórdia dura para sempre.» Assim Deus lhe indicou o seu nome.'], APPEL),
  Q('appel', ['Quel signe a-t-il demandé à l’Éternel, comme Gédéon ?', 'What sign did he ask the Eternal for, like Gideon?', 'Que sinal pediu ao Eterno, como Gideão?'],
    [['Que la pluie tombe avant 8 heures', 'That rain would fall before 8 o’clock', 'Que a chuva caísse antes das 8 horas'], ['Qu’une étoile tombe du ciel', 'That a star would fall from the sky', 'Que uma estrela caísse do céu'], ['Que la terre tremble', 'That the earth would shake', 'Que a terra tremesse']],
    ['Il ne pleuvait plus depuis deux mois. À 7 h 50, une pluie torrentielle tomba sur toute la contrée.', 'It had not rained for two months. At 7:50, torrential rain fell on the whole region.', 'Não chovia havia dois meses. Às 7h50, caiu uma chuva torrencial em toda a região.'], APPEL),
  Q('appel', ['Dans la première apparition, que représente l’eau limpide du puits ?', 'In the first apparition, what does the clear water of the well represent?', 'Na primeira aparição, o que representa a água límpida do poço?'],
    [['L’Éternel', 'The Eternal', 'O Eterno'], ['L’argent', 'Money', 'O dinheiro'], ['Le fleuve Congo', 'The Congo river', 'O rio Congo']],
    ['« Regarde bien, c’est dans cette eau que se trouve ton bonheur. » L’eau limpide, c’est l’Éternel (Jérémie 17 : 13).', '“Look well, it is in this water that your happiness lies.” The clear water is the Eternal (Jeremiah 17:13).', '«Olha bem, é nesta água que está a tua felicidade.» A água límpida é o Eterno (Jeremias 17:13).'], APPEL),
  Q('appel', ['Quel mot était écrit en lettres dorées sur l’objet descendu du ciel ?', 'What word was written in golden letters on the object that came down from heaven?', 'Que palavra estava escrita em letras douradas no objeto descido do céu?'],
    [['FORAKAM', 'FORAKAM', 'FORAKAM'], ['BOMA', 'BOMA', 'BOMA'], ['CONGO', 'CONGO', 'CONGO']],
    ['« Cessons de tirer, car cet objet vient du ciel, d’auprès de l’Éternel Dieu ! »', '“Let us stop pulling, for this object comes from heaven, from the Eternal God!”', '«Paremos de puxar, porque este objeto vem do céu, de junto do Eterno Deus!»'], APPEL),
  Q('appel', ['Qu’a-t-il finalement répondu à l’Éternel le 13 mars 1955 ?', 'What did he finally answer the Eternal on 13 March 1955?', 'O que respondeu finalmente ao Eterno a 13 de março de 1955?'],
    [['« Me voici, prends-moi maintenant »', '“Here I am, take me now”', '«Eis-me aqui, toma-me agora»'], ['« Attends que je sois vieux »', '“Wait until I am old”', '«Espera que eu seja velho»'], ['« Choisis quelqu’un d’autre »', '“Choose someone else”', '«Escolhe outra pessoa»']],
    ['Il confia à l’Éternel son âme, son esprit et son corps, pour qu’ils servent à sa gloire.', 'He entrusted his soul, spirit and body to the Eternal, to serve his glory.', 'Confiou ao Eterno a sua alma, o seu espírito e o seu corpo, para servirem a sua glória.'], APPEL),
  Q('appel', ['En combien de parties était la corde que l’ange lui a montrée ?', 'Into how many parts was the rope the angel showed him divided?', 'Em quantas partes estava a corda que o anjo lhe mostrou?'],
    [['Vingt-six', 'Twenty-six', 'Vinte e seis'], ['Douze', 'Twelve', 'Doze'], ['Sept', 'Seven', 'Sete']],
    ['L’ange la plia en deux : le trajet vers Boma fut bien réduit de moitié.', 'The angel folded it in two: the journey to Boma was indeed cut in half.', 'O anjo dobrou-a ao meio: o caminho até Boma foi mesmo reduzido a metade.'], APPEL),
  Q('appel', ['Quand est-il arrivé à Boma ?', 'When did he arrive in Boma?', 'Quando chegou a Boma?'],
    [['Le 28 mars 1955', '28 March 1955', 'A 28 de março de 1955'], ['Le 1er mars 1930', '1 March 1930', 'A 1 de março de 1930'], ['Le 12 avril 1958', '12 April 1958', 'A 12 de abril de 1958']],
    ['Un camion de grumes, trois fois en panne devant lui, finit par le prendre à bord.', 'A log truck that broke down three times in front of him finally took him on board.', 'Um camião de toros, avariado três vezes à sua frente, acabou por levá-lo.'], APPEL),
  Q('appel', ['Dans quelle société a-t-il été engagé à Boma en avril 1955 ?', 'Which company hired him in Boma in April 1955?', 'Em que empresa foi contratado em Boma em abril de 1955?'],
    [['La Source de Boma', 'Source de Boma', 'A Source de Boma'], ['La FORAKAM', 'FORAKAM', 'A FORAKAM'], ['L’Agrifor de Nlemba', 'Agrifor of Nlemba', 'A Agrifor de Nlemba']],
    ['Il y fut engagé le 2 avril 1955 et la quitta le 28 janvier 1957 pour se consacrer à l’œuvre de l’Éternel.', 'He was hired there on 2 April 1955 and left on 28 January 1957 to devote himself to the work of the Eternal.', 'Foi contratado a 2 de abril de 1955 e saiu a 28 de janeiro de 1957 para se dedicar à obra do Eterno.'], APPEL),
  Q('appel', ['Qu’est-ce que l’Éternel lui a dit de boire à la place des boissons enivrantes ?', 'What did the Eternal tell him to drink instead of intoxicating drinks?', 'O que o Eterno lhe disse que bebesse em vez de bebidas embriagantes?'],
    [['De la boisson sucrée', 'Sweet drinks', 'Bebida doce'], ['Du vin de palme', 'Palm wine', 'Vinho de palma'], ['De la bière légère', 'Light beer', 'Cerveja leve']],
    ['« Isaac, désormais, tu ne boiras plus de boissons enivrantes ; tu ne boiras que de la boisson sucrée. »', '“Isaac, from now on you shall drink no intoxicating drinks; you shall drink only sweet drinks.”', '«Isaac, de agora em diante não beberás bebidas embriagantes; só beberás bebida doce.»'], APPEL),
  Q('appel', ['Quel surnom lui donnait-on à la Source de Boma ?', 'What nickname was he given at Source de Boma?', 'Que alcunha lhe davam na Source de Boma?'],
    [['« Mupepe », l’homme de l’Esprit', '“Mupepe”, the man of the Spirit', '«Mupepe», o homem do Espírito'], ['« Le patron »', '“The boss”', '«O patrão»'], ['« Le voyageur »', '“The traveller”', '«O viajante»']],
    ['On l’appelait aussi « Oncle », pour son humilité.', 'He was also called “Uncle”, for his humility.', 'Chamavam-lhe também «Tio», pela sua humildade.'], APPEL),
  Q('appel', ['Que veut dire « Ngeye wena bamvela tadi » ?', 'What does “Ngeye wena bamvela tadi” mean?', 'O que quer dizer «Ngeye wena bamvela tadi»?'],
    [['Toi, tu ressembles à une pierre incassable', 'You are like an unbreakable stone', 'Tu pareces uma pedra inquebrável'], ['Toi, tu es un grand roi', 'You are a great king', 'Tu és um grande rei'], ['Toi, tu iras en Europe', 'You will go to Europe', 'Tu irás à Europa']],
    ['Par ces mots en kikongo, l’Éternel jura de le soutenir à jamais.', 'With these words in Kikongo, the Eternal swore to support him forever.', 'Com estas palavras em kikongo, o Eterno jurou sustentá-lo para sempre.'], APPEL),
  Q('appel', ['À quel prophète de la Bible la préface de « Mon Appel » le compare-t-elle ?', 'To which prophet of the Bible does the preface of “Mon Appel” compare him?', 'A que profeta da Bíblia o prefácio de «Mon Appel» o compara?'],
    [['Jérémie, consacré avant sa naissance', 'Jeremiah, consecrated before his birth', 'Jeremias, consagrado antes do seu nascimento'], ['Jonas, qui a fui', 'Jonah, who fled', 'Jonas, que fugiu'], ['Balaam', 'Balaam', 'Balaão']],
    ['« Élu et consacré pour une mission divine avant sa naissance, comme le fut le prophète Jérémie (Jr 1 : 5). »', '“Chosen and consecrated for a divine mission before his birth, as the prophet Jeremiah was (Jer 1:5).”', '«Eleito e consagrado para uma missão divina antes do seu nascimento, como o profeta Jeremias (Jr 1:5).»'], APPEL),
  Q('appel', ['Quand le livre « Mon Appel » a-t-il été publié ?', 'When was the book “Mon Appel” published?', 'Quando foi publicado o livro «Mon Appel»?'],
    [['En juillet 2010', 'In July 2010', 'Em julho de 2010'], ['En 1955', 'In 1955', 'Em 1955'], ['En 1980', 'In 1980', 'Em 1980']],
    ['Il raconte les faits vécus du 8 mars 1955 au début de 1956, avec une préface de la Commission scientifique de l’EBNM.', 'It tells what he lived from 8 March 1955 to early 1956, with a preface by the EBNM Scientific Commission.', 'Conta o que viveu de 8 de março de 1955 ao início de 1956, com prefácio da Comissão científica da EBNM.'], APPEL),
];

export const ORACLE_QUESTIONS: DuelQuestion[] = [
  Q('oracle', ['Que dit l’Oracle ?', 'What does the Oracle say?', 'O que diz o Oráculo?'],
    [['« Quels que soient les miracles qu’il opère, un homme ne peut être Dieu »', '“Whatever miracles he performs, a man cannot be God”', '«Sejam quais forem os milagres que realize, um homem não pode ser Deus»'], ['« Celui qui fait des miracles est Dieu »', '“Whoever performs miracles is God”', '«Quem faz milagres é Deus»'], ['« Le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac est Dieu »', '“The Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac is God”', '«O Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac é Deus»']],
    [`L’Éternel a adressé cet oracle au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac.`, `The Eternal gave this oracle to ${PE}.`, `O Eterno deu este oráculo ao Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac.`], ORACLE),
  Q('oracle', ['En quelle année l’Éternel a-t-il donné l’Oracle ?', 'In which year did the Eternal give the Oracle?', 'Em que ano o Eterno deu o Oráculo?'],
    [['Le 15 avril 2003', '15 April 2003', '15 de abril de 2003'], ['Le 12 avril 1958', '12 April 1958', '12 de abril de 1958'], ['Le 8 mars 1955', '8 March 1955', '8 de março de 1955']],
    ['Le 15 avril est un jour saint dans l’Église.', '15 April is a holy day in the Church.', 'O 15 de abril é um dia santo na Igreja.'], ORACLE),
  Q('oracle', ['Comment s’appelle la fête du 15 avril ?', 'What is the feast of 15 April called?', 'Como se chama a festa de 15 de abril?'],
    [['La Fête de la Délivrance', 'The Feast of Deliverance', 'A Festa da Libertação'], ['La Fête de la Moisson', 'The Harvest Feast', 'A Festa da Colheita'], ['La Fête de la Reconnaissance juridique', 'The Feast of Legal Recognition', 'A Festa do Reconhecimento jurídico']],
    ['Par l’Oracle, l’Église a été délivrée du culte des dieux étrangers.', 'Through the Oracle, the Church was delivered from the worship of foreign gods.', 'Pelo Oráculo, a Igreja foi libertada do culto dos deuses estrangeiros.'], ORACLE),
  Q('oracle', ['Combien de jours après le 15 avril célèbre-t-on la Fête de l’Alliance ?', 'How many days after 15 April is the Feast of the Covenant celebrated?', 'Quantos dias depois de 15 de abril se celebra a Festa da Aliança?'],
    [['50 jours', '50 days', '50 dias'], ['7 jours', '7 days', '7 dias'], ['100 jours', '100 days', '100 dias']],
    ['La Fête de l’Alliance suit la Fête de la Délivrance 50 jours après.', 'The Feast of the Covenant follows the Feast of Deliverance 50 days later.', 'A Festa da Aliança segue-se à Festa da Libertação 50 dias depois.'], ORACLE),
  Q('oracle', ['Comme pour quel prophète de la Bible l’Éternel a-t-il ordonné de proclamer l’Oracle ?', 'Like which prophet was he commanded to proclaim the Oracle?', 'Como a que profeta o Eterno ordenou proclamar o Oráculo?'],
    [['Ésaïe', 'Isaiah', 'Isaías'], ['Élie', 'Elijah', 'Elias'], ['Daniel', 'Daniel', 'Daniel']],
    ['Comme il le recommanda au prophète Ésaïe (Ésaïe 8 : 11-16).', 'As he commanded the prophet Isaiah (Isaiah 8:11-16).', 'Como o recomendou ao profeta Isaías (Isaías 8:11-16).'], ORACLE),
  Q('oracle', ['L’Oracle accomplit ce qu’avait annoncé…', 'The Oracle fulfils what had been announced by…', 'O Oráculo cumpre o que tinha anunciado…'],
    [['… le KCC de 1958', '… the KCC of 1958', '… o KCC de 1958'], ['… un roi du Kongo', '… a king of Kongo', '… um rei do Kongo'], ['… un missionnaire', '… a missionary', '… um missionário']],
    ['L’Oracle annonce l’accomplissement de ce que le KCC avait prédit (Ésaïe 42 : 9).', 'The Oracle announces the fulfilment of what the KCC had foretold (Isaiah 42:9).', 'O Oráculo anuncia o cumprimento do que o KCC tinha predito (Isaías 42:9).'], ORACLE),
  Q('oracle', ['Par l’Oracle, de quoi l’Église est-elle sortie ?', 'Through the Oracle, what did the Church come out of?', 'Pelo Oráculo, de que saiu a Igreja?'],
    [['Du culte des dieux étrangers', 'The worship of foreign gods', 'Do culto dos deuses estrangeiros'], ['De la ville de Boma', 'The city of Boma', 'Da cidade de Boma'], ['De la pauvreté', 'Poverty', 'Da pobreza']],
    ['Elle ne s’attache plus qu’à l’Éternel et est entrée dans sa sainte Alliance.', 'It now holds fast to the Eternal alone and has entered his holy Covenant.', 'Apega-se agora só ao Eterno e entrou na sua santa Aliança.'], ORACLE),
  Q('oracle', ['Avec l’Oracle, qu’a compris l’Église sur la Bible du Serment ?', 'With the Oracle, what did the Church understand about the Bible of the Oath?', 'Com o Oráculo, o que compreendeu a Igreja sobre a Bíblia do Juramento?'],
    [['Que cette Bible est la Torah', 'That this Bible is the Torah', 'Que esta Bíblia é a Torá'], ['Qu’il faut une nouvelle Bible', 'That a new Bible is needed', 'Que é preciso uma nova Bíblia'], ['Que la Bible n’est plus utile', 'That the Bible is no longer useful', 'Que a Bíblia já não é útil']],
    ['Le Serment demande de ne prêcher que la vérité de la Bible ; avec l’Oracle, l’Église a compris que c’est la Torah.', 'The Oath asks to preach only the truth of the Bible; with the Oracle, the Church understood that it is the Torah.', 'O Juramento pede que se pregue só a verdade da Bíblia; com o Oráculo, a Igreja compreendeu que é a Torá.'], SERMENT),
  Q('oracle', ['Lequel de ces mots est un attribut de l’Éternel ?', 'Which of these words is an attribute of the Eternal?', 'Qual destas palavras é um atributo do Eterno?'],
    [['Immatériel', 'Immaterial', 'Imaterial'], ['Visible', 'Visible', 'Visível'], ['Mortel', 'Mortal', 'Mortal']],
    ['L’Éternel est Créateur, Invisible, Immatériel, Incomparable, sans image ni représentation.', 'The Eternal is Creator, Invisible, Immaterial, Incomparable, without image or likeness.', 'O Eterno é Criador, Invisível, Imaterial, Incomparável, sem imagem nem representação.'], ORACLE),
  Q('oracle', ['Quel livre sur l’Oracle le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac a-t-il publié en 2005 ?', 'Which book on the Oracle did the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac publish in 2005?', 'Que livro sobre o Oráculo publicou o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac em 2005?'],
    [['« L’Éternel Dieu et le Salut de l’Humanité, Oracle »', '“L’Éternel Dieu et le Salut de l’Humanité, Oracle”', '«L’Éternel Dieu et le Salut de l’Humanité, Oracle»'], ['« Le livre des rêves »', '“The book of dreams”', '«O livro dos sonhos»'], ['« Les secrets de Boma »', '“The secrets of Boma”', '«Os segredos de Boma»']],
    [`Avant « Mon Appel » (2010), ${PF} a publié ce livre en 2005.`, `Before “Mon Appel” (2010), ${PE} published this book in 2005.`, `Antes de «Mon Appel» (2010), ${PP} publicou este livro em 2005.`], BIO),
  Q('oracle', ['Selon l’Oracle, un homme qui fait de grands miracles peut-il être Dieu ?', 'According to the Oracle, can a man who performs great miracles be God?', 'Segundo o Oráculo, um homem que faz grandes milagres pode ser Deus?'],
    [['Non, jamais', 'No, never', 'Não, nunca'], ['Oui, s’il en fait beaucoup', 'Yes, if he does many', 'Sim, se fizer muitos'], ['Oui, après sa mort', 'Yes, after his death', 'Sim, depois da sua morte']],
    ['« Quels que soient les miracles qu’il opère, un homme ne peut être Dieu. »', '“Whatever miracles he performs, a man cannot be God.”', '«Sejam quais forem os milagres que realize, um homem não pode ser Deus.»'], ORACLE),
  Q('oracle', ['Quelle croyance l’Oracle vient-il restaurer ?', 'Which belief does the Oracle come to restore?', 'Que crença o Oráculo vem restaurar?'],
    [['La croyance en un Dieu unique, Créateur du ciel et de la terre', 'Belief in one God, Creator of heaven and earth', 'A crença num Deus único, Criador do céu e da terra'], ['La croyance aux esprits des ancêtres', 'Belief in the spirits of the ancestors', 'A crença nos espíritos dos antepassados'], ['La croyance en plusieurs dieux', 'Belief in several gods', 'A crença em vários deuses']],
    ['Un Dieu unique, seul Rédempteur, que l’on doit glorifier, adorer et prier (Ésaïe 43 : 10-11 ; 45 : 20-22).', 'One God, the only Redeemer, whom we must glorify, worship and pray to (Isaiah 43:10-11; 45:20-22).', 'Um Deus único, só Redentor, que se deve glorificar, adorar e orar (Isaías 43:10-11; 45:20-22).'], ORACLE),
  Q('oracle', ['Qu’est-il arrivé au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac aussitôt après avoir reçu l’Oracle ?', 'What happened to the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac right after receiving the Oracle?', 'O que aconteceu ao Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac logo depois de receber o Oráculo?'],
    [['Son intelligence s’ouvrit sur la connaissance de l’unique vrai Dieu', 'His understanding opened to the knowledge of the only true God', 'A sua inteligência abriu-se ao conhecimento do único Deus verdadeiro'], ['Il partit en voyage en Europe', 'He left on a trip to Europe', 'Partiu de viagem para a Europa'], ['Il perdit la voix', 'He lost his voice', 'Perdeu a voz']],
    ['« Aussitôt, son intelligence s’ouvrit et il reçut la lumière sur la connaissance de l’unique vrai Dieu. »', '“At once his understanding opened and he received light on the knowledge of the only true God.”', '«Logo a sua inteligência se abriu e recebeu a luz sobre o conhecimento do único Deus verdadeiro.»'], ORACLE),
  Q('oracle', ['Pour le KCCiste, comment s’appelle notre Dieu ?', 'For the KCCist, what is our God called?', 'Para o KCCista, como se chama o nosso Deus?'],
    [['L’Éternel', 'The Eternal', 'O Eterno'], ['Le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'The Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'O Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac'], ['Nzambi a Mpungu des ancêtres', 'Nzambi a Mpungu of the ancestors', 'Nzambi a Mpungu dos antepassados']],
    ['« Je suis l’Éternel… tel est mon nom à jamais » (Exode 3 : 15).', '“I am the Eternal… this is my name forever” (Exodus 3:15).', '«Eu sou o Eterno… este é o meu nome para sempre» (Êxodo 3:15).'], DOCTRINE),
];

export const CIVIL_QUESTIONS: DuelQuestion[] = [
  Q('civil', ['Quand l’Église a-t-elle obtenu la personnalité civile ?', 'When did the Church obtain legal status?', 'Quando obteve a Igreja a personalidade civil?'],
    [['Le 30 avril 1980', '30 April 1980', 'A 30 de abril de 1980'], ['Le 8 mars 1955', '8 March 1955', 'A 8 de março de 1955'], ['Le 15 avril 2003', '15 April 2003', 'A 15 de abril de 2003']],
    ['Le 30 avril est fêté chaque année : la Fête de la Reconnaissance juridique.', '30 April is celebrated every year: the Feast of Legal Recognition.', 'O 30 de abril é celebrado todos os anos: a Festa do Reconhecimento jurídico.'], CIVIL),
  Q('civil', ['Quelle ordonnance a accordé la personnalité civile à l’Église ?', 'Which ordinance granted legal status to the Church?', 'Que decreto concedeu a personalidade civil à Igreja?'],
    [['L’ordonnance n° 128/80', 'Ordinance no. 128/80', 'O decreto n.º 128/80'], ['L’ordonnance n° 72-195', 'Ordinance no. 72-195', 'O decreto n.º 72-195'], ['La loi n° 71-012', 'Law no. 71-012', 'A lei n.º 71-012']],
    ['L’ordonnance n° 72-195 (1972) avait au contraire dissous l’Église ; la loi 71-012 portait sur l’exercice des cultes.', 'Ordinance no. 72-195 (1972) had on the contrary dissolved the Church; law 71-012 concerned the practice of worship.', 'O decreto n.º 72-195 (1972) tinha, pelo contrário, dissolvido a Igreja; a lei 71-012 era sobre o exercício dos cultos.'], CIVIL),
  Q('civil', [`Qui a conseillé au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac de demander la personnalité civile ?`, `Who advised ${PE} to apply for legal status?`, `Quem aconselhou ${PP} a pedir a personalidade civil?`],
    [['Le sociologue canadien Guy Bernard', 'The Canadian sociologist Guy Bernard', 'O sociólogo canadiano Guy Bernard'], ['Un chef coutumier de Boma', 'A customary chief of Boma', 'Um chefe tradicional de Boma'], ['Un ministre belge', 'A Belgian minister', 'Um ministro belga']],
    ['En mars 1966, à Boma : le début d’un chemin de quatorze ans.', 'In March 1966, in Boma: the start of a fourteen-year road.', 'Em março de 1966, em Boma: o início de um caminho de catorze anos.'], CIVIL),
  Q('civil', ['En quelle année la première requête a-t-elle été déposée ?', 'In which year was the first application filed?', 'Em que ano foi apresentado o primeiro pedido?'],
    [['En 1968', 'In 1968', 'Em 1968'], ['En 1990', 'In 1990', 'Em 1990'], ['En 1958', 'In 1958', 'Em 1958']],
    ['Le Ministère de la Justice suspend l’examen des dossiers, mais reconnaît de fait l’Église (lettre n° J.20).', 'The Ministry of Justice suspends the review of files but recognises the Church in practice (letter no. J.20).', 'O Ministério da Justiça suspende a análise dos processos, mas reconhece de facto a Igreja (carta n.º J.20).'], CIVIL),
  Q('civil', ['Qu’a fait l’ordonnance n° 72-195 du 28 mars 1972 ?', 'What did ordinance no. 72-195 of 28 March 1972 do?', 'O que fez o decreto n.º 72-195 de 28 de março de 1972?'],
    [['Elle a dissous l’Église, non agréée', 'It dissolved the Church, which was not approved', 'Dissolveu a Igreja, não aprovada'], ['Elle a donné un terrain à l’Église', 'It gave land to the Church', 'Deu um terreno à Igreja'], ['Elle a nommé des apôtres', 'It appointed apostles', 'Nomeou apóstolos']],
    ['L’Église a continué dans la clandestinité, jusqu’à la reconnaissance de 1980.', 'The Church carried on in secret until recognition in 1980.', 'A Igreja continuou na clandestinidade até ao reconhecimento de 1980.'], CIVIL),
  Q('civil', ['Après la dissolution de 1972, quelle promesse l’Éternel a-t-il faite au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac ?', 'After the 1972 dissolution, what promise did the Eternal make to the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac?', 'Depois da dissolução de 1972, que promessa fez o Eterno ao Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac?'],
    [['« Je vous aiderai »', '“I will help you”', '«Eu vos ajudarei»'], ['« Partez en exil »', '“Go into exile”', '«Parti para o exílio»'], ['« Arrêtez de prêcher »', '“Stop preaching”', '«Parai de pregar»']],
    ['La promesse s’est accomplie le 30 avril 1980.', 'The promise was fulfilled on 30 April 1980.', 'A promessa cumpriu-se a 30 de abril de 1980.'], CIVIL),
  Q('civil', ['Quel nom l’Église a-t-elle pris en octobre 1977 ?', 'What name did the Church take in October 1977?', 'Que nome tomou a Igreja em outubro de 1977?'],
    [['Communauté de Douze Apôtres au Zaïre (C.D.A.Z.)', 'Communauté de Douze Apôtres au Zaïre (C.D.A.Z.)', 'Communauté de Douze Apôtres au Zaïre (C.D.A.Z.)'], ['Église du Réveil', 'Church of Revival', 'Igreja do Despertar'], ['Mission de Boma', 'Boma Mission', 'Missão de Boma']],
    ['Elle s’appelait avant l’Église Universelle de Douze Apôtres ; aujourd’hui, c’est l’Église Bon Nouveau Message (KCC).', 'It was formerly the Église Universelle de Douze Apôtres; today it is the Église Bon Nouveau Message (KCC).', 'Chamava-se antes Église Universelle de Douze Apôtres; hoje é a Église Bon Nouveau Message (KCC).'], CIVIL),
  Q('civil', ['À quelle organisation l’Église a-t-elle adhéré en 1977 ?', 'Which organisation did the Church join in 1977?', 'A que organização aderiu a Igreja em 1977?'],
    [['L’Église du Christ au Zaïre', 'The Church of Christ in Zaire', 'A Igreja de Cristo no Zaire'], ['L’Église catholique', 'The Catholic Church', 'A Igreja Católica'], ['Les Nations unies', 'The United Nations', 'As Nações Unidas']],
    ['En 1994, pour affirmer son indépendance, elle s’en est détachée et a quitté le nom C.D.A.Z.', 'In 1994, to assert its independence, it left it and dropped the name C.D.A.Z.', 'Em 1994, para afirmar a sua independência, separou-se dela e deixou o nome C.D.A.Z.'], CIVIL),
  Q('civil', ['Comment s’appelait l’Église avant 1977 ?', 'What was the Church called before 1977?', 'Como se chamava a Igreja antes de 1977?'],
    [['Église Universelle de Douze Apôtres', 'Église Universelle de Douze Apôtres', 'Église Universelle de Douze Apôtres'], ['Église de Boma', 'Church of Boma', 'Igreja de Boma'], ['Mission du Manianga', 'Manianga Mission', 'Missão do Manianga']],
    ['Les sigles de l’époque : EUDA / EUDAC.', 'The acronyms of the time: EUDA / EUDAC.', 'As siglas da época: EUDA / EUDAC.'], CIVIL),
  Q('civil', ['Où a eu lieu la fête de la sortie officielle, le 20 juillet 1980 ?', 'Where was the official celebration held on 20 July 1980?', 'Onde teve lugar a festa da saída oficial, a 20 de julho de 1980?'],
    [['Au Palais du Peuple, à Kinshasa', 'At the Palais du Peuple, Kinshasa', 'No Palais du Peuple, em Kinshasa'], ['Au stade de Boma', 'At the Boma stadium', 'No estádio de Boma'], ['À Bruxelles', 'In Brussels', 'Em Bruxelas']],
    ['Une grande fête devant de nombreux invités et fidèles.', 'A great celebration before many guests and faithful.', 'Uma grande festa perante muitos convidados e fiéis.'], CIVIL),
  Q('civil', ['Combien d’années d’existence l’Église avait-elle à sa reconnaissance juridique ?', 'How many years had the Church existed when it was legally recognised?', 'Quantos anos de existência tinha a Igreja no seu reconhecimento jurídico?'],
    [['25 ans', '25 years', '25 anos'], ['10 ans', '10 years', '10 anos'], ['50 ans', '50 years', '50 anos']],
    ['De 1955 à 1980, après quatre requêtes (1968, 1972, 1976, 1979).', 'From 1955 to 1980, after four applications (1968, 1972, 1976, 1979).', 'De 1955 a 1980, depois de quatro pedidos (1968, 1972, 1976, 1979).'], BIO),
  Q('civil', ['Où le Chef de l’Église a-t-il échappé à un empoisonnement, le 17 janvier 1979 ?', 'Where did the Head of the Church survive a poisoning on 17 January 1979?', 'Onde o Chefe da Igreja escapou a um envenenamento, a 17 de janeiro de 1979?'],
    [['À Mbanza-Ngungu', 'In Mbanza-Ngungu', 'Em Mbanza-Ngungu'], ['À Matadi', 'In Matadi', 'Em Matadi'], ['À Luozi', 'In Luozi', 'Em Luozi']],
    ['L’Éternel le lui avait annoncé : il vomit le poison et en réchappa.', 'The Eternal had foretold it to him: he vomited the poison and survived.', 'O Eterno tinha-lho anunciado: vomitou o veneno e sobreviveu.'], CIVIL),
  Q('civil', ['Où l’Apôtre Suprême a-t-il été arrêté en septembre 1971 ?', 'Where was the Supreme Apostle arrested in September 1971?', 'Onde foi preso o Apóstolo Supremo em setembro de 1971?'],
    [['À Lemba (Kinshasa)', 'In Lemba (Kinshasa)', 'Em Lemba (Kinshasa)'], ['À Boma', 'In Boma', 'Em Boma'], ['À Kisangani', 'In Kisangani', 'Em Kisangani']],
    ['Au sortir du culte, sur ordre du bourgmestre de Lemba, puis libéré quelques jours plus tard.', 'Leaving the service, on the orders of the burgomaster of Lemba, then released a few days later.', 'À saída do culto, por ordem do burgomestre de Lemba, sendo libertado alguns dias depois.'], CIVIL),
  Q('civil', ['Comment s’appelle le service médical de l’Église ?', 'What is the Church’s medical service called?', 'Como se chama o serviço médico da Igreja?'],
    [['« Christ-Santé »', '“Christ-Santé”', '«Christ-Santé»'], ['« Santé pour tous »', '“Health for all”', '«Saúde para todos»'], ['« Hôpital du Peuple »', '“People’s Hospital”', '«Hospital do Povo»']],
    ['Sa réalisation la plus importante est le Centre hospitalier de Lemba, à Kinshasa.', 'Its most important achievement is the Lemba Hospital Centre in Kinshasa.', 'A sua realização mais importante é o Centro hospitalar de Lemba, em Kinshasa.'], CIVIL),
  Q('civil', ['Quelle structure pour les femmes a été créée dans l’Église en 1983 ?', 'Which structure for women was created in the Church in 1983?', 'Que estrutura para as mulheres foi criada na Igreja em 1983?'],
    [['L’AMDAESS', 'AMDAESS', 'A AMDAESS'], ['La PGM', 'PGM', 'A PGM'], ['La C.D.A.Z.', 'C.D.A.Z.', 'A C.D.A.Z.']],
    ['Action de la Maman de Douze Apôtres pour l’Épanouissement Spirituel et Social.', 'Action de la Maman de Douze Apôtres pour l’Épanouissement Spirituel et Social.', 'Action de la Maman de Douze Apôtres pour l’Épanouissement Spirituel et Social.'], CIVIL),
];

export const VIE_QUESTIONS: DuelQuestion[] = [
  Q('vie', [`Quand est né ${PF} ?`, `When was ${PE} born?`, `Quando nasceu ${PP}?`],
    [['Le 1er mars 1930', '1 March 1930', 'A 1 de março de 1930'], ['Le 8 mars 1955', '8 March 1955', 'A 8 de março de 1955'], ['Le 30 avril 1945', '30 April 1945', 'A 30 de abril de 1945']],
    ['Le 1er mars est un jour de fête dans l’Église.', '1 March is a feast day in the Church.', 'O 1 de março é dia de festa na Igreja.'], BIO),
  Q('vie', [`Dans quel village est né ${PF} ?`, `In which village was ${PE} born?`, `Em que aldeia nasceu ${PP}?`],
    [['Makaba (territoire de Luozi)', 'Makaba (Luozi territory)', 'Makaba (território de Luozi)'], ['Kinshasa', 'Kinshasa', 'Kinshasa'], ['Soyo', 'Soyo', 'Soyo']],
    ['Makaba, secteur de Kinkenge, territoire de Luozi (Bas-Congo, aujourd’hui Kongo-Central).', 'Makaba, Kinkenge sector, Luozi territory (Bas-Congo, now Kongo-Central).', 'Makaba, setor de Kinkenge, território de Luozi (Baixo Congo, hoje Kongo-Central).'], BIO),
  Q('vie', [`Quel métier exerçait ${PF} avant de tout quitter pour l’Église ?`, `What job did ${PE} do before leaving everything for the Church?`, `Que profissão exercia ${PP} antes de deixar tudo pela Igreja?`],
    [['Secrétaire sténodactylographe', 'Shorthand secretary', 'Secretário estenodactilógrafo'], ['Pêcheur', 'Fisherman', 'Pescador'], ['Militaire', 'Soldier', 'Militar']],
    ['Il travaillait à la Société congolaise de surveillance (l’actuel OCC), à Boma.', 'He worked at the Société congolaise de surveillance (today’s OCC), in Boma.', 'Trabalhava na Société congolaise de surveillance (a atual OCC), em Boma.'], BIO),
  Q('vie', ['Quand le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac s’est-il consacré entièrement à l’Église ?', 'When did the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac devote himself entirely to the Church?', 'Quando se dedicou o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac inteiramente à Igreja?'],
    [['Le 27 février 1968', '27 February 1968', 'A 27 de fevereiro de 1968'], ['Le 1er janvier 1990', '1 January 1990', 'A 1 de janeiro de 1990'], ['Le 12 avril 1958', '12 April 1958', 'A 12 de abril de 1958']],
    ['Il devient alors Fondateur visible, Chef Spirituel et Représentant légal.', 'He then becomes visible Founder, Spiritual Leader and Legal Representative.', 'Torna-se então Fundador visível, Chefe Espiritual e Representante legal.'], BIO),
  Q('vie', [`Quand et où les signes KCC sont-ils apparus au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac ?`, `When and where did the KCC signs appear to ${PE}?`, `Quando e onde os sinais KCC apareceram ao Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac?`],
    [['Le 12 avril 1958, à Boma', '12 April 1958, in Boma', 'A 12 de abril de 1958, em Boma'], ['Le 8 mars 1955, à Kinshasa', '8 March 1955, in Kinshasa', 'A 8 de março de 1955, em Kinshasa'], ['En 1980, à Matadi', 'In 1980, in Matadi', 'Em 1980, em Matadi']],
    ['Dans la soirée, dans sa chambre : le ciel s’ouvrit et trois signes écrits en or apparurent.', 'In the evening, in his room: the sky opened and three signs written in gold appeared.', 'À noite, no seu quarto: o céu abriu-se e apareceram três sinais escritos em ouro.'], DOCTRINE),
  Q('vie', ['Dans quelle région le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac a-t-il mené sa mission de 1958 à 1962 ?', 'In which region did the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac carry out his mission from 1958 to 1962?', 'Em que região realizou o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac a sua missão de 1958 a 1962?'],
    [['Le Manianga', 'Manianga', 'O Manianga'], ['Le Katanga', 'Katanga', 'O Katanga'], ['L’Équateur', 'Équateur', 'O Equador']],
    ['Mission religieuse dans le Manianga, après l’apparition du KCC.', 'Religious mission in Manianga, after the appearance of the KCC.', 'Missão religiosa no Manianga, depois da aparição do KCC.'], BIO),
  Q('vie', ['Que veut dire « Tata Nkulutu », le nom donné au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac à Matadi en 1964 ?', 'What does “Tata Nkulutu”, the name given to the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac in Matadi in 1964, mean?', 'O que quer dizer «Tata Nkulutu», o nome dado ao Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac em Matadi em 1964?'],
    [['L’aîné de tous ceux qui croiraient par son enseignement', 'The elder of all who would believe through his teaching', 'O mais velho de todos os que creriam pelo seu ensino'], ['Le roi du Kongo', 'The king of Kongo', 'O rei do Kongo'], ['Le guérisseur', 'The healer', 'O curandeiro']],
    ['Lors d’une assemblée à Matadi, l’Éternel inspira qu’on l’appelle ainsi.', 'At an assembly in Matadi, the Eternal inspired that he be called so.', 'Numa assembleia em Matadi, o Eterno inspirou que fosse assim chamado.'], t(['Livre « Le KCCisme »', 'Book “Le KCCisme”', 'Livro «Le KCCisme»'])),
  Q('vie', ['Avec quel apôtre le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac a-t-il chanté le cantique du Serment en 1966 ?', 'With which apostle did the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac sing the hymn of the Oath in 1966?', 'Com que apóstolo cantou o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac o hino do Juramento em 1966?'],
    [['L’Apôtre UNKEBA', 'Apostle UNKEBA', 'O Apóstolo UNKEBA'], ['L’Apôtre Pierre', 'Apostle Peter', 'O Apóstolo Pedro'], ['Aucun, il était seul', 'None, he was alone', 'Nenhum, estava sozinho']],
    ['Il chanta, les larmes aux yeux, au lieu de céder et de changer sa manière de prêcher.', 'He sang with tears in his eyes, instead of giving in and changing the way he preached.', 'Cantou com lágrimas nos olhos, em vez de ceder e mudar a sua maneira de pregar.'], SERMENT),
  Q('vie', ['Qui a enseigné au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac le cantique du Serment ?', 'Who taught the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac the hymn of the Oath?', 'Quem ensinou ao Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac o hino do Juramento?'],
    [['Un groupe d’anges', 'A group of angels', 'Um grupo de anjos'], ['Un missionnaire', 'A missionary', 'Um missionário'], ['Une chorale de Boma', 'A choir from Boma', 'Um coro de Boma']],
    ['La même nuit, le ciel réagit : un groupe d’anges vint lui enseigner ce cantique.', 'That same night heaven responded: a group of angels came to teach him this hymn.', 'Na mesma noite, o céu reagiu: um grupo de anjos veio ensinar-lhe este hino.'], SERMENT),
  Q('vie', ['Devant combien de personnes le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac devait-il renoncer à sa prédication en 1966 ?', 'Before how many people was the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac supposed to renounce his preaching in 1966?', 'Diante de quantas pessoas devia o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac renunciar à sua pregação em 1966?'],
    [['Plus de 500 personnes', 'More than 500 people', 'Mais de 500 pessoas'], ['10 personnes', '10 people', '10 pessoas'], ['50 000 personnes', '50,000 people', '50 000 pessoas']],
    ['Au lieu de jurer de changer, il chanta le Serment : ne prêcher que la vérité de la Bible.', 'Instead of swearing to change, he sang the Oath: to preach only the truth of the Bible.', 'Em vez de jurar mudar, cantou o Juramento: pregar só a verdade da Bíblia.'], SERMENT),
  Q('vie', [`À son appel, à quelle Église appartenait ${PF} ?`, `At his calling, which Church did ${PE} belong to?`, `No seu chamamento, a que Igreja pertencia ${PP}?`],
    [['À aucune Église', 'To no Church', 'A nenhuma Igreja'], ['À l’Église catholique', 'To the Catholic Church', 'À Igreja Católica'], ['À une Église de Kinshasa', 'To a Church in Kinshasa', 'A uma Igreja de Kinshasa']],
    ['Comme tous ceux que l’Éternel appelle, il résista d’abord, puis dut accepter.', 'Like all whom the Eternal calls, he resisted at first, then had to accept.', 'Como todos os que o Eterno chama, resistiu primeiro e depois teve de aceitar.'], DOCTRINE),
  Q('vie', [`${PF.charAt(0).toUpperCase()}${PF.slice(1)} s’est-il proclamé lui-même Prophète ?`, `Did ${PE} proclaim himself a Prophet?`, `${PP.charAt(0).toUpperCase()}${PP.slice(1)} proclamou-se a si mesmo Profeta?`],
    [['Non : sa vie et son œuvre l’ont fait reconnaître', 'No: his life and work made him recognised', 'Não: a sua vida e a sua obra fizeram-no reconhecer'], ['Oui, dès son enfance', 'Yes, from childhood', 'Sim, desde a infância'], ['Oui, à la radio', 'Yes, on the radio', 'Sim, na rádio']],
    ['Il savait qu’il était Prophète mais ne s’est jamais proclamé comme tel (Ésaïe 42 : 1).', 'He knew he was a Prophet but never proclaimed himself as such (Isaiah 42:1).', 'Sabia que era Profeta, mas nunca se proclamou como tal (Isaías 42:1).'], DOCTRINE),
  Q('vie', ['En vision, contre quelles bêtes le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac a-t-il combattu et vaincu ?', 'In visions, which beasts did the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac fight and defeat?', 'Em visão, contra que animais combateu e venceu o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac?'],
    [['Des buffles, des boas et des chiens méchants', 'Buffaloes, boas and vicious dogs', 'Búfalos, jiboias e cães ferozes'], ['Des lions et des aigles', 'Lions and eagles', 'Leões e águias'], ['Des crocodiles', 'Crocodiles', 'Crocodilos']],
    ['Ce sont les difficultés et les victoires qui l’attendaient dans son ministère.', 'These were the difficulties and victories awaiting him in his ministry.', 'São as dificuldades e as vitórias que o esperavam no seu ministério.'], RECITS),
  Q('vie', ['Dans quel pays le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac a-t-il suivi un séminaire international d’agriculture moderne en 1989 ?', 'In which country did the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac attend an international seminar on modern agriculture in 1989?', 'Em que país o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac frequentou um seminário internacional de agricultura moderna em 1989?'],
    [['En Israël', 'In Israel', 'Em Israel'], ['Au Brésil', 'In Brazil', 'No Brasil'], ['En Chine', 'In China', 'Na China']],
    ['Ses missions l’ont aussi conduit en Europe, en Angola, en Amérique du Nord et en Afrique du Sud.', 'His missions also took him to Europe, Angola, North America and South Africa.', 'As suas missões levaram-no também à Europa, a Angola, à América do Norte e à África do Sul.'], BIO),
  Q('vie', ['Pour quel anniversaire le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac a-t-il fait sa tournée au Bas-Congo en 2012 ?', 'For which anniversary did the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac make his tour of Bas-Congo in 2012?', 'Para que aniversário fez o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac a sua digressão no Baixo Congo em 2012?'],
    [['Le 32e anniversaire de la personnalité civile', 'The 32nd anniversary of legal status', 'O 32.º aniversário da personalidade civil'], ['Ses 50 ans de mariage', 'His 50th wedding anniversary', 'Os seus 50 anos de casamento'], ['Les 10 ans de l’Oracle', 'The 10th anniversary of the Oracle', 'Os 10 anos do Oráculo']],
    ['Du 28 avril au 12 mai 2012 : Inkisi, Mbanza-Ngungu, Lukala, Kimpese, Kenge, Matadi, Boma et Nlemba.', 'From 28 April to 12 May 2012: Inkisi, Mbanza-Ngungu, Lukala, Kimpese, Kenge, Matadi, Boma and Nlemba.', 'De 28 de abril a 12 de maio de 2012: Inkisi, Mbanza-Ngungu, Lukala, Kimpese, Kenge, Matadi, Boma e Nlemba.'], TOURNEE),
];
