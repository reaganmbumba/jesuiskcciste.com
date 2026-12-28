import { supabase } from '@/lib/supabase';
import { prepareImage } from '@/features/apostles/apostles';
import { PUBLIC_SITE_URL } from '@/config/site';
import { findOccasion, midName, triOf, type GiftBoxData, type Locale3 } from '@/content/coffrets';

/**
 * Coffrets de l’alliance (table gift_boxes, stockage « coffrets »).
 * Seul l’administrateur crée, liste et supprime ; le destinataire ouvre son coffret
 * avec le code du lien (fonction open_gift_box).
 */

const BUCKET = 'coffrets';
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

function randomCode(n: number): string {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

const db = () => {
  if (!supabase) throw new Error('Le site n’est pas relié à la base de données.');
  return supabase;
};

const publicUrl = (path: string | null | undefined) => (path ? db().storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null);

export const giftUrl = (id: string, lang: Locale3) => `${PUBLIC_SITE_URL}/coffret/${id}?lang=${lang}`;

/** Ouvre un coffret par son code ; null s’il n’existe pas. */
export async function openGiftBox(id: string): Promise<GiftBoxData | null> {
  const { data, error } = await db().rpc('open_gift_box', { p_id: id });
  if (error) throw error;
  if (!data) return null;
  const r = data as Record<string, unknown>;
  return {
    id: String(r.id),
    occasion: String(r.occasion),
    recipient: String(r.recipient),
    sender: String(r.sender ?? ''),
    lang: (['fr', 'en', 'pt'].includes(String(r.lang)) ? r.lang : 'fr') as Locale3,
    verseRef: (r.verse_ref as string | null) ?? null,
    wishes: Array.isArray(r.wishes) ? (r.wishes as string[]).filter(Boolean) : [],
    word: String(r.word ?? ''),
    photoUrl: publicUrl(r.photo_path as string | null),
    audioUrl: publicUrl(r.audio_path as string | null),
  };
}

export interface GiftBoxRow {
  id: string;
  occasion: string;
  recipient: string;
  sender: string;
  lang: Locale3;
  verse_ref: string | null;
  wishes: string[];
  word: string;
  photo_path: string | null;
  audio_path: string | null;
  tier: 'simple' | 'complet' | 'video';
  client: string;
  paid: boolean;
  opened_count: number;
  first_opened_at: string | null;
  created_at: string;
}

export async function listGiftBoxes(): Promise<GiftBoxRow[]> {
  const { data, error } = await db().from('gift_boxes').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  return (data ?? []) as GiftBoxRow[];
}

const AUDIO_EXT: Record<string, string> = {
  'audio/webm': 'webm', 'video/webm': 'webm', 'audio/ogg': 'ogg', 'audio/opus': 'opus', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a', 'video/mp4': 'mp4',
  'audio/mpeg': 'mp3', 'audio/aac': 'aac', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/3gpp': '3gp', 'audio/amr': 'amr',
};
const EXT_TYPE: Record<string, string> = { webm: 'audio/webm', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', m4a: 'audio/mp4', mp4: 'audio/mp4', mp3: 'audio/mpeg', aac: 'audio/aac', wav: 'audio/wav', '3gp': 'audio/3gpp', amr: 'audio/amr' };

/** Type et extension d’un vocal (les vocaux WhatsApp .opus arrivent souvent sans type). */
export function audioKind(file: Blob & { name?: string }): { type: string; ext: string } | null {
  const base = (file.type || '').split(';')[0].trim().toLowerCase();
  if (AUDIO_EXT[base]) return { type: base === 'audio/opus' ? 'audio/ogg' : base, ext: AUDIO_EXT[base] };
  const ext = (file.name ?? '').split('.').pop()?.toLowerCase() ?? '';
  if (EXT_TYPE[ext]) return { type: EXT_TYPE[ext], ext: ext === 'oga' ? 'ogg' : ext };
  return null;
}

export interface NewGiftBox {
  occasion: string;
  recipient: string;
  sender: string;
  lang: Locale3;
  verseRef: string | null;
  wishes: string[];
  word: string;
  tier: 'simple' | 'complet' | 'video';
  client: string;
  paid: boolean;
  photo: File | null;
  audio: (Blob & { name?: string }) | null;
}

/** Crée le coffret : dépose la photo et le vocal, puis enregistre la fiche. Renvoie le code. */
export async function createGiftBox(g: NewGiftBox): Promise<string> {
  const id = randomCode(10);
  const uploaded: string[] = [];
  const put = async (path: string, blob: Blob, type: string) => {
    const { error } = await db().storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false, cacheControl: '31536000' });
    if (error) throw new Error(`Envoi du fichier impossible : ${error.message}`);
    uploaded.push(path);
  };
  try {
    let photoPath: string | null = null;
    if (g.photo) {
      let blob: Blob;
      try { blob = await prepareImage(g.photo); } catch { throw new Error('Photo non prise en charge : choisissez une photo JPG, PNG ou WebP (20 Mo au plus).'); }
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
      photoPath = `${id}/photo-${randomCode(12)}.${ext}`;
      await put(photoPath, blob, blob.type || 'image/jpeg');
    }
    let audioPath: string | null = null;
    if (g.audio) {
      const kind = audioKind(g.audio);
      if (!kind) throw new Error('Format du vocal non pris en charge (mp3, m4a, ogg, opus, webm, wav, aac, amr).');
      if (g.audio.size > 15 * 1024 * 1024) throw new Error('Vocal trop lourd (15 Mo au plus).');
      audioPath = `${id}/voix-${randomCode(12)}.${kind.ext}`;
      await put(audioPath, g.audio, kind.type);
    }
    const { error } = await db().from('gift_boxes').insert({
      id, occasion: g.occasion, recipient: g.recipient.trim(), sender: g.sender.trim(), lang: g.lang, verse_ref: g.verseRef,
      wishes: g.wishes.map((w) => w.trim()).filter(Boolean).slice(0, 3), word: g.word.trim(), photo_path: photoPath, audio_path: audioPath,
      tier: g.tier, client: g.client.trim(), paid: g.paid,
    });
    if (error) throw error;
    return id;
  } catch (e) {
    if (uploaded.length) await db().storage.from(BUCKET).remove(uploaded).catch(() => undefined);
    throw e;
  }
}

export async function setGiftBoxPaid(id: string, paid: boolean) {
  const { error } = await db().from('gift_boxes').update({ paid }).eq('id', id);
  if (error) throw error;
}

export async function deleteGiftBox(row: GiftBoxRow) {
  const files = [row.photo_path, row.audio_path].filter((x): x is string => !!x);
  if (files.length) await db().storage.from(BUCKET).remove(files);
  const { error } = await db().from('gift_boxes').delete().eq('id', row.id);
  if (error) throw error;
}

/** Message à envoyer au client (ou directement au destinataire) avec le lien du coffret. */
export function giftShareMessage(o: { id: string; recipient: string; sender: string; occasion: string; lang: Locale3 }): string {
  const occ = findOccasion(o.occasion);
  const l = o.lang;
  const t = (fr: string, en: string, pt: string) => triOf([fr, en, pt], l);
  return [
    t(`🎁 ${o.recipient}, un coffret-cadeau t’attend !`, `🎁 ${o.recipient}, a gift box is waiting for you!`, `🎁 ${o.recipient}, um cofre-presente espera por ti!`),
    `${triOf(occ.headline, l)}${o.sender ? t(` De la part de ${midName(o.sender)}.`, ` From ${midName(o.sender)}.`, ` Da parte de ${midName(o.sender)}.`) : ''}`,
    t('Ouvre-le ici, avec le son :', 'Open it here, with the sound on:', 'Abre-o aqui, com o som ligado:'),
    giftUrl(o.id, l),
    '',
    t('Ce lien est fait pour toi seul(e) : ne le transfère pas.', 'This link is made for you alone: please do not forward it.', 'Este link é só para ti: não o reencaminhes.'),
  ].join('\n');
}
