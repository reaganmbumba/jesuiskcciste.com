import { fr, pt, type GroupEdition } from './types';

const PRIERE_FR = `*Commençons la journée à genoux :*
« Seigneur Éternel, nous Te rendons grâce de nous avoir offert l'occasion de nous lever en ce jour et de nous tenir devant Toi, afin de commémorer Ta bonté et Ta bienveillance, Toi qui nous as indiqué le chemin du salut. Daigne, Seigneur Éternel, recevoir nos actions de grâces. Qu'il en soit ainsi par Ton Saint Nom. Alléluia ! »`;
const PRIERE_PT = `*Comecemos o dia de joelhos:*
« Senhor Eterno, damos-Te graças por nos teres concedido a oportunidade de nos levantarmos neste dia e de estarmos diante de Ti, para celebrar a Tua bondade e a Tua benevolência, Tu que nos indicaste o caminho da salvação. Digna-Te, Senhor Eterno, receber as nossas ações de graças. Assim seja pelo Teu Santo Nome. Aleluia! »`;

export const edition: GroupEdition = {
  date: '2026-12-22',
  messages: [
    {
      heure: '06 h 00',
      titre: { fr: 'Bonjour KCCiste', pt: 'Bom dia, KCCista' },
      fr: fr(`*Paix à vous, KCCistes !*

*La réponse du quiz d'hier* : C.
Selon le Catéchisme, l'Éternel ne demande aucun sacrifice pour pardonner. « Il demande la décision de cesser définitivement tout péché et la sincérité dans la confession. » Bravo à tous ceux qui ont trouvé !

${PRIERE_FR}

*Au programme aujourd'hui*
09 h · La Parole du jour
12 h · Le Catéchisme en 3 questions
15 h · À découvrir sur le site
18 h · Le journal KCC
20 h 30 · Le quiz du soir
22 h · Bonne nuit`),
      pt: pt(`*Paz a vós, KCCistas!*

*A resposta do quiz de ontem*: C.
Segundo o Catecismo, o Eterno não pede nenhum sacrifício para perdoar. « Ele pede a decisão de abandonar definitivamente todo o pecado e a sinceridade na confissão. » Parabéns a todos os que acertaram!

${PRIERE_PT}

*O programa de hoje*
09 h · A Palavra do dia
12 h · O Catecismo em 3 perguntas
15 h · A descobrir no site
18 h · O jornal KCC
20 h 30 · O quiz da noite
22 h · Boa noite`),
    },
    {
      heure: '09 h 00',
      titre: { fr: 'La Parole du jour', pt: 'A Palavra do dia' },
      fr: fr(`*La Parole du jour*

« Écoute, Israël ! l'Éternel, notre Dieu, est le seul Éternel. Tu aimeras l'Éternel, ton Dieu, de tout ton cœur, de toute ton âme et de toute ta force. »
_Deutéronome 6 : 4-5_

*Pour la journée* : aimer l'Éternel « de toute sa force », c'est aussi dans le travail, la parole et la famille. Choisissez aujourd'hui une action précise faite pour Lui.

Écrivez en commentaire : « Aujourd'hui, pour l'Éternel, je vais… »`),
      pt: pt(`*A Palavra do dia*

« Ouve, Israel: o Eterno, nosso Deus, é o único Eterno. Amarás, pois, o Eterno, teu Deus, de todo o teu coração, de toda a tua alma e de todas as tuas forças. »
_Deuteronómio 6:4-5_

*Para o dia*: amar o Eterno « de todas as suas forças » é também no trabalho, na palavra e na família. Escolha hoje uma ação concreta feita para Ele.

Escreva nos comentários: « Hoje, pelo Eterno, eu vou… »`),
    },
    {
      heure: '12 h 00',
      titre: { fr: 'Le Catéchisme en 3 questions', pt: 'O Catecismo em 3 perguntas' },
      fr: fr(`*Le Catéchisme en 3 questions*
Aujourd'hui : la Première Onction

*1. Combien de sacrements l'EBNM administre-t-elle ?*
Trois sacrements : la confession (purification), la Première Onction et les Actes d'Alliance.

*2. Que signifie la Première Onction ?*
C'est le sacrement par lequel l'homme reconnaît l'Éternel comme son unique Dieu et s'engage à l'aimer et à le servir de tout son cœur, de toute son âme et de toute sa force ; de son côté, l'Éternel imprime son Nom dans l'âme du bénéficiaire.

*3. Combien de fois peut-on recevoir la Première Onction ?*
Une seule fois dans l'Église, parce que ce sacrement a un caractère irréversible.

Avez-vous déjà reçu la Première Onction ? Répondez Oui ou Pas encore.

Tout le catéchisme : https://jesuiskcciste.com/catechisme`),
      pt: pt(`*O Catecismo em 3 perguntas*
Hoje: a Primeira Unção

*1. Quantos sacramentos administra a EBNM?*
Três sacramentos: a confissão (purificação), a Primeira Unção e os Atos de Aliança.

*2. O que significa a Primeira Unção?*
É o sacramento pelo qual o homem reconhece o Eterno como seu único Deus e se compromete a amá-Lo e a servi-Lo de todo o seu coração, de toda a sua alma e de todas as suas forças; por sua parte, o Eterno imprime o Seu Nome na alma do beneficiário.

*3. Quantas vezes se pode receber a Primeira Unção?*
Uma só vez na Igreja, porque este sacramento tem um carácter irreversível.

Já recebeu a Primeira Unção? Responda Sim ou Ainda não.

Todo o catecismo: https://jesuiskcciste.com/catechisme?lang=pt`),
    },
    {
      heure: '15 h 00',
      titre: { fr: 'À découvrir sur le site', pt: 'A descobrir no site' },
      fr: fr(`*À découvrir sur Je suis KCCiste : l'Assistant KCC*

Vous avez une question sur la foi, les fêtes, les commandements ou l'histoire de l'Église ?
- posez-la avec vos mots
- la réponse est tirée des textes officiels de l'Église
- c'est gratuit et ça marche sur le téléphone

https://jesuiskcciste.com/assistant

Essayez avec : « Quels sont les sept commandements de l'Église ? »`),
      pt: pt(`*A descobrir no Je suis KCCiste: o Assistente KCC*

Tem uma pergunta sobre a fé, as festas, os mandamentos ou a história da Igreja?
- faça-a com as suas palavras
- a resposta vem dos textos oficiais da Igreja
- é gratuito e funciona no telemóvel

https://jesuiskcciste.com/assistant?lang=pt

Experimente com: « Quais são os sete mandamentos da Igreja? »`),
    },
    {
      heure: '18 h 00',
      titre: { fr: 'Le journal KCC', pt: 'O jornal KCC' },
      fr: fr(`*Le journal KCC du mardi 22 décembre*

1. *Le livre « Le KCCisme » à écouter, libre pour tous.*
Le livre audio complet (15 parties, 2 h 06) s'écoute gratuitement sur le site, même pendant le travail ou en voyage.
https://jesuiskcciste.com/livre-kccisme

2. *Fin d'année 2026.* Plus que 9 jours avant la nouvelle année.

Vous avez une nouvelle de votre paroisse (culte, mariage, deuil, travaux) ? Envoyez-la à l'animateur en privé, avec une photo.`),
      pt: pt(`*O jornal KCC de terça-feira, 22 de dezembro*

1. *O livro « Le KCCisme » para ouvir, livre para todos.*
O audiolivro completo (15 partes, 2 h 06, em francês) ouve-se gratuitamente no site, mesmo durante o trabalho ou em viagem.
https://jesuiskcciste.com/livre-kccisme?lang=pt

2. *Fim do ano de 2026.* Faltam apenas 9 dias para o ano novo.

Tem uma notícia da sua paróquia (culto, casamento, luto, obras)? Envie-a ao animador em privado, com uma foto.`),
    },
    {
      heure: '20 h 30',
      titre: { fr: 'Le quiz du soir', pt: 'O quiz da noite' },
      fr: fr(`*Le quiz du soir*

Parmi les fêtes de l'Église, quelles sont les trois journées saintes ?

A. Le 1er mars, le 8 mars et le 15 avril
B. Le 8 mars, le 12 avril et le 30 avril
C. Le 1er mars, le 12 avril et le 30 avril

Répondez A, B ou C en commentaire. La bonne réponse demain à 6 h !`),
      pt: pt(`*O quiz da noite*

Entre as festas da Igreja, quais são os três dias santos?

A. 1 de março, 8 de março e 15 de abril
B. 8 de março, 12 de abril e 30 de abril
C. 1 de março, 12 de abril e 30 de abril

Responda A, B ou C nos comentários. A resposta certa amanhã às 6 h!`),
    },
    {
      heure: '22 h 00',
      titre: { fr: 'Bonne nuit', pt: 'Boa noite' },
      fr: fr(`*Bonne nuit, KCCistes*

Avant de dormir, recevons la bénédiction de l'Éternel :

« Que l'Éternel te bénisse, et qu'il te garde ! Que l'Éternel fasse luire sa face sur toi, et qu'il t'accorde sa grâce ! Que l'Éternel tourne sa face vers toi, et qu'il te donne la paix ! »
_Nombres 6 : 24-26_

Qu'il en soit ainsi par Ton Saint Nom. Alléluia !

Demain mercredi : *Le saviez-vous ? Dans l'histoire* à 12 h.`),
      pt: pt(`*Boa noite, KCCistas*

Antes de dormir, recebamos a bênção do Eterno:

« O Eterno te abençoe e te guarde! O Eterno faça resplandecer o seu rosto sobre ti e tenha misericórdia de ti! O Eterno levante sobre ti o seu rosto e te dê a paz! »
_Números 6:24-26_

Assim seja pelo Teu Santo Nome. Aleluia!

Amanhã, quarta-feira: *Sabia que…? Na história* às 12 h.`),
    },
  ],
};
