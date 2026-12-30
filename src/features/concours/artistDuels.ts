import { supabase } from '@/lib/supabase';
import { PUBLIC_SITE_URL } from '@/config/site';
import { audioKind } from '@/features/coffrets/coffrets';

/**
 * Concours des artistes : duels de chant entre paroisses (tables artist_duels,
 * artist_duel_votes, stockage « concours-artistes »).
 * Le public écoute l'artiste 1 puis l'artiste 2, puis vote avec son nom et sa
 * paroisse. Les votes sont publics (nom, paroisse, choix).
 */

const BUCKET = 'concours-artistes';
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
export const EXAMPLE_DUEL_ID = 'exemple';

function randomCode(n: number): string {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

const db = () => {
  if (!supabase) throw new Error('Le site n’est pas relié à la base de données.');
  return supabase;
};

export interface DuelArtist { name: string; parish: string; song: string; audioUrl: string }
export interface ArtistDuel {
  id: string;
  label: string;
  a: DuelArtist;
  b: DuelArtist;
  opensAt: string;
  closesAt: string;
  blockOwnParishes: boolean;
  createdAt: string;
  example?: boolean;
}
export interface DuelVote { choice: 'a' | 'b'; voterName: string; voterParish: string; createdAt: string }

interface Row {
  id: string; label: string;
  a_name: string; a_parish: string; a_song: string; a_audio_path: string;
  b_name: string; b_parish: string; b_song: string; b_audio_path: string;
  opens_at: string; closes_at: string; block_own_parishes: boolean; created_at: string;
}

const publicUrl = (path: string) => db().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

const fromRow = (r: Row): ArtistDuel => ({
  id: r.id,
  label: r.label,
  a: { name: r.a_name, parish: r.a_parish, song: r.a_song, audioUrl: publicUrl(r.a_audio_path) },
  b: { name: r.b_name, parish: r.b_parish, song: r.b_song, audioUrl: publicUrl(r.b_audio_path) },
  opensAt: r.opens_at,
  closesAt: r.closes_at,
  blockOwnParishes: r.block_own_parishes,
  createdAt: r.created_at,
});

export const duelUrl = (id: string, lang = 'fr') => `${PUBLIC_SITE_URL}/concours/${id}?lang=${lang}`;

/* ------------------------------------------------------------------ */
/* Duel d'exemple : rien n'est enregistré dans la base, les votes restent sur le téléphone. */

const EXAMPLE_VOTES_KEY = 'kcc.concours.exemple.votes';
const exampleBaseVotes: DuelVote[] = [
  { choice: 'a', voterName: 'Votant exemple 1', voterParish: 'Paroisse de Matete (Kinshasa)', createdAt: '2027-01-08T19:05:00Z' },
  { choice: 'b', voterName: 'Votant exemple 2', voterParish: 'Paroisse de Kimpese (Kongo Central)', createdAt: '2027-01-08T19:12:00Z' },
  { choice: 'a', voterName: 'Votant exemple 3', voterParish: 'Paroisse de Lemba (Kinshasa)', createdAt: '2027-01-08T19:20:00Z' },
];

export function exampleDuel(): ArtistDuel {
  const now = Date.now();
  return {
    id: EXAMPLE_DUEL_ID,
    label: 'Groupe 1 · Duel n° 1',
    a: { name: 'Artiste A', parish: 'Paroisse de Kalamu (Kinshasa)', song: 'Chant d’exemple 1', audioUrl: '/audio/concours/exemple-artiste-a.mp3' },
    b: { name: 'Artiste B', parish: 'Paroisse de Inkisi (Kongo Central)', song: 'Chant d’exemple 2', audioUrl: '/audio/concours/exemple-artiste-b.mp3' },
    opensAt: new Date(now - 4 * 3600_000).toISOString(),
    closesAt: new Date(now + 20 * 3600_000).toISOString(),
    blockOwnParishes: false,
    createdAt: new Date(now - 4 * 3600_000).toISOString(),
    example: true,
  };
}

function readExampleVotes(): DuelVote[] {
  try { return JSON.parse(localStorage.getItem(EXAMPLE_VOTES_KEY) ?? '[]') as DuelVote[]; } catch { return []; }
}

/* ------------------------------------------------------------------ */

export async function getDuel(id: string): Promise<ArtistDuel | null> {
  if (id === EXAMPLE_DUEL_ID) return exampleDuel();
  if (!/^[a-z0-9]{8}$/.test(id)) return null;
  const { data, error } = await db().from('artist_duels').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? fromRow(data as Row) : null;
}

export async function listDuels(): Promise<ArtistDuel[]> {
  const { data, error } = await db().from('artist_duels').select('*').order('opens_at', { ascending: false }).limit(300);
  if (error) throw error;
  return ((data ?? []) as Row[]).map(fromRow);
}

export async function listVotes(id: string): Promise<DuelVote[]> {
  if (id === EXAMPLE_DUEL_ID) return [...exampleBaseVotes, ...readExampleVotes()];
  const { data, error } = await db().rpc('artist_duel_votes_public', { p_duel: id });
  if (error) throw error;
  return ((data ?? []) as { choice: 'a' | 'b'; voter_name: string; voter_parish: string; created_at: string }[])
    .map((v) => ({ choice: v.choice, voterName: v.voter_name, voterParish: v.voter_parish, createdAt: v.created_at }));
}

const VOTER_KEY = 'kcc.concours.voter';
const votedKey = (id: string) => `kcc.concours.vote.${id}`;
const listenedKey = (id: string) => `kcc.concours.ecoute.${id}`;

function voterKey(): string {
  try {
    let k = localStorage.getItem(VOTER_KEY);
    if (!k) { k = crypto.randomUUID(); localStorage.setItem(VOTER_KEY, k); }
    return k;
  } catch {
    return crypto.randomUUID();
  }
}

/** Choix déjà fait depuis ce téléphone pour ce duel, ou null. */
export function myDuelVote(id: string): 'a' | 'b' | null {
  try { const v = localStorage.getItem(votedKey(id)); return v === 'a' || v === 'b' ? v : null; } catch { return null; }
}
export function hasListened(id: string): boolean {
  try { return localStorage.getItem(listenedKey(id)) === '1'; } catch { return false; }
}
export function markListened(id: string) {
  try { localStorage.setItem(listenedKey(id), '1'); } catch { /* rien */ }
}

export type VoteResult = 'ok' | 'already' | 'closed' | 'not_open' | 'parish' | 'own_parish' | 'invalid' | 'missing';

export async function castDuelVote(duel: ArtistDuel, choice: 'a' | 'b', name: string, parish: string): Promise<VoteResult> {
  if (myDuelVote(duel.id)) return 'already';
  const clean = name.trim().replace(/\s+/g, ' ');
  if (duel.example) {
    const votes = readExampleVotes();
    if (votes.some((v) => v.voterName.toLowerCase() === clean.toLowerCase() && v.voterParish === parish)) return 'already';
    try { localStorage.setItem(EXAMPLE_VOTES_KEY, JSON.stringify([...votes, { choice, voterName: clean, voterParish: parish, createdAt: new Date().toISOString() }])); } catch { /* rien */ }
  } else {
    const { data, error } = await db().rpc('vote_artist_duel', { p_duel: duel.id, p_choice: choice, p_name: clean, p_parish: parish, p_key: voterKey() });
    if (error) throw error;
    const r = String(data) as VoteResult;
    if (r !== 'ok') return r;
  }
  try { localStorage.setItem(votedKey(duel.id), choice); } catch { /* rien */ }
  return 'ok';
}

/** Recommence l'exemple (pour essayer de nouveau). */
export function resetExample() {
  try {
    localStorage.removeItem(EXAMPLE_VOTES_KEY);
    localStorage.removeItem(votedKey(EXAMPLE_DUEL_ID));
    localStorage.removeItem(listenedKey(EXAMPLE_DUEL_ID));
  } catch { /* rien */ }
}

/* ------------------------------------------------------------------ */
/* Administration */

export interface NewDuel {
  label: string;
  a: { name: string; parish: string; song: string; audio: Blob & { name?: string } };
  b: { name: string; parish: string; song: string; audio: Blob & { name?: string } };
  opensAt: Date;
  hours: number;
  blockOwnParishes: boolean;
}

export async function createDuel(d: NewDuel): Promise<string> {
  const id = randomCode(8);
  const uploaded: string[] = [];
  try {
    const paths: Record<'a' | 'b', string> = { a: '', b: '' };
    for (const side of ['a', 'b'] as const) {
      const audio = d[side].audio;
      const kind = audioKind(audio);
      if (!kind) throw new Error(`Format du vocal de l’artiste ${side === 'a' ? '1' : '2'} non pris en charge (mp3, m4a, ogg, opus, webm, wav, aac, amr).`);
      if (audio.size > 20 * 1024 * 1024) throw new Error('Vocal trop lourd (20 Mo au plus).');
      const path = `${id}/${side}-${randomCode(12)}.${kind.ext}`;
      const { error } = await db().storage.from(BUCKET).upload(path, audio, { contentType: kind.type, upsert: false, cacheControl: '31536000' });
      if (error) throw new Error(`Envoi du vocal impossible : ${error.message}`);
      uploaded.push(path);
      paths[side] = path;
    }
    const { error } = await db().from('artist_duels').insert({
      id, label: d.label.trim(),
      a_name: d.a.name.trim(), a_parish: d.a.parish, a_song: d.a.song.trim(), a_audio_path: paths.a,
      b_name: d.b.name.trim(), b_parish: d.b.parish, b_song: d.b.song.trim(), b_audio_path: paths.b,
      opens_at: d.opensAt.toISOString(), closes_at: new Date(d.opensAt.getTime() + d.hours * 3600_000).toISOString(),
      block_own_parishes: d.blockOwnParishes,
    });
    if (error) throw error;
    return id;
  } catch (e) {
    if (uploaded.length) await db().storage.from(BUCKET).remove(uploaded).catch(() => undefined);
    throw e;
  }
}

export async function deleteDuel(duel: ArtistDuel) {
  const { data } = await db().from('artist_duels').select('a_audio_path,b_audio_path').eq('id', duel.id).maybeSingle();
  const files = data ? [data.a_audio_path, data.b_audio_path].filter(Boolean) as string[] : [];
  if (files.length) await db().storage.from(BUCKET).remove(files);
  const { error } = await db().from('artist_duels').delete().eq('id', duel.id);
  if (error) throw error;
}

export async function closeDuelNow(id: string) {
  const { error } = await db().from('artist_duels').update({ closes_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export interface AdminVote extends DuelVote { id: string }
export async function listVotesAdmin(id: string): Promise<AdminVote[]> {
  const { data, error } = await db().from('artist_duel_votes').select('id,choice,voter_name,voter_parish,created_at').eq('duel_id', id).order('created_at');
  if (error) throw error;
  return ((data ?? []) as { id: string; choice: 'a' | 'b'; voter_name: string; voter_parish: string; created_at: string }[])
    .map((v) => ({ id: v.id, choice: v.choice, voterName: v.voter_name, voterParish: v.voter_parish, createdAt: v.created_at }));
}
export async function deleteVote(voteId: string) {
  const { error } = await db().from('artist_duel_votes').delete().eq('id', voteId);
  if (error) throw error;
}

/** Message WhatsApp pour partager un duel. */
export function duelShareMessage(d: ArtistDuel): string {
  const end = new Date(d.closesAt).toLocaleString('fr-FR', { timeZone: 'Africa/Kinshasa', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return [
    `*Concours des artistes KCC · ${d.label}*`,
    `${d.a.name} (${d.a.parish}) contre ${d.b.name} (${d.b.parish})`,
    '',
    'Écoutez les deux voix, puis votez avec votre nom :',
    duelUrl(d.id),
    '',
    `Vote ouvert jusqu’au ${end} (heure de Kinshasa). Un vote par personne. Le nom de chaque votant est affiché.`,
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* Inscriptions des artistes */

/** Réglages de l'inscription, faciles à changer. */
export const REGISTRATION = {
  /** Inscription, payée une fois. */
  fee: '3 $',
  /** Participation à chaque match. */
  matchFee: '1 $',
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
