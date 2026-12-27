import type { Tri, TranslationKey } from '@/i18n';

export interface NavLinkItem { label: Tri; to: string; description?: Tri }
export interface NavGroup { key: TranslationKey; to: string; children?: NavLinkItem[] }

const l = (fr: string, en: string, pt: string): Tri => ({ fr, en, pt });

export const MAIN_NAV: NavGroup[] = [
  { key: 'nav.home', to: '/' },
  {
    key: 'nav.community', to: '/communaute', children: [
      { label: l('Communauté KCCiste', 'KCCist community', 'Comunidade KCCista'), to: '/communaute', description: l('Vie et organisation de la communauté', 'Life and organisation of the community', 'Vida e organização da comunidade') },
      { label: l('Forum de discussion', 'Discussion forum', 'Fórum de discussão'), to: '/forum', description: l('Sujets et commentaires des membres', 'Topics and members’ comments', 'Temas e comentários dos membros') },
      { label: l('Challenges KCCistes', 'KCCist challenges', 'Desafios KCCistas'), to: '/challenges', description: l('Chanter les chansons du label, envoyer sa vidéo et voter', 'Sing the label’s songs, send your video and vote', 'Cantar as canções da editora, enviar o vídeo e votar') },
      { label: l('Jeux pour apprendre', 'Games to learn', 'Jogos para aprender'), to: '/jeux', description: l('Feux d’artifice, Un seul Dieu, le jeu des trois balles et le jeu des trois signes KCC', 'Fireworks, One God, the three balls game and the KCC three signs game', 'Fogo de artifício, Um só Deus, o jogo das três bolas e o jogo dos três sinais KCC') },
      { label: l('Débats audio', 'Audio debates', 'Debates em áudio'), to: '/debats', description: l('Écouter le sujet et répondre en vocal', 'Listen to the topic and reply by voice', 'Ouvir o tema e responder por voz') },
      { label: l('Réunions en vidéo', 'Video meetings', 'Reuniões por vídeo'), to: '/reunions', description: l('Se réunir en visioconférence', 'Meet by video call', 'Reunir-se por videoconferência') },
      { label: l('Annuaire des membres', 'Member directory', 'Diretório de membros'), to: '/communaute/annuaire', description: l('Retrouver les membres', 'Find members', 'Encontrar membros') },
      { label: l('Opportunités et emplois', 'Opportunities and jobs', 'Oportunidades e empregos'), to: '/emplois', description: l('50 offres réelles chaque jour et le groupe WhatsApp', '50 real job offers every day and the WhatsApp group', '50 ofertas reais por dia e o grupo WhatsApp') },
      { label: l('Messages privés', 'Private messages', 'Mensagens privadas'), to: '/espace/messages', description: l('Écrire à un autre membre', 'Write to another member', 'Escrever a outro membro') },
      { label: l('Recensement des fidèles', 'Census of the faithful', 'Recenseamento dos fiéis'), to: '/recensement', description: l('Faites-vous compter, avec votre famille', 'Be counted, with your family', 'Faça-se contar, com a sua família') },
      { label: l('Paroisses', 'Parishes', 'Paróquias'), to: '/paroisses', description: l('La liste officielle, par pays', 'The official list, by country', 'A lista oficial, por país') },
      { label: l('Sections', 'Sections', 'Secções'), to: '/sections', description: l('Les sections rattachées', 'Affiliated sections', 'As secções associadas') },
      { label: l('À propos de l’Église', 'About the Church', 'Sobre a Igreja'), to: '/a-propos', description: l('Présentation officielle', 'Official presentation', 'Apresentação oficial') },
    ],
  },
  {
    key: 'nav.faith', to: '/doctrine', children: [
      { label: l('Assistant KCC', 'KCC Assistant', 'Assistente KCC'), to: '/assistant', description: l('Posez une question, réponse tirée des textes officiels', 'Ask a question, answered from the official texts', 'Faça uma pergunta, resposta tirada dos textos oficiais') },
      { label: l('Doctrine et histoire', 'Doctrine and history', 'Doutrina e história'), to: '/doctrine', description: l('Le KCC, la profession de foi, l’Alliance et le Prophète', 'The KCC, the profession of faith, the Covenant and the Prophet', 'O KCC, a profissão de fé, a Aliança e o Profeta') },
      { label: l('Livre « Le KCCisme »', 'The book “Le KCCisme”', 'Livro «Le KCCisme»'), to: '/livre-kccisme', description: l('La doctrine de l’Église, à lire avec un code d’accès', 'The Church’s doctrine, to read with an access code', 'A doutrina da Igreja, para ler com um código de acesso') },
      { label: l('Statuts de l’Église', 'Statutes of the Church', 'Estatutos da Igreja'), to: '/statuts-eglise', description: l('Les Statuts de 2024, avec le code du livre « Le KCCisme »', 'The 2024 Statutes, with the code of the book “Le KCCisme”', 'Os Estatutos de 2024, com o código do livro «Le KCCisme»') },
      { label: l('Règlement intérieur', 'Internal Regulations', 'Regulamento interno'), to: '/reglement-interieur', description: l('Le Règlement de 2024, avec le code du livre « Le KCCisme »', 'The 2024 Regulations, with the code of the book “Le KCCisme”', 'O Regulamento de 2024, com o código do livro «Le KCCisme»') },
      { label: l('Catéchisme', 'Catechism', 'Catecismo'), to: '/catechisme', description: l('Questions et réponses de la foi KCCiste', 'Questions and answers of the KCCist faith', 'Perguntas e respostas da fé KCCista') },
      { label: l('Rites et célébrations', 'Rites and celebrations', 'Ritos e celebrações'), to: '/liturgie', description: l('Sabbat, onction, Alliance, mariage, deuil…', 'Sabbath, anointing, Covenant, marriage, mourning…', 'Sábado, unção, Aliança, casamento, luto…') },
      { label: l('L’appel du Prophète', 'The Prophet’s calling', 'O chamamento do Profeta'), to: '/appel-du-prophete', description: l('Le livre « Mon Appel » à lire et télécharger', 'Read and download the book “Mon Appel”', 'Ler e descarregar o livro «Mon Appel»') },
      { label: l('Paroles du Prophète', 'Words of the Prophet', 'Palavras do Profeta'), to: '/paroles-du-prophete', description: l('20 paroles expliquées, avec l’image à partager', '20 words explained, with an image to share', '20 palavras explicadas, com a imagem para partilhar') },
      { label: l('Versets par thème', 'Verses by theme', 'Versículos por tema'), to: '/versets', description: l('Pour préparer une prédication : thèmes, circonstances, histoire et auteur', 'To prepare a sermon: themes, occasions, background and author', 'Para preparar uma pregação: temas, circunstâncias, contexto e autor') },
      { label: l('Prédications et séminaires', 'Sermons and seminars', 'Pregações e seminários'), to: '/predications#ecrites', description: l('L’enseignement du Chef Spirituel', 'The Spiritual Leader’s teaching', 'O ensino do Chefe Espiritual') },
      { label: l('Tournée du Prophète au Bas-Congo (2012)', 'The Prophet’s tour of Bas-Congo (2012)', 'A digressão do Profeta no Baixo Congo (2012)'), to: '/predications/tournee-bas-congo-2012', description: l('Ses prédications, paroisse par paroisse', 'His sermons, parish by parish', 'As suas pregações, paróquia a paróquia') },
      { label: l('Prédications audio', 'Audio sermons', 'Pregações em áudio'), to: '/predications#audio', description: l('Écouter les prédicateurs et leur paroisse', 'Listen to the preachers and their parish', 'Ouvir os pregadores e a sua paróquia') },
      { label: l('Enseignements et histoire', 'Teachings and history', 'Ensinamentos e história'), to: '/enseignements', description: l('Parole du Prophète et récits de son appel', 'The Prophet’s word and the story of his calling', 'Palavra do Profeta e relatos do seu chamamento') },
      { label: l('La reconnaissance juridique', 'Legal recognition', 'O reconhecimento jurídico'), to: '/histoire/reconnaissance-juridique', description: l('Le chemin vers la personnalité civile (1966-1980)', 'The road to legal status (1966-1980)', 'O caminho até à personalidade civil (1966-1980)') },
      { label: l('Les Révérends Apôtres', 'The Reverend Apostles', 'Os Reverendos Apóstolos'), to: '/apotres', description: l('En vie et décédés, avec leur photo', 'Living and deceased, with their photo', 'Vivos e falecidos, com a sua foto') },
      { label: l('Biographies des Apôtres', 'Apostles’ biographies', 'Biografias dos Apóstolos'), to: '/apotres/biographies', description: l('Leur vie, leur conversion, leur service', 'Their life, conversion and service', 'A sua vida, conversão e serviço') },
      { label: l('Galerie photo', 'Photo gallery', 'Galeria de fotos'), to: '/galerie', description: l('Cultes, mamans, temples et archives', 'Services, mothers, temples and archives', 'Cultos, mamãs, templos e arquivos') },
    ],
  },
  {
    key: 'nav.trainings', to: '/academie', children: [
      { label: l('Académie KCC', 'KCC Academy', 'Academia KCC'), to: '/academie', description: l('Apprendre et progresser', 'Learn and grow', 'Aprender e progredir') },
      { label: l('Parcours néophyte en ligne', 'Online neophyte course', 'Percurso do neófito em linha'), to: '/parcours-neophyte', description: l('Les 12 leçons du carnet, un quiz et une attestation', 'The 12 lessons of the notebook, a quiz and a certificate', 'As 12 lições do caderno, um teste e um certificado') },
      { label: l('Catalogue des formations', 'Course catalogue', 'Catálogo de formações'), to: '/academie/formations', description: l('Toutes les formations', 'All courses', 'Todas as formações') },
      { label: l('Vérifier un certificat', 'Verify a certificate', 'Verificar um certificado'), to: '/academie/verifier', description: l('Authenticité par identifiant', 'Check authenticity by ID', 'Autenticidade por identificador') },
    ],
  },
  {
    key: 'nav.activities', to: '/agenda', children: [
      { label: l('Agenda et événements', 'Calendar and events', 'Agenda e eventos'), to: '/agenda', description: l('Cultes, réunions, séminaires…', 'Services, meetings, seminars…', 'Cultos, reuniões, seminários…') },
      { label: l('Réunions en vidéo', 'Video meetings', 'Reuniões por vídeo'), to: '/reunions', description: l('Rejoindre une visioconférence', 'Join a video call', 'Entrar numa videoconferência') },
      { label: l('Cultes en direct', 'Live services', 'Cultos em direto'), to: '/direct', description: l('Suivre le culte sur YouTube', 'Watch the service on YouTube', 'Acompanhar o culto no YouTube') },
      { label: l('Actualités et annonces', 'News and announcements', 'Notícias e anúncios'), to: '/actualites', description: l('Les dernières publications', 'Latest posts', 'As últimas publicações') },
    ],
  },
  {
    key: 'nav.media', to: '/musique', children: [
      { label: l('KCC Music', 'KCC Music', 'KCC Music'), to: '/musique', description: l('Chants, albums et lecteur', 'Songs, albums and player', 'Cânticos, álbuns e leitor') },
      { label: l('Radio Je suis KCCiste', 'Radio Je suis KCCiste', 'Rádio Je suis KCCiste'), to: '/radio', description: l('Chants et prédications en continu', 'Songs and sermons non-stop', 'Cânticos e pregações sem parar') },
      { label: l('Cultes en direct', 'Live services', 'Cultos em direto'), to: '/direct', description: l('Les cultes et grandes fêtes sur YouTube', 'Services and major feasts on YouTube', 'Cultos e grandes festas no YouTube') },
      { label: l('Vidéos YouTube', 'YouTube videos', 'Vídeos YouTube'), to: '/videos', description: l('La chaîne « Je suis KCCiste »', 'The “Je suis KCCiste” channel', 'O canal «Je suis KCCiste»') },
      { label: l('Artistes et chorales', 'Artists and choirs', 'Artistas e coros'), to: '/musique/artistes', description: l('Les voix de la communauté', 'The voices of the community', 'As vozes da comunidade') },
      { label: l('Bibliothèque numérique', 'Digital library', 'Biblioteca digital'), to: '/bibliotheque', description: l('Documents et supports', 'Documents and resources', 'Documentos e materiais') },
      { label: l('Recueil de cantiques', 'Hymn book', 'Hinário'), to: '/cantiques', description: l('Cantiques lingala et kikongo', 'Hymns in Lingala and Kikongo', 'Hinos em lingala e kikongo') },
      { label: l('Paroles de chants', 'Song lyrics', 'Letras de cânticos'), to: '/enseignements#chants', description: l('Chants de la communauté', 'Songs of the community', 'Cânticos da comunidade') },
    ],
  },
  {
    key: 'nav.solidarity', to: '/solidarite', children: [
      { label: l('Solidarité KCC', 'KCC Solidarity', 'Solidariedade KCC'), to: '/solidarite', description: l('Agir ensemble', 'Acting together', 'Agir juntos') },
      { label: l('Faire un don', 'Make a donation', 'Fazer um donativo'), to: '/don', description: l('Ponctuel ou mensuel, par Mobile Money', 'One-off or monthly, by Mobile Money', 'Pontual ou mensal, por Mobile Money') },
      { label: l('Projets de solidarité', 'Solidarity projects', 'Projetos de solidariedade'), to: '/solidarite/projets', description: l('Projets en cours et bilans', 'Current projects and reports', 'Projetos em curso e balanços') },
      { label: l('Pagnes KCC — 25 $', 'KCC cloths — $25', 'Panos KCC — 25 $'), to: '/pagne-kcc', description: l('Choisir son modèle et commander', 'Choose a design and order', 'Escolher o modelo e encomendar') },
      { label: l('Caisse d’assistance sociale', 'Social assistance fund', 'Caixa de assistência social'), to: '/enseignements#caisse', description: l('Règlement deuil et maladie', 'Bereavement and illness rules', 'Regulamento de luto e doença') },
    ],
  },
];
