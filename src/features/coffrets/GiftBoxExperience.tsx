import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, Film, Gift, Image as ImageIcon, Mail, Music, Pause, Play, RotateCcw, Share2, VolumeX, X } from 'lucide-react';
import { playSound } from '@/features/games/sounds';
import { drawKeepsake, initials } from './keepsake';
import { GIFT_MUSIC, canMakeStatusVideo, makeStatusVideo, statusShareText, type StatusVideo } from './statusVideo';
import { findOccasion, findVerse, midName, triOf, verseLabel, type GiftBoxData } from '@/content/coffrets';

/**
 * Ouverture du coffret, étape par étape :
 * coffret fermé → « Paix à toi » + photo → verset → 3 vœux cachés → vocal → mot personnel → image souvenir.
 */

type Step = 'box' | 'hello' | 'verse' | 'wishes' | 'voice' | 'word' | 'keepsake';

const CSS = `
@keyframes cf-float{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-10px) rotate(1deg)}}
.cf-float{animation:cf-float 3.2s ease-in-out infinite}
@keyframes cf-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-5deg)}75%{transform:rotate(5deg)}}
.cf-shake{animation:cf-shake .35s ease-in-out 2}
@keyframes cf-in{0%{opacity:0;transform:translateY(26px) scale(.97)}100%{opacity:1;transform:none}}
.cf-in{animation:cf-in .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes cf-glow{0%,100%{box-shadow:0 0 0 0 rgba(229,198,128,.0),0 0 40px rgba(229,198,128,.35)}50%{box-shadow:0 0 0 10px rgba(229,198,128,.08),0 0 70px rgba(229,198,128,.55)}}
.cf-glow{animation:cf-glow 2.6s ease-in-out infinite}
@keyframes cf-confetti{0%{transform:translate(0,0) rotate(0);opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--r));opacity:0}}
.cf-confetti{position:absolute;left:50%;top:45%;width:9px;height:14px;border-radius:2px;animation:cf-confetti 1.6s cubic-bezier(.1,.7,.3,1) forwards}
@keyframes cf-twinkle{0%,100%{opacity:.15}50%{opacity:.9}}
.cf-star{position:absolute;width:3px;height:3px;border-radius:9999px;background:#F3E3BB;animation:cf-twinkle var(--t) ease-in-out infinite}
@keyframes cf-bar{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
.cf-bar{transform-origin:bottom;animation:cf-bar .9s ease-in-out infinite}
.cf-scene{perspective:1000px}
.cf-flip{transition:transform .8s cubic-bezier(.2,.8,.2,1);transform-style:preserve-3d}
.cf-side{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.cf-lid{transition:transform .9s cubic-bezier(.3,1.4,.5,1),opacity .9s}
`;

const COLORS = ['#F3E3BB', '#E5C680', '#C49643', '#FFFFFF', '#A9C1EA', '#F2B8A0'];

function Confetti({ burst }: { burst: number }) {
  const bits = useMemo(() => Array.from({ length: 46 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 46 + Math.random() * 0.3;
    const d = 140 + Math.random() * 260;
    return { dx: `${Math.cos(a) * d}px`, dy: `${Math.sin(a) * d - 80}px`, r: `${Math.random() * 720 - 360}deg`, c: COLORS[i % COLORS.length], delay: Math.random() * 0.15 };
  }), [burst]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!burst) return null;
  return (
    <div key={burst} className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden>
      {bits.map((b, i) => (
        <span key={i} className="cf-confetti" style={{ background: b.c, animationDelay: `${b.delay}s`, ['--dx' as string]: b.dx, ['--dy' as string]: b.dy, ['--r' as string]: b.r }} />
      ))}
    </div>
  );
}

function Stars() {
  const stars = useMemo(() => Array.from({ length: 60 }, () => ({ x: Math.random() * 100, y: Math.random() * 100, t: `${2 + Math.random() * 4}s`, d: `${Math.random() * 3}s` })), []);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {stars.map((s, i) => <span key={i} className="cf-star" style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: s.d, ['--t' as string]: s.t }} />)}
    </div>
  );
}

const mid = midName;



function Portrait({ url, name, size = 'h-52 w-52' }: { url: string | null; name: string; size?: string }) {
  return (
    <div className={`cf-glow relative mx-auto rounded-full bg-gradient-to-br from-gold-200 via-gold-400 to-gold-700 p-[6px] ${size}`}>
      <div className="h-full w-full overflow-hidden rounded-full border-4 border-night-900 bg-night-800">
        {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : (
          <div className="grid h-full w-full place-items-center font-display text-6xl font-semibold text-gold-200">{initials(name) || '♥'}</div>
        )}
      </div>
    </div>
  );
}

export function GiftBoxExperience({ box, example = false, onClose }: { box: GiftBoxData; example?: boolean; onClose?: () => void }) {
  const l = box.lang;
  const tt = (fr: string, en: string, pt: string) => triOf([fr, en, pt], l);
  const occ = findOccasion(box.occasion);
  const verse = findVerse(box.verseRef) ?? findVerse(occ.verses[0]);
  const steps = useMemo<Step[]>(() => {
    const s: Step[] = ['box', 'hello'];
    if (verse) s.push('verse');
    if (box.wishes.length) s.push('wishes');
    if (box.audioUrl) s.push('voice');
    if (box.word) s.push('word');
    s.push('keepsake');
    return s;
  }, [verse, box.wishes.length, box.audioUrl, box.word]);
  const [i, setI] = useState(0);
  const step = steps[i];
  const [lidOff, setLidOff] = useState(false);
  const [shake, setShake] = useState(0);
  const [burst, setBurst] = useState(0);
  const [verseOpen, setVerseOpen] = useState(false);
  const [revealed, setRevealed] = useState<boolean[]>(() => box.wishes.map(() => false));
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [audioError, setAudioError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const go = (n: number) => {
    audioRef.current?.pause();
    setI(Math.max(0, Math.min(steps.length - 1, n)));
    playSound('tap');
  };

  // Musique douce pendant l’ouverture (baissée pendant le vocal).
  const musicRef = useRef<HTMLAudioElement>(null);
  const [musicOn, setMusicOn] = useState(true);
  const MUSIC_VOL = 0.35;
  const startMusic = () => {
    const m = musicRef.current;
    if (!m || !musicOn) return;
    m.volume = MUSIC_VOL;
    void m.play().catch(() => undefined);
  };
  const toggleMusic = () => {
    const m = musicRef.current;
    if (!m) return;
    if (musicOn) { m.pause(); setMusicOn(false); } else { setMusicOn(true); m.volume = playing ? 0.06 : MUSIC_VOL; void m.play().catch(() => undefined); }
  };
  useEffect(() => { if (musicRef.current) musicRef.current.volume = playing ? 0.06 : MUSIC_VOL; }, [playing]);

  // Vidéo du coffret pour le statut (tout le contenu, avec la musique et le vocal).
  const [video, setVideo] = useState<StatusVideo | null>(null);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [videoError, setVideoError] = useState(false);
  const videoUrl = useMemo(() => (video ? URL.createObjectURL(video.blob) : null), [video]);
  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);
  const prepareVideo = async () => {
    setVideoError(false); setVideoProgress(0);
    const wasPlaying = musicOn && !!musicRef.current && !musicRef.current.paused;
    musicRef.current?.pause();
    try {
      const ac = new AudioContext();
      try { setVideo(await makeStatusVideo(box, l, ac, setVideoProgress)); } finally { void ac.close(); }
    } catch { setVideoError(true); }
    setVideoProgress(null);
    if (wasPlaying) void musicRef.current?.play().catch(() => undefined);
  };
  const videoName = (ext: string) => `coffret-${box.recipient.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kcc'}.${ext}`;
  const shareVideo = async () => {
    if (!video || !videoUrl) return;
    const file = new File([video.blob], videoName(video.ext), { type: video.blob.type });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: statusShareText(box, l) }); return; }
    } catch { return; /* partage annulé */ }
    const a = document.createElement('a'); a.href = videoUrl; a.download = file.name; a.click();
  };

  const openBox = () => {
    if (lidOff) return;
    startMusic();
    setShake((x) => x + 1);
    playSound('drop');
    window.setTimeout(() => { setLidOff(true); setBurst((x) => x + 1); playSound('win'); }, 650);
    window.setTimeout(() => setI(1), 1700);
  };

  useEffect(() => {
    if (step !== 'keepsake' || imageUrl || !canvasRef.current) return;
    let alive = true;
    void drawKeepsake(canvasRef.current, box, l).then(() => {
      if (!alive || !canvasRef.current) return;
      try { setImageUrl(canvasRef.current.toDataURL('image/jpeg', 0.92)); } catch { setImageUrl(null); }
    });
    if (step === 'keepsake') setBurst((x) => x + 1);
    return () => { alive = false; };
  }, [step, box, l, imageUrl]);

  const fileName = `coffret-${box.recipient.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kcc'}.jpg`;
  const shareImage = async () => {
    if (!imageUrl) return;
    try {
      const blob = await (await fetch(imageUrl)).blob();
      const file = new File([blob], fileName, { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: 'Je suis KCCiste · https://jesuiskcciste.com' });
        return;
      }
    } catch { /* partage annulé ou non pris en charge */ }
    const a = document.createElement('a');
    a.href = imageUrl; a.download = fileName; a.click();
  };

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) void a.play().catch(() => setAudioError(true)); else a.pause();
  };

  const allRevealed = revealed.every(Boolean);
  const canNext = step !== 'box' && i < steps.length - 1 && (step !== 'verse' || verseOpen) && (step !== 'wishes' || allRevealed);

  return (
    <div className="fixed inset-0 z-[55] h-[100dvh] w-screen overflow-hidden bg-gradient-to-b from-night-950 via-night-900 to-night-800 text-white">
      <style>{CSS}</style>
      <audio ref={musicRef} src={GIFT_MUSIC} loop preload="auto" />
      <Stars />
      <Confetti burst={burst} />

      <div className="absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex gap-1.5">
          {steps.map((s, n) => <span key={s} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${n <= i ? 'bg-gold-300' : 'bg-white/20'}`} />)}
        </div>
        <div className="mt-2 flex items-center justify-between">
          {onClose ? (
            <button type="button" onClick={onClose} aria-label={tt('Fermer', 'Close', 'Fechar')} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20">
              <X className="h-5 w-5" aria-hidden />
            </button>
          ) : (
            <Link to="/" aria-label={tt('Retour au site', 'Back to the site', 'Voltar ao site')} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20">
              <X className="h-5 w-5" aria-hidden />
            </Link>
          )}
          {(example || onClose) && <span className="rounded-full bg-gold-300/90 px-3 py-1 text-xs font-bold uppercase tracking-wide text-night">{onClose ? tt('Aperçu', 'Preview', 'Pré-visualização') : tt('Exemple', 'Example', 'Exemplo')}</span>}
          <button type="button" onClick={toggleMusic} aria-label={musicOn ? tt('Couper la musique', 'Mute the music', 'Desligar a música') : tt('Remettre la musique', 'Turn the music on', 'Ligar a música')} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20">
            {musicOn ? <Music className="h-5 w-5" aria-hidden /> : <VolumeX className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </div>

      <div className="relative z-10 mx-auto flex h-full max-w-md flex-col items-center justify-center overflow-y-auto px-6 pb-28 pt-24 text-center">
        {step === 'box' && (
          <div className="cf-in w-full">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-gold-300">{tt('Un coffret pour toi', 'A gift box for you', 'Um cofre para ti')}</p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-gold-100">{box.recipient}</h1>
            <button type="button" onClick={openBox} aria-label={tt('Ouvrir le coffret', 'Open the box', 'Abrir o cofre')} className="cf-scene relative mx-auto mt-10 block h-56 w-64">
              <span key={shake} className={`relative block h-full w-full ${shake ? 'cf-shake' : 'cf-float'}`}>
                {/* Couvercle */}
                <span className="cf-lid absolute inset-x-[-8px] top-6 z-10 block h-12 rounded-lg bg-gradient-to-b from-gold-200 to-gold-500 shadow-lift" style={{ transform: lidOff ? 'translateY(-220px) rotate(-28deg)' : 'none', opacity: lidOff ? 0 : 1 }}>
                  <span className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-night-700/80" />
                </span>
                {/* Boîte */}
                <span className="absolute inset-x-0 bottom-0 top-16 block overflow-hidden rounded-xl border-2 border-gold-300/70 bg-gradient-to-br from-night-600 via-night-700 to-night-900 shadow-lift">
                  <span className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-gold-300/80" />
                  <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-gold-200 bg-night-800 font-display text-xl font-semibold text-gold-200">{initials(box.recipient) || '♥'}</span>
                  {lidOff && <span className="absolute inset-x-0 top-0 h-full bg-gradient-to-b from-gold-200/60 to-transparent" />}
                </span>
              </span>
            </button>
            <p className="mt-10 animate-pulse text-base text-white/80">{tt('Touche le coffret pour l’ouvrir', 'Tap the box to open it', 'Toca no cofre para o abrir')}</p>
            {box.sender && <p className="mt-2 text-sm text-white/55">{tt(`De la part de ${mid(box.sender)}`, `From ${mid(box.sender)}`, `Da parte de ${mid(box.sender)}`)}</p>}
          </div>
        )}

        {step === 'hello' && (
          <div className="cf-in w-full">
            <Portrait url={box.photoUrl} name={box.recipient} />
            <p className="mt-8 font-display text-3xl font-semibold">{tt('Paix à toi,', 'Peace be with you,', 'Paz para ti,')}</p>
            <h1 className="font-display text-4xl font-semibold text-gold-200">{l === 'fr' ? `${box.recipient} !` : `${box.recipient}!`}</h1>
            <p className="mt-5 inline-block rounded-full border border-gold-300/50 px-4 py-1.5 text-sm font-semibold text-gold-200">{triOf(occ.headline, l)}</p>
          </div>
        )}

        {step === 'verse' && verse && (
          <div className="cf-in w-full">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-300">{tt('L’Éternel a une parole pour toi', 'The Eternal has a word for you', 'O Eterno tem uma palavra para ti')}</p>
            <button type="button" onClick={() => { if (!verseOpen) { setVerseOpen(true); playSound('combo'); } }} className="cf-scene mt-6 block h-80 w-full">
              <span className="cf-flip relative block h-full w-full" style={{ transform: verseOpen ? 'rotateY(180deg)' : 'none' }}>
                <span className="cf-side cf-glow absolute inset-0 grid place-items-center rounded-3xl border-2 border-gold-300/70 bg-gradient-to-br from-night-600 to-night-900">
                  <span>
                    <Mail className="mx-auto h-14 w-14 text-gold-200" aria-hidden />
                    <span className="mt-4 block font-display text-xl text-gold-100">{tt('Touche pour lire', 'Tap to read', 'Toca para ler')}</span>
                  </span>
                </span>
                <span className="cf-side absolute inset-0 flex flex-col justify-center rounded-3xl bg-gradient-to-br from-gold-50 to-gold-100 p-6 text-night shadow-lift" style={{ transform: 'rotateY(180deg)' }}>
                  <span className="font-display text-xl italic leading-relaxed">« {triOf(verse.text, l)} »</span>
                  <span className="mt-4 text-sm font-bold uppercase tracking-wide text-gold-700">{verseLabel(verse, l)}</span>
                </span>
              </span>
            </button>
          </div>
        )}

        {step === 'wishes' && (
          <div className="cf-in w-full">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-300">{tt(`${box.wishes.length} vœux cachés pour toi`, `${box.wishes.length} hidden wishes for you`, `${box.wishes.length} votos escondidos para ti`)}</p>
            <div className="mt-6 space-y-3">
              {box.wishes.map((w, n) => (
                <button key={n} type="button" onClick={() => { if (!revealed[n]) { setRevealed((r) => r.map((x, k) => (k === n ? true : x))); playSound('letter', n); } }} className="cf-scene block h-28 w-full">
                  <span className="cf-flip relative block h-full w-full" style={{ transform: revealed[n] ? 'rotateX(180deg)' : 'none' }}>
                    <span className="cf-side absolute inset-0 flex items-center justify-center gap-3 rounded-2xl border border-gold-300/60 bg-gradient-to-r from-night-600 to-night-800 font-display text-lg text-gold-100">
                      <Gift className="h-6 w-6 text-gold-300" aria-hidden /> {tt(`Vœu n° ${n + 1}`, `Wish no. ${n + 1}`, `Voto n.º ${n + 1}`)}
                    </span>
                    <span className="cf-side absolute inset-0 grid place-items-center rounded-2xl bg-white px-4 text-base font-semibold leading-snug text-night shadow-lift" style={{ transform: 'rotateX(180deg)' }}>{w}</span>
                  </span>
                </button>
              ))}
            </div>
            {!allRevealed && <p className="mt-5 text-sm text-white/60">{tt('Touche chaque carte pour découvrir le vœu', 'Tap each card to discover the wish', 'Toca em cada cartão para descobrir o voto')}</p>}
          </div>
        )}

        {step === 'voice' && box.audioUrl && (
          <div className="cf-in w-full">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-300">{box.sender ? tt('Un message vocal de', 'A voice message from', 'Uma mensagem de voz de') : tt('Un message vocal', 'A voice message', 'Uma mensagem de voz')}</p>
            <h2 className="mt-2 font-display text-3xl font-semibold">{box.sender || tt('Écoute ce message', 'Listen to this message', 'Ouve esta mensagem')}</h2>
            <button type="button" onClick={togglePlay} aria-label={playing ? tt('Pause', 'Pause', 'Pausa') : tt('Écouter', 'Play', 'Ouvir')} className="cf-glow mx-auto mt-10 grid h-32 w-32 place-items-center rounded-full bg-gradient-to-br from-gold-200 to-gold-600 text-night">
              {playing ? <Pause className="h-14 w-14" aria-hidden /> : <Play className="ml-2 h-14 w-14" aria-hidden />}
            </button>
            <div className="mx-auto mt-8 flex h-12 items-end justify-center gap-1.5" aria-hidden>
              {Array.from({ length: 18 }, (_, n) => <span key={n} className="cf-bar w-1.5 rounded-full bg-gold-300" style={{ height: `${30 + ((n * 37) % 70)}%`, animationDelay: `${(n % 6) * 0.12}s`, animationPlayState: playing ? 'running' : 'paused', opacity: playing ? 1 : 0.4 }} />)}
            </div>
            <div className="mx-auto mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/15"><div className="h-full bg-gold-300 transition-[width]" style={{ width: `${progress * 100}%` }} /></div>
            {audioError && <p className="mt-4 text-sm text-gold-100">{tt('Le vocal ne se lit pas sur ce téléphone pour le moment.', 'The voice note cannot play on this phone right now.', 'A mensagem de voz não toca neste telemóvel por agora.')}</p>}
            <audio ref={audioRef} src={box.audioUrl} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setProgress(1); }}
              onTimeUpdate={(e) => { const a = e.currentTarget; if (a.duration) setProgress(a.currentTime / a.duration); }} onError={() => setAudioError(true)} />
          </div>
        )}

        {step === 'word' && (
          <div className="cf-in w-full">
            <div className="relative rounded-3xl bg-gradient-to-br from-gold-50 to-white p-7 text-left text-night shadow-lift">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-700">{tt('Un mot pour toi', 'A word for you', 'Uma palavra para ti')}</p>
              <p className="mt-4 whitespace-pre-line font-display text-xl leading-relaxed">{box.word}</p>
              {box.sender && <p className="mt-6 text-right font-display text-lg italic text-gold-700">{box.sender}</p>}
            </div>
          </div>
        )}

        {step === 'keepsake' && (
          <div className="cf-in w-full">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-300">{tt('Ton image souvenir', 'Your keepsake picture', 'A tua imagem de recordação')}</p>
            <canvas ref={canvasRef} className="hidden" />
            <div className="mx-auto mt-4 aspect-[4/5] w-full max-w-[300px] overflow-hidden rounded-2xl border border-gold-300/50 bg-night-800 shadow-lift">
              {imageUrl ? <img src={imageUrl} alt={tt('Image souvenir', 'Keepsake picture', 'Imagem de recordação')} className="h-full w-full object-cover" /> : <div className="h-full w-full animate-pulse" />}
            </div>
            <div className="mt-5 flex flex-col gap-2.5">
              {canMakeStatusVideo() && !video && (
                videoProgress === null ? (
                  <button type="button" onClick={() => void prepareVideo()} disabled={!imageUrl} className="inline-flex items-center justify-center gap-2 rounded-full bg-gold-300 px-5 py-3 font-semibold text-night disabled:opacity-50">
                    <Film className="h-5 w-5" aria-hidden /> {tt('Mettre tout le coffret en statut (vidéo)', 'Post the whole box as a status (video)', 'Pôr todo o cofre no estado (vídeo)')}
                  </button>
                ) : (
                  <div className="rounded-2xl border border-gold-300/40 bg-white/5 p-3 text-sm">
                    <p className="font-semibold text-gold-100">{tt('Préparation de ta vidéo, avec la musique…', 'Making your video, with the music…', 'A preparar o teu vídeo, com a música…')} {Math.round(videoProgress * 100)} %</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-gold-300 transition-[width]" style={{ width: `${videoProgress * 100}%` }} /></div>
                    <p className="mt-2 text-xs text-white/60">{tt('Garde cette page ouverte jusqu’à la fin.', 'Keep this page open until it finishes.', 'Mantém esta página aberta até ao fim.')}</p>
                  </div>
                )
              )}
              {video && videoUrl && (
                <>
                  <video src={videoUrl} controls playsInline className="mx-auto max-h-56 rounded-xl border border-gold-300/40" />
                  <button type="button" onClick={() => void shareVideo()} className="inline-flex items-center justify-center gap-2 rounded-full bg-gold-300 px-5 py-3 font-semibold text-night">
                    <Share2 className="h-5 w-5" aria-hidden /> {tt('Mettre la vidéo en statut', 'Post the video as a status', 'Pôr o vídeo no estado')}
                  </button>
                  <a href={videoUrl} download={videoName(video.ext)} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold">
                    <Download className="h-4 w-4" aria-hidden /> {tt('Enregistrer la vidéo', 'Save the video', 'Guardar o vídeo')}
                  </a>
                </>
              )}
              {videoError && <p className="text-sm text-gold-100">{tt('La vidéo n’a pas pu être faite sur ce téléphone. Partage l’image ci-dessous.', 'The video could not be made on this phone. Share the picture below.', 'O vídeo não pôde ser feito neste telemóvel. Partilha a imagem abaixo.')}</p>}
              <div className="flex justify-center gap-2">
                <button type="button" onClick={() => void shareImage()} disabled={!imageUrl} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">
                  <ImageIcon className="h-4 w-4" aria-hidden /> {tt('Partager l’image', 'Share the picture', 'Partilhar a imagem')}
                </button>
                {imageUrl && (
                  <a href={imageUrl} download={fileName} aria-label={tt('Enregistrer l’image', 'Save the picture', 'Guardar a imagem')} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-4 py-2.5 text-sm font-semibold">
                    <Download className="h-4 w-4" aria-hidden />
                  </a>
                )}
              </div>
              <div className="mt-2 flex justify-center gap-4 text-sm">
                <button type="button" onClick={() => { setI(0); setLidOff(false); setVerseOpen(false); setRevealed(box.wishes.map(() => false)); }} className="inline-flex items-center gap-1.5 text-white/75 hover:text-white">
                  <RotateCcw className="h-4 w-4" aria-hidden /> {tt('Rouvrir', 'Open again', 'Abrir de novo')}
                </button>
                <Link to="/coffret" className="inline-flex items-center gap-1.5 font-semibold text-gold-200 hover:text-gold-100">
                  <Gift className="h-4 w-4" aria-hidden /> {tt('Offrir un coffret', 'Give a gift box', 'Oferecer um cofre')}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {step !== 'box' && (
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => go(i - 1)} aria-label={tt('Précédent', 'Back', 'Anterior')} className="grid h-12 w-12 place-items-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20">
            <ChevronLeft className="h-6 w-6" aria-hidden />
          </button>
          {i < steps.length - 1 && (
            <button type="button" onClick={() => go(i + 1)} disabled={!canNext} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gold-300 px-5 py-3 font-semibold text-night transition-opacity disabled:opacity-30">
              {tt('Suivant', 'Next', 'Seguinte')} <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
