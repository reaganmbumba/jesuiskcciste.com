/**
 * Invité à distance de la régie « Studio » (logiciel Windows Je suis KCCiste Studio / KCC Pika Pende Studio).
 *
 * La régie crée un lien secret : https://jesuiskcciste.com/invite-direct?t=JETON&n=NOM.
 * - L'invité envoie son image et sa voix au relais du site (Cloudflare Realtime, /api/live/guest),
 *   pistes « invite-video » et « invite-audio ».
 * - Il annonce sa session à la régie sur le canal Supabase Realtime « studio-invite-JETON » (message « hello »).
 * - La régie reçoit l'image, puis envoie au relais un retour son (tout le direct sauf la voix de l'invité),
 *   piste « invite-retour », et donne sa session à l'invité (message « welcome »).
 * - La régie indique aussi si l'invité est à l'antenne (message « tally »).
 */

export const ICE: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }], bundlePolicy: 'max-bundle' };
export const TOKEN_RE = /^[A-Za-z0-9]{16,64}$/;
export const channelName = (token: string) => `studio-invite-${token}`;

export type GuestMsg =
  | { from: 'guest'; type: 'hello'; gid: string; session: string; name: string }
  | { from: 'guest'; type: 'bye'; gid: string };
export type RegieMsg =
  | { from: 'regie'; type: 'welcome'; gid: string; retour: string | null }
  | { from: 'regie'; type: 'tally'; gid?: string; state: 'program' | 'preview' | 'off'; live?: boolean }
  | { from: 'regie'; type: 'kick'; gid: string };

/** Lit le jeton et le nom de la régie dans l'adresse de la page. */
export function readInviteLink(search: string): { token: string; regie: string } {
  const p = new URLSearchParams(search);
  const token = p.get('t') ?? '';
  const regie = (p.get('n') ?? '').slice(0, 60);
  return { token: TOKEN_RE.test(token) ? token : '', regie };
}

/** Message de la régie reconnu (le reste est ignoré). */
export function parseRegieMsg(x: unknown): RegieMsg | null {
  if (!x || typeof x !== 'object') return null;
  const m = x as Record<string, unknown>;
  if (m.from !== 'regie') return null;
  if (m.type === 'welcome' && typeof m.gid === 'string') return { from: 'regie', type: 'welcome', gid: m.gid, retour: typeof m.retour === 'string' && /^[A-Za-z0-9_-]{8,128}$/.test(m.retour) ? m.retour : null };
  if (m.type === 'tally' && (m.state === 'program' || m.state === 'preview' || m.state === 'off')) return { from: 'regie', type: 'tally', gid: typeof m.gid === 'string' ? m.gid : undefined, state: m.state, live: !!m.live };
  if (m.type === 'kick' && typeof m.gid === 'string') return { from: 'regie', type: 'kick', gid: m.gid };
  return null;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`/api/live/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = (await r.json().catch(() => ({}))) as T & { error?: string; detail?: string };
  if (!r.ok) throw new Error(j.error === 'not-configured' ? 'Le relais vidéo du site n’est pas activé.' : `Le relais ne répond pas (${j.detail || j.error || r.status}).`);
  return j;
}

/** L'invité envoie sa caméra et son micro au relais. */
export async function publishGuest(stream: MediaStream): Promise<{ pc: RTCPeerConnection; sessionId: string; video?: RTCRtpSender; audio?: RTCRtpSender }> {
  const pc = new RTCPeerConnection(ICE);
  const v = stream.getVideoTracks()[0], a = stream.getAudioTracks()[0];
  const tracks: { mid: string | null; trackName: string }[] = [];
  let video: RTCRtpSender | undefined, audio: RTCRtpSender | undefined;
  if (v) { const t = pc.addTransceiver(v, { direction: 'sendonly', sendEncodings: [{ maxBitrate: 1_500_000 }] }); video = t.sender; tracks.push({ mid: null, trackName: 'invite-video' }); }
  if (a) { const t = pc.addTransceiver(a, { direction: 'sendonly' }); audio = t.sender; tracks.push({ mid: null, trackName: 'invite-audio' }); }
  await pc.setLocalDescription(await pc.createOffer());
  const ts = pc.getTransceivers();
  tracks.forEach((t, i) => { t.mid = ts[i].mid; });
  const j = await post<{ sessionId: string; sdp: string }>('guest', { sdp: pc.localDescription?.sdp, tracks });
  await pc.setRemoteDescription({ type: 'answer', sdp: j.sdp });
  return { pc, sessionId: j.sessionId, video, audio };
}

/** L'invité écoute le retour son de la régie. */
export async function listenRetour(session: string): Promise<{ pc: RTCPeerConnection; stream: MediaStream }> {
  const j = await post<{ sessionId: string; sdp: string }>('watch', { sessionId: session, tracks: ['invite-retour'] });
  const pc = new RTCPeerConnection(ICE);
  const stream = new MediaStream();
  pc.ontrack = (e) => stream.addTrack(e.track);
  await pc.setRemoteDescription({ type: 'offer', sdp: j.sdp });
  await pc.setLocalDescription(await pc.createAnswer());
  await post('answer', { sessionId: j.sessionId, sdp: pc.localDescription?.sdp });
  return { pc, stream };
}
