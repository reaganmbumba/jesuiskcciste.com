/**
 * Jeu « Un seul Dieu : l’Éternel » (/jeux/un-seul-dieu) : cartes à retourner,
 * une question sur l’unicité de Dieu derrière chaque carte.
 *
 * Les questions viennent des textes déjà publiés sur le site : l’Oracle du
 * 15 avril 2003 et les attributs de l’Éternel (src/content/doctrine.ts), le
 * Catéchisme (catechisme.ts), la liturgie des Actes d’Alliance (liturgie.ts),
 * le parcours néophyte, l’exposé « Pourquoi les KCCistes ne fêtent pas Noël ? »
 * et le livre « Le KCCiste face à Noël » (versets de la Bible du Rabbinat).
 * Aucune doctrine nouvelle.
 *
 * Dans chaque question, la PREMIÈRE réponse est la bonne : la page les mélange.
 */
import type { Tri } from '@/i18n';

const l = (fr: string, en: string, pt: string): Tri => ({ fr, en, pt });

export type UniciteTheme = 'un' | 'oracle' | 'parole' | 'noel' | 'alliance';

export interface UniciteQuestion {
  theme: UniciteTheme;
  q: Tri;
  options: Tri[];
  explain: Tri;
  /** Référence du verset ou du texte officiel. */
  ref: Tri;
}

export const UNICITE_THEMES: Record<UniciteTheme, Tri> = {
  un: l('L’Éternel est Un', 'The Eternal is One', 'O Eterno é Um'),
  oracle: l('L’Oracle', 'The Oracle', 'O Oráculo'),
  parole: l('La Parole', 'The Word', 'A Palavra'),
  noel: l('Le 25 décembre', '25 December', '25 de dezembro'),
  alliance: l('L’Alliance', 'The Covenant', 'A Aliança'),
};

export const UNICITE_QUESTIONS: UniciteQuestion[] = [
  // — L’Éternel est Un —
  {
    theme: 'un',
    q: l('Comment s’appelle notre Dieu ?', 'What is our God called?', 'Como se chama o nosso Deus?'),
    options: [l('L’Éternel, Yawe', 'The Eternal, Yahweh', 'O Eterno, Yahweh'), l('Le Prophète', 'The Prophet', 'O Profeta'), l('Les ancêtres', 'The ancestors', 'Os antepassados')],
    explain: l('Notre Dieu s’appelle l’Éternel (Yawe). De lui découle toute vie.', 'Our God is called the Eternal (Yahweh). From him all life flows.', 'O nosso Deus chama-se o Eterno (Yahweh). Dele brota toda a vida.'),
    ref: l('Exode 3 : 13-15 · Catéchisme', 'Exodus 3:13-15 · Catechism', 'Êxodo 3:13-15 · Catecismo'),
  },
  {
    theme: 'un',
    q: l('« Écoute, Israël : l’Éternel est notre Dieu, l’Éternel est… »', '“Hear, O Israel: the Eternal is our God, the Eternal is…”', '«Ouve, Israel: o Eterno é o nosso Deus, o Eterno é…»'),
    options: [l('… un !', '… one!', '… um!'), l('… trois !', '… three!', '… três!'), l('… le premier des dieux !', '… the first of the gods!', '… o primeiro dos deuses!')],
    explain: l('C’est la grande déclaration de l’unicité de Dieu, que le KCCiste répète à la Première Onction.', 'This is the great declaration of the oneness of God, which the KCCist repeats at the First Anointing.', 'É a grande declaração da unicidade de Deus, que o KCCista repete na Primeira Unção.'),
    ref: l('Deutéronome 6 : 4', 'Deuteronomy 6:4', 'Deuteronómio 6:4'),
  },
  {
    theme: 'un',
    q: l('Que veut dire « Il est Un » ?', 'What does “He is One” mean?', 'O que quer dizer «Ele é Um»?'),
    options: [
      l('À côté de l’Éternel, il n’y en a point d’autre et rien ne lui ressemble', 'Beside the Eternal there is no other and nothing is like him', 'Ao lado do Eterno não há outro e nada se lhe compara'),
      l('Il est le chef de plusieurs dieux', 'He is the head of several gods', 'É o chefe de vários deuses'),
      l('Il est un parmi trois personnes', 'He is one among three persons', 'É um entre três pessoas'),
    ],
    explain: l('À côté de l’Éternel, il n’y en a point d’autre et rien ne lui ressemble. Lui seul peut tout sur tout.', 'Beside the Eternal there is no other and nothing is like him. He alone has power over all things.', 'Ao lado do Eterno não há outro e nada se lhe compara. Só ele tem poder sobre tudo.'),
    ref: l('Catéchisme, la première croyance', 'Catechism, the first belief', 'Catecismo, a primeira crença'),
  },
  {
    theme: 'un',
    q: l('L’Éternel est-il fait de plusieurs personnes ?', 'Is the Eternal made of several persons?', 'O Eterno é feito de várias pessoas?'),
    options: [
      l('Non : il n’est pas une unité composite, il est Un', 'No: he is not a composite unity, he is One', 'Não: não é uma unidade composta, é Um'),
      l('Oui : il est le Père, le Fils et l’Esprit', 'Yes: he is the Father, the Son and the Spirit', 'Sim: é o Pai, o Filho e o Espírito'),
      l('Oui : il a une épouse et des enfants', 'Yes: he has a wife and children', 'Sim: tem uma esposa e filhos'),
    ],
    explain: l('« De par son essence, l’Éternel n’est pas une unité composite. Il est Un. » Il n’a ni fils de sa nature, ni mère.', '“By his essence, the Eternal is not a composite unity. He is One.” He has no son of his nature and no mother.', '«Pela sua essência, o Eterno não é uma unidade composta. Ele é Um.» Não tem filho da sua natureza nem mãe.'),
    ref: l('Le KCCisme, § 3.2.1', 'Le KCCisme, § 3.2.1', 'Le KCCisme, § 3.2.1'),
  },
  {
    theme: 'un',
    q: l('Lequel de ces mots est un attribut de l’Éternel ?', 'Which of these words is an attribute of the Eternal?', 'Qual destas palavras é um atributo do Eterno?'),
    options: [l('Invisible', 'Invisible', 'Invisível'), l('Mortel', 'Mortal', 'Mortal'), l('Né d’une femme', 'Born of a woman', 'Nascido de uma mulher')],
    explain: l('L’Éternel est Créateur, Invisible, Immatériel, Incomparable, sans image ni représentation, Éternel et Un.', 'The Eternal is Creator, Invisible, Immaterial, Incomparable, without image or likeness, Eternal and One.', 'O Eterno é Criador, Invisível, Imaterial, Incomparável, sem imagem nem representação, Eterno e Um.'),
    ref: l('Les attributs de l’Éternel', 'The attributes of the Eternal', 'Os atributos do Eterno'),
  },
  {
    theme: 'un',
    q: l('L’Éternel peut-il changer, par exemple devenir un homme ?', 'Can the Eternal change, for example become a man?', 'O Eterno pode mudar, por exemplo tornar-se homem?'),
    options: [l('Non, il est Immuable', 'No, he is Unchanging', 'Não, é Imutável'), l('Oui, une fois par an', 'Yes, once a year', 'Sim, uma vez por ano'), l('Oui, quand il le décide', 'Yes, whenever he decides', 'Sim, quando decide')],
    explain: l('Parmi les attributs de l’Éternel : Immuable, Éternel, Immatériel. Il ne prend pas la forme d’une créature.', 'Among the attributes of the Eternal: Unchanging, Eternal, Immaterial. He does not take the form of a creature.', 'Entre os atributos do Eterno: Imutável, Eterno, Imaterial. Não toma a forma de uma criatura.'),
    ref: l('Les attributs de l’Éternel', 'The attributes of the Eternal', 'Os atributos do Eterno'),
  },
  {
    theme: 'un',
    q: l('« Ne remplis-je pas, moi, les cieux et la terre ? » Quel attribut ce verset montre-t-il ?', '“Do not I fill heaven and earth?” Which attribute does this verse show?', '«Porventura não encho eu os céus e a terra?» Que atributo mostra este versículo?'),
    options: [l('Omniprésent : il est partout au même moment', 'Ever-present: he is everywhere at the same time', 'Omnipresente: está em toda a parte ao mesmo tempo'), l('Petit et caché', 'Small and hidden', 'Pequeno e escondido'), l('Présent seulement au temple', 'Present only in the temple', 'Presente só no templo')],
    explain: l('Le Dieu qui remplit les cieux et la terre ne se réduit pas au corps d’un petit enfant.', 'The God who fills heaven and earth does not shrink into the body of a little child.', 'O Deus que enche os céus e a terra não se reduz ao corpo de uma criancinha.'),
    ref: l('Jérémie 23 : 23-24', 'Jeremiah 23:23-24', 'Jeremias 23:23-24'),
  },
  {
    theme: 'un',
    q: l('Comment peut-on comprendre l’Éternel ?', 'How can we understand the Eternal?', 'Como se pode compreender o Eterno?'),
    options: [l('À travers ses attributs', 'Through his attributes', 'Através dos seus atributos'), l('Par une statue ou une image', 'Through a statue or an image', 'Através de uma estátua ou imagem'), l('Par une crèche', 'Through a nativity scene', 'Através de um presépio')],
    explain: l('On comprend l’Éternel à travers ses attributs : il est sans image ni représentation.', 'We understand the Eternal through his attributes: he has no image or likeness.', 'Compreende-se o Eterno através dos seus atributos: não tem imagem nem representação.'),
    ref: l('Catéchisme', 'Catechism', 'Catecismo'),
  },

  // — L’Oracle —
  {
    theme: 'oracle',
    q: l('Complétez l’Oracle : « Quels que soient les miracles qu’il opère, un homme ne peut être… »', 'Complete the Oracle: “Whatever miracles he performs, a man cannot be…”', 'Complete o Oráculo: «Sejam quais forem os milagres que realize, um homem não pode ser…»'),
    options: [l('… Dieu. »', '… God.”', '… Deus.»'), l('… roi. »', '… king.”', '… rei.»'), l('… prophète. »', '… a prophet.”', '… profeta.»')],
    explain: l('« Quels que soient les miracles qu’il opère, un homme ne peut être Dieu. »', '“Whatever miracles he performs, a man cannot be God.”', '«Sejam quais forem os milagres que realize, um homem não pode ser Deus.»'),
    ref: l('L’Oracle du 15 avril 2003', 'The Oracle of 15 April 2003', 'O Oráculo de 15 de abril de 2003'),
  },
  {
    theme: 'oracle',
    q: l('Quand l’Éternel a-t-il donné l’Oracle ?', 'When did the Eternal give the Oracle?', 'Quando deu o Eterno o Oráculo?'),
    options: [l('Le 15 avril 2003', '15 April 2003', '15 de abril de 2003'), l('Le 25 décembre 2003', '25 December 2003', '25 de dezembro de 2003'), l('Le 1er mars 1930', '1 March 1930', '1 de março de 1930')],
    explain: l('Le 15 avril 2003. Le 15 avril est la fête de la Délivrance, une journée sainte.', '15 April 2003. 15 April is the Feast of Deliverance, a holy day.', '15 de abril de 2003. O 15 de abril é a festa da Libertação, um dia santo.'),
    ref: l('Catéchisme', 'Catechism', 'Catecismo'),
  },
  {
    theme: 'oracle',
    q: l('À qui l’Éternel a-t-il adressé l’Oracle ?', 'To whom did the Eternal give the Oracle?', 'A quem dirigiu o Eterno o Oráculo?'),
    options: [
      l('Au Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'To the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac', 'Ao Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac'),
      l('À un roi de Rome', 'To a king of Rome', 'A um rei de Roma'),
      l('À un sage d’Orient', 'To a wise man from the East', 'A um sábio do Oriente'),
    ],
    explain: l('L’Éternel l’adressa à son Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac : aussitôt, il reçut la lumière sur la connaissance de l’unique vrai Dieu.', 'The Eternal gave it to his Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac: at once he received light on the knowledge of the only true God.', 'O Eterno dirigiu-o ao seu Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac: logo recebeu a luz sobre o conhecimento do único Deus verdadeiro.'),
    ref: l('Doctrine, l’Oracle', 'Doctrine, the Oracle', 'Doutrina, o Oráculo'),
  },
  {
    theme: 'oracle',
    q: l('Que veut l’Éternel Dieu dans cet Oracle ?', 'What does the Eternal God want in this Oracle?', 'O que quer o Eterno Deus neste Oráculo?'),
    options: [
      l('Se présenter comme l’unique vrai Dieu à prier, servir, glorifier et vénérer', 'To present himself as the only true God to pray to, serve, glorify and worship', 'Apresentar-se como o único Deus verdadeiro a quem orar, servir, glorificar e adorar'),
      l('Annoncer une nouvelle fête de décembre', 'To announce a new December feast', 'Anunciar uma nova festa de dezembro'),
      l('Demander des sacrifices d’animaux', 'To ask for animal sacrifices', 'Pedir sacrifícios de animais'),
    ],
    explain: l('L’Éternel s’est présenté comme l’unique vrai Dieu à prier, servir, glorifier et vénérer.', 'The Eternal presented himself as the only true God to pray to, serve, glorify and worship.', 'O Eterno apresentou-se como o único Deus verdadeiro a quem orar, servir, glorificar e adorar.'),
    ref: l('Catéchisme', 'Catechism', 'Catecismo'),
  },
  {
    theme: 'oracle',
    q: l('Grâce à l’Oracle, de quoi l’Église est-elle sortie ?', 'Thanks to the Oracle, what did the Church come out of?', 'Graças ao Oráculo, de que saiu a Igreja?'),
    options: [l('Du culte des dieux étrangers', 'The worship of foreign gods', 'Do culto dos deuses estrangeiros'), l('De la ville de Matadi', 'The city of Matadi', 'Da cidade de Matadi'), l('De la prière', 'Prayer', 'Da oração')],
    explain: l('Par l’Oracle, l’Église est sortie du culte des dieux étrangers pour ne s’attacher qu’à l’Éternel et entrer dans sa sainte Alliance.', 'Through the Oracle, the Church came out of the worship of foreign gods to hold fast to the Eternal alone and enter his holy Covenant.', 'Pelo Oráculo, a Igreja saiu do culto dos deuses estrangeiros para se apegar só ao Eterno e entrar na sua santa Aliança.'),
    ref: l('Ésaïe 8 : 11-16 · Doctrine', 'Isaiah 8:11-16 · Doctrine', 'Isaías 8:11-16 · Doutrina'),
  },
  {
    theme: 'oracle',
    q: l('Quel est le premier objectif de l’Église Bon Nouveau Message (KCC) ?', 'What is the first aim of the Église Bon Nouveau Message (KCC)?', 'Qual é o primeiro objetivo da Église Bon Nouveau Message (KCC)?'),
    options: [l('Révéler à l’humanité l’unique vrai Dieu, l’Éternel', 'To reveal to humanity the only true God, the Eternal', 'Revelar à humanidade o único Deus verdadeiro, o Eterno'), l('Construire de grands temples', 'To build large temples', 'Construir grandes templos'), l('Organiser des fêtes', 'To organise festivities', 'Organizar festas')],
    explain: l('Les cinq objectifs de l’Église commencent par : révéler à l’humanité l’unique vrai Dieu, l’Éternel.', 'The five aims of the Church begin with: to reveal to humanity the only true God, the Eternal.', 'Os cinco objetivos da Igreja começam por: revelar à humanidade o único Deus verdadeiro, o Eterno.'),
    ref: l('Doctrine, les objectifs', 'Doctrine, the aims', 'Doutrina, os objetivos'),
  },
  {
    theme: 'oracle',
    q: l('Pourquoi l’Église est-elle « une » ?', 'Why is the Church “one”?', 'Porque é a Igreja «una»?'),
    options: [l('Parce que son fondateur invisible, l’Éternel, est un', 'Because its invisible founder, the Eternal, is one', 'Porque o seu fundador invisível, o Eterno, é um'), l('Parce qu’elle n’a qu’un temple', 'Because it has only one temple', 'Porque tem um só templo'), l('Parce qu’elle a un seul chant', 'Because it has a single song', 'Porque tem um só cântico')],
    explain: l('Une, parce que son fondateur invisible, l’Éternel, est un et que son fondateur visible est un.', 'One, because its invisible founder, the Eternal, is one and its visible founder is one.', 'Una, porque o seu fundador invisível, o Eterno, é um e o seu fundador visível é um.'),
    ref: l('Catéchisme', 'Catechism', 'Catecismo'),
  },

  // — La Parole —
  {
    theme: 'parole',
    q: l('« Dieu n’est pas un mortel, pour mentir, ni un fils d’Adam… » Que nous apprend ce verset ?', '“God is not a man, that he should lie; neither the son of man…” What does this verse teach us?', '«Deus não é homem, para que minta; nem filho do homem…» O que nos ensina este versículo?'),
    options: [l('Dieu n’est pas un être humain', 'God is not a human being', 'Deus não é um ser humano'), l('Dieu est né d’Adam', 'God was born of Adam', 'Deus nasceu de Adão'), l('Dieu ment parfois', 'God sometimes lies', 'Deus às vezes mente')],
    explain: l('Un « fils d’Adam », c’est un être humain né d’une femme. La Parole dit clairement que Dieu n’en est pas un.', 'A “son of man” is a human being born of a woman. The Word clearly says that God is not one.', 'Um «filho do homem» é um ser humano nascido de mulher. A Palavra diz claramente que Deus não o é.'),
    ref: l('Nombres 23 : 19', 'Numbers 23:19', 'Números 23:19'),
  },
  {
    theme: 'parole',
    q: l('Un homme peut-il voir l’Éternel et vivre ?', 'Can a man see the Eternal and live?', 'Pode um homem ver o Eterno e viver?'),
    options: [l('Non : « nul homme ne peut me voir, et vivre »', 'No: “there shall no man see me, and live”', 'Não: «homem nenhum verá a minha face, e viverá»'), l('Oui, dans une crèche', 'Yes, in a manger', 'Sim, num presépio'), l('Oui, tous les jours', 'Yes, every day', 'Sim, todos os dias')],
    explain: l('L’Éternel dit à Moïse : « Tu ne saurais voir ma face ; car nul homme ne peut me voir, et vivre. »', 'The Eternal said to Moses: “Thou canst not see my face: for there shall no man see me, and live.”', 'O Eterno disse a Moisés: «Não poderás ver a minha face, porquanto homem nenhum verá a minha face, e viverá.»'),
    ref: l('Exode 33 : 20', 'Exodus 33:20', 'Êxodo 33:20'),
  },
  {
    theme: 'parole',
    q: l('Au mont Sinaï, quand l’Éternel parla au peuple, qu’ont-ils vu ?', 'At Mount Sinai, when the Eternal spoke to the people, what did they see?', 'No monte Sinai, quando o Eterno falou ao povo, o que viram?'),
    options: [l('Aucune image, rien qu’une voix', 'No image, only a voice', 'Nenhuma imagem, só uma voz'), l('Un homme vêtu de blanc', 'A man dressed in white', 'Um homem vestido de branco'), l('Une statue d’or', 'A golden statue', 'Uma estátua de ouro')],
    explain: l('« Vous entendiez le son des paroles, mais vous ne perceviez aucune image, rien qu’une voix. »', '“Ye heard the voice of the words, but saw no similitude; only ye heard a voice.”', '«Ouvistes a voz das palavras, mas não vistes figura alguma; tão somente ouvistes uma voz.»'),
    ref: l('Deutéronome 4 : 12', 'Deuteronomy 4:12', 'Deuteronómio 4:12'),
  },
  {
    theme: 'parole',
    q: l('« À qui donc m’assimilerez-vous ? dit le Saint. » Quelle est la réponse ?', '“To whom then will ye liken me? saith the Holy One.” What is the answer?', '«A quem, pois, me fareis semelhante? diz o Santo.» Qual é a resposta?'),
    options: [l('À personne : il est Incomparable', 'To no one: he is Incomparable', 'A ninguém: é Incomparável'), l('À un roi puissant', 'To a mighty king', 'A um rei poderoso'), l('À un nouveau-né', 'To a newborn baby', 'A um recém-nascido')],
    explain: l('L’Éternel ne ressemble à rien de ce qu’il a créé. Il est Incomparable, semblable à aucun être.', 'The Eternal is like nothing he has created. He is Incomparable, like no other being.', 'O Eterno não se parece com nada do que criou. É Incomparável, semelhante a nenhum ser.'),
    ref: l('Ésaïe 40 : 25', 'Isaiah 40:25', 'Isaías 40:25'),
  },
  {
    theme: 'parole',
    q: l('« C’est moi, moi, l’Éternel, et en dehors de moi il n’est point de… »', '“I, even I, am the Eternal; and beside me there is no…”', '«Eu, eu sou o Eterno, e fora de mim não há…»'),
    options: [l('… sauveur. »', '… saviour.”', '… salvador.»'), l('… soleil. »', '… sun.”', '… sol.»'), l('… fête. »', '… feast.”', '… festa.»')],
    explain: l('L’Éternel seul sauve. Il a offert le salut par sa grâce, sa miséricorde et en son Nom.', 'The Eternal alone saves. He offered salvation by his grace, his mercy and in his Name.', 'Só o Eterno salva. Ofereceu a salvação pela sua graça, pela sua misericórdia e em seu Nome.'),
    ref: l('Ésaïe 43 : 11', 'Isaiah 43:11', 'Isaías 43:11'),
  },
  {
    theme: 'parole',
    q: l('« Je suis l’Éternel, c’est mon nom ! Je ne prête ma majesté à aucun autre… »', '“I am the Eternal: that is my name: and my glory will I not give…”', '«Eu sou o Eterno; este é o meu nome; a minha glória não a darei…»'),
    options: [l('L’Éternel ne partage sa gloire avec personne', 'The Eternal shares his glory with no one', 'O Eterno não partilha a sua glória com ninguém'), l('L’Éternel partage sa gloire avec un fils', 'The Eternal shares his glory with a son', 'O Eterno partilha a sua glória com um filho'), l('L’Éternel donne sa gloire aux idoles', 'The Eternal gives his glory to idols', 'O Eterno dá a sua glória aos ídolos')],
    explain: l('« … ni ma gloire à des idoles sculptées. » Toute la gloire revient à l’Éternel seul.', '“… to another, neither my praise to graven images.” All glory belongs to the Eternal alone.', '«… a outrem, nem o meu louvor às imagens de escultura.» Toda a glória pertence só ao Eterno.'),
    ref: l('Ésaïe 42 : 8', 'Isaiah 42:8', 'Isaías 42:8'),
  },
  {
    theme: 'parole',
    q: l('« Tournez-vous vers moi et vous serez sauvés, vous tous, confins de la terre ! Car je suis Dieu, et… »', '“Look unto me, and be ye saved, all the ends of the earth: for I am God, and…”', '«Olhai para mim, e sereis salvos, vós, todos os termos da terra; porque eu sou Deus, e…»'),
    options: [l('… il n’en est point d’autre. »', '… there is none else.”', '… não há outro.»'), l('… mon fils est avec moi. »', '… my son is with me.”', '… o meu filho está comigo.»'), l('… je naîtrai bientôt. »', '… I will soon be born.”', '… nascerei em breve.»')],
    explain: l('L’Éternel appelle toute la terre à se tourner vers lui seul, car il n’y a pas d’autre Dieu.', 'The Eternal calls the whole earth to turn to him alone, for there is no other God.', 'O Eterno chama toda a terra a voltar-se só para ele, pois não há outro Deus.'),
    ref: l('Ésaïe 45 : 22', 'Isaiah 45:22', 'Isaías 45:22'),
  },

  // — Le 25 décembre —
  {
    theme: 'noel',
    q: l('Que célèbrent la plupart des Églises chrétiennes à Noël ?', 'What do most Christian Churches celebrate at Christmas?', 'O que celebram a maioria das Igrejas cristãs no Natal?'),
    options: [
      l('La naissance de Jésus, qu’elles présentent comme Dieu fait homme', 'The birth of Jesus, whom they present as God made man', 'O nascimento de Jesus, que apresentam como Deus feito homem'),
      l('L’apparition du KCC', 'The appearance of the KCC', 'A aparição do KCC'),
      l('La sortie d’Égypte', 'The Exodus from Egypt', 'A saída do Egito'),
    ],
    explain: l('Pour elles, Noël fête le jour où Dieu serait né d’une femme : c’est ce qu’elles appellent l’incarnation.', 'For them, Christmas celebrates the day God would have been born of a woman: what they call the incarnation.', 'Para elas, o Natal festeja o dia em que Deus teria nascido de uma mulher: é o que chamam a encarnação.'),
    ref: l('Le KCCiste face à Noël, ch. 1', 'The KCCist and Christmas, ch. 1', 'O KCCista perante o Natal, cap. 1'),
  },
  {
    theme: 'noel',
    q: l('Pourquoi le KCCiste ne fête-t-il pas Noël ?', 'Why does the KCCist not celebrate Christmas?', 'Porque é que o KCCista não celebra o Natal?'),
    options: [
      l('Par fidélité à l’Oracle : un homme ne peut être Dieu', 'Out of faithfulness to the Oracle: a man cannot be God', 'Por fidelidade ao Oráculo: um homem não pode ser Deus'),
      l('Parce qu’il n’aime pas la joie', 'Because he does not like joy', 'Porque não gosta da alegria'),
      l('Parce qu’il méprise les chrétiens', 'Because he despises Christians', 'Porque despreza os cristãos'),
    ],
    explain: l('Non par froideur ni par mépris, mais par fidélité à ce que l’Éternel a révélé : Dieu ne naît pas.', 'Not out of coldness or contempt, but out of faithfulness to what the Eternal revealed: God is not born.', 'Não por frieza nem por desprezo, mas por fidelidade ao que o Eterno revelou: Deus não nasce.'),
    ref: l('Le KCCiste face à Noël, ch. 1', 'The KCCist and Christmas, ch. 1', 'O KCCista perante o Natal, cap. 1'),
  },
  {
    theme: 'noel',
    q: l('Le mot « Noël » vient du latin « natalis ». Que veut-il dire ?', 'The French word “Noël” comes from the Latin “natalis”. What does it mean?', 'A palavra francesa «Noël» vem do latim «natalis». O que significa?'),
    options: [l('« De naissance »', '“Of birth”', '«De nascimento»'), l('« De lumière »', '“Of light”', '«De luz»'), l('« De paix »', '“Of peace”', '«De paz»')],
    explain: l('Les Romains disaient « dies natalis », jour de naissance. Noël est donc la fête d’une naissance.', 'The Romans said “dies natalis”, day of birth. Christmas is therefore the feast of a birth.', 'Os romanos diziam «dies natalis», dia de nascimento. O Natal é, pois, a festa de um nascimento.'),
    ref: l('Le KCCiste face à Noël, ch. 1', 'The KCCist and Christmas, ch. 1', 'O KCCista perante o Natal, cap. 1'),
  },
  {
    theme: 'noel',
    q: l('D’après les livres d’histoire, à Rome le 25 décembre était d’abord la fête…', 'According to history books, in Rome 25 December was first the feast…', 'Segundo os livros de história, em Roma o 25 de dezembro era primeiro a festa…'),
    options: [l('… du Soleil invaincu', '… of the Unconquered Sun', '… do Sol invicto'), l('… de Moïse', '… of Moses', '… de Moisés'), l('… de l’Alliance', '… of the Covenant', '… da Aliança')],
    explain: l('Le calendrier romain de 354 place au 25 décembre la naissance du Soleil invaincu. Cette date ne vient pas de la Bible.', 'The Roman calendar of 354 places the birth of the Unconquered Sun on 25 December. This date does not come from the Bible.', 'O calendário romano de 354 coloca no 25 de dezembro o nascimento do Sol invicto. Esta data não vem da Bíblia.'),
    ref: l('Le KCCiste face à Noël, ch. 3', 'The KCCist and Christmas, ch. 3', 'O KCCista perante o Natal, cap. 3'),
  },
  {
    theme: 'noel',
    q: l('Comment le KCCiste se comporte-t-il avec ceux qui fêtent Noël ?', 'How does the KCCist behave towards those who celebrate Christmas?', 'Como se comporta o KCCista com quem celebra o Natal?'),
    options: [
      l('Avec réserve et respect, sans abandonner ses convictions', 'With reserve and respect, without giving up his convictions', 'Com reserva e respeito, sem abandonar as suas convicções'),
      l('Il se moque d’eux', 'He mocks them', 'Troça deles'),
      l('Il fête avec eux pour faire plaisir', 'He celebrates with them to please them', 'Festeja com eles para agradar'),
    ],
    explain: l('« Dans ses relations avec celui qui ne partage pas sa doctrine, le KCCiste garde une attitude de réserve, sans aliéner ses convictions. »', '“In his relations with someone who does not share his doctrine, the KCCist keeps an attitude of reserve, without giving up his convictions.”', '«Nas suas relações com quem não partilha a sua doutrina, o KCCista mantém uma atitude de reserva, sem alienar as suas convicções.»'),
    ref: l('Le KCCisme, § 11.3.6', 'Le KCCisme, § 11.3.6', 'Le KCCisme, § 11.3.6'),
  },
  {
    theme: 'noel',
    q: l('Quelles sont les journées saintes de l’Église ?', 'Which are the holy days of the Church?', 'Quais são os dias santos da Igreja?'),
    options: [l('Le 1er mars, le 8 mars et le 15 avril', '1 March, 8 March and 15 April', '1 de março, 8 de março e 15 de abril'), l('Le 25 décembre et le 1er janvier', '25 December and 1 January', '25 de dezembro e 1 de janeiro'), l('Tous les vendredis', 'Every Friday', 'Todas as sextas-feiras')],
    explain: l('Parmi les fêtes de l’Église, les journées saintes sont le 1er mars, le 8 mars et le 15 avril. Le 25 décembre n’en fait pas partie.', 'Among the feasts of the Church, the holy days are 1 March, 8 March and 15 April. 25 December is not one of them.', 'Entre as festas da Igreja, os dias santos são 1 de março, 8 de março e 15 de abril. O 25 de dezembro não faz parte deles.'),
    ref: l('Catéchisme, les fêtes', 'Catechism, the feasts', 'Catecismo, as festas'),
  },

  // — L’Alliance —
  {
    theme: 'alliance',
    q: l('Que dit la première Parole de l’Alliance ?', 'What does the first Word of the Covenant say?', 'O que diz a primeira Palavra da Aliança?'),
    options: [
      l('« C’est moi l’Éternel qui suis votre Dieu : tu n’auras point d’autre dieu que moi. »', '“I am the Eternal your God: thou shalt have no other god but me.”', '«Eu sou o Eterno, o vosso Deus: não terás outro deus além de mim.»'),
      l('« Fête chaque année la naissance de ton Dieu. »', '“Celebrate the birth of your God every year.”', '«Festeja todos os anos o nascimento do teu Deus.»'),
      l('« Honore tous les dieux de ton pays. »', '“Honour all the gods of your country.”', '«Honra todos os deuses do teu país.»'),
    ],
    explain: l('Les dix Paroles de l’Alliance commencent par l’unicité de Dieu : aucun autre dieu que l’Éternel.', 'The ten Words of the Covenant begin with the oneness of God: no other god but the Eternal.', 'As dez Palavras da Aliança começam pela unicidade de Deus: nenhum outro deus além do Eterno.'),
    ref: l('Catéchisme, les Paroles de l’Alliance', 'Catechism, the Words of the Covenant', 'Catecismo, as Palavras da Aliança'),
  },
  {
    theme: 'alliance',
    q: l('Que dit la deuxième Parole de l’Alliance ?', 'What does the second Word of the Covenant say?', 'O que diz a segunda Palavra da Aliança?'),
    options: [l('Tu ne te feras point d’images taillées', 'Thou shalt not make graven images', 'Não farás imagens de escultura'), l('Tu feras une image de ton Dieu', 'Thou shalt make an image of thy God', 'Farás uma imagem do teu Deus'), l('Tu décoreras un arbre', 'Thou shalt decorate a tree', 'Enfeitarás uma árvore')],
    explain: l('L’Éternel est sans image ni représentation : on ne le représente par aucune statue ni aucun tableau.', 'The Eternal has no image or likeness: he is not represented by any statue or picture.', 'O Eterno não tem imagem nem representação: não é representado por nenhuma estátua nem quadro.'),
    ref: l('Catéchisme · Exode 20', 'Catechism · Exodus 20', 'Catecismo · Êxodo 20'),
  },
  {
    theme: 'alliance',
    q: l('Que déclare le bénéficiaire à la Première Onction ?', 'What does the recipient declare at the First Anointing?', 'O que declara o beneficiário na Primeira Unção?'),
    options: [
      l('« L’Éternel est notre Dieu, l’Éternel est un ! »', '“The Eternal is our God, the Eternal is one!”', '«O Eterno é o nosso Deus, o Eterno é um!»'),
      l('« Joyeux Noël à tous ! »', '“Merry Christmas to all!”', '«Feliz Natal a todos!»'),
      l('« Je suis le plus fort de la paroisse ! »', '“I am the strongest in the parish!”', '«Sou o mais forte da paróquia!»'),
    ],
    explain: l('« L’Éternel est notre Dieu, l’Éternel est un ! J’aimerai et servirai l’Éternel mon Dieu de tout mon cœur, de toute mon âme et de toute ma force. »', '“The Eternal is our God, the Eternal is one! I will love and serve the Eternal my God with all my heart, all my soul and all my strength.”', '«O Eterno é o nosso Deus, o Eterno é um! Amarei e servirei o Eterno meu Deus de todo o meu coração, de toda a minha alma e de todas as minhas forças.»'),
    ref: l('Liturgie, la Première Onction', 'Liturgy, the First Anointing', 'Liturgia, a Primeira Unção'),
  },
  {
    theme: 'alliance',
    q: l('Dans le cantique des Actes d’Alliance, que veut dire « Njambe azali se moko » ?', 'In the Covenant Acts hymn, what does “Njambe azali se moko” mean?', 'No cântico dos Atos de Aliança, o que quer dizer «Njambe azali se moko»?'),
    options: [l('Dieu est un seul', 'God is only one', 'Deus é um só'), l('Dieu est né', 'God is born', 'Deus nasceu'), l('Dieu est loin', 'God is far away', 'Deus está longe')],
    explain: l('« Njambe azali se moko, akotikala se moko, libela na libela… Kombo na ye ejali Yawe » : Dieu est un seul, il restera un seul pour toujours, son nom est Yawe.', '“Njambe azali se moko, akotikala se moko, libela na libela… Kombo na ye ejali Yawe”: God is only one, he will remain only one for ever, his name is Yahweh.', '«Njambe azali se moko, akotikala se moko, libela na libela… Kombo na ye ejali Yawe»: Deus é um só, ficará um só para sempre, o seu nome é Yahweh.'),
    ref: l('Liturgie, cantique « Banso toyeba yango »', 'Liturgy, hymn “Banso toyeba yango”', 'Liturgia, cântico «Banso toyeba yango»'),
  },
  {
    theme: 'alliance',
    q: l('Quel sacrifice l’Éternel demande-t-il pour pardonner les péchés ?', 'What sacrifice does the Eternal ask for to forgive sins?', 'Que sacrifício pede o Eterno para perdoar os pecados?'),
    options: [
      l('Aucun : cesser le péché et le confesser sincèrement', 'None: to stop sinning and confess it sincerely', 'Nenhum: deixar o pecado e confessá-lo sinceramente'),
      l('Le sacrifice d’un animal', 'The sacrifice of an animal', 'O sacrifício de um animal'),
      l('Un grand cadeau à l’Église', 'A big gift to the Church', 'Um grande presente à Igreja'),
    ],
    explain: l('Aucun sacrifice : l’Éternel demande la décision de cesser définitivement tout péché et la sincérité dans la confession. Il pardonne en son propre Nom.', 'No sacrifice: the Eternal asks for the decision to stop all sin for good and sincerity in confession. He forgives in his own Name.', 'Nenhum sacrifício: o Eterno pede a decisão de deixar definitivamente todo o pecado e a sinceridade na confissão. Perdoa em seu próprio Nome.'),
    ref: l('Catéchisme, la rémission des péchés', 'Catechism, the remission of sins', 'Catecismo, a remissão dos pecados'),
  },
  {
    theme: 'alliance',
    q: l('Que dit la première croyance de la Profession de foi ?', 'What does the first belief of the Profession of faith say?', 'O que diz a primeira crença da Profissão de fé?'),
    options: [
      l('« Je crois en l’Éternel Dieu de qui toute vie découle. Il est Un. »', '“I believe in the Eternal God from whom all life flows. He is One.”', '«Creio no Eterno Deus de quem brota toda a vida. Ele é Um.»'),
      l('« Je crois en un Dieu né le 25 décembre. »', '“I believe in a God born on 25 December.”', '«Creio num Deus nascido a 25 de dezembro.»'),
      l('« Je crois aux esprits des ancêtres. »', '“I believe in the spirits of the ancestors.”', '«Creio nos espíritos dos antepassados.»'),
    ],
    explain: l('« Je crois en l’Éternel Dieu de qui toute vie découle. Il est Un, Seigneur des seigneurs, Créateur du ciel, de la terre et de tout ce qui s’y trouve. »', '“I believe in the Eternal God from whom all life flows. He is One, Lord of lords, Creator of heaven, earth and all that is in them.”', '«Creio no Eterno Deus de quem brota toda a vida. Ele é Um, Senhor dos senhores, Criador do céu, da terra e de tudo o que neles há.»'),
    ref: l('La Profession de foi', 'The Profession of faith', 'A Profissão de fé'),
  },
];

/** Nombre de cartes par partie. */
export const CARDS_PER_GAME = 12;

/** Titre selon le nombre de bonnes réponses sur 12. */
export function uniciteRank(correct: number, total: number): Tri {
  const r = correct / total;
  if (r === 1) return l('Témoin fidèle de l’Éternel', 'Faithful witness of the Eternal', 'Testemunha fiel do Eterno');
  if (r >= 0.75) return l('Fidèle bien affermi', 'Well-grounded believer', 'Fiel bem firmado');
  if (r >= 0.5) return l('Disciple en chemin', 'Disciple on the way', 'Discípulo a caminho');
  return l('Néophyte courageux', 'Brave newcomer', 'Neófito corajoso');
}
