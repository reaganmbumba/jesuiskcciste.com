import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Check, Clock, Copy, LogIn, Plus, RotateCcw, Trophy, UserRound, Users, Volume2, VolumeX, Wifi, WifiOff, X, Zap } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ViewCount } from '@/features/views/ViewCount';
import { playSound, useSound } from '@/features/games/sounds';
import { usePageMeta } from '@/hooks/usePageMeta';
import { Button } from '@/components/ui/Button';
import { GroupScoreShare } from '@/features/games/GroupScoreShare';
import { usePlayer } from '@/features/games/GamePlayer';
import { DuelPlayerForm } from '@/features/games/DuelPlayerForm';
import { saveGameContact } from '@/features/games/scores';
import { isOfficialParishValue } from '@/features/games/duel';
import { isWhatsapp } from '@/lib/whatsappNumber';
import { DUEL_THEMES } from '@/content/jeu-duel-paroisses';
import { PUBLIC_SITE_URL } from '@/config/site';
import {
  FACE_COUNTDOWN_MS, FACE_FIRST_BONUS, FACE_GAME, FACE_GONE_MS, FACE_QUESTIONS, FACE_REVEAL_MS, FACE_SECONDS,
  answer as applyAnswer, cleanCode, everyoneAnswered, joinRoom, leaveRoom, newCode, newRoom, nextQuestion, readRecord, reveal, roundAt, roundResults,
  saveResult, showQuestion, startMatch, totals, validCode, winner, type FacePlayer, type FaceRecord, type FaceState,
} from '@/features/games/faceAFace';
import { faceDeviceId, openRoom, type Room, type RoomMsg, type RoomStatus } from '@/features/games/faceRoom';
import { useI18n } from '@/i18n';

const PATH = '/jeux/face-a-face';
const SHARE_IMAGE = '/images/jeux/face-a-face-partage.jpg';
const SESSION_KEY = 'kcc-face-a-face-salle';

type Role = 'host' | 'guest';
interface Session { code: string; role: Role; state?: FaceState }

function readSession(): Session | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null') as Session | null;
    return v && validCode(v.code) && (v.role === 'host' || v.role === 'guest') ? v : null;
  } catch { return null; }
}
const writeSession = (s: Session | null) => {
  try { if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); else sessionStorage.removeItem(SESSION_KEY); } catch { /* navigation privée */ }
};

const firstName = (n: string) => n.split(' ')[0] || n;
const shortParish = (p: string) => p.replace(/^Paroisse (de |du |d’|d')?/, '').replace(/^Section autonome (de |du |d’|d')?/, '');
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

/** « Face-à-face en direct » : deux téléphones, les mêmes questions au même moment. */
export default function FaceAFaceGamePage() {
  const { tx, pick, locale } = useI18n();
  const [params, setParams] = useSearchParams();
  const [player, setPlayer] = usePlayer();
  const [askPlayer, setAskPlayer] = useState<null | (() => void)>(null);
  const { muted, toggle: toggleSound } = useSound();
  const me = useRef(faceDeviceId()).current;

  const [session, setSession] = useState<Session | null>(readSession);
  const [state, setState] = useState<FaceState | null>(session?.state ?? null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [conn, setConn] = useState<RoomStatus>('connecting');
  const [peerSeen, setPeerSeen] = useState(0);
  const [peerLeft, setPeerLeft] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [typed, setTyped] = useState(() => cleanCode(params.get('code') ?? ''));
  const [joinError, setJoinError] = useState('');
  const [record, setRecord] = useState<FaceRecord>(readRecord);
  const [copied, setCopied] = useState(false);
  const roomRef = useRef<Room | null>(null);
  const openedAt = useRef(0);

  const ready = !!player && isOfficialParishValue(player.parish) && isWhatsapp(player.whatsapp);
  const role = session?.role;
  const code = session?.code;
  const mePlayer: FacePlayer | null = player ? { id: me, name: player.name, parish: player.parish } : null;

  // Début de l'étape en cours. L'invité compte à partir du moment où elle s'affiche chez lui.
  const localStart = useRef<{ key: string; at: number }>({ key: '', at: 0 });
  const [myPending, setMyPending] = useState<{ key: string; chosen: number | null; ms: number } | null>(null);

  const send = useCallback((m: RoomMsg) => roomRef.current?.send(m), []);

  /** Hôte : applique un changement et l'envoie à l'autre téléphone. */
  const hostUpdate = useCallback((f: (s: FaceState) => FaceState) => {
    const cur = stateRef.current;
    if (!cur) return;
    const next = f(cur);
    if (next === cur) return;
    stateRef.current = next;
    setState(next);
  }, []);

  // Ouverture de la salle (création ou arrivée par un code).
  useEffect(() => {
    if (!session || !mePlayer) return;
    const { code: c, role: r } = session;
    openedAt.current = Date.now();
    setPeerLeft(false);
    const onMessage = (m: RoomMsg) => {
      if (m.from === me) return;
      const s = stateRef.current;
      if (r === 'host') {
        if (!s) return;
        if (m.t === 'hello' && m.role === 'guest') {
          if (s.guest && s.guest.id !== m.player.id) { send({ t: 'state', from: me, state: s }); return; }
          setPeerSeen(Date.now());
          setPeerLeft(false);
          const next = joinRoom(s, { id: m.player.id, name: String(m.player.name).slice(0, 60), parish: String(m.player.parish ?? '').slice(0, 160) });
          if (next !== s) { stateRef.current = next; setState(next); playSound('combo', 2); }
          else send({ t: 'state', from: me, state: s }); // il revient : on lui renvoie l'état
        } else if (m.t === 'answer' && m.from === s.guest?.id) {
          hostUpdate((x) => applyAnswer(x, m.from, m.match, m.index, { chosen: m.chosen, ms: m.ms }));
        } else if (m.t === 'rematch' && m.from === s.guest?.id && s.status === 'end') {
          hostUpdate((x) => startMatch(x, Date.now()));
        } else if (m.t === 'bye' && m.from === s.guest?.id) {
          setPeerLeft(true);
          hostUpdate((x) => leaveRoom(x, m.from));
        }
      } else {
        if (m.t === 'state' && m.state.code === c) {
          const st = m.state;
          if (s && st.host.id === s.host.id && st.v <= s.v) return;
          setPeerSeen(Date.now());
          setPeerLeft(false);
          stateRef.current = st;
          setState(st);
        } else if (m.t === 'hello' && m.role === 'host') {
          setPeerSeen(Date.now());
        } else if (m.t === 'bye' && s && m.from === s.host.id) {
          setPeerLeft(true);
        }
      }
    };
    const room = openRoom(c, onMessage, setConn);
    roomRef.current = room;
    const hello = () => room.send({ t: 'hello', from: me, role: r, player: { id: me, name: mePlayer.name, parish: mePlayer.parish } });
    hello();
    const id = setInterval(hello, 3000);
    return () => { clearInterval(id); room.close(); roomRef.current = null; };
    // mePlayer change à chaque rendu : seuls le code, le rôle et le joueur comptent.
  }, [session?.code, session?.role, me, player?.name, player?.parish, send, hostUpdate]);

  // Hôte : envoie l'état à chaque changement, et le garde pour un rechargement de la page.
  useEffect(() => {
    if (role !== 'host' || !state || !code) return;
    send({ t: 'state', from: me, state });
    writeSession({ code, role: 'host', state });
  }, [role, state, code, me, send, conn]);

  // Hôte : les étapes de la partie (compte à rebours, fin du temps, question suivante).
  useEffect(() => {
    if (role !== 'host' || !state) return;
    let wait = -1;
    let step: ((s: FaceState) => FaceState) | null = null;
    const elapsed = Date.now() - state.since;
    if (state.status === 'countdown') { wait = FACE_COUNTDOWN_MS - elapsed; step = (s) => showQuestion(s, Date.now()); }
    else if (state.status === 'question') {
      // L'invité a 2 s de plus : son téléphone a reçu la question un peu après.
      wait = everyoneAnswered(state) ? 600 : FACE_SECONDS * 1000 + 2000 - elapsed;
      step = (s) => reveal(s, Date.now());
    } else if (state.status === 'reveal') { wait = FACE_REVEAL_MS - elapsed; step = (s) => nextQuestion(s, Date.now()); }
    if (!step) return;
    const t = setTimeout(() => hostUpdate(step!), Math.max(0, wait));
    return () => clearTimeout(t);
  }, [role, state, hostUpdate]);

  // Horloge de l'écran.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  // Garde le code dans l'adresse (un rechargement de la page revient dans la salle).
  useEffect(() => {
    if (!code) return;
    if (params.get('code') !== code) { const p = new URLSearchParams(params); p.set('code', code); setParams(p, { replace: true }); }
  }, [code, params, setParams]);

  const round = state && (state.status === 'question' || state.status === 'reveal') ? roundAt(state) : null;
  const qKey = state ? `${state.match}:${state.index}` : '';
  const stageKey = state ? `${qKey}:${state.status}` : '';
  if (state && localStart.current.key !== stageKey) {
    localStart.current = { key: stageKey, at: role === 'host' ? state.since : Date.now() };
  }
  const myAnswer = state?.answers[me]?.[state.index] ?? (myPending?.key === qKey ? myPending : null);
  const elapsedMs = state?.status === 'question' ? now - localStart.current.at : 0;
  const leftS = Math.max(0, FACE_SECONDS - elapsedMs / 1000);

  const respond = useCallback((chosen: number | null) => {
    const s = stateRef.current;
    if (!s || s.status !== 'question') return;
    const key = `${s.match}:${s.index}`;
    if (s.answers[me]?.[s.index] || (myPending && myPending.key === key)) return;
    const ms = Date.now() - localStart.current.at;
    if (chosen !== null) playSound('tap');
    setMyPending({ key, chosen, ms });
    if (role === 'host') hostUpdate((x) => applyAnswer(x, me, x.match, x.index, { chosen, ms }));
    else send({ t: 'answer', from: me, match: s.match, index: s.index, chosen, ms });
  }, [me, myPending, role, hostUpdate, send]);

  // Temps écoulé chez moi.
  useEffect(() => {
    if (state?.status === 'question' && !myAnswer && leftS <= 0) respond(null);
  }, [state?.status, myAnswer, leftS, respond]);

  // Invité : renvoie sa réponse tant que l'hôte ne l'a pas reçue (message perdu).
  useEffect(() => {
    if (role !== 'guest' || !myPending || !state || state.status !== 'question' || myPending.key !== qKey || state.answers[me]?.[state.index]) return;
    const id = setInterval(() => send({ t: 'answer', from: me, match: state.match, index: state.index, chosen: myPending.chosen, ms: myPending.ms }), 1500);
    return () => clearInterval(id);
  }, [role, myPending, state, qKey, me, send]);

  // Sons quand la réponse est dévoilée, et bilan à la fin.
  const lastSound = useRef('');
  useEffect(() => {
    if (!state) return;
    const k = `${state.match}:${state.index}:${state.status}`;
    if (lastSound.current === k) return;
    lastSound.current = k;
    if (state.status === 'reveal') {
      const r = roundResults(state, state.index)[me];
      playSound(r?.correct ? 'combo' : 'error', r?.first ? 4 : 1);
    } else if (state.status === 'countdown') playSound('drop');
    else if (state.status === 'end' && state.guest) {
      const w = winner(state);
      playSound(w === me ? 'win' : 'lose');
      setRecord(saveResult(`${state.code}-${state.host.id}`, state.match, w === null ? 'draw' : w === me ? 'win' : 'loss'));
    }
  }, [state, me]);

  // ——— Actions ———

  const needPlayer = (then: () => void) => { if (ready) then(); else setAskPlayer(() => then); };

  const createRoom = () => needPlayer(() => {
    const p = readMe();
    if (!p) return;
    if (player) void saveGameContact(FACE_GAME, player);
    const c = newCode();
    const s = newRoom(c, p, Date.now());
    stateRef.current = s;
    setState(s);
    const ses: Session = { code: c, role: 'host', state: s };
    writeSession(ses);
    setSession(ses);
    playSound('tap');
  });

  const joinCode = (raw: string) => needPlayer(() => {
    const c = cleanCode(raw);
    if (!validCode(c)) { setJoinError(tx('Le code a 4 chiffres. Demandez-le à celui qui a créé la partie.', 'The code has 4 digits. Ask the person who created the game.', 'O código tem 4 algarismos. Peça-o a quem criou o jogo.')); return; }
    setJoinError('');
    if (player) void saveGameContact(FACE_GAME, player);
    stateRef.current = null;
    setState(null);
    const ses: Session = { code: c, role: 'guest' };
    writeSession(ses);
    setSession(ses);
    playSound('tap');
  });

  // Le joueur lu au moment de l'action (après le formulaire, `player` n'est pas encore à jour).
  const pendingPlayer = useRef<FacePlayer | null>(null);
  const readMe = (): FacePlayer | null => pendingPlayer.current ?? mePlayer;

  const leave = () => {
    send({ t: 'bye', from: me });
    writeSession(null);
    setSession(null);
    setState(null);
    stateRef.current = null;
    setMyPending(null);
    setPeerLeft(false);
    const p = new URLSearchParams(params); p.delete('code'); setParams(p, { replace: true });
    setTyped('');
  };

  const begin = () => hostUpdate((s) => startMatch(s, Date.now()));
  const rematch = () => { if (role === 'host') begin(); else send({ t: 'rematch', from: me }); playSound('tap'); };

  const title = tx('Face-à-face en direct', 'Live head-to-head', 'Frente a frente ao vivo');
  usePageMeta({
    title,
    description: tx(
      'Défiez un frère ou une sœur en direct : chacun sur son téléphone, les mêmes 10 questions au même moment sur la Bible et la foi KCC. Le plus rapide gagne !',
      'Challenge a brother or sister live: each on their own phone, the same 10 questions at the same time on the Bible and the KCC faith. The fastest wins!',
      'Desafie um irmão ou uma irmã ao vivo: cada um no seu telefone, as mesmas 10 perguntas ao mesmo tempo sobre a Bíblia e a fé KCC. O mais rápido ganha!',
    ),
    image: SHARE_IMAGE,
  });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  // ——— Affichage ———

  const opp = state ? (role === 'host' ? state.guest : state.host) : null;
  const oppId = opp?.id ?? '';
  const t = state ? totals(state) : {};
  const myPts = t[me]?.points ?? 0;
  const oppPts = t[oppId]?.points ?? 0;
  const oppGone = !!opp && (peerLeft || (peerSeen > 0 && now - peerSeen > FACE_GONE_MS) || (role === 'guest' && peerSeen === 0 && now - openedAt.current > FACE_GONE_MS));
  const full = role === 'guest' && !!state?.guest && state.guest.id !== me;
  const waitingHost = role === 'guest' && !state && now - openedAt.current > 8000;
  const link = code ? `${PUBLIC_SITE_URL}${PATH}?code=${code}&lang=${locale}` : '';
  const inviteText = code && player ? tx(
    `Face-à-face KCC : ${firstName(player.name)} vous défie en direct ! 10 questions sur la Bible et la foi KCC, chacun sur son téléphone. Code de la partie : ${code}\n${link}`,
    `KCC head-to-head: ${firstName(player.name)} challenges you live! 10 questions on the Bible and the KCC faith, each on their phone. Game code: ${code}\n${link}`,
    `Frente a frente KCC: ${firstName(player.name)} desafia-o ao vivo! 10 perguntas sobre a Bíblia e a fé KCC, cada um no seu telefone. Código do jogo: ${code}\n${link}`,
  ) : '';
  const copyLink = () => { void navigator.clipboard?.writeText(inviteText).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {}); };

  const inGame = !!state && state.status !== 'lobby' && !!opp;
  const oppAnswered = !!state && !!opp && !!state.answers[opp.id]?.[state.index];

  return (
    <div className="fixed inset-0 z-[55] h-[100dvh] w-screen overflow-hidden bg-gradient-to-b from-night-950 via-[#1d1340] to-night-950">
      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-[max(0.6rem,env(safe-area-inset-top))] px-3">
        {session ? (
          <button type="button" onClick={leave} aria-label={tx('Quitter la partie', 'Leave the game', 'Sair do jogo')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
            <X className="h-5 w-5" aria-hidden />
          </button>
        ) : (
          <Link to="/jeux" aria-label={tx('Quitter le jeu', 'Leave the game', 'Sair do jogo')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
            <X className="h-5 w-5" aria-hidden />
          </Link>
        )}
        {inGame && player && opp && (
          <div className="flex flex-1 items-stretch justify-center gap-1.5 text-white">
            <ScoreChip name={tx('Vous', 'You', 'Você')} pts={myPts} tone="me" />
            <span className="self-center font-display text-sm font-semibold text-gold-300">VS</span>
            <ScoreChip name={firstName(opp.name)} pts={oppPts} tone="opp" />
          </div>
        )}
        <button type="button" onClick={toggleSound} aria-label={muted ? tx('Remettre le son', 'Sound on', 'Ligar o som') : tx('Couper le son', 'Sound off', 'Desligar o som')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white backdrop-blur hover:bg-white/20">
          {muted ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      <div className="absolute inset-0 flex overflow-y-auto px-4 pb-6 pt-[calc(max(0.6rem,env(safe-area-inset-top))+3.6rem)]">
        {/* Accueil : créer ou rejoindre. */}
        {!session && (
          <div className="m-auto w-full max-w-md rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">
            <div className="mx-auto flex w-fit items-center gap-1 text-gold-500"><UserRound className="h-8 w-8" aria-hidden /><Zap className="h-6 w-6" aria-hidden /><UserRound className="h-8 w-8 -scale-x-100" aria-hidden /></div>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx(`2 téléphones · ${FACE_QUESTIONS} questions · ${FACE_SECONDS} s`, `2 phones · ${FACE_QUESTIONS} questions · ${FACE_SECONDS} s`, `2 telefones · ${FACE_QUESTIONS} perguntas · ${FACE_SECONDS} s`)}</p>
            <h1 className="mt-1 font-display text-3xl font-semibold leading-tight text-night">{title}</h1>
            <ViewCount path={PATH} record className="mt-1 justify-center" />
            <p className="mt-2 text-sm leading-relaxed text-ink/70">
              {tx(
                'Défiez un frère ou une sœur, où qu’il soit. Chacun joue sur son téléphone : vous voyez les mêmes questions au même moment, et vous voyez quand l’autre a déjà répondu. Le plus rapide qui trouve la bonne réponse gagne un bonus.',
                'Challenge a brother or sister, wherever they are. Each plays on their own phone: you see the same questions at the same time, and you see when the other has already answered. The fastest to find the right answer wins a bonus.',
                'Desafie um irmão ou uma irmã, onde quer que esteja. Cada um joga no seu telefone: veem as mesmas perguntas ao mesmo tempo, e vê quando o outro já respondeu. O mais rápido a encontrar a resposta certa ganha um bónus.',
              )}
            </p>
            <ol className="mt-3 space-y-1.5 rounded-2xl bg-mist p-3 text-left text-xs leading-relaxed text-ink/75">
              <li><b className="text-night">1.</b> {tx('L’un crée la partie et reçoit un code de 4 chiffres.', 'One creates the game and gets a 4-digit code.', 'Um cria o jogo e recebe um código de 4 algarismos.')}</li>
              <li><b className="text-night">2.</b> {tx('Il envoie le code (ou le lien) à l’autre sur WhatsApp.', 'They send the code (or the link) to the other on WhatsApp.', 'Envia o código (ou o link) ao outro pelo WhatsApp.')}</li>
              <li><b className="text-night">3.</b> {tx(`L’autre écrit le code ici. Bonne réponse : 10 points + la vitesse, et +${FACE_FIRST_BONUS} pour le premier qui trouve.`, `The other enters the code here. Right answer: 10 points + speed, and +${FACE_FIRST_BONUS} for the first to find it.`, `O outro escreve o código aqui. Resposta certa: 10 pontos + a rapidez, e +${FACE_FIRST_BONUS} para o primeiro que acertar.`)}</li>
            </ol>
            {player && (
              <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 text-sm text-ink/70">
                <UserRound className="h-4 w-4 text-gold-600" aria-hidden />
                <span><b className="text-night">{player.name}</b> · {isOfficialParishValue(player.parish) ? player.parish : tx('paroisse à choisir', 'parish to choose', 'paróquia a escolher')}{isOfficialParishValue(player.parish) && !isWhatsapp(player.whatsapp) && <> · <span className="text-rose-600">{tx('numéro WhatsApp à ajouter', 'WhatsApp number to add', 'número WhatsApp a juntar')}</span></>}</span>
                <button type="button" onClick={() => setAskPlayer(() => () => {})} className="font-semibold text-gold-700 underline-offset-4 hover:underline">{tx('changer', 'change', 'mudar')}</button>
              </p>
            )}
            <Button variant="gold" className="mt-3 w-full" icon={<Plus className="h-4 w-4" aria-hidden />} onClick={createRoom}>
              {tx('Créer une partie', 'Create a game', 'Criar um jogo')}
            </Button>
            <form className="mt-3 rounded-2xl border border-night/10 p-3" onSubmit={(e) => { e.preventDefault(); joinCode(typed); }}>
              <p className="text-sm font-semibold text-night">{tx('On vous a envoyé un code ?', 'Were you sent a code?', 'Enviaram-lhe um código?')}</p>
              <div className="mt-2 flex gap-2">
                <input value={typed} onChange={(e) => { setTyped(cleanCode(e.target.value)); setJoinError(''); }} inputMode="numeric" pattern="[0-9]*" maxLength={4} placeholder="1234" aria-label={tx('Code de la partie', 'Game code', 'Código do jogo')}
                  className="w-full min-w-0 flex-1 rounded-2xl border border-night/15 px-3 py-2.5 text-center font-display text-2xl font-semibold tracking-[0.4em] text-night focus:border-gold-500 focus:outline-none" />
                <Button type="submit" variant="primary" icon={<LogIn className="h-4 w-4" aria-hidden />}>{tx('Rejoindre', 'Join', 'Entrar')}</Button>
              </div>
              {joinError && <p className="mt-2 text-sm text-red-600">{joinError}</p>}
            </form>
            {(record.wins + record.losses + record.draws) > 0 && (
              <p className="mt-3 text-xs text-ink/60">
                {tx(`Votre bilan : ${record.wins} victoire${record.wins > 1 ? 's' : ''}, ${record.losses} défaite${record.losses > 1 ? 's' : ''}, ${record.draws} égalité${record.draws > 1 ? 's' : ''}.`, `Your record: ${record.wins} win${record.wins === 1 ? '' : 's'}, ${record.losses} loss${record.losses === 1 ? '' : 'es'}, ${record.draws} draw${record.draws === 1 ? '' : 's'}.`, `O seu balanço: ${record.wins} vitória${record.wins === 1 ? '' : 's'}, ${record.losses} derrota${record.losses === 1 ? '' : 's'}, ${record.draws} empate${record.draws === 1 ? '' : 's'}.`)}
              </p>
            )}
            <Link to="/jeux" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-ink/60 hover:text-night">
              {tx('Les autres jeux du site Je suis KCCiste', 'The other games of Je suis KCCiste', 'Os outros jogos do Je suis KCCiste')} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        )}

        {/* Salle d'attente. */}
        {session && (!state || state.status === 'lobby' || full) && (
          <div className="m-auto w-full max-w-md rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">
            <ConnLine conn={conn} />
            {full ? (
              <>
                <Users className="mx-auto mt-2 h-9 w-9 text-rose-500" aria-hidden />
                <h2 className="mt-2 font-display text-2xl font-semibold text-night">{tx('Cette partie est déjà complète', 'This game is already full', 'Este jogo já está completo')}</h2>
                <p className="mt-2 text-sm text-ink/70">{tx(`${firstName(state!.host.name)} joue déjà avec ${firstName(state!.guest!.name)}. Demandez un nouveau code, ou créez votre propre partie.`, `${firstName(state!.host.name)} is already playing with ${firstName(state!.guest!.name)}. Ask for a new code, or create your own game.`, `${firstName(state!.host.name)} já está a jogar com ${firstName(state!.guest!.name)}. Peça um novo código, ou crie o seu próprio jogo.`)}</p>
                <Button variant="gold" className="mt-4 w-full" onClick={leave}>{tx('Retour', 'Back', 'Voltar')}</Button>
              </>
            ) : role === 'host' && state ? (
              <>
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('Code de la partie', 'Game code', 'Código do jogo')}</p>
                <p className="font-display text-6xl font-semibold tabular-nums tracking-[0.2em] text-night" data-testid="face-code">{state.code}</p>
                {!state.guest ? (
                  <>
                    <p className="mt-2 text-sm text-ink/70">{tx('Envoyez ce code à la personne que vous défiez. La partie commence quand elle arrive.', 'Send this code to the person you are challenging. The game starts when they arrive.', 'Envie este código à pessoa que desafia. O jogo começa quando ela chegar.')}</p>
                    <a href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`} target="_blank" rel="noopener noreferrer" className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1fb857]">
                      {tx('Envoyer le défi sur WhatsApp', 'Send the challenge on WhatsApp', 'Enviar o desafio pelo WhatsApp')}
                    </a>
                    <button type="button" onClick={copyLink} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700 underline-offset-4 hover:underline">
                      {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? tx('Copié !', 'Copied!', 'Copiado!') : tx('Copier le message', 'Copy the message', 'Copiar a mensagem')}
                    </button>
                    <p className="mt-4 flex items-center justify-center gap-2 text-sm text-ink/60"><span className="h-2 w-2 animate-pulse rounded-full bg-gold-500" /> {tx('En attente de votre adversaire…', 'Waiting for your opponent…', 'À espera do seu adversário…')}</p>
                    {peerLeft && <p className="mt-1 text-xs text-rose-600">{tx('Votre adversaire est parti. La place est de nouveau libre.', 'Your opponent left. The seat is free again.', 'O seu adversário saiu. O lugar está de novo livre.')}</p>}
                  </>
                ) : (
                  <>
                    <PlayersVs a={{ name: state.host.name, parish: state.host.parish }} b={{ name: state.guest.name, parish: state.guest.parish }} />
                    <Button variant="gold" className="mt-4 w-full" icon={<Zap className="h-4 w-4" aria-hidden />} onClick={begin}>
                      {tx('Commencer le face-à-face', 'Start the head-to-head', 'Começar o frente a frente')}
                    </Button>
                    {oppGone && <p className="mt-2 text-xs text-rose-600">{tx(`${firstName(state.guest.name)} ne répond plus (réseau ?).`, `${firstName(state.guest.name)} is not responding (network?).`, `${firstName(state.guest.name)} não responde (rede?).`)}</p>}
                  </>
                )}
              </>
            ) : (
              <>
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-700">{tx('Code', 'Code', 'Código')} {code}</p>
                {state && state.guest?.id === me ? (
                  <>
                    <PlayersVs a={{ name: state.host.name, parish: state.host.parish }} b={{ name: state.guest.name, parish: state.guest.parish }} />
                    <p className="mt-4 flex items-center justify-center gap-2 text-sm text-ink/60"><span className="h-2 w-2 animate-pulse rounded-full bg-gold-500" /> {tx(`${firstName(state.host.name)} va lancer la partie…`, `${firstName(state.host.name)} is about to start the game…`, `${firstName(state.host.name)} vai começar o jogo…`)}</p>
                  </>
                ) : (
                  <>
                    <p className="mt-4 flex items-center justify-center gap-2 text-sm text-ink/70"><span className="h-2 w-2 animate-pulse rounded-full bg-gold-500" /> {tx('Recherche de la partie…', 'Looking for the game…', 'À procura do jogo…')}</p>
                    {waitingHost && <p className="mt-2 text-sm text-rose-600">{tx('Aucune partie trouvée avec ce code pour le moment. Vérifiez le code, et que la personne qui l’a créé garde la page ouverte.', 'No game found with this code for now. Check the code, and that the person who created it keeps the page open.', 'Nenhum jogo encontrado com este código por agora. Verifique o código, e que a pessoa que o criou mantém a página aberta.')}</p>}
                  </>
                )}
                {peerLeft && <p className="mt-2 text-sm text-rose-600">{tx('L’autre joueur a quitté la partie.', 'The other player left the game.', 'O outro jogador saiu do jogo.')}</p>}
              </>
            )}
          </div>
        )}

        {/* Compte à rebours. */}
        {state?.status === 'countdown' && !full && opp && (
          <div className="m-auto text-center text-white animate-fade-up">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-300">{tx(`Partie ${state.match}`, `Game ${state.match}`, `Jogo ${state.match}`)}</p>
            <p className="mt-2 font-display text-8xl font-semibold tabular-nums">{Math.max(1, Math.ceil((FACE_COUNTDOWN_MS - (now - localStart.current.at)) / 1000))}</p>
            <p className="mt-2 text-white/70">{tx(`Vous contre ${firstName(opp.name)}`, `You against ${firstName(opp.name)}`, `Você contra ${firstName(opp.name)}`)}</p>
          </div>
        )}

        {/* Question et réponse. */}
        {round && state && opp && !full && (
          <div key={qKey} className="m-auto w-full max-w-md animate-fade-up">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-white/70">
              <span>{tx('Question', 'Question', 'Pergunta')} {state.index + 1}/{state.rounds.length}</span>
              <span>{pick(DUEL_THEMES.find((th) => th.id === round.question.theme)?.label ?? DUEL_THEMES[0].label)}</span>
            </div>
            {state.status === 'question' && (
              <div className="mb-3 flex items-center gap-2 text-white/80">
                <Clock className="h-4 w-4 shrink-0" aria-hidden />
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div className={`h-full rounded-full transition-[width] duration-200 ${leftS / FACE_SECONDS > 0.5 ? 'bg-emerald-400' : leftS / FACE_SECONDS > 0.25 ? 'bg-gold-400' : 'bg-rose-500'}`} style={{ width: `${(myAnswer ? 0 : leftS / FACE_SECONDS) * 100}%` }} />
                </div>
                <span className="w-7 text-right font-display text-lg font-semibold tabular-nums text-white">{myAnswer ? '·' : Math.ceil(leftS)}</span>
              </div>
            )}
            <div className="rounded-3xl bg-white/95 p-5 shadow-lift">
              <h2 className="font-display text-xl font-semibold leading-snug text-night sm:text-2xl">{pick(round.question.q)}</h2>
              <div className="mt-4 space-y-2">
                {round.options.map((o, i) => {
                  const revealed = state.status === 'reveal';
                  const isRight = i === round.correct;
                  const mine = myAnswer?.chosen === i;
                  const theirs = revealed && state.answers[opp.id]?.[state.index]?.chosen === i;
                  const tone = !revealed
                    ? mine ? 'border-gold-500 bg-gold-50' : myAnswer ? 'border-night/5 bg-white opacity-60' : 'border-night/10 bg-white hover:border-gold-400 hover:bg-gold-50'
                    : isRight ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : mine || theirs ? 'border-rose-400 bg-rose-50 text-rose-900' : 'border-night/5 bg-white opacity-60';
                  return (
                    <button key={i} type="button" disabled={!!myAnswer || revealed} onClick={() => respond(i)} className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[15px] font-medium text-night transition ${tone}`}>
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-night/5 text-sm font-bold">{revealed && isRight ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : String.fromCharCode(65 + i)}</span>
                      <span className="flex-1">{pick(o)}</span>
                      {revealed && (mine || theirs) && (
                        <span className="flex shrink-0 gap-1">
                          {mine && <Badge tone="me">{initials(player?.name ?? '')}</Badge>}
                          {theirs && <Badge tone="opp">{initials(opp.name)}</Badge>}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {state.status === 'question' && (
                <p className={`mt-3 text-center text-sm font-semibold ${oppAnswered ? 'text-rose-600' : 'text-ink/55'}`}>
                  {oppAnswered
                    ? myAnswer ? tx(`${firstName(opp.name)} a aussi répondu…`, `${firstName(opp.name)} has answered too…`, `${firstName(opp.name)} também respondeu…`) : tx(`${firstName(opp.name)} a déjà répondu ! Vite !`, `${firstName(opp.name)} has already answered! Hurry!`, `${firstName(opp.name)} já respondeu! Depressa!`)
                    : myAnswer ? tx(`En attente de ${firstName(opp.name)}…`, `Waiting for ${firstName(opp.name)}…`, `À espera de ${firstName(opp.name)}…`) : tx(`${firstName(opp.name)} réfléchit…`, `${firstName(opp.name)} is thinking…`, `${firstName(opp.name)} está a pensar…`)}
                </p>
              )}
              {state.status === 'reveal' && (() => {
                const r = roundResults(state, state.index);
                return (
                  <div className="mt-4 animate-fade-up">
                    <div className="grid grid-cols-2 gap-2 text-center">
                      <RoundBox label={tx('Vous', 'You', 'Você')} r={r[me]} tone="me" tx={tx} />
                      <RoundBox label={firstName(opp.name)} r={r[opp.id]} tone="opp" tx={tx} />
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-ink/75">{pick(round.question.explain)}</p>
                    {round.question.ref && <p className="mt-1 text-xs text-ink/55">{pick(round.question.ref)}</p>}
                    <p className="mt-2 text-center text-xs text-ink/50">{state.index + 1 >= state.rounds.length ? tx('Résultat dans un instant…', 'Result in a moment…', 'Resultado dentro de instantes…') : tx('Question suivante dans un instant…', 'Next question in a moment…', 'Pergunta seguinte dentro de instantes…')}</p>
                  </div>
                );
              })()}
            </div>
            {oppGone && <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-sm font-semibold text-rose-300"><WifiOff className="h-4 w-4" aria-hidden /> {peerLeft ? tx(`${firstName(opp.name)} a quitté la partie.`, `${firstName(opp.name)} left the game.`, `${firstName(opp.name)} saiu do jogo.`) : tx(`${firstName(opp.name)} ne répond plus (réseau ?)…`, `${firstName(opp.name)} is not responding (network?)…`, `${firstName(opp.name)} não responde (rede?)…`)}</p>}
            {conn === 'offline' && <p className="mt-2 text-center text-xs text-rose-300">{tx('Connexion perdue, reconnexion…', 'Connection lost, reconnecting…', 'Ligação perdida, a religar…')}</p>}
          </div>
        )}

        {/* Fin de partie. */}
        {state?.status === 'end' && opp && player && !full && (() => {
          const w = winner(state);
          const mine = t[me] ?? { points: 0, right: 0 };
          const theirs = t[opp.id] ?? { points: 0, right: 0 };
          const result = w === null ? 'draw' : w === me ? 'win' : 'loss';
          const share = result === 'win'
            ? tx(`Face-à-face KCC : j’ai gagné contre ${firstName(opp.name)}, ${mine.points} à ${theirs.points} ! Qui ose me défier ?`, `KCC head-to-head: I beat ${firstName(opp.name)}, ${mine.points} to ${theirs.points}! Who dares challenge me?`, `Frente a frente KCC: ganhei a ${firstName(opp.name)}, ${mine.points} a ${theirs.points}! Quem se atreve a desafiar-me?`)
            : result === 'loss'
              ? tx(`Face-à-face KCC : ${firstName(opp.name)} m’a battu ${theirs.points} à ${mine.points}. Je veux ma revanche !`, `KCC head-to-head: ${firstName(opp.name)} beat me ${theirs.points} to ${mine.points}. I want a rematch!`, `Frente a frente KCC: ${firstName(opp.name)} ganhou-me ${theirs.points} a ${mine.points}. Quero a desforra!`)
              : tx(`Face-à-face KCC : égalité avec ${firstName(opp.name)}, ${mine.points} partout !`, `KCC head-to-head: a draw with ${firstName(opp.name)}, ${mine.points} each!`, `Frente a frente KCC: empate com ${firstName(opp.name)}, ${mine.points} cada!`);
          return (
            <div className="m-auto w-full max-w-md rounded-3xl bg-white/95 p-5 text-center shadow-lift animate-fade-up">
              <Trophy className={`mx-auto h-10 w-10 ${result === 'win' ? 'text-gold-500' : result === 'draw' ? 'text-slate-400' : 'text-ink/30'}`} aria-hidden />
              <h2 className="mt-1 font-display text-3xl font-semibold text-night">
                {result === 'win' ? tx('Vous avez gagné !', 'You won!', 'Ganhou!') : result === 'loss' ? tx(`${firstName(opp.name)} a gagné`, `${firstName(opp.name)} won`, `${firstName(opp.name)} ganhou`) : tx('Égalité !', 'A draw!', 'Empate!')}
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <FinalBox name={player.name} parish={player.parish} pts={mine.points} right={mine.right} win={w === me} tx={tx} />
                <FinalBox name={opp.name} parish={opp.parish} pts={theirs.points} right={theirs.right} win={w === opp.id} tx={tx} />
              </div>
              <p className="mt-3 text-xs text-ink/60">
                {tx(`Votre bilan : ${record.wins} V · ${record.losses} D · ${record.draws} N`, `Your record: ${record.wins} W · ${record.losses} L · ${record.draws} D`, `O seu balanço: ${record.wins} V · ${record.losses} D · ${record.draws} E`)}
              </p>
              <Button variant="gold" className="mt-3 w-full" icon={<RotateCcw className="h-4 w-4" aria-hidden />} onClick={rematch} disabled={oppGone}>
                {tx('Revanche', 'Rematch', 'Desforra')}
              </Button>
              {role === 'guest' && <p className="mt-1 text-[11px] text-ink/55">{tx(`La revanche commence pour vous deux dès que l’un de vous la demande.`, `The rematch starts for both of you as soon as one of you asks.`, `A desforra começa para os dois logo que um a pedir.`)}</p>}
              {oppGone && <p className="mt-1 text-xs text-rose-600">{peerLeft ? tx(`${firstName(opp.name)} a quitté la partie.`, `${firstName(opp.name)} left the game.`, `${firstName(opp.name)} saiu do jogo.`) : tx(`${firstName(opp.name)} ne répond plus.`, `${firstName(opp.name)} is not responding.`, `${firstName(opp.name)} não responde.`)}</p>}
              <GroupScoreShare text={share} />
              <button type="button" onClick={leave} className="mt-3 w-full text-sm font-semibold text-ink/60 hover:text-night">{tx('Quitter et défier quelqu’un d’autre', 'Leave and challenge someone else', 'Sair e desafiar outra pessoa')}</button>
            </div>
          );
        })()}
      </div>

      {askPlayer && (
        <DuelPlayerForm
          initial={player}
          onCancel={() => setAskPlayer(null)}
          onSave={(p) => {
            setPlayer(p);
            void saveGameContact(FACE_GAME, p);
            const then = askPlayer;
            setAskPlayer(null);
            pendingPlayer.current = { id: me, name: p.name, parish: p.parish };
            then();
            pendingPlayer.current = null;
          }}
        />
      )}
    </div>
  );
}

function ConnLine({ conn }: { conn: RoomStatus }) {
  const { tx } = useI18n();
  return (
    <p className={`flex items-center justify-center gap-1.5 text-xs font-semibold ${conn === 'online' ? 'text-emerald-700' : conn === 'offline' ? 'text-rose-600' : 'text-ink/50'}`}>
      {conn === 'offline' ? <WifiOff className="h-3.5 w-3.5" aria-hidden /> : <Wifi className="h-3.5 w-3.5" aria-hidden />}
      {conn === 'online' ? tx('Connecté', 'Connected', 'Ligado') : conn === 'offline' ? tx('Pas de connexion, nouvel essai…', 'No connection, trying again…', 'Sem ligação, nova tentativa…') : tx('Connexion…', 'Connecting…', 'A ligar…')}
    </p>
  );
}

function PlayersVs({ a, b }: { a: { name: string; parish: string }; b: { name: string; parish: string } }) {
  return (
    <div className="mt-3 flex items-center gap-2">
      <div className="flex-1 rounded-2xl bg-gold-50 p-3"><p className="truncate font-semibold text-night">{a.name}</p><p className="truncate text-xs text-ink/60">{shortParish(a.parish)}</p></div>
      <span className="font-display text-lg font-semibold text-gold-600">VS</span>
      <div className="flex-1 rounded-2xl bg-violet-50 p-3"><p className="truncate font-semibold text-night">{b.name}</p><p className="truncate text-xs text-ink/60">{shortParish(b.parish)}</p></div>
    </div>
  );
}

function ScoreChip({ name, pts, tone }: { name: string; pts: number; tone: 'me' | 'opp' }) {
  return (
    <div className={`min-w-[5rem] max-w-[9rem] rounded-2xl px-3 py-1 text-center backdrop-blur ${tone === 'me' ? 'bg-gold-400/25' : 'bg-violet-400/25'}`}>
      <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">{name}</p>
      <p className="font-display text-lg font-semibold leading-tight tabular-nums">{pts}</p>
    </div>
  );
}

function Badge({ tone, children }: { tone: 'me' | 'opp'; children: ReactNode }) {
  return <span className={`grid h-6 min-w-[1.5rem] place-items-center rounded-full px-1 text-[10px] font-bold text-white ${tone === 'me' ? 'bg-gold-600' : 'bg-violet-600'}`}>{children}</span>;
}

type Tx = (fr: string, en: string, pt: string) => string;

function RoundBox({ label, r, tone, tx }: { label: string; r?: { correct: boolean; points: number; first: boolean }; tone: 'me' | 'opp'; tx: Tx }) {
  return (
    <div className={`rounded-2xl p-2 ${tone === 'me' ? 'bg-gold-50' : 'bg-violet-50'}`}>
      <p className="truncate text-xs font-semibold text-ink/60">{label}</p>
      <p className={`font-display text-xl font-semibold ${r?.correct ? 'text-emerald-700' : 'text-rose-600'}`}>{r?.correct ? `+${r.points}` : '0'}</p>
      {r?.first && <p className="text-[10px] font-bold uppercase tracking-wide text-gold-700">{tx(`Le plus rapide +${FACE_FIRST_BONUS}`, `Fastest +${FACE_FIRST_BONUS}`, `O mais rápido +${FACE_FIRST_BONUS}`)}</p>}
    </div>
  );
}

function FinalBox({ name, parish, pts, right, win, tx }: { name: string; parish: string; pts: number; right: number; win: boolean; tx: Tx }) {
  return (
    <div className={`rounded-2xl border-2 p-3 ${win ? 'border-gold-400 bg-gold-50' : 'border-night/[0.06] bg-white'}`}>
      <p className="truncate text-sm font-semibold text-night">{name}</p>
      <p className="truncate text-[11px] text-ink/55">{shortParish(parish)}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-night">{pts}</p>
      <p className="text-[11px] text-ink/60">{tx(`${right}/${FACE_QUESTIONS} justes`, `${right}/${FACE_QUESTIONS} right`, `${right}/${FACE_QUESTIONS} certas`)}</p>
    </div>
  );
}
