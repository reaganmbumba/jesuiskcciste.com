import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { isFaceState, type FacePlayer, type FaceState } from './faceAFace';

/**
 * La « salle » d’un face-à-face : un canal Supabase Realtime (diffusion, aucun
 * SQL, aucune donnée gardée en base) nommé d’après le code de 4 chiffres.
 * Sans Supabase (mode démonstration, tests), un BroadcastChannel relie les
 * onglets du même navigateur.
 *
 * Messages :
 * - hello : « je suis là » (toutes les 3 s), avec le nom et le rôle ;
 * - state : l’état complet de la partie, envoyé par l’hôte ;
 * - answer : la réponse de l’invité ;
 * - rematch : l’invité demande une revanche ;
 * - bye : on quitte la salle.
 */
export type RoomMsg =
  | { t: 'hello'; from: string; role: 'host' | 'guest'; player: FacePlayer }
  | { t: 'state'; from: string; state: FaceState }
  | { t: 'answer'; from: string; match: number; index: number; chosen: number | null; ms: number }
  | { t: 'rematch'; from: string }
  | { t: 'bye'; from: string };

export interface Room {
  send(msg: RoomMsg): void;
  close(): void;
}

export type RoomStatus = 'connecting' | 'online' | 'offline';

function valid(m: unknown): m is RoomMsg {
  const x = m as RoomMsg;
  if (!x || typeof x !== 'object' || typeof x.from !== 'string') return false;
  switch (x.t) {
    case 'hello': return (x.role === 'host' || x.role === 'guest') && !!x.player && typeof x.player.id === 'string' && typeof x.player.name === 'string';
    case 'state': return isFaceState(x.state);
    case 'answer': return typeof x.match === 'number' && typeof x.index === 'number' && typeof x.ms === 'number';
    case 'rematch': case 'bye': return true;
    default: return false;
  }
}

/** Ouvre la salle du code donné. onStatus dit si l’on est bien connecté. */
export function openRoom(code: string, onMessage: (m: RoomMsg) => void, onStatus: (s: RoomStatus) => void): Room {
  const name = `face-a-face:${code}`;
  const receive = (m: unknown) => { if (valid(m)) onMessage(m); };

  if (!supabase) {
    if (typeof BroadcastChannel === 'undefined') { onStatus('offline'); return { send() {}, close() {} }; }
    const bc = new BroadcastChannel(name);
    bc.onmessage = (e) => receive(e.data);
    setTimeout(() => onStatus('online'), 0);
    return { send: (m) => bc.postMessage(m), close: () => bc.close() };
  }

  const client = supabase;
  let channel: RealtimeChannel | null = null;
  let ready = false;
  let closed = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  const queue: RoomMsg[] = [];

  const connect = () => {
    if (closed) return;
    onStatus('connecting');
    const ch = client.channel(name, { config: { broadcast: { self: false, ack: false } } });
    channel = ch;
    ch.on('broadcast', { event: 'm' }, ({ payload }) => receive(payload)).subscribe((status) => {
      if (channel !== ch) return;
      if (status === 'SUBSCRIBED') {
        ready = true;
        onStatus('online');
        queue.splice(0).forEach((m) => void ch.send({ type: 'broadcast', event: 'm', payload: m }));
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        // Réseau faible, téléphone en veille : on se reconnecte un peu plus tard.
        ready = false;
        channel = null;
        void client.removeChannel(ch);
        if (closed) return;
        onStatus('offline');
        clearTimeout(retry);
        retry = setTimeout(connect, 3000);
      }
    });
  };
  connect();

  return {
    send(m) {
      if (channel && ready) void channel.send({ type: 'broadcast', event: 'm', payload: m });
      else if (m.t !== 'hello') { queue.push(m); if (queue.length > 20) queue.shift(); }
    },
    close() {
      closed = true;
      clearTimeout(retry);
      if (channel) {
        const ch = channel;
        channel = null;
        void client.removeChannel(ch);
      }
    },
  };
}

/** Identifiant de cet onglet pour le face-à-face (le même après un rechargement de la page). */
export function faceDeviceId(): string {
  const fresh = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  try {
    const k = 'kcc-face-a-face-id';
    const id = sessionStorage.getItem(k) || fresh();
    sessionStorage.setItem(k, id);
    return id;
  } catch { return fresh(); }
}
