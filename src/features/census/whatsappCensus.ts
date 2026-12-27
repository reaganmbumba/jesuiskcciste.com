import { isDemoMode } from '@/config/env';
import { supabase } from '@/lib/supabase';
import { officialParishValue } from '@/components/common/OfficialParishList';
import { OFFICIAL_PARISHES, PARISH_COUNTRIES } from '@/content/paroisses';

/**
 * Recensement rapide des membres du groupe WhatsApp (/recensement-whatsapp) :
 * paroisse (liste officielle), nom, sexe. Table `whatsapp_census`.
 */

export type WaSex = 'M' | 'F';
export interface WaEntry { id: string; name: string; parish: string; sex: WaSex; whatsapp?: string | null; createdAt: string }
export type WaResult = 'created' | 'updated' | 'duplicate';

export interface WaParish { n: number; value: string; name: string; place: string }

/** Toute la liste officielle (paroisses, sections autonomes et extensions). */
export const WA_PARISHES: WaParish[] = OFFICIAL_PARISHES.map((p) => ({
  n: p.n, value: officialParishValue(p), name: p.name, place: p.region?.fr ?? PARISH_COUNTRIES[p.country].fr,
}));

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function searchWaParishes(query: string): WaParish[] {
  const words = plain(query).replace(/[’'`]/g, ' ').split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return WA_PARISHES;
  return WA_PARISHES.filter((p) => { const hay = plain(`${p.name} ${p.place} ${p.n}`); return words.every((w) => hay.includes(w)); });
}

/** Indicatifs proposés : pays des paroisses d'abord, puis voisins et pays de la diaspora. */
export const DIAL_CODES: { code: string; flag: string; country: string; parishCountry?: string }[] = [
  { code: '+243', flag: '🇨🇩', country: 'RD Congo', parishCountry: 'rdc' },
  { code: '+244', flag: '🇦🇴', country: 'Angola', parishCountry: 'angola' },
  { code: '+242', flag: '🇨🇬', country: 'Congo-Brazzaville', parishCountry: 'congo' },
  { code: '+241', flag: '🇬🇦', country: 'Gabon', parishCountry: 'gabon' },
  { code: '+27', flag: '🇿🇦', country: 'Afrique du Sud', parishCountry: 'south-africa' },
  { code: '+33', flag: '🇫🇷', country: 'France', parishCountry: 'france' },
  { code: '+32', flag: '🇧🇪', country: 'Belgique', parishCountry: 'belgium' },
  { code: '+44', flag: '🇬🇧', country: 'Royaume-Uni', parishCountry: 'uk' },
  { code: '+353', flag: '🇮🇪', country: 'Irlande', parishCountry: 'ireland' },
  { code: '+49', flag: '🇩🇪', country: 'Allemagne', parishCountry: 'germany' },
  { code: '+31', flag: '🇳🇱', country: 'Pays-Bas', parishCountry: 'netherlands' },
  { code: '+41', flag: '🇨🇭', country: 'Suisse', parishCountry: 'switzerland' },
  { code: '+90', flag: '🇹🇷', country: 'Turquie', parishCountry: 'turkey' },
  { code: '+1', flag: '🇺🇸', country: 'États-Unis / Canada', parishCountry: 'usa' },
  { code: '+55', flag: '🇧🇷', country: 'Brésil', parishCountry: 'brazil' },
  { code: '+351', flag: '🇵🇹', country: 'Portugal' },
  { code: '+237', flag: '🇨🇲', country: 'Cameroun' },
  { code: '+236', flag: '🇨🇫', country: 'Centrafrique' },
  { code: '+260', flag: '🇿🇲', country: 'Zambie' },
  { code: '+256', flag: '🇺🇬', country: 'Ouganda' },
  { code: '+250', flag: '🇷🇼', country: 'Rwanda' },
  { code: '+257', flag: '🇧🇮', country: 'Burundi' },
  { code: '+255', flag: '🇹🇿', country: 'Tanzanie' },
  { code: '+254', flag: '🇰🇪', country: 'Kenya' },
  { code: '+264', flag: '🇳🇦', country: 'Namibie' },
  { code: '+225', flag: '🇨🇮', country: 'Côte d’Ivoire' },
  { code: '+221', flag: '🇸🇳', country: 'Sénégal' },
  { code: '+39', flag: '🇮🇹', country: 'Italie' },
  { code: '+34', flag: '🇪🇸', country: 'Espagne' },
];

/** Indicatif du pays d'une paroisse officielle (« canada » partage le +1 des États-Unis). */
export function dialCodeForParish(value: string): string | null {
  const p = OFFICIAL_PARISHES.find((x) => officialParishValue(x) === value);
  if (!p) return null;
  const c = p.country === 'canada' ? 'usa' : p.country;
  return DIAL_CODES.find((d) => d.parishCountry === c)?.code ?? null;
}

/**
 * Numéro international : « +243 » + « 0812 345 678 » → « +243812345678 ».
 * Le 0 du début (numéro national) est retiré. Renvoie null si le numéro est trop court ou trop long.
 */
export function buildWhatsapp(code: string, local: string): string | null {
  let digits = local.replace(/\D/g, '');
  const cc = code.replace(/\D/g, '');
  if (local.trim().startsWith('+') || (digits.startsWith('00'))) {
    // La personne a déjà écrit l'indicatif.
    digits = digits.replace(/^00/, '');
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }
  if (digits.startsWith(cc) && digits.length - cc.length >= 8) digits = digits.slice(cc.length);
  digits = digits.replace(/^0+/, '');
  const full = cc + digits;
  return digits.length >= 6 && full.length <= 15 ? `+${full}` : null;
}

/** « +243812345678 » → « +243 812 345 678 » pour l'affichage. */
export function formatWhatsapp(v?: string | null): string {
  if (!v) return '';
  const d = DIAL_CODES.map((x) => x.code).sort((a, b) => b.length - a.length).find((c) => v.startsWith(c));
  if (!d) return v;
  return `${d} ${v.slice(d.length).replace(/(\d{3})(?=\d)/g, '$1 ')}`;
}

export const cleanName = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 80);

// ——— Appels à la base ———

let demo: (WaEntry & { token: string })[] = [];
const key = (name: string, parish: string) => `${cleanName(name).toLowerCase()}|${parish.trim().toLowerCase()}`;

const db = () => { if (!supabase) throw new Error('Supabase non configuré'); return supabase; };
const notInstalled = (e: { code?: string; message?: string }) => e.code === '42P01' || e.code === 'PGRST205' || e.code === 'PGRST202' || /schema cache|does not exist/i.test(e.message ?? '');

export async function submitWaCensus(input: { name: string; parish: string; sex: WaSex; whatsapp?: string | null }, token?: string | null): Promise<{ status: WaResult; token?: string }> {
  const name = cleanName(input.name);
  if (isDemoMode) {
    const k = key(name, input.parish);
    const mine = token ? demo.find((r) => r.token === token) : undefined;
    if (demo.some((r) => key(r.name, r.parish) === k && r !== mine)) return { status: 'duplicate' };
    if (mine) { Object.assign(mine, { name, parish: input.parish, sex: input.sex, whatsapp: input.whatsapp ?? mine.whatsapp }); return { status: 'updated', token: mine.token }; }
    const t = `demo-${Date.now()}`;
    demo = [...demo, { id: t, token: t, name, parish: input.parish, sex: input.sex, whatsapp: input.whatsapp ?? null, createdAt: new Date().toISOString() }];
    return { status: 'created', token: t };
  }
  const { data, error } = await db().rpc('submit_whatsapp_census', {
    p_name: name, p_parish: input.parish, p_sex: input.sex, p_whatsapp: input.whatsapp ?? null, p_token: token && /^[0-9a-f-]{36}$/i.test(token) ? token : null,
  });
  if (error) {
    if (notInstalled(error)) throw new Error('Le recensement n’est pas encore ouvert. Réessayez plus tard.');
    throw new Error(error.message);
  }
  return data as { status: WaResult; token?: string };
}

export async function getWaEntry(token: string): Promise<{ name: string; parish: string; sex: WaSex; whatsapp?: string | null } | null> {
  if (isDemoMode) return demo.find((r) => r.token === token) ?? null;
  const { data, error } = await db().rpc('get_whatsapp_census_entry', { p_token: token });
  if (error || !data) return null;
  return data as { name: string; parish: string; sex: WaSex; whatsapp?: string | null };
}

export async function getWaTotal(): Promise<{ people: number; parishes: number } | null> {
  if (isDemoMode) return { people: demo.length, parishes: new Set(demo.map((r) => r.parish)).size };
  const { data, error } = await db().rpc('whatsapp_census_total');
  if (error || !data) return null;
  const d = data as Record<string, number>;
  return { people: Number(d.people) || 0, parishes: Number(d.parishes) || 0 };
}

export async function listWaCensus(): Promise<WaEntry[]> {
  if (isDemoMode) return [...demo].reverse();
  const all: WaEntry[] = [];
  for (let from = 0; from < 50000; from += 1000) {
    const { data, error } = await db().from('whatsapp_census').select('id, name, parish, sex, whatsapp, created_at').order('created_at', { ascending: false }).range(from, from + 999);
    if (error) throw error;
    all.push(...(data ?? []).map((r) => ({ id: r.id as string, name: r.name as string, parish: r.parish as string, sex: r.sex as WaSex, whatsapp: (r.whatsapp as string | null) ?? null, createdAt: r.created_at as string })));
    if (!data || data.length < 1000) break;
  }
  return all;
}

export async function deleteWaEntry(id: string): Promise<void> {
  if (isDemoMode) { demo = demo.filter((r) => r.id !== id); return; }
  const { error } = await db().from('whatsapp_census').delete().eq('id', id);
  if (error) throw error;
}

export function waErrorText(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : '';
  const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : '';
  if (/row-level security|permission denied/i.test(msg) || code === '42501') return 'Votre compte n’a pas le droit de voir le recensement.';
  if (/schema cache|does not exist/i.test(msg) || code === '42P01' || code === 'PGRST205')
    return 'Le recensement WhatsApp n’est pas encore installé dans Supabase : collez le fichier « recensement-whatsapp-a-coller-dans-supabase.sql » dans le SQL Editor, cliquez sur Run, puis réessayez.';
  return msg || 'L’action a échoué.';
}

// ——— Statistiques ———

export interface WaParishRow { parish: string; total: number; men: number; women: number }
export interface WaSummary { total: number; men: number; women: number; parishes: WaParishRow[] }

export function summarizeWa(rows: Pick<WaEntry, 'parish' | 'sex'>[]): WaSummary {
  const map = new Map<string, WaParishRow>();
  let men = 0;
  let women = 0;
  for (const r of rows) {
    const k = r.parish.trim();
    const p = map.get(k) ?? { parish: k, total: 0, men: 0, women: 0 };
    p.total += 1;
    if (r.sex === 'M') { p.men += 1; men += 1; } else { p.women += 1; women += 1; }
    map.set(k, p);
  }
  const parishes = [...map.values()].sort((a, b) => b.total - a.total || a.parish.localeCompare(b.parish, 'fr'));
  return { total: rows.length, men, women, parishes };
}

/** Texte prêt à coller dans le groupe WhatsApp. */
export function waSummaryText(s: WaSummary, date = new Date()): string {
  const d = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const lines = s.parishes.map((p, i) => `${i + 1}. ${p.parish} : ${p.total} (${p.men} H, ${p.women} F)`);
  return [
    `*Recensement du groupe Je suis KCCiste* (${d})`,
    '',
    `Total : ${s.total} personnes recensées, ${s.men} hommes et ${s.women} femmes, dans ${s.parishes.length} paroisse${s.parishes.length > 1 ? 's' : ''}.`,
    '',
    ...lines,
    '',
    'Pas encore recensé ? Un clic : https://jesuiskcciste.com/recensement-whatsapp',
  ].join('\n');
}

export const waPeopleCsv = (rows: WaEntry[]) => rows.map((r) => ({ Date: r.createdAt.slice(0, 10), Nom: r.name, Sexe: r.sex === 'M' ? 'Homme' : 'Femme', WhatsApp: r.whatsapp ?? '', Paroisse: r.parish }));
export const waParishCsv = (s: WaSummary) => s.parishes.map((p) => ({ Paroisse: p.parish, Total: p.total, Hommes: p.men, Femmes: p.women }));

// ——— Inscription gardée sur ce téléphone (pour la corriger) ———

const LOCAL_KEY = 'kcc-recensement-whatsapp';
export interface WaLocal { token: string; name: string; parish: string; sex: WaSex; whatsapp?: string | null }

export function readWaLocal(): WaLocal | null {
  try { const v = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? 'null'); return v && typeof v.token === 'string' ? v : null; } catch { return null; }
}
export function saveWaLocal(v: WaLocal) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(v)); } catch { /* navigation privée */ }
}
