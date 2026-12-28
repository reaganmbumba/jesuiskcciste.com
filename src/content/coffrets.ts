/**
 * « Le coffret de l’alliance » : cadeau à ouvrir sur le téléphone, fait pour une
 * seule personne (/coffret/<code>). Reagan le prépare pour ses clients dans
 * /admin/coffrets ; la page de présentation (/coffret) montre l’exemple et les prix.
 *
 * Versets : uniquement la Torah (Genèse → 2 Chroniques), texte français de la
 * Bible Torah (Tanakh) déjà utilisé sur /versets ; l’anglais et le portugais sont
 * traduits de ce texte français.
 */

export type Tri = readonly [string, string, string];
export type Locale3 = 'fr' | 'en' | 'pt';
export const triOf = (t: Tri, l: Locale3) => t[{ fr: 0, en: 1, pt: 2 }[l]];
/** « Ta fille Esther » → « ta fille Esther » au milieu d’une phrase. */
export const midName = (name: string) => (/^(Ta|Ton|Tes|Votre|Vos|Your|A|O|As|Os|Tua|Teu|Tuas|Teus)\s/.test(name) ? name[0].toLowerCase() + name.slice(1) : name);

/** Prix proposés (à ajuster ici). */
export const GIFT_TIERS: { id: 'simple' | 'complet' | 'video'; label: Tri; price: string; includes: Tri }[] = [
  { id: 'simple', label: ['Coffret simple', 'Simple box', 'Cofre simples'], price: '2 $ · 5 000 FC',
    includes: ['Les noms, un verset choisi pour sa situation, 3 vœux cachés et un mot personnel.', 'The names, a verse chosen for their situation, 3 hidden wishes and a personal word.', 'Os nomes, um versículo escolhido para a sua situação, 3 votos escondidos e uma palavra pessoal.'] },
  { id: 'complet', label: ['Coffret complet', 'Full box', 'Cofre completo'], price: '5 $ · 12 500 FC',
    includes: ['Tout le coffret simple, avec sa photo dans un cadre doré, ta voix dans un vocal et une image à son nom à mettre en statut.', 'Everything in the simple box, plus their photo in a golden frame, your voice in a voice note and a picture with their name for their status.', 'Tudo do cofre simples, com a sua foto numa moldura dourada, a tua voz numa mensagem de voz e uma imagem com o seu nome para o estado.'] },
  { id: 'video', label: ['Vidéo chantée', 'Sung video', 'Vídeo cantado'], price: '15 $ · 37 500 FC',
    includes: ['Ses photos en musique, avec les paroles à l’écran, en plus du coffret complet.', 'Their photos set to music, with the lyrics on screen, on top of the full box.', 'As suas fotos com música e a letra no ecrã, além do cofre completo.'] },
];

/** Numéro WhatsApp pour commander un coffret (contact du site). */
export const GIFT_ORDER_PHONE = '243840238592';

export interface GiftVerse { ref: string; book: Tri; place: string; text: Tri }

const PS: Tri = ['Psaumes', 'Psalms', 'Salmos'];
const v = (ref: string, book: Tri, place: string, fr: string, en: string, pt: string): GiftVerse => ({ ref, book, place, text: [fr, en, pt] });

export const GIFT_VERSES: GiftVerse[] = [
  v('psa 65:12', PS, '65:12', 'Tu couronnes l’année de tes bienfaits ; les sentiers que tu foules ruissellent de délices.', 'You crown the year with your goodness; the paths you walk overflow with delights.', 'Coroas o ano com os teus benefícios; os caminhos que pisas transbordam de delícias.'),
  v('lam 3:22-23', ['Lamentations', 'Lamentations', 'Lamentações'], '3:22-23', 'C’est que les bontés de l’Éternel ne sont pas taries et que sa miséricorde n’est pas épuisée. Elles se renouvellent chaque matin, infinie est ta bienveillance.', 'The kindnesses of the Eternal have not run dry and his mercy is not exhausted. They are new every morning; endless is your goodness.', 'As bondades do Eterno não se esgotaram e a sua misericórdia não acabou. Renovam-se cada manhã; infinita é a tua benevolência.'),
  v('nom 6:24-26', ['Nombres', 'Numbers', 'Números'], '6:24-26', 'Que l’Éternel te bénisse et te protège ! Que l’Éternel fasse rayonner sa face sur toi et te soit bienveillant ! Que l’Éternel dirige son regard vers toi et t’accorde la paix !', 'May the Eternal bless you and keep you! May the Eternal make his face shine on you and be gracious to you! May the Eternal turn his gaze toward you and give you peace!', 'Que o Eterno te abençoe e te proteja! Que o Eterno faça resplandecer a sua face sobre ti e te seja benévolo! Que o Eterno dirija o seu olhar para ti e te dê a paz!'),
  v('psa 90:12', PS, '90:12', 'Apprends-nous donc à compter nos jours, pour que nous acquérions un cœur ouvert à la sagesse.', 'Teach us to number our days, so that we may gain a heart open to wisdom.', 'Ensina-nos a contar os nossos dias, para que alcancemos um coração aberto à sabedoria.'),
  v('psa 121:7-8', PS, '121:7-8', 'Que l’Éternel te préserve de tout mal, qu’il protège ta vie ! Que le Seigneur protège tes allées et venues, désormais et durant l’éternité !', 'May the Eternal keep you from all harm and protect your life! May the Lord guard your going out and your coming in, now and for evermore!', 'Que o Eterno te guarde de todo o mal e proteja a tua vida! Que o Senhor proteja as tuas idas e vindas, desde agora e para sempre!'),
  v('psa 139:13-14', PS, '139:13-14', 'Car c’est toi qui as façonné mes reins, tu m’as pétri dans le sein de ma mère. Je te rends grâce de m’avoir si merveilleusement distingué ; tes œuvres sont prodigieuses, mon âme le sait parfaitement.', 'For it is you who formed my inner being; you shaped me in my mother’s womb. I thank you for making me so wonderfully; your works are marvellous, my soul knows it well.', 'Pois foste tu que formaste o meu interior, tu me moldaste no ventre da minha mãe. Dou-te graças por me teres feito de modo tão maravilhoso; as tuas obras são prodigiosas, a minha alma o sabe muito bem.'),
  v('gen 2:24', ['Genèse', 'Genesis', 'Génesis'], '2:24', 'C’est pourquoi l’homme abandonne son père et sa mère ; il s’unit à sa femme, et ils deviennent une seule chair.', 'That is why a man leaves his father and his mother; he is joined to his wife, and they become one flesh.', 'Por isso o homem deixa o seu pai e a sua mãe; une-se à sua mulher, e tornam-se uma só carne.'),
  v('pro 18:22', ['Proverbes', 'Proverbs', 'Provérbios'], '18:22', 'Qui a trouvé une femme distinguée a trouvé le bonheur et a obtenu une faveur de l’Éternel.', 'He who has found a worthy wife has found happiness and received a favour from the Eternal.', 'Quem encontrou uma mulher distinta encontrou a felicidade e alcançou um favor do Eterno.'),
  v('gen 2:18', ['Genèse', 'Genesis', 'Génesis'], '2:18', 'L’Éternel-Dieu dit : « Il n’est pas bon que l’homme soit isolé ; je lui ferai une aide digne de lui. »', 'The Eternal God said: “It is not good for man to be alone; I will make him a helper worthy of him.”', 'O Eterno Deus disse: «Não é bom que o homem esteja só; far-lhe-ei uma ajuda digna dele.»'),
  v('psa 127:3', PS, '127:3', 'Voyez, le vrai don de l’Éternel, ce sont des fils ; sa récompense, c’est le fruit des entrailles.', 'See, the true gift of the Eternal is children; his reward is the fruit of the womb.', 'Vede, o verdadeiro dom do Eterno são os filhos; a sua recompensa é o fruto do ventre.'),
  v('psa 103:2-3', PS, '103:2-3', 'Bénis, mon âme, l’Éternel, et n’oublie aucun de ses bienfaits. C’est lui qui pardonne toutes tes fautes, guérit toutes tes souffrances.', 'Bless the Eternal, O my soul, and forget none of his benefits. It is he who forgives all your faults and heals all your sufferings.', 'Bendiz, ó minha alma, o Eterno, e não esqueças nenhum dos seus benefícios. É ele quem perdoa todas as tuas faltas e cura todos os teus sofrimentos.'),
  v('jer 17:14', ['Jérémie', 'Jeremiah', 'Jeremias'], '17:14', 'Guéris-moi, Seigneur, et je serai guéri ; sauve-moi et je serai sauvé, car tu es l’objet de mes louanges.', 'Heal me, Lord, and I shall be healed; save me and I shall be saved, for you are the one I praise.', 'Cura-me, Senhor, e serei curado; salva-me e serei salvo, pois tu és o objeto dos meus louvores.'),
  v('esa 41:10', ['Isaïe', 'Isaiah', 'Isaías'], '41:10', 'Ne crains rien, car je suis avec toi ; ne sois point affolé, car je suis ton Dieu. Je t’affermis, je t’assiste et te soutiens par ma droite, armée de justice.', 'Fear nothing, for I am with you; do not be dismayed, for I am your God. I strengthen you, I help you and uphold you with my right hand, armed with justice.', 'Não temas, porque estou contigo; não te assustes, porque sou o teu Deus. Eu te fortaleço, te ajudo e te sustento com a minha destra, armada de justiça.'),
  v('pro 3:5-6', ['Proverbes', 'Proverbs', 'Provérbios'], '3:5-6', 'Confie-toi en l’Éternel de tout cœur, mais ne te repose pas sur ton intelligence. Dans toutes tes voies, songe à lui, et il aplanira ta route.', 'Trust in the Eternal with all your heart, and do not rely on your own understanding. In all your ways think of him, and he will make your road smooth.', 'Confia no Eterno de todo o coração e não te apoies na tua inteligência. Em todos os teus caminhos pensa nele, e ele aplanará a tua estrada.'),
  v('psa 128:2', PS, '128:2', 'Oui, le produit de ton travail, tu le mangeras, tu seras heureux, le bien sera ton partage.', 'Yes, you will eat the fruit of your labour; you will be happy, and good will be your share.', 'Sim, comerás o fruto do teu trabalho; serás feliz, e o bem será a tua parte.'),
  v('pro 22:29', ['Proverbes', 'Proverbs', 'Provérbios'], '22:29', 'Vois cet homme diligent dans son travail : il pourra paraître devant les rois au lieu de se tenir auprès des gens obscurs.', 'See the man who is diligent in his work: he will stand before kings rather than among obscure people.', 'Vê o homem diligente no seu trabalho: poderá apresentar-se diante dos reis em vez de ficar entre gente obscura.'),
  v('gen 28:15', ['Genèse', 'Genesis', 'Génesis'], '28:15', 'Oui, je suis avec toi ; je veillerai sur chacun de tes pas et je te ramènerai dans cette contrée, car je ne veux point t’abandonner avant d’avoir accompli ce que je t’ai promis.', 'Yes, I am with you; I will watch over each of your steps and bring you back to this land, for I will not leave you until I have done what I promised you.', 'Sim, estou contigo; velarei por cada um dos teus passos e te farei voltar a esta terra, pois não te abandonarei antes de cumprir o que te prometi.'),
  v('jos 1:9', ['Josué', 'Joshua', 'Josué'], '1:9', 'Sois fort et résolu, sans peur et sans faiblesse ! Car l’Éternel, ton Dieu, sera avec toi dans toutes tes voies.', 'Be strong and resolute, without fear and without weakness! For the Eternal, your God, will be with you in all your ways.', 'Sê forte e resoluto, sem medo e sem fraqueza! Porque o Eterno, o teu Deus, estará contigo em todos os teus caminhos.'),
  v('psa 23:4', PS, '23:4', 'Dussé-je suivre la sombre vallée de la mort, je ne craindrais aucun mal, car tu serais avec moi ; ton soutien et ton appui seraient ma consolation.', 'Even if I walk through the dark valley of death, I will fear no harm, for you are with me; your support and your help are my comfort.', 'Ainda que eu ande pelo vale sombrio da morte, não temerei mal algum, porque tu estás comigo; o teu apoio e o teu amparo são a minha consolação.'),
  v('lam 3:31-33', ['Lamentations', 'Lamentations', 'Lamentações'], '3:31-33', 'Car le Seigneur ne délaisse pas à tout jamais ; mais quand il a frappé, il exerce sa pitié selon l’étendue de sa bonté.', 'For the Lord does not abandon for ever; when he has struck, he shows pity according to the greatness of his goodness.', 'Pois o Senhor não abandona para sempre; quando feriu, tem compaixão segundo a grandeza da sua bondade.'),
  v('esa 25:8', ['Isaïe', 'Isaiah', 'Isaías'], '25:8', 'À jamais il anéantira la mort, et ainsi le Dieu éternel fera sécher les larmes sur tout visage.', 'He will destroy death for ever, and so the eternal God will wipe away the tears from every face.', 'Ele destruirá a morte para sempre, e assim o Deus eterno enxugará as lágrimas de todos os rostos.'),
  v('1ch 16:34', ['1 Chroniques', '1 Chronicles', '1 Crónicas'], '16:34', 'Rendez hommage à l’Éternel, car il est bon, car sa grâce dure à jamais.', 'Give thanks to the Eternal, for he is good, for his grace endures for ever.', 'Rendei graças ao Eterno, porque ele é bom, porque a sua graça dura para sempre.'),
  v('1sa 7:12', ['1 Samuel', '1 Samuel', '1 Samuel'], '7:12', 'Samuel prit alors une pierre et l’appela Eben-Haézer, en disant : « Dieu nous a assistés jusqu’ici. »', 'Samuel then took a stone and named it Eben-Haezer, saying: “God has helped us until now.”', 'Samuel tomou então uma pedra e chamou-lhe Eben-Haézer, dizendo: «Deus ajudou-nos até aqui.»'),
  v('psa 116:12-13', PS, '116:12-13', 'Que ferai-je pour l’Éternel en retour de toutes ses bontés pour moi ? Je lèverai la coupe du salut, et proclamerai le nom de l’Éternel.', 'What shall I do for the Eternal in return for all his kindness to me? I will lift up the cup of salvation and proclaim the name of the Eternal.', 'Que farei ao Eterno em troca de todas as suas bondades para comigo? Levantarei o cálice da salvação e proclamarei o nome do Eterno.'),
];

export const findVerse = (ref: string | null | undefined) => GIFT_VERSES.find((x) => x.ref === ref) ?? null;
export const verseLabel = (x: GiftVerse, l: Locale3) => `${triOf(x.book, l)} ${x.place}`;

export interface GiftOccasion {
  id: string;
  label: Tri;
  /** Grand titre affiché à l’ouverture. */
  headline: Tri;
  verses: string[];
  /** Vœux proposés (les 3 premiers sont mis par défaut). */
  wishes: Tri[];
}

export const GIFT_OCCASIONS: GiftOccasion[] = [
  { id: 'anniversaire', label: ['Anniversaire', 'Birthday', 'Aniversário'], headline: ['Joyeux anniversaire !', 'Happy birthday!', 'Feliz aniversário!'],
    verses: ['psa 139:13-14', 'psa 90:12', 'psa 121:7-8'],
    wishes: [
      ['Une longue vie dans la crainte de l’Éternel et dans la paix.', 'A long life in the fear of the Eternal and in peace.', 'Uma longa vida no temor do Eterno e em paz.'],
      ['Une santé solide pour toute la nouvelle année de ta vie.', 'Strong health for the whole new year of your life.', 'Uma saúde forte para todo o novo ano da tua vida.'],
      ['Que chacun de tes projets porte du fruit.', 'May each of your plans bear fruit.', 'Que cada um dos teus projetos dê fruto.'],
      ['Beaucoup de joie et de rires avec ceux que tu aimes.', 'Much joy and laughter with those you love.', 'Muita alegria e risos com os que amas.'],
    ] },
  { id: 'nouvel-an', label: ['Nouvelle année', 'New Year', 'Ano Novo'], headline: ['Bonne et heureuse année !', 'Happy New Year!', 'Feliz Ano Novo!'],
    verses: ['psa 65:12', 'lam 3:22-23', 'nom 6:24-26'],
    wishes: [
      ['La paix de l’Éternel dans ton cœur et dans ta maison, tous les jours de l’année.', 'The peace of the Eternal in your heart and your home, every day of the year.', 'A paz do Eterno no teu coração e na tua casa, todos os dias do ano.'],
      ['Une santé solide : seulement des bonnes nouvelles.', 'Strong health: only good news.', 'Uma saúde forte: só boas notícias.'],
      ['Un travail béni et des portes qui s’ouvrent.', 'Blessed work and doors that open.', 'Um trabalho abençoado e portas que se abrem.'],
      ['Une famille unie et beaucoup de rires à la maison.', 'A united family and lots of laughter at home.', 'Uma família unida e muitas gargalhadas em casa.'],
    ] },
  { id: 'mariage', label: ['Mariage', 'Wedding', 'Casamento'], headline: ['Heureux mariage !', 'Happy wedding!', 'Feliz casamento!'],
    verses: ['gen 2:24', 'pro 18:22', 'gen 2:18'],
    wishes: [
      ['Un foyer bâti sur l’Éternel, solide comme le roc.', 'A home built on the Eternal, solid as a rock.', 'Um lar construído sobre o Eterno, sólido como a rocha.'],
      ['La patience, le respect et l’amour qui grandissent chaque jour.', 'Patience, respect and love that grow every day.', 'Paciência, respeito e amor que crescem cada dia.'],
      ['Des enfants bénis et une maison pleine de joie.', 'Blessed children and a house full of joy.', 'Filhos abençoados e uma casa cheia de alegria.'],
      ['Que votre union soit un exemple pour la paroisse.', 'May your union be an example for the parish.', 'Que a vossa união seja um exemplo para a paróquia.'],
    ] },
  { id: 'naissance', label: ['Naissance', 'Birth', 'Nascimento'], headline: ['Bienvenue au bébé !', 'Welcome, little one!', 'Bem-vindo, bebé!'],
    verses: ['psa 127:3', 'nom 6:24-26', 'psa 139:13-14'],
    wishes: [
      ['Que l’enfant grandisse en sagesse et en santé.', 'May the child grow in wisdom and in health.', 'Que a criança cresça em sabedoria e saúde.'],
      ['Que la maman se rétablisse vite et bien.', 'May the mother recover quickly and well.', 'Que a mamã recupere depressa e bem.'],
      ['Des nuits paisibles et des parents remplis de joie.', 'Peaceful nights and parents full of joy.', 'Noites tranquilas e pais cheios de alegria.'],
    ] },
  { id: 'sante', label: ['Guérison', 'Get well', 'Melhoras'], headline: ['Prompt rétablissement !', 'Get well soon!', 'Rápidas melhoras!'],
    verses: ['psa 103:2-3', 'jer 17:14', 'esa 41:10'],
    wishes: [
      ['Que l’Éternel te relève et te rende toutes tes forces.', 'May the Eternal raise you up and give you back all your strength.', 'Que o Eterno te levante e te devolva todas as tuas forças.'],
      ['Que la douleur s’en aille et que le sommeil revienne.', 'May the pain go away and sleep come back.', 'Que a dor vá embora e o sono volte.'],
      ['Que tu sois bientôt de retour au culte avec nous.', 'May you soon be back at the service with us.', 'Que estejas em breve de volta ao culto connosco.'],
    ] },
  { id: 'reussite', label: ['Travail, études, examens', 'Work, studies, exams', 'Trabalho, estudos, exames'], headline: ['Félicitations !', 'Congratulations!', 'Parabéns!'],
    verses: ['pro 3:5-6', 'psa 128:2', 'pro 22:29'],
    wishes: [
      ['La réussite dans tout ce que tu entreprends.', 'Success in everything you undertake.', 'Sucesso em tudo o que empreenderes.'],
      ['La sagesse qui vient de l’Éternel pour bien choisir.', 'The wisdom that comes from the Eternal to choose well.', 'A sabedoria que vem do Eterno para escolher bem.'],
      ['Que le fruit de ton travail nourrisse toute ta maison.', 'May the fruit of your work feed your whole household.', 'Que o fruto do teu trabalho alimente toda a tua casa.'],
    ] },
  { id: 'voyage', label: ['Voyage', 'Journey', 'Viagem'], headline: ['Bon voyage !', 'Safe journey!', 'Boa viagem!'],
    verses: ['psa 121:7-8', 'gen 28:15', 'jos 1:9'],
    wishes: [
      ['Une route sûre, à l’aller comme au retour.', 'A safe road, going and coming back.', 'Um caminho seguro, na ida e na volta.'],
      ['Que l’Éternel ouvre devant toi toutes les portes.', 'May the Eternal open every door before you.', 'Que o Eterno abra diante de ti todas as portas.'],
      ['Que tu reviennes vite, en bonne santé, vers les tiens.', 'May you come back soon, in good health, to your loved ones.', 'Que voltes depressa, com saúde, para os teus.'],
    ] },
  { id: 'consolation', label: ['Consolation (deuil)', 'Comfort (mourning)', 'Consolação (luto)'], headline: ['Courage, nous sommes avec toi', 'Take heart, we are with you', 'Coragem, estamos contigo'],
    verses: ['psa 23:4', 'lam 3:31-33', 'esa 25:8'],
    wishes: [
      ['Que l’Éternel console ton cœur et sèche tes larmes.', 'May the Eternal comfort your heart and dry your tears.', 'Que o Eterno console o teu coração e enxugue as tuas lágrimas.'],
      ['La force de tenir debout, jour après jour.', 'The strength to stand, day after day.', 'A força de ficar de pé, dia após dia.'],
      ['Que la famille reste unie dans cette épreuve.', 'May the family stay united in this trial.', 'Que a família permaneça unida nesta provação.'],
    ] },
  { id: 'merci', label: ['Remerciement', 'Thank you', 'Agradecimento'], headline: ['Merci du fond du cœur !', 'Thank you from the heart!', 'Obrigado do fundo do coração!'],
    verses: ['1ch 16:34', '1sa 7:12', 'psa 116:12-13'],
    wishes: [
      ['Que l’Éternel te rende au centuple tout le bien que tu as fait.', 'May the Eternal repay you a hundredfold for all the good you have done.', 'Que o Eterno te retribua cem vezes todo o bem que fizeste.'],
      ['Que ta maison ne manque jamais de rien.', 'May your home never lack anything.', 'Que a tua casa nunca tenha falta de nada.'],
      ['Que ta bonté te revienne en bénédictions.', 'May your kindness come back to you as blessings.', 'Que a tua bondade volte para ti em bênçãos.'],
    ] },
];

export const findOccasion = (id: string | null | undefined) => GIFT_OCCASIONS.find((o) => o.id === id) ?? GIFT_OCCASIONS[0];

/** Ce que contient un coffret, tel que la page l’ouvre. */
export interface GiftBoxData {
  id: string;
  occasion: string;
  recipient: string;
  sender: string;
  lang: Locale3;
  verseRef: string | null;
  wishes: string[];
  word: string;
  photoUrl: string | null;
  audioUrl: string | null;
}

/** Exemple à montrer aux clients (/coffret/exemple) : personnes imaginaires, image dessinée. */
export const GIFT_EXAMPLE: Record<Locale3, GiftBoxData> = {
  fr: { id: 'exemple', occasion: 'anniversaire', recipient: 'Maman Marie', sender: 'Ta fille Esther', lang: 'fr', verseRef: 'psa 139:13-14',
    wishes: ['Une longue vie dans la crainte de l’Éternel et dans la paix.', 'Une santé solide pour toute la nouvelle année de ta vie.', 'Mama, Nzambe apambola yo mingi ! (Que Dieu te bénisse beaucoup !)'],
    word: 'Maman, merci pour tes prières, tes conseils et ton bon fufu du dimanche. Tu es mon exemple de foi. Je t’aime.', photoUrl: '/images/coffret/exemple-portrait.svg', audioUrl: '/audio/coffret-exemple-fr.mp3' },
  en: { id: 'exemple', occasion: 'anniversaire', recipient: 'Mama Marie', sender: 'Your daughter Esther', lang: 'en', verseRef: 'psa 139:13-14',
    wishes: ['A long life in the fear of the Eternal and in peace.', 'Strong health for the whole new year of your life.', 'Mama, Nzambe apambola yo mingi! (May God bless you greatly!)'],
    word: 'Mum, thank you for your prayers, your advice and your good Sunday fufu. You are my example of faith. I love you.', photoUrl: '/images/coffret/exemple-portrait.svg', audioUrl: '/audio/coffret-exemple-en.mp3' },
  pt: { id: 'exemple', occasion: 'anniversaire', recipient: 'Mamã Marie', sender: 'A tua filha Esther', lang: 'pt', verseRef: 'psa 139:13-14',
    wishes: ['Uma longa vida no temor do Eterno e em paz.', 'Uma saúde forte para todo o novo ano da tua vida.', 'Mama, Nzambe apambola yo mingi! (Que Deus te abençoe muito!)'],
    word: 'Mamã, obrigada pelas tuas orações, pelos teus conselhos e pelo bom fufu de domingo. És o meu exemplo de fé. Amo-te.', photoUrl: '/images/coffret/exemple-portrait.svg', audioUrl: '/audio/coffret-exemple-pt.mp3' },
};
