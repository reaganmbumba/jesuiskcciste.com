/**
 * Aperçus de partage par page (Facebook, WhatsApp, Instagram, X).
 *
 * Les robots des réseaux sociaux n'exécutent pas JavaScript : ils ne voient que
 * dist/index.html. Après `vite build`, ce script écrit une copie de index.html
 * par rubrique (ex. dist/doctrine.html, dist/academie/formations.html) avec son
 * propre titre, sa description et son adresse. Cloudflare sert /doctrine depuis
 * doctrine.html ; React prend ensuite le relais comme d'habitude.
 * Les articles, événements et formations du contenu de base (src/content/editorial.ts)
 * ont aussi leur page, avec leur photo en image d'aperçu. Ceux publiés plus tard
 * dans Supabase sont traités à la volée par worker/index.ts.
 *
 * Lancé par `npm run build` via vite-node (alias @/ disponibles).
 * Quand une rubrique est ajoutée ou renommée, mettre à jour PAGES ci-dessous.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { editorialAnnouncements, editorialCourses, editorialEvents } from '@/content/editorial';
import { demoAudioSermons } from '@/services/demo/data';
import { galleryPhotos, photoKey } from '@/content/galerie';
import { DEBATE_TOPICS } from '@/content/debats';
import { CHALLENGES } from '@/content/challenges';
import { APOSTLE_BIOGRAPHIES } from '@/content/apotres-biographies';
import { NEOPHYTE_LESSONS } from '@/content/parcours-neophyte';
import { SHIPPED_MEMORIALS } from '@/content/memorial';
import { OFFICIAL_PARISHES } from '@/content/paroisses';
import { featuredLivestream, liveThumbUrl, PINNED_LIVESTREAMS } from '@/features/livestreams/livestreams';
import { buildNotificationFeed } from '@/features/notifications/feed';

const SITE = 'https://jesuiskcciste.com';
const NAME = 'JE SUIS KCCiste';
const DIST = 'dist';

/** chemin → [titre, description] (en français, langue par défaut du site). */
const PAGES: Record<string, [string, string]> = {
  '/a-propos': ['L’Église Bon Nouveau Message (EBNM/KCC)', 'Présentation officielle, histoire, organisation et contacts institutionnels.'],
  '/enseignements': ['Enseignements et histoire', 'La parole du Prophète, les récits de son appel, la vision de la musique et les textes de la solidarité KCCiste.'],
  '/doctrine': ['Doctrine et histoire de l’Église', 'Le message du KCC, la profession de foi, les Paroles de l’Alliance, la liturgie et les grandes dates de l’Église Bon Nouveau Message.'],
  '/cantiques': ['Recueil de cantiques', 'Les cantiques de l’Église Bon Nouveau Message, en lingala et en kikongo. Cherchez par titre ou par parole.'],
  '/catechisme': ['Le Catéchisme du KCCisme', 'Questions et réponses sur les croyances, l’enseignement, les fêtes, les sacrements et l’Alliance.'],
  '/liturgie': ['Rites et célébrations : le programme des Actes d’Alliance sur votre téléphone', 'Le déroulement officiel des cultes et des sacrements de l’Église Bon Nouveau Message, avec leurs prières. Actes d’Alliance en français et en kikongo : prières, lectures et cantiques.'],
  '/appel-du-prophete': ['L’appel du Prophète', 'Du 8 mars 1955 au début de 1957 : apparitions, signes et épreuves par lesquels l’Éternel a appelé et préparé DIZOLELE-MPUNGU WAFIDUSWA Isaac.'],
  '/predications': ['Prédications', 'Des prédications audio à écouter, et l’enseignement de Son Éminence le Chef Spirituel tiré des notes de prédications et des rapports de séminaires de l’Église.'],
  '/galerie': ['Galerie photo de l’Église', 'Cultes, mamans, temples et archives anciennes de l’Église Bon Nouveau Message (fonds d’archives de la communauté).'],
  '/apotres/biographies': ['Biographies des Révérends Apôtres', 'La vie, la conversion et le service des Révérends Apôtres de l’Église Bon Nouveau Message.'],
  '/apotres': ['Les Révérends Apôtres', 'Tous les Révérends Apôtres de l’Église Bon Nouveau Message, en vie et décédés. Vous avez la photo d’un apôtre ? Envoyez-la.'],
  '/videos': ['Vidéos', 'Les vidéos de la communauté sur notre chaîne YouTube « Je suis KCCiste ». Chaque abonnement et chaque partage aide la chaîne à grandir.'],
  '/notifications': ['Notifications sur le téléphone', 'Soyez prévenu dès qu’un culte commence en direct, qu’un communiqué paraît ou qu’une nouvelle prédication est ajoutée.'],
  '/direct': ['Cultes en direct', 'Suivez en direct les cultes et les grandes fêtes de l’Église Bon Nouveau Message sur la chaîne YouTube « Je suis KCCiste », avec le compte à rebours avant le début.'],
  '/radio': ['Radio Je suis KCCiste', 'Chants, prédications et émissions 24h/24. Appuyez sur « Écouter » : c’est gratuit, sur téléphone comme sur ordinateur.'],
  '/radio/animateurs': ['Radio KCC : formulaire des animateurs d’émissions', 'Vous souhaitez présenter une émission sur Radio KCC, depuis chez vous ou en émission préenregistrée ? Remplissez le formulaire d’identification et de disponibilité des animateurs.'],
  '/radio/rediffusions': ['Réécouter les émissions de la radio', 'Les émissions de Radio Je suis KCCiste déjà diffusées, par rubrique : prédications, Journal KCC, Tosungana, prière.'],
  '/recensement': ['Recensement des fidèles : faites-vous compter', 'Une fiche par foyer, en 2 minutes : aidez l’Église Bon Nouveau Message (KCC) à savoir combien nous sommes par paroisse, par pays et par âge.'],
  '/recensement-whatsapp': ['Recensement du groupe WhatsApp Je suis KCCiste : combien sommes-nous ?', 'Un clic pour vous faire recenser : votre paroisse, votre nom, Homme ou Femme. Combien de KCCistes dans chaque paroisse ?'],
  '/compte-rendu': ['Compte rendu du culte de clôture 2026', 'Remplissez le formulaire en 3 minutes et ajoutez vos photos : votre rapport arrive à la Conseillerie de la Culture, des Jeux éducatifs et des Loisirs. Avant le dimanche 3 janvier 2027.'],
  '/memorial': ['Mémorial', 'En mémoire des fidèles de l’Église Bon Nouveau Message (KCC) rappelés à Dieu : photo, biographie et messages de condoléances à leur famille.'],
  '/emplois': ['Opportunités et emplois', 'Chaque jour, jusqu’à 50 offres d’emploi réelles en RD Congo et en Angola, avec le lien de l’annonce d’origine. Rejoignez aussi le groupe WhatsApp Je suis KCCiste 4 Opportunité et emploi.'],
  '/communaute': ['Un seul peuple, partout dans le monde', 'Découvrez l’organisation de la communauté et retrouvez les vôtres.'],
  '/paroisses': ['Paroisses', 'Les paroisses enregistrées sur JE SUIS KCCiste, en RD Congo et dans la diaspora.'],
  '/forum': ['Forum de discussion', 'Des sujets proposés par l’administration, commentés par les membres inscrits avec leur nom et leur paroisse.'],
  '/debats': ['Débats audio', 'Écoutez le sujet du jour animé par Maman Mam’s et donnez votre avis en vocal, en audio ou par écrit.'],
  '/challenges': ['Challenges KCCistes', 'Les chansons du label Je suis KCCiste à chanter à votre tour : filmez-vous, envoyez votre vidéo et votez pour vos préférées.'],
  '/reunions': ['Réunions en vidéo', 'Se réunir en visioconférence, comme sur Zoom, pour partager des sujets entre membres de la communauté KCCiste.'],
  '/sections': ['Sections', 'Chaque paroisse peut organiser ses sections : jeunesse, chorales, mamans, diaspora…'],
  '/actualites': ['Actualités et annonces', 'Les dernières nouvelles et annonces de la communauté KCCiste.'],
  '/agenda': ['Agenda et événements', 'Cultes, réunions, formations, séminaires, concerts et actions de solidarité.'],
  '/academie': ['Apprendre, grandir et servir', 'Des parcours de formation pour les membres, les responsables, les chorales et les formateurs.'],
  '/academie/formations': ['Catalogue des formations', 'Toutes les formations de l’Académie KCC.'],
  '/musique': ['KCC Music', 'Chants, albums, chorales et artistes de la communauté, diffusés avec l’autorisation des ayants droit.'],
  '/musique/artistes': ['Artistes et chorales', 'Les artistes et chorales de la communauté KCCiste.'],
  '/bibliotheque': ['Bibliothèque numérique', 'Documents, supports de formation, vidéos et rapports, classés selon leur niveau d’accès.'],
  '/solidarite': ['Servir ensemble, en toute transparence', 'Des projets suivis, documentés et rendus publics, au service de la communauté.'],
  '/don': ['Faire un don', 'Soutenez l’œuvre de l’Église Bon Nouveau Message : don ponctuel ou mensuel, en francs congolais ou en dollars, par M-Pesa ou Orange Money.'],
  '/solidarite/projets': ['Projets de solidarité', 'Les projets de solidarité de la communauté KCCiste.'],
  '/confidentialite': ['Confidentialité et conditions d’utilisation', 'Comment JE SUIS KCCiste protège vos données.'],
  '/application': ['JE SUIS KCCiste sur votre téléphone', 'Installez l’application JE SUIS KCCiste sur votre téléphone Android, iPhone ou ordinateur : gratuit, en quelques secondes.'],
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Remplace l'attribut content de la balise meta identifiée par attr="key". */
function setMeta(html: string, attr: string, key: string, value: string) {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`Balise ${attr}="${key}" absente de index.html`);
  return html.replace(re, `$1${esc(value)}$2`);
}

const base = readFileSync(join(DIST, 'index.html'), 'utf8');

/** Pages publiques écrites ci-dessous : elles forment le plan du site (sitemap.xml) lu par Google. */
const sitemapPaths: string[] = ['/'];

interface Meta { title: string; description: string; image?: string | null; audio?: string | null; video?: string | null; manifest?: string }

function render(path: string, { title, description, image, audio, video, manifest }: Meta) {
  const url = SITE + path;
  const desc = description.replace(/\s+/g, ' ').trim().slice(0, 300);
  let html = base
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(`${title} — ${NAME}`)}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  html = setMeta(html, 'name', 'description', desc);
  html = setMeta(html, 'property', 'og:title', title);
  html = setMeta(html, 'property', 'og:description', desc);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'name', 'twitter:title', title);
  html = setMeta(html, 'name', 'twitter:description', desc);
  // Les réseaux sociaux n'affichent pas les SVG : on garde alors l'image du site.
  if (image && !/\.svg(\?|$)/i.test(image)) {
    // Photo propre au contenu : ses dimensions ne sont pas celles de l'image par défaut.
    const img = new URL(image, SITE).toString();
    html = setMeta(html, 'property', 'og:image', img);
    html = setMeta(html, 'name', 'twitter:image', img);
    html = setMeta(html, 'property', 'og:image:alt', title);
    html = html.replace(/\s*<meta property="og:image:(width|height)" content="[^"]*" \/>/g, '');
    html = html.replace(/(<meta property="og:type" content=")[^"]*(")/, '$1article$2');
  }
  // Audio du contenu : lu par Facebook (og:audio) ; l'image porte un bouton ▶ pour WhatsApp.
  if (audio) {
    const src = new URL(audio, SITE).toString();
    html = html.replace('</head>', `    <meta property="og:audio" content="${esc(src)}" />\n    <meta property="og:audio:secure_url" content="${esc(src)}" />\n    <meta property="og:audio:type" content="audio/mpeg" />\n  </head>`);
  }
  // Vidéo du contenu (image + son) : Facebook peut la lire directement dans le fil.
  if (video) {
    const src = new URL(video, SITE).toString();
    html = html.replace('</head>', `    <meta property="og:video" content="${esc(src)}" />\n    <meta property="og:video:secure_url" content="${esc(src)}" />\n    <meta property="og:video:type" content="video/mp4" />\n    <meta property="og:video:width" content="1280" />\n    <meta property="og:video:height" content="854" />\n  </head>`);
  }
  // Page qui s'installe comme sa propre petite application (raccourci sur l'écran d'accueil).
  if (manifest) html = html.replace(/(<link rel="manifest" href=")[^"]*(")/, `$1${manifest}$2`);
  sitemapPaths.push(path);
  const file = join(DIST, `${path.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

/** « Disciple KAPAPA MUANDA Bossin · Paroisse d’Aéroport · Genèse 3 : 1-5 » */
const sermonSummary = (s: { preacherTitle?: string | null; preacherName: string; parish?: string | null; bibleText?: string | null }) =>
  [[s.preacherTitle, s.preacherName].filter(Boolean).join(' '), s.parish, s.bibleText].filter(Boolean).join(' · ');

let count = 0;
/** Image d'aperçu propre à certaines rubriques (sinon l'image habituelle du site). */
const PAGE_IMAGES: Record<string, string> = {
  '/liturgie': '/images/actualites/actes-alliance-en-ligne.jpg',
  // Aperçu du lien de la radio (WhatsApp, Facebook) : l'image de la Radio Je suis KCCiste.
  '/radio': '/images/radio/partage-radio-kcc.jpg',
  '/radio/animateurs': '/images/radio/partage-radio-kcc.jpg',
  '/compte-rendu': '/images/compte-rendu/apercu-compte-rendu-logo-kcc.jpg',
  // La biographie la plus récente illustre la rubrique.
  '/apotres/biographies': APOSTLE_BIOGRAPHIES.find((b) => b.image)?.image ?? '',
  '/memorial': SHIPPED_MEMORIALS[0]?.photoUrl ?? '',
};
// Paroles du Prophète : l'aperçu montre le premier visuel de la série.
render('/predications/tournee-bas-congo-2012', { title: 'Tournée du Prophète au Bas-Congo (2012)', description: 'Avril – mai 2012 : les prédications du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac à Inkisi, Mbanza-Ngungu, Lukala, Kimpese, Kenge, Matadi, Boma et Nlemba, paroisse par paroisse.', image: '/images/predications/tournee-bas-congo-2012.jpg' });
count += 1;
render('/histoire/reconnaissance-juridique', { title: 'Le chemin de la reconnaissance juridique', description: 'De 1966 à 1980 : requêtes, dissolution, arrestations et persévérance, jusqu’à l’ordonnance du 30 avril 1980 qui accorde la personnalité civile à l’Église.', image: '/images/histoire/reconnaissance-juridique.jpg' });
count += 1;
render('/livre-kccisme', { title: 'Le KCCisme : le livre de la doctrine', description: 'Le livre de la doctrine de l’Église Bon Nouveau Message (KCC), du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac, à lire en ligne avec un code d’accès.', image: '/images/livres/kccisme-annonce.jpg' });
render('/statuts-eglise', { title: 'Les Statuts de l’Église Bon Nouveau Message (KCC)', description: 'Les Statuts de l’E.B.N.M. modifiés le 9 mars 2024 (22 pages), à lire en ligne avec le même code d’accès que le livre « Le KCCisme ».', image: '/images/livres/statuts-annonce.jpg' });
render('/reglement-interieur', { title: 'Le Règlement intérieur de l’Église Bon Nouveau Message (KCC)', description: 'Le Règlement intérieur de l’E.B.N.M. adopté le 9 mars 2024 (41 pages), à lire en ligne avec le même code d’accès que le livre « Le KCCisme ».', image: '/images/actualites/reglement-interieur-ebnm-2024.jpg' });
count += 1;
render('/versets', { title: '📖 Versets bibliques par thème et par circonstance', description: 'Pour les Apôtres, Prédicateurs, Disciples et Diaconesses : des versets de la Torah classés par thème et selon les circonstances de nos événements (sabbat, Alliance, mariage, deuil…), avec un bref historique et l’auteur de chaque passage.', manifest: '/versets.webmanifest' });
render('/assistant', { title: '💬 Assistant KCC : posez votre question sur la foi', description: 'Posez une question sur la foi KCCiste : l’Assistant répond uniquement avec les textes officiels de l’Église Bon Nouveau Message (KCC), et cite toujours la source.' });
render('/paroles-du-prophete', { title: 'Paroles du Prophète', description: '20 paroles tirées du livre « Mon Appel » du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac, avec l’explication de chacune et l’image à partager sur WhatsApp.', image: '/images/paroles-prophete/yt-01.jpg' });
render('/jeux/face-a-face', { title: '⚡ Face-à-face en direct', description: 'Défiez un frère ou une sœur en direct : chacun sur son téléphone, les mêmes 10 questions au même moment sur la Bible et la foi KCC. Un code à 4 chiffres suffit. Le plus rapide gagne !', image: '/images/jeux/face-a-face-partage.jpg' });
render('/jeux/aventure-messager', { title: '🎒 L’aventure du messager', description: 'Portez le message de paroisse en paroisse : marchez, sautez, ramassez les trois parchemins du message et évitez les trous, les pierres qui roulent et les nuages de fausses paroles. Jeu gratuit, sans compte.', image: '/images/jeux/aventure-messager-partage.jpg' });
render('/jeux/trois-signes', { title: '🎮 Le jeu des trois signes KCC', description: 'Échangez les signes Nkanda, Wambote et Wampa pour écrire K-C-C : chaque KCC s’écrase, rapporte des points et découvre un mot de la foi, un nom biblique ou un attribut de l’Éternel.', image: '/images/jeux/trois-signes-partage.jpg' });
render('/jeux/duel-paroisses', { title: '⚔️ Le duel des paroisses', description: '100 questions, on s’arrête quand on veut et on reprend plus tard : Bible, KCCisme, Mon Appel, Oracle, personnalité civile et vie du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac. Les points de chaque joueur s’ajoutent à sa paroisse : quelle paroisse sera la première du classement ?', image: '/images/jeux/duel-paroisses-partage.jpg' });
render('/jeux/cartes-kcc', { title: '🃏 Les cartes KCC : devinez la suite', description: 'Un jeu de 54 cartes où chaque valeur est un rang de l’Église : le Joker est le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac, le K les Révérends Apôtres, la Q les Prédicateurs… La carte suivante sera-t-elle plus haute ou plus basse ?', image: '/images/jeux/cartes-kcc-partage.jpg' });
render('/jeux/photo-cachee', { title: '🖼️ La photo cachée', description: 'La photo du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac est couverte de 20 cases dorées. Chaque bonne réponse sur sa vie, « Mon Appel » et le KCCisme ouvre une case, jusqu’à la photo entière. Sans compte, classement par nom et paroisse.', image: '/images/jeux/photo-cachee-partage.jpg' });
render('/bonne-annee', { title: '🎁 Un cadeau surprise pour 2027 !', description: 'Un cadeau en 3D vous attend : ouvrez-le (s’il veut bien…), feux d’artifice, compte à rebours jusqu’à minuit et bénédiction pour 2027. Puis envoyez le vôtre à vos proches sur WhatsApp.', image: '/images/bonne-annee-2027-partage.jpg' });
render('/meilleurs-voeux', { title: '💌 Vous avez reçu un message surprise. Ouvrez-le !', description: 'Meilleurs vœux 2027 à tous les membres du groupe « Je suis KCCiste ». Touchez l’enveloppe : le logo KCC en sort avec nos vœux.', image: '/images/meilleurs-voeux-2027-enveloppe.jpg' });
render('/meilleurs-voeux/paroisses', { title: '🎁 Un cadeau de vœux pour chaque paroisse', description: 'Cherchez votre paroisse et ouvrez son enveloppe KCC : une parole pour 2027, une bénédiction et une image pour votre statut.', image: '/images/meilleurs-voeux-2027-enveloppe.jpg' });
// Liens courts des vœux par paroisse (/v/41, /v/41e, /v/41p) : aperçu WhatsApp « message surprise ».
for (const p of OFFICIAL_PARISHES) {
  for (const sfx of ['', 'e', 'p']) {
    render(`/v/${p.n}${sfx}`, { title: `💌 ${p.name} : vous avez reçu un message surprise. Ouvrez-le !`, description: 'Meilleurs vœux 2027 : touchez l’enveloppe KCC pour une parole pour 2027, une bénédiction et une image pour votre statut.', image: '/images/meilleurs-voeux-2027-enveloppe.jpg' });
  }
}
render('/concours', { title: '🎤 La Belle Voix KCC : le concours de chant comme au football', description: 'Concours de chant KCC en janvier 2027 : groupes de 4, duels 1 contre 1, classement par points. Nom et paroisse de chaque chanteur et de chaque votant affichés. Inscription gratuite.', image: '/images/concours-artistes-partage.jpg' });
render('/concours/inscription', { title: '🎤 La Belle Voix KCC : tu chantes bien ? Inscris-toi', description: 'Artiste ou simple fidèle : inscription gratuite jusqu’au mercredi 6 janvier 2027, puis 2 $ par duel. Nom, numéro WhatsApp et paroisse.', image: '/images/concours-artistes-partage.jpg' });
render('/concours/exemple', { title: '🎤 La Belle Voix KCC · Groupe A · Duel 1 (exemple)', description: 'Essayez le duel d’exemple : écoutez les 2 chanteurs, votez avec votre nom et votre paroisse, puis voyez le résultat.', image: '/images/concours-artistes-partage.jpg' });
render('/coffret', { title: '🎁 Le coffret de l’alliance : un cadeau à ouvrir sur le téléphone', description: 'Pour un anniversaire, un mariage, une naissance, un voyage ou la nouvelle année : sa photo, un verset de la Torah, 3 vœux cachés et ta voix, dans un lien rien que pour lui. Ouvrez l’exemple et commandez sur WhatsApp.', image: '/images/coffret-partage.jpg' });
render('/coffret/exemple', { title: '🎁 Un coffret-cadeau pour Maman Marie (exemple)', description: 'Ouvre le coffret, avec le son : « Paix à toi », un verset, 3 vœux cachés, un vocal, un mot personnel et une image souvenir.', image: '/images/coffret-partage.jpg' });
render('/jeux/feux-unicite', { title: '🎆 Feux d’artifice de l’unicité', description: 'Des paroles montent dans le ciel : touchez celles qui disent la vérité sur l’unicité de Dieu, elles éclatent en feu d’artifice. Évitez les fausses ! 3 minutes, score et partage WhatsApp.', image: '/images/jeux/feux-unicite-partage.jpg' });
render('/jeux/un-seul-dieu', { title: '🎮 Un seul Dieu : l’Éternel', description: 'Retournez les 12 cartes et répondez aux questions sur l’unicité de Dieu : l’Éternel est Un, un homme ne peut être Dieu. Score, séries et partage WhatsApp.', image: '/images/jeux/un-seul-dieu-partage.jpg' });
render('/jeux/trois-balles', { title: '🎮 Le jeu des trois balles KCC', description: 'Rangez les balles K, C et C dans les tubes : dès qu’un tube forme KCC (Nkanda, Wambote, Wampa), il s’écrase et rapporte des points. Combien de niveaux réussirez-vous ?', image: '/images/jeux/trois-balles-partage.jpg' });
render('/parcours-neophyte', { title: '🌱 Parcours néophyte en ligne', description: 'Les 12 leçons du carnet du néophyte de l’Église Bon Nouveau Message (KCC) : je lis, je réponds à 4 questions par leçon, et je reçois mon attestation à la fin.', image: '/images/livres/parcours-neophyte-partage.jpg' });
for (const l of NEOPHYTE_LESSONS) {
  render(`/parcours-neophyte/lecon/${l.n}`, { title: `🌱 Leçon ${l.n} : ${l.title.fr}`, description: l.body.fr, image: '/images/livres/parcours-neophyte-partage.jpg' });
}
render('/jeux', { title: 'Jeux pour apprendre', description: 'Des jeux pour apprendre la foi : Les cartes KCC, La photo cachée, L’aventure du messager, le Duel des paroisses, Feux d’artifice de l’unicité, Un seul Dieu (cartes sur l’unicité de l’Éternel), le jeu des trois balles et le jeu des trois signes KCC.', image: '/images/jeux/trois-balles-partage.jpg' });
count += 1;

// Page Direct : quand un direct du code est en cours, à venir ou tout récent, le lien
// partagé montre son titre et l'image de la vidéo YouTube (et non l'image du site).
const pinnedLive = featuredLivestream(PINNED_LIVESTREAMS);
if (pinnedLive) {
  render('/direct', { title: `🔴 ${pinnedLive.title}`, description: pinnedLive.description || PAGES['/direct'][1], image: liveThumbUrl(pinnedLive) ?? undefined });
  count += 1;
}

for (const [path, [title, description]] of Object.entries(PAGES)) {
  if (path === '/direct' && pinnedLive) continue;
  render(path, { title, description, image: PAGE_IMAGES[path] || undefined });
  count += 1;
}
for (const a of editorialAnnouncements('fr')) {
  render(`/actualites/${a.id}`, { title: a.title, description: a.summary, image: a.imageUrl });
  count += 1;
}
for (const e of editorialEvents('fr')) {
  render(`/agenda/${e.id}`, { title: e.title, description: e.description, image: e.posterUrl });
  count += 1;
}
for (const c of editorialCourses('fr')) {
  render(`/academie/formations/${c.slug}`, { title: c.title, description: c.summary, image: c.coverUrl });
  count += 1;
}
// Prédications audio livrées avec le site (celles ajoutées dans l'administration passent par le Worker).
for (const s of demoAudioSermons) {
  render(`/predications/audio/${s.id}`, { title: s.title, description: sermonSummary(s), image: s.preacherPhotoUrl });
  count += 1;
}
// Photos de la galerie livrées avec le site (celles ajoutées dans l'administration passent par le Worker).
for (const p of galleryPhotos) {
  render(`/galerie/photo/${photoKey(p.src)}`, { title: p.caption.fr, description: PAGES['/galerie'][1], image: p.src });
  count += 1;
}
// Biographies des Révérends Apôtres.
for (const b of APOSTLE_BIOGRAPHIES) {
  render(`/apotres/biographies/${b.slug}`, { title: b.title.fr, description: b.sections[0].paragraphs[0].fr, image: b.image });
  count += 1;
}
// Débats audio : titre « 🎧 Écoutez… », image avec bouton ▶ et audio du sujet.
for (const t of DEBATE_TOPICS) {
  render(`/debats/${t.id}`, { title: `🎧 Écoutez : ${t.title.fr} — animé par ${t.host}`, description: `${t.intro.fr} Groupe WhatsApp « ${t.whatsappGroup} ».`, image: t.shareImage, audio: t.audio, video: t.video });
  count += 1;
}
// Challenges : image avec bouton ▶ et la vidéo mise en avant.
for (const c of CHALLENGES) {
  render(`/challenges/${c.id}`, { title: `🎤 ${c.title.fr}`, description: c.intro.fr, image: c.shareImage, audio: c.songAudio, video: c.featured[0]?.video });
  count += 1;
}
// Mémorial : pages d'hommage livrées avec le site.
for (const m of SHIPPED_MEMORIALS) {
  render(`/memorial/${m.slug}`, { title: `🕯️ ${m.honorific.fr} ${m.fullName}`, description: `${m.epitaph.fr} ${m.parish}, ${m.city}. Laissez un message de condoléances à la famille.`, image: m.shareImage ?? m.photoUrl });
  count += 1;
}
console.log(`prerender-meta : ${count} pages avec leur aperçu de partage.`);

// Plan du site pour Google (Search Console) et les autres moteurs de recherche.
// Les articles publiés plus tard dans Supabase n'y sont pas : Google les trouve par les liens du site.
const today = new Date().toISOString().slice(0, 10);
const priority = (p: string) => (p === '/' ? '1.0' : p.split('/').length === 2 ? '0.8' : '0.6');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...new Set(sitemapPaths)].map((p) => `  <url><loc>${esc(SITE + encodeURI(p))}</loc><lastmod>${today}</lastmod><priority>${priority(p)}</priority></url>`).join('\n')}
</urlset>
`;
writeFileSync(join(DIST, 'sitemap.xml'), sitemap);
console.log(`prerender-meta : sitemap.xml avec ${new Set(sitemapPaths).size} adresses.`);

// Nouveautés du contenu livré avec le site, lues chaque minute par le Worker pour les notifications.
writeFileSync(join(DIST, 'notifications-nouveautes.json'), JSON.stringify(buildNotificationFeed()));
console.log('prerender-meta : notifications-nouveautes.json écrit.');
