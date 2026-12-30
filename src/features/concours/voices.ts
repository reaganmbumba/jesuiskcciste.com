import { supabase } from '@/lib/supabase';
import { PUBLIC_SITE_URL } from '@/config/site';
import { audioKind } from '@/features/coffrets/coffrets';

/**
 * Concours « La Voix cachée » : on vote pour une voix, pas pour une personne.
 * Tables voice_groups, voice_entries, voice_votes (stockage « concours-artistes »).
 * Le public ne lit que la fonction voice_group_public : le nom, la paroisse et
 * le chant des chanteurs n'arrivent qu'après la fin du vote.
 */

const BUCKET = 'concours-artistes';
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
export const EXAMPLE_GROUP_ID = 'exemple';
/** Nombre de voix qualifiées par groupe. */
export const QUALIFIED_PER_GROUP = 2;

/** Les 4 soirées (samedi 20 h, heure de Kinshasa). */
export const EVENINGS = [
  { date: '2027-01-09', fr: 'Samedi 9 janvier', en: 'Saturday 9 January', pt: 'Sábado, 9 de janeiro', round: { fr: '32 voix, il en reste 16', en: '32 voices, 16 go through', pt: '32 vozes, ficam 16' } },
  { date: '2027-01-16', fr: 'Samedi 16 janvier', en: 'Saturday 16 January', pt: 'Sábado, 16 de janeiro', round: { fr: '16 voix, il en reste 8', en: '16 voices, 8 go through', pt: '16 vozes, ficam 8' } },
  { date: '2027-01-23', fr: 'Samedi 23 janvier', en: 'Saturday 23 January', pt: 'Sábado, 23 de janeiro', round: { fr: '8 voix, il en reste 4', en: '8 voices, 4 go through', pt: '8 vozes, ficam 4' } },
  { date: '2027-01-30', fr: 'Samedi 30 janvier', en: 'Saturday 30 January', pt: 'Sábado, 30 de janeiro', round: { fr: 'La finale : 4 voix, un seul gagnant', en: 'The final: 4 voices, one winner', pt: 'A final: 4 vozes, um só vencedor' } },
];

function randomCode(n: number): string {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

const db = () => {
  if (!supabase) throw new Error('Le site n’est pas relié à la base de données.');
  return supabase;
};

const publicUrl = (path: string) => (path.startsWith('/') ? path : db().storage.from(BUCKET).getPublicUrl(path).data.publicUrl);

export interface Voice { slot: number; audioUrl: string; singerName: string | null; parish: string | null; song: string | null }
export interface VoiceVote { slot: number; voterName: string; voterParish: string; createdAt: string }
export interface VoiceGroup {
  id: string;
  label: string;
  opensAt: string;
  closesAt: string;
  revealed: boolean;
  voices: Voice[];
  votes: VoiceVote[];
  example?: boolean;
}
export interface VoiceGroupSummary { id: string; label: string; opensAt: string; closesAt: string; voices: number }

export const groupUrl = (id: string, lang = 'fr') => `${PUBLIC_SITE_URL}/concours/${id}?lang=${lang}`;

/* ------------------------------------------------------------------ */
/* Groupe d'exemple : rien n'est enregistré, les votes restent sur le téléphone. */

const EXAMPLE_VOTES_KEY = 'kcc.voix.exemple.votes';
const EXAMPLE_REVEAL_KEY = 'kcc.voix.exemple.revele';
const EXAMPLE_SINGERS = [
  { singerName: 'Chanteur exemple A', parish: 'Paroisse de Kalamu (Kinshasa)', song: 'Chant d’exemple 1' },
  { singerName: 'Chanteuse exemple B', parish: 'Paroisse de Inkisi (Kongo Central)', song: 'Chant d’exemple 2' },
  { singerName: 'Chanteur exemple C', parish: 'Paroisse de Palanca (Angola)', song: 'Chant d’exemple 3' },
  { singerName: 'Chanteuse exemple D', parish: 'Paroisse de Pika Pende (Kongo Central)', song: 'Chant d’exemple 4' },
];
const exampleBaseVotes: VoiceVote[] = [
  { slot: 2, voterName: 'Votant exemple 1', voterParish: 'Paroisse de Matete (Kinshasa)', createdAt: '2027-01-09T19:05:00Z' },
  { slot: 4, voterName: 'Votant exemple 2', voterParish: 'Paroisse de Kimpese (Kongo Central)', createdAt: '2027-01-09T19:12:00Z' },
  { slot: 2, voterName: 'Votant exemple 3', voterParish: 'Paroisse de Lemba (Kinshasa)', createdAt: '2027-01-09T19:20:00Z' },
  { slot: 1, voterName: 'Votant exemple 4', voterParish: 'Paroisse de Zango (Angola)', createdAt: '2027-01-09T19:31:00Z' },
];
function readLocal<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}

export function exampleGroup(): VoiceGroup {
  const now = Date.now();
  const revealed = readLocal(EXAMPLE_REVEAL_KEY, false);
  return {
    id: EXAMPLE_GROUP_ID,
    label: 'Soirée 1 · Groupe 1',
    opensAt: new Date(now - 4 * 3600_000).toISOString(),
    closesAt: new Date(revealed ? now - 1000 : now + 20 * 3600_000).toISOString(),
    revealed,
    voices: EXAMPLE_SINGERS.map((s, i) => ({ slot: i + 1, audioUrl: `/audio/concours/exemple-voix-${i + 1}.mp3`, ...(revealed ? s : { singerName: null, parish: null, song: null }) })),
    votes: [...exampleBaseVotes, ...readLocal<VoiceVote[]>(EXAMPLE_VOTES_KEY, [])],
    example: true,
  };
}
/** Exemple : montrer la révélation sans attendre la fin du vote. */
export function revealExample() { try { localStorage.setItem(EXAMPLE_REVEAL_KEY, 'true'); } catch { /* rien */ } }

/* ------------------------------------------------------------------ */

interface PublicRow {
  id: string; label: string; opens_at: string; closes_at: string; revealed: boolean;
  voices: { slot: number; audio_path: string; singer_name: string | null; parish: string | null; song: string | null }[];
  votes: { slot: number; voter_name: string; voter_parish: string; created_at: string }[];
}

export async function getGroup(id: string): Promise<VoiceGroup | null> {
  if (id === EXAMPLE_GROUP_ID) return exampleGroup();
  if (!/^[a-z0-9]{8}$/.test(id)) return null;
  const { data, error } = await db().rpc('voice_group_public', { p_id: id });
  if (error) throw error;
  if (!data) return null;
  const r = data as PublicRow;
  return {
    id: r.id, label: r.label, opensAt: r.opens_at, closesAt: r.closes_at, revealed: !!r.revealed,
    voices: r.voices.map((v) => ({ slot: v.slot, audioUrl: publicUrl(v.audio_path), singerName: v.singer_name, parish: v.parish, song: v.song })),
    votes: r.votes.map((v) => ({ slot: v.slot, voterName: v.voter_name, voterParish: v.voter_parish, createdAt: v.created_at })),
  };
}

export async function listGroupsPublic(): Promise<VoiceGroupSummary[]> {
  const { data, error } = await db().rpc('voice_groups_list');
  if (error) throw error;
  return ((data ?? []) as { id: string; label: string; opens_at: string; closes_at: string; voices: number }[])
    .map((g) => ({ id: g.id, label: g.label, opensAt: g.opens_at, closesAt: g.closes_at, voices: g.voices }));
}

const VOTER_KEY = 'kcc.concours.voter';
const votedKey = (id: string) => `kcc.voix.vote.${id}`;
const listenedKey = (id: string) => `kcc.voix.ecoute.${id}`;

function voterKey(): string {
  try {
    let k = localStorage.getItem(VOTER_KEY);
    if (!k) { k = crypto.randomUUID(); localStorage.setItem(VOTER_KEY, k); }
    return k;
  } catch {
    return crypto.randomUUID();
  }
}

/** Voix déjà choisie depuis ce téléphone, ou null. */
export function myVote(id: string): number | null {
  try { const v = Number(localStorage.getItem(votedKey(id))); return v >= 1 && v <= 4 ? v : null; } catch { return null; }
}
export function hasListened(id: string): boolean {
  try { return localStorage.getItem(listenedKey(id)) === '1'; } catch { return false; }
}
export function markListened(id: string) {
  try { localStorage.setItem(listenedKey(id), '1'); } catch { /* rien */ }
}

export type VoteResult = 'ok' | 'already' | 'closed' | 'not_open' | 'parish' | 'invalid' | 'missing';

export async function castVote(g: VoiceGroup, slot: number, name: string, parish: string): Promise<VoteResult> {
  if (myVote(g.id)) return 'already';
  const clean = name.trim().replace(/\s+/g, ' ');
  if (g.example) {
    const votes = readLocal<VoiceVote[]>(EXAMPLE_VOTES_KEY, []);
    if (votes.some((v) => v.voterName.toLowerCase() === clean.toLowerCase() && v.voterParish === parish)) return 'already';
    try { localStorage.setItem(EXAMPLE_VOTES_KEY, JSON.stringify([...votes, { slot, voterName: clean, voterParish: parish, createdAt: new Date().toISOString() }])); } catch { /* rien */ }
  } else {
    const { data, error } = await db().rpc('vote_voice', { p_group: g.id, p_slot: slot, p_name: clean, p_parish: parish, p_key: voterKey() });
    if (error) throw error;
    const r = String(data) as VoteResult;
    if (r !== 'ok') return r;
  }
  try { localStorage.setItem(votedKey(g.id), String(slot)); } catch { /* rien */ }
  return 'ok';
}

export function resetExample() {
  try {
    for (const k of [EXAMPLE_VOTES_KEY, EXAMPLE_REVEAL_KEY, votedKey(EXAMPLE_GROUP_ID), listenedKey(EXAMPLE_GROUP_ID)]) localStorage.removeItem(k);
  } catch { /* rien */ }
}

/** Classement d'un groupe : voix triées par nombre de votes (à égalité, le numéro). */
export function ranking(g: VoiceGroup): { slot: number; votes: number }[] {
  return g.voices.map((v) => ({ slot: v.slot, votes: g.votes.filter((x) => x.slot === v.slot).length }))
    .sort((a, b) => b.votes - a.votes || a.slot - b.slot);
}

/* ------------------------------------------------------------------ */
/* Administration */

export interface NewVoice { singerName: string; parish: string; song: string; audio: Blob & { name?: string } }
export interface NewGroup { label: string; voices: NewVoice[]; opensAt: Date; hours: number }

export async function createGroup(g: NewGroup): Promise<string> {
  const id = randomCode(8);
  const uploaded: string[] = [];
  try {
    const { error: e1 } = await db().from('voice_groups').insert({ id, label: g.label.trim(), opens_at: g.opensAt.toISOString(), closes_at: new Date(g.opensAt.getTime() + g.hours * 3600_000).toISOString() });
    if (e1) throw e1;
    // L'ordre des voix est tiré au hasard : le numéro ne dit rien du chanteur.
    const order = g.voices.map((v) => ({ v, k: Math.random() })).sort((a, b) => a.k - b.k).map((x) => x.v);
    const rows = [];
    for (const [i, v] of order.entries()) {
      const kind = audioKind(v.audio);
      if (!kind) throw new Error(`Format du vocal de ${v.singerName} non pris en charge (mp3, m4a, ogg, opus, webm, wav, aac, amr).`);
      if (v.audio.size > 20 * 1024 * 1024) throw new Error('Vocal trop lourd (20 Mo au plus).');
      const path = `${id}/${randomCode(16)}.${kind.ext}`;
      const { error } = await db().storage.from(BUCKET).upload(path, v.audio, { contentType: kind.type, upsert: false, cacheControl: '31536000' });
      if (error) throw new Error(`Envoi du vocal impossible : ${error.message}`);
      uploaded.push(path);
      rows.push({ group_id: id, slot: i + 1, singer_name: v.singerName.trim(), parish: v.parish, song: v.song.trim(), audio_path: path });
    }
    const { error: e2 } = await db().from('voice_entries').insert(rows);
    if (e2) throw e2;
    return id;
  } catch (e) {
    if (uploaded.length) await db().storage.from(BUCKET).remove(uploaded).catch(() => undefined);
    await db().from('voice_groups').delete().eq('id', id);
    throw e;
  }
}

export interface AdminGroup { id: string; label: string; opensAt: string; closesAt: string; entries: { slot: number; singerName: string; parish: string; song: string; audioPath: string }[] }

export async function listGroupsAdmin(): Promise<AdminGroup[]> {
  const { data, error } = await db().from('voice_groups').select('id,label,opens_at,closes_at,voice_entries(slot,singer_name,parish,song,audio_path)').order('opens_at', { ascending: false }).limit(300);
  if (error) throw error;
  type R = { id: string; label: string; opens_at: string; closes_at: string; voice_entries: { slot: number; singer_name: string; parish: string; song: string; audio_path: string }[] };
  return ((data ?? []) as R[]).map((g) => ({
    id: g.id, label: g.label, opensAt: g.opens_at, closesAt: g.closes_at,
    entries: [...g.voice_entries].sort((a, b) => a.slot - b.slot).map((e) => ({ slot: e.slot, singerName: e.singer_name, parish: e.parish, song: e.song, audioPath: e.audio_path })),
  }));
}

export async function deleteGroup(g: AdminGroup) {
  const files = g.entries.map((e) => e.audioPath);
  if (files.length) await db().storage.from(BUCKET).remove(files);
  const { error } = await db().from('voice_groups').delete().eq('id', g.id);
  if (error) throw error;
}

export async function closeGroupNow(id: string) {
  const { error } = await db().from('voice_groups').update({ closes_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export interface AdminVote extends VoiceVote { id: string }
export async function listVotesAdmin(id: string): Promise<AdminVote[]> {
  const { data, error } = await db().from('voice_votes').select('id,slot,voter_name,voter_parish,created_at').eq('group_id', id).order('created_at');
  if (error) throw error;
  return ((data ?? []) as { id: string; slot: number; voter_name: string; voter_parish: string; created_at: string }[])
    .map((v) => ({ id: v.id, slot: v.slot, voterName: v.voter_name, voterParish: v.voter_parish, createdAt: v.created_at }));
}
export async function deleteVote(voteId: string) {
  const { error } = await db().from('voice_votes').delete().eq('id', voteId);
  if (error) throw error;
}

const fmtKin = (iso: string) => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Africa/Kinshasa', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** Message WhatsApp pour partager un groupe (sans aucun nom de chanteur). */
export function groupShareMessage(g: { id: string; label: string; closesAt: string; voices: number }): string {
  return [
    `*La Voix cachée · ${g.label}*`,
    `${g.voices} voix, aucun nom : votez pour la voix, pas pour la personne.`,
    '',
    'Écoutez les voix, puis votez avec votre nom :',
    groupUrl(g.id),
    '',
    `Vote ouvert jusqu’au ${fmtKin(g.closesAt)} (heure de Kinshasa). Un vote par personne, le nom de chaque votant est affiché. Les chanteurs seront révélés à la fin.`,
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* Inscriptions des artistes */

/** Réglages de l'inscription, faciles à changer. */
export const REGISTRATION = {
  /** Prix de l'inscription ; vide = gratuite. */
  fee: '',
  /** Date limite affichée. */
  deadline: { fr: 'mercredi 6 janvier 2027', en: 'Wednesday 6 January 2027', pt: 'quarta-feira, 6 de janeiro de 2027' },
  /** Numéro pour les questions et la preuve de paiement. */
  contact: '+243840238592',
};

export type RegisterResult = 'ok' | 'already' | 'invalid' | 'whatsapp' | 'parish' | 'busy';

export async function registerArtist(r: { name: string; whatsapp: string; parish: string; song: string }): Promise<RegisterResult> {
  const { data, error } = await db().rpc('register_artist', { p_name: r.name.trim(), p_whatsapp: r.whatsapp, p_parish: r.parish, p_song: r.song.trim() });
  if (error) throw error;
  return String(data) as RegisterResult;
}

export interface ArtistRegistration { id: string; artistName: string; whatsapp: string; parish: string; song: string; paid: boolean; adminNote: string; createdAt: string }

export async function listRegistrations(): Promise<ArtistRegistration[]> {
  const { data, error } = await db().from('artist_registrations').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) throw error;
  return ((data ?? []) as { id: string; artist_name: string; whatsapp: string; parish: string; song: string; paid: boolean; admin_note: string; created_at: string }[])
    .map((r) => ({ id: r.id, artistName: r.artist_name, whatsapp: r.whatsapp, parish: r.parish, song: r.song, paid: r.paid, adminNote: r.admin_note, createdAt: r.created_at }));
}
export async function setRegistrationPaid(id: string, paid: boolean) {
  const { error } = await db().from('artist_registrations').update({ paid }).eq('id', id);
  if (error) throw error;
}
export async function deleteRegistration(id: string) {
  const { error } = await db().from('artist_registrations').delete().eq('id', id);
  if (error) throw error;
}
