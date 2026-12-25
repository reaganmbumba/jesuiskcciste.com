/**
 * Jeu « Feux d’artifice de l’unicité » (/jeux/feux-unicite).
 *
 * Des paroles montent dans le ciel. Toucher une parole VRAIE sur l’unicité de
 * Dieu la fait éclater en feu d’artifice ; toucher une parole FAUSSE coûte une
 * vie et montre la correction. Les paroles reprennent les textes déjà publiés
 * sur le site (Oracle, attributs de l’Éternel, Catéchisme, liturgie, livre
 * « Le KCCiste face à Noël ») : aucune doctrine nouvelle.
 */
import type { Tri } from '@/i18n';

const l = (fr: string, en: string, pt: string): Tri => ({ fr, en, pt });

export interface FireWord { text: Tri; /** Verset ou texte officiel, pour une parole vraie ; correction pour une fausse. */ note: Tri }

export const TRUE_WORDS: FireWord[] = [
  { text: l('L’Éternel est Un !', 'The Eternal is One!', 'O Eterno é Um!'), note: l('Deutéronome 6 : 4', 'Deuteronomy 6:4', 'Deuteronómio 6:4') },
  { text: l('Un homme ne peut être Dieu', 'A man cannot be God', 'Um homem não pode ser Deus'), note: l('Oracle du 15 avril 2003', 'Oracle of 15 April 2003', 'Oráculo de 15 de abril de 2003') },
  { text: l('L’Éternel est Invisible', 'The Eternal is Invisible', 'O Eterno é Invisível'), note: l('Attributs de l’Éternel', 'Attributes of the Eternal', 'Atributos do Eterno') },
  { text: l('L’Éternel est Immuable', 'The Eternal is Unchanging', 'O Eterno é Imutável'), note: l('Attributs de l’Éternel', 'Attributes of the Eternal', 'Atributos do Eterno') },
  { text: l('Il n’en est point d’autre', 'There is none else', 'Não há outro'), note: l('Ésaïe 45 : 22', 'Isaiah 45:22', 'Isaías 45:22') },
  { text: l('L’Éternel seul est Sauveur', 'The Eternal alone is Saviour', 'Só o Eterno é Salvador'), note: l('Ésaïe 43 : 11', 'Isaiah 43:11', 'Isaías 43:11') },
  { text: l('Dieu n’est pas un fils d’Adam', 'God is not a son of man', 'Deus não é filho do homem'), note: l('Nombres 23 : 19', 'Numbers 23:19', 'Números 23:19') },
  { text: l('L’Éternel est Créateur', 'The Eternal is Creator', 'O Eterno é Criador'), note: l('La Profession de foi', 'The Profession of faith', 'A Profissão de fé') },
  { text: l('L’Éternel est Omniprésent', 'The Eternal is Ever-present', 'O Eterno é Omnipresente'), note: l('Jérémie 23 : 24', 'Jeremiah 23:24', 'Jeremias 23:24') },
  { text: l('L’Éternel est Incomparable', 'The Eternal is Incomparable', 'O Eterno é Incomparável'), note: l('Ésaïe 40 : 25', 'Isaiah 40:25', 'Isaías 40:25') },
  { text: l('Son nom est Yawe', 'His name is Yahweh', 'O seu nome é Yahweh'), note: l('Exode 3 : 15', 'Exodus 3:15', 'Êxodo 3:15') },
  { text: l('Njambe azali se moko', 'Njambe azali se moko', 'Njambe azali se moko'), note: l('« Dieu est un seul » · Actes d’Alliance', '“God is only one” · Covenant Acts', '«Deus é um só» · Atos de Aliança') },
  { text: l('Sans image ni représentation', 'Without image or likeness', 'Sem imagem nem representação'), note: l('Attributs de l’Éternel', 'Attributes of the Eternal', 'Atributos do Eterno') },
  { text: l('Il pardonne en son propre Nom', 'He forgives in his own Name', 'Perdoa em seu próprio Nome'), note: l('Catéchisme', 'Catechism', 'Catecismo') },
  { text: l('Nul ne peut le voir et vivre', 'No man can see him and live', 'Ninguém o pode ver e viver'), note: l('Exode 33 : 20', 'Exodus 33:20', 'Êxodo 33:20') },
  { text: l('Il ne naît pas, il ne meurt pas', 'He is not born, he does not die', 'Não nasce, não morre'), note: l('Le KCCiste face à Noël', 'The KCCist and Christmas', 'O KCCista perante o Natal') },
  { text: l('Seigneur des seigneurs', 'Lord of lords', 'Senhor dos senhores'), note: l('La Profession de foi', 'The Profession of faith', 'A Profissão de fé') },
  { text: l('Il ne donne sa gloire à aucun autre', 'He gives his glory to no other', 'Não dá a sua glória a outro'), note: l('Ésaïe 42 : 8', 'Isaiah 42:8', 'Isaías 42:8') },
  { text: l('L’Éternel est Omniscient', 'The Eternal is All-knowing', 'O Eterno é Omnisciente'), note: l('Attributs de l’Éternel', 'Attributes of the Eternal', 'Atributos do Eterno') },
  { text: l('L’Éternel est Omnipotent', 'The Eternal is Almighty', 'O Eterno é Omnipotente'), note: l('Attributs de l’Éternel', 'Attributes of the Eternal', 'Atributos do Eterno') },
  { text: l('Yawe azali se moko', 'Yawe azali se moko', 'Yawe azali se moko'), note: l('« Yawe est un seul » · Première Onction', '“Yahweh is only one” · First Anointing', '«Yahweh é um só» · Primeira Unção') },
  { text: l('L’Éternel est Immatériel', 'The Eternal is Immaterial', 'O Eterno é Imaterial'), note: l('Attributs de l’Éternel', 'Attributes of the Eternal', 'Atributos do Eterno') },
];

export const FALSE_WORDS: FireWord[] = [
  { text: l('Dieu est né un 25 décembre', 'God was born on 25 December', 'Deus nasceu a 25 de dezembro'), note: l('Faux : l’Éternel ne naît pas.', 'False: the Eternal is not born.', 'Falso: o Eterno não nasce.') },
  { text: l('Dieu est fait de trois personnes', 'God is made of three persons', 'Deus é feito de três pessoas'), note: l('Faux : l’Éternel est Un.', 'False: the Eternal is One.', 'Falso: o Eterno é Um.') },
  { text: l('Un homme peut devenir Dieu', 'A man can become God', 'Um homem pode tornar-se Deus'), note: l('Faux : un homme ne peut être Dieu.', 'False: a man cannot be God.', 'Falso: um homem não pode ser Deus.') },
  { text: l('On peut voir Dieu', 'God can be seen', 'Pode-se ver Deus'), note: l('Faux : l’Éternel est Invisible.', 'False: the Eternal is Invisible.', 'Falso: o Eterno é Invisível.') },
  { text: l('Dieu a une mère', 'God has a mother', 'Deus tem uma mãe'), note: l('Faux : il n’a ni mère ni fils de sa nature.', 'False: he has no mother and no son of his nature.', 'Falso: não tem mãe nem filho da sua natureza.') },
  { text: l('Il faut une statue pour prier', 'You need a statue to pray', 'É preciso uma estátua para orar'), note: l('Faux : l’Éternel est sans image.', 'False: the Eternal has no image.', 'Falso: o Eterno não tem imagem.') },
  { text: l('Dieu change de forme', 'God changes form', 'Deus muda de forma'), note: l('Faux : l’Éternel est Immuable.', 'False: the Eternal is Unchanging.', 'Falso: o Eterno é Imutável.') },
  { text: l('Plusieurs dieux nous sauvent', 'Several gods save us', 'Vários deuses salvam-nos'), note: l('Faux : l’Éternel seul est Sauveur.', 'False: the Eternal alone is Saviour.', 'Falso: só o Eterno é Salvador.') },
  { text: l('Dieu peut mourir', 'God can die', 'Deus pode morrer'), note: l('Faux : l’Éternel est Éternel.', 'False: the Eternal is Eternal.', 'Falso: o Eterno é Eterno.') },
  { text: l('Les ancêtres sont des dieux', 'The ancestors are gods', 'Os antepassados são deuses'), note: l('Faux : il n’en est point d’autre.', 'False: there is none else.', 'Falso: não há outro.') },
  { text: l('Dieu exige un sacrifice pour pardonner', 'God demands a sacrifice to forgive', 'Deus exige um sacrifício para perdoar'), note: l('Faux : il pardonne en son Nom, sans sacrifice.', 'False: he forgives in his Name, without sacrifice.', 'Falso: perdoa em seu Nome, sem sacrifício.') },
  { text: l('Dieu habite un seul lieu', 'God lives in one place only', 'Deus mora num só lugar'), note: l('Faux : l’Éternel est Omniprésent.', 'False: the Eternal is Ever-present.', 'Falso: o Eterno é Omnipresente.') },
  { text: l('Dieu est un fils d’Adam', 'God is a son of man', 'Deus é filho do homem'), note: l('Faux : Nombres 23 : 19.', 'False: Numbers 23:19.', 'Falso: Números 23:19.') },
];

/** Durée d’une partie (secondes) et nombre de vies. */
export const ROUND_SECONDS = 60;
export const LIVES = 3;
