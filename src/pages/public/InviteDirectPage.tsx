import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, PhoneOff, SwitchCamera, Video } from 'lucide-react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { chromeLink, classify, detectBrowser, helpSteps, isAndroid, openMedia, permissionState, type MediaProblem } from '@/features/studio/mediaAccess';
import { channelName, listenRetour, parseRegieMsg, publishGuest, readInviteLink } from '@/features/studio/invite';

type Step = 'form' | 'connecting' | 'waiting' | 'joined' | 'ended' | 'error';

/**
 * Invité à distance de la régie Studio (culte en direct) : un prédicateur ou un frère dans une
 * autre ville ouvre le lien envoyé par la régie, sur son téléphone, et passe dans le direct
 * par internet. Il entend le direct (sans sa propre voix) dans ses écouteurs.
 */
export default function InviteDirectPage() {
  const { token, regie } = readInviteLink(window.location.search);
  const [step, setStep] = useState<Step>('form');
  const [nom, setNom] = useState(() => { try { return localStorage.getItem('kcc-invite-nom') ?? ''; } catch { return ''; } });
  const [error, setError] = useState('');
  const [problem, setProblem] = useState<MediaProblem | null>(null);
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const browser = detectBrowser(ua), android = isAndroid(ua);
  const [muted, setMuted] = useState(false);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [tally, setTally] = useState<'program' | 'preview' | 'off'>('off');
  const [hears, setHears] = useState(false);
  const preview = useRef<HTMLVideoElement>(null);
  const ear = useRef<HTMLAudioElement>(null);
  const cam = useRef<MediaStream | null>(null);
  const pub = useRef<Awaited<ReturnType<typeof publishGuest>> | null>(null);
  const back = useRef<RTCPeerConnection | null>(null);
  const ch = useRef<RealtimeChannel | null>(null);
  const gid = useRef(Math.random().toString(36).slice(2, 12));
  const hello = useRef<number | undefined>(undefined);
  const retourFor = useRef('');

  useEffect(() => { document.title = `Invité du direct${regie ? ' · ' + regie : ''}`; }, [regie]);

  const openCam = async (f: 'user' | 'environment') => {
    const s = await openMedia(f);
    cam.current?.getTracks().forEach((t) => t.stop());
    cam.current = s;
    s.getAudioTracks().forEach((t) => { t.enabled = !muted; });
    if (preview.current) { preview.current.srcObject = s; void preview.current.play().catch(() => {}); }
    return s;
  };

  const cleanup = () => {
    window.clearInterval(hello.current);
    if (ch.current && supabase) { void ch.current.send({ type: 'broadcast', event: 'sig', payload: { from: 'guest', type: 'bye', gid: gid.current } }); void supabase.removeChannel(ch.current); }
    ch.current = null;
    pub.current?.pc.close(); pub.current = null;
    back.current?.close(); back.current = null;
    cam.current?.getTracks().forEach((t) => t.stop()); cam.current = null;
    if (ear.current) ear.current.srcObject = null;
    retourFor.current = '';
  };
  useEffect(() => () => cleanup(), []); // eslint-disable-line react-hooks/exhaustive-deps

  async function join() {
    if (!nom.trim()) { setError('Écrivez votre nom.'); return; }
    if (!token) { setError('Lien incomplet : demandez le lien à la régie.'); return; }
    if (!supabase) { setError('Connexion au site impossible.'); return; }
    try { localStorage.setItem('kcc-invite-nom', nom.trim()); } catch { /* navigation privée */ }
    setError(''); setProblem(null); setStep('connecting');
    let camOk = false;
    try {
      // l'écoute est branchée pendant le clic (exigé par les téléphones)
      const earEl = ear.current!;
      const ms = new MediaStream(); earEl.srcObject = ms; void earEl.play().catch(() => {});
      const s = await openCam(facing);
      camOk = true;
      pub.current = await publishGuest(s);
      const sb = supabase;
      const channel = sb.channel(channelName(token), { config: { broadcast: { self: false } } });
      ch.current = channel;
      const sayHello = () => void channel.send({ type: 'broadcast', event: 'sig', payload: { from: 'guest', type: 'hello', gid: gid.current, session: pub.current?.sessionId, name: nom.trim().slice(0, 60) } });
      channel.on('broadcast', { event: 'sig' }, async ({ payload }) => {
        const m = parseRegieMsg(payload);
        if (!m) return;
        if (m.type === 'tally') { if (!m.gid || m.gid === gid.current) setTally(m.state); return; }
        if (m.gid !== gid.current) return;
        if (m.type === 'kick') { cleanup(); setStep('ended'); return; }
        if (m.type === 'welcome') {
          setStep('joined');
          window.clearInterval(hello.current);
          hello.current = window.setInterval(sayHello, 15_000); // la régie sait qu'on est toujours là
          if (m.retour && m.retour !== retourFor.current) {
            retourFor.current = m.retour;
            try {
              const w = await listenRetour(m.retour);
              back.current?.close(); back.current = w.pc;
              const addAll = () => {
                ms.getTracks().forEach((t) => ms.removeTrack(t));
                w.stream.getTracks().forEach((t) => ms.addTrack(t));
                void earEl.play().catch(() => {});
                setHears(w.stream.getAudioTracks().length > 0);
              };
              addAll(); w.pc.addEventListener('track', () => setTimeout(addAll, 0));
            } catch { retourFor.current = ''; }
          }
        }
      });
      await new Promise<void>((ok, ko) => {
        const t = window.setTimeout(() => ko(new Error('La connexion au site ne répond pas. Vérifiez internet.')), 15_000);
        channel.subscribe((st) => { if (st === 'SUBSCRIBED') { window.clearTimeout(t); ok(); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { window.clearTimeout(t); ko(new Error('La connexion au site a échoué. Réessayez.')); } });
      });
      setStep('waiting');
      sayHello();
      hello.current = window.setInterval(sayHello, 3000); // jusqu'à la réponse de la régie
    } catch (e) {
      cleanup();
      const msg = e instanceof Error ? e.message : '';
      if (!camOk) {
        let p = classify(e);
        if (p === 'inconnu' && (await permissionState()) === 'denied') p = 'refuse';
        setProblem(p); setError(p === 'inconnu' ? (msg || 'La caméra n’a pas démarré. Réessayez.') : '');
      } else setError(msg || 'Connexion impossible. Réessayez.');
      setStep('error');
    }
  }

  async function flip() {
    const f = facing === 'user' ? 'environment' : 'user';
    setFacing(f);
    if (!cam.current) return;
    try {
      const s = await openCam(f);
      await pub.current?.video?.replaceTrack(s.getVideoTracks()[0] ?? null);
      await pub.current?.audio?.replaceTrack(s.getAudioTracks()[0] ?? null);
    } catch { /* garde la caméra actuelle */ }
  }
  useEffect(() => { cam.current?.getAudioTracks().forEach((t) => { t.enabled = !muted; }); }, [muted]);
  const leave = () => { cleanup(); setStep('ended'); };

  const live = step === 'joined' || step === 'waiting';
  const field = 'w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-3 text-white placeholder:text-white/35 outline-none focus:border-gold/60';
  return (
    <div className="flex min-h-[100dvh] flex-col items-center bg-[#070a12] px-4 py-6 text-white">
      <audio ref={ear} autoPlay className="hidden" />
      <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-gold font-display text-base font-bold tracking-wider text-gold">KCC</span>
      <p className="mt-2 font-display text-xl font-semibold">Invité du direct</p>
      {regie && <p className="text-sm text-white/55">{regie}</p>}
      <div className={`relative mt-4 w-full max-w-md overflow-hidden rounded-2xl border-4 ${tally === 'program' && step === 'joined' ? 'border-red-600' : tally === 'preview' && step === 'joined' ? 'border-emerald-500' : 'border-white/10'} bg-black`}>
        <video ref={preview} muted playsInline autoPlay className={`aspect-video w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`} />
        {!live && <div className="absolute inset-0 grid place-items-center text-white/40"><Video className="h-10 w-10" /></div>}
        {step === 'joined' && tally === 'program' && <span className="absolute left-2 top-2 rounded-md bg-red-600 px-2 py-1 text-xs font-bold">● À L’ANTENNE</span>}
      </div>
      <div className="mt-4 w-full max-w-md">
        {!token && <p className="rounded-xl bg-red-500/15 px-3 py-2 text-center text-sm text-red-200">Lien incomplet : demandez le lien à la régie.</p>}
        {token && (step === 'form' || step === 'error') && (
          <div className="space-y-3">
            <p className="text-center text-sm text-white/65">La régie vous invite dans le direct. Tenez le téléphone <b>à l’horizontale</b>, dans un endroit calme et éclairé, et <b>mettez des écouteurs</b> : vous entendrez le direct.</p>
            <input className={field} maxLength={60} placeholder="Votre nom (ex. : Prédicateur …)" aria-label="Votre nom" value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" />
            {error && <p className="rounded-xl bg-red-500/15 px-3 py-2 text-sm text-red-200" role="alert">{error}</p>}
            {problem && problem !== 'inconnu' && (() => { const h = helpSteps(browser, android, problem); return (
              <div className="rounded-xl bg-red-500/15 px-3 py-3 text-sm text-red-100" role="alert">
                <p className="font-semibold">{h.title}</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-red-100/90">{h.steps.map((x) => <li key={x}>{x}</li>)}</ol>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-white/15 px-3 py-2 text-xs font-semibold text-white">↻ Recharger la page</button>
                  {android && browser !== 'chrome' && <a href={chromeLink(window.location.href)} className="rounded-lg bg-white/15 px-3 py-2 text-xs font-semibold text-white">Ouvrir dans Chrome</a>}
                </div>
              </div>); })()}
            <button type="button" onClick={() => void join()} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-3 font-semibold text-night"><Video className="h-5 w-5" />Rejoindre le direct</button>
          </div>
        )}
        {step === 'connecting' && <p className="flex items-center justify-center gap-2 text-white/70"><Loader2 className="h-5 w-5 animate-spin" />Connexion…</p>}
        {live && (
          <div className="space-y-4 text-center">
            <p className="font-display text-lg font-semibold">
              {step === 'waiting' ? 'En attente de la régie…' : tally === 'program' ? '🔴 Vous êtes à l’antenne' : tally === 'preview' ? 'Prêt : la régie va vous passer à l’antenne' : '✓ La régie vous voit'}
            </p>
            <p className="text-sm text-white/60">{step === 'joined' ? (hears ? 'Vous entendez le direct dans vos écouteurs.' : 'Le son du direct arrive…') : 'Gardez cette page ouverte.'}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => setMuted((m) => !m)} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold">{muted ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}{muted ? 'Rallumer le micro' : 'Couper le micro'}</button>
              <button type="button" onClick={() => void flip()} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold"><SwitchCamera className="h-4 w-4" />Changer de caméra</button>
              <button type="button" onClick={leave} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold"><PhoneOff className="h-4 w-4" />Quitter</button>
            </div>
          </div>
        )}
        {step === 'ended' && <p className="text-center text-white/70">Vous avez quitté le direct. Merci et paix à vous !</p>}
      </div>
    </div>
  );
}
