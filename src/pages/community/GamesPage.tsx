import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/ui/Misc';
import { useI18n } from '@/i18n';

/** Les jeux pour apprendre en s'amusant, tous construits autour des trois signes KCC. */
export default function GamesPage() {
  const { tx } = useI18n();
  const games = [
    {
      to: '/jeux/cartes-kcc',
      image: '/images/jeux/cartes-kcc-partage.jpg',
      title: tx('Les cartes KCC : devinez la suite', 'KCC cards: guess what comes next', 'As cartas KCC: adivinhe a seguinte'),
      text: tx('Un jeu de 54 cartes où chaque valeur est un rang de l’Église : le Joker est le Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac, le K les Apôtres, la Q les Prédicateurs… La carte suivante sera-t-elle plus haute ou plus basse ?', 'A 54-card game where each value is a rank of the Church: the Joker is the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac, the K the Apostles, the Q the Preachers… Will the next card be higher or lower?', 'Um jogo de 54 cartas em que cada valor é um grau da Igreja: o Joker é o Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac, o K os Apóstolos, a Q os Pregadores… A carta seguinte será mais alta ou mais baixa?'),
    },
    {
      to: '/jeux/photo-cachee',
      image: '/images/jeux/photo-cachee-partage.jpg',
      title: tx('La photo cachée', 'The hidden photo', 'A fotografia escondida'),
      text: tx('La photo du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac est couverte de 20 cases dorées : chaque bonne réponse sur sa vie et le KCCisme ouvre une case, jusqu’à la photo entière.', 'The photo of the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac is covered with 20 golden tiles: each right answer about his life and KCCism opens a tile, until the whole photo appears.', 'A fotografia do Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac está coberta por 20 casas douradas: cada resposta certa sobre a sua vida e o KCCismo abre uma casa, até à fotografia inteira.'),
    },
    {
      to: '/jeux/face-a-face',
      image: '/images/jeux/face-a-face-partage.jpg',
      title: tx('Face-à-face en direct', 'Live head-to-head', 'Frente a frente ao vivo'),
      text: tx('Défiez quelqu’un en direct avec un code à 4 chiffres : chacun sur son téléphone, les mêmes 10 questions au même moment. Le plus rapide gagne !', 'Challenge someone live with a 4-digit code: each on their own phone, the same 10 questions at the same time. The fastest wins!', 'Desafie alguém ao vivo com um código de 4 algarismos: cada um no seu telefone, as mesmas 10 perguntas ao mesmo tempo. O mais rápido ganha!'),
    },
    {
      to: '/jeux/aventure-messager',
      image: '/images/jeux/aventure-messager-partage.jpg',
      title: tx('L’aventure du messager', 'The messenger’s adventure', 'A aventura do mensageiro'),
      text: tx('Portez le message de paroisse en paroisse : marchez, sautez, ramassez les 3 parchemins et évitez les trous, les pierres et les nuages de fausses paroles.', 'Carry the message from parish to parish: walk, jump, pick up the 3 scrolls and avoid the holes, the stones and the clouds of false words.', 'Leve a mensagem de paróquia em paróquia: ande, salte, apanhe os 3 pergaminhos e evite os buracos, as pedras e as nuvens de palavras falsas.'),
    },
    {
      to: '/jeux/duel-paroisses',
      image: '/images/jeux/duel-paroisses-partage.jpg',
      title: tx('Le duel des paroisses', 'The parish duel', 'O duelo das paróquias'),
      text: tx('100 questions (Bible, KCCisme, Mon Appel, Oracle, personnalité civile, vie du Prophète DIZOLELE-MPUNGU WAFIDUSWA Isaac). Vos points s’ajoutent à ceux de votre paroisse : laquelle sera la première ?', '100 questions (Bible, KCCism, Mon Appel, Oracle, legal recognition, life of the Prophet DIZOLELE-MPUNGU WAFIDUSWA Isaac). Your points add up with your parish’s: which one will be first?', '100 perguntas (Bíblia, KCCismo, Mon Appel, Oráculo, personalidade civil, vida do Profeta DIZOLELE-MPUNGU WAFIDUSWA Isaac). Os seus pontos somam-se aos da sua paróquia: qual será a primeira?'),
    },
    {
      to: '/jeux/feux-unicite',
      image: '/images/jeux/feux-unicite-partage.jpg',
      title: tx('Feux d’artifice de l’unicité', 'Fireworks of the oneness of God', 'Fogo de artifício da unicidade'),
      text: tx('Touchez les paroles vraies sur l’unicité de Dieu : elles éclatent en feu d’artifice. Évitez les fausses !', 'Tap the true words about the oneness of God: they burst into fireworks. Avoid the false ones!', 'Toque nas palavras verdadeiras sobre a unicidade de Deus: explodem em fogo de artifício. Evite as falsas!'),
    },
    {
      to: '/jeux/un-seul-dieu',
      image: '/images/jeux/un-seul-dieu-partage.jpg',
      title: tx('Un seul Dieu : l’Éternel', 'One God: the Eternal', 'Um só Deus: o Eterno'),
      text: tx('Retournez les 12 cartes et répondez aux questions sur l’unicité de Dieu. Score, séries et partage WhatsApp.', 'Flip the 12 cards and answer questions on the oneness of God. Score, streaks and WhatsApp sharing.', 'Vire as 12 cartas e responda às perguntas sobre a unicidade de Deus. Pontuação, séries e partilha no WhatsApp.'),
    },
    {
      to: '/jeux/trois-balles',
      image: '/images/jeux/trois-balles-partage.jpg',
      title: tx('Le jeu des trois balles', 'The three balls game', 'O jogo das três bolas'),
      text: tx('Rangez les balles K, C, C dans les tubes : chaque tube qui forme KCC s’écrase.', 'Sort the K, C, C balls into the tubes: every tube that spells KCC is crushed.', 'Arrume as bolas K, C, C nos tubos: cada tubo que forma KCC é esmagado.'),
    },
    {
      to: '/jeux/trois-signes',
      image: '/images/jeux/trois-signes-partage.jpg',
      title: tx('Le jeu des trois signes', 'The three signs game', 'O jogo dos três sinais'),
      text: tx('Échangez les signes pour écrire K-C-C et découvrir les mots de la foi.', 'Swap the signs to spell K-C-C and discover the words of the faith.', 'Troque os sinais para escrever K-C-C e descobrir as palavras da fé.'),
    },
  ];
  return (
    <>
      <PageHeader
        eyebrow={tx('Jeunesse', 'Youth', 'Juventude')}
        title={tx('Jeux pour apprendre', 'Games to learn', 'Jogos para aprender')}
        description={tx(
          'Des jeux pour apprendre la foi : l’unicité de l’Éternel et les trois signes prophétiques KCC, Nkanda (message), Wambote (bon) et Wampa (nouveau).',
          'Games to learn the faith: the oneness of the Eternal and the three prophetic signs KCC, Nkanda (message), Wambote (good) and Wampa (new).',
          'Jogos para aprender a fé: a unicidade do Eterno e os três sinais proféticos KCC, Nkanda (mensagem), Wambote (bom) e Wampa (novo).',
        )}
        image="/images/jeux/trois-balles-partage.jpg"
      />
      <section className="container-page py-10 lg:py-14">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => (
            <li key={g.to}>
              <Link to={g.to} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-night/[0.06] bg-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
                <img src={g.image} alt="" loading="lazy" className="aspect-[1200/630] w-full object-cover" />
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="font-display text-2xl font-medium text-night">{g.title}</h2>
                  <p className="mt-2 text-sm text-ink/70">{g.text}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-night group-hover:text-gold-700">{tx('Jouer', 'Play', 'Jogar')} <ArrowRight className="h-4 w-4" aria-hidden /></span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
