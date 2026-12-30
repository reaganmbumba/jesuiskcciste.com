import { supabase } from '@/lib/supabase';
import { PUBLIC_SITE_URL } from '@/config/site';
import { dialCodeForParish, whatsappLink } from '@/lib/whatsappNumber';
import { duelLabel, groupUrl, myUrl, RECORD_HOURS, REGISTRATION, type AdminGroup, type DrawRow } from './voices';

/*
 * Messages WhatsApp du concours, au rythme de la compétition : l'administration
 * voit chaque jour ceux à envoyer, avec le texte prêt dans la langue du chanteur.
 * Le site n'envoie rien tout seul : un bouton ouvre WhatsApp avec le texte.
 */

export type MsgKind = 'bienvenue' | 'duel' | 'rappel' | 'vote' | 'resultat';
export interface PendingMsg { key: string; kind: MsgKind; singer: DrawRow; text: string; link: string; at: number }

const PT = ['+244', '+55', '+351', '+238', '+245', '+258', '+239'];
const EN = ['+1', '+44', '+27', '+234', '+233', '+254', '+256', '+260', '+263'];
/** Langue du chanteur d'après son numéro WhatsApp (sinon le français). */
export function singerLang(whatsapp: string, parish: string): 'fr' | 'en' | 'pt' {
  const code = [...PT, ...EN].sort((a, b) => b.length - a.length).find((c) => whatsapp.startsWith(c)) ?? dialCodeForParish(parish) ?? '';
  return PT.includes(code) ? 'pt' : EN.includes(code) ? 'en' : 'fr';
}

const db = () => {
  if (!supabase) throw new Error('Supabase non configuré');
  return supabase;
};

export async function listSent(): Promise<Set<string>> {
  const { data } = await db().from('contest_sent').select('key').limit(5000);
  return new Set(((data ?? []) as { key: string }[]).map((r) => r.key));
}
export async function markSent(key: string, sent = true) {
  const { error } = sent ? await db().from('contest_sent').upsert({ key }) : await db().from('contest_sent').delete().eq('key', key);
  if (error) throw error;
}
/** Qui chante dans quel duel (colonne reg_id). */
export async function listEntryRegs(): Promise<Map<string, string>> {
  const { data } = await db().from('voice_entries').select('group_id, slot, reg_id').not('reg_id', 'is', null).limit(2000);
  return new Map(((data ?? []) as { group_id: string; slot: number; reg_id: string }[]).map((r) => [`${r.group_id}:${r.slot}`, r.reg_id]));
}

const fmtKin = (iso: string, l: string) => new Date(iso).toLocaleString(l === 'pt' ? 'pt-PT' : l === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Africa/Kinshasa', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const T = (l: string, fr: string, en: string, pt: string) => (l === 'en' ? en : l === 'pt' ? pt : fr);

function payLine(s: DrawRow, l: string, abroad: string): string {
  const dial = dialCodeForParish(s.parish);
  const pay = abroad.trim() && dial && dial !== '+243' ? abroad.trim() : REGISTRATION.payment.map((m) => `${m.method} ${m.number} (${m.name})`).join(' / ');
  return REGISTRATION.matchFee ? T(l, `Participation : ${REGISTRATION.matchFee} par duel. Paiement : ${pay}`, `Entry: ${REGISTRATION.matchFee} per duel. Payment: ${pay}`, `Participação: ${REGISTRATION.matchFee} por duelo. Pagamento: ${pay}`) : '';
}

/** Tous les messages à envoyer maintenant (ceux déjà marqués « envoyé » sont retirés). */
export function pendingMessages(draw: DrawRow[], groups: AdminGroup[], regs: Map<string, string>, sent: Set<string>, abroad: string, now = Date.now()): PendingMsg[] {
  const out: PendingMsg[] = [];
  const byReg = new Map(draw.map((d) => [d.regId, d]));
  const push = (key: string, kind: MsgKind, singer: DrawRow, lines: string[], at: number) => {
    if (sent.has(key) || !singer.whatsapp) return;
    const text = lines.filter((x) => x !== undefined).join('\n');
    out.push({ key, kind, singer, text, at, link: `${whatsappLink(singer.whatsapp)}?text=${encodeURIComponent(text)}` });
  };
  for (const s of draw) {
    const l = singerLang(s.whatsapp, s.parish);
    const mates = draw.filter((d) => d.pool === s.pool && d.regId !== s.regId).map((d) => d.singerName);
    push(`b:${s.regId}`, 'bienvenue', s, [
      T(l, 'Paix à vous !', 'Peace be with you!', 'A paz esteja consigo!'), '',
      T(l, `*La Belle Voix KCC* : ${s.singerName}, vous êtes dans le *${duelLabel(s.pool, l)}*.`, `*La Belle Voix KCC*: ${s.singerName}, you are in *${duelLabel(s.pool, l)}*.`, `*La Belle Voix KCC*: ${s.singerName}, está no *${duelLabel(s.pool, l)}*.`),
      mates.length ? T(l, `Avec : ${mates.join(', ')}.`, `With: ${mates.join(', ')}.`, `Com: ${mates.join(', ')}.`) : T(l, 'Les autres chanteurs du groupe arrivent bientôt.', 'The other singers of the group are coming soon.', 'Os outros cantores do grupo chegam em breve.'),
      '',
      T(l, 'Votre lien personnel pour tout le concours (ne le partagez pas) : chaque duel y apparaît tout seul, le jour venu.', 'Your personal link for the whole contest (do not share it): each duel appears there by itself on its day.', 'O seu link pessoal para todo o concurso (não o partilhe): cada duelo aparece lá sozinho no seu dia.'),
      `${myUrl(s.singerKey)}?lang=${l}`, '',
      T(l, `Les duels commencent le 11 janvier. Vous aurez ${RECORD_HOURS} heures pour enregistrer chaque duel (2 minutes au plus, sans musique), sinon il est perdu par forfait.`, `The duels start on 11 January. You will have ${RECORD_HOURS} hours to record each duel (2 minutes at most, no music), otherwise it is lost by forfeit.`, `Os duelos começam a 11 de janeiro. Terá ${RECORD_HOURS} horas para gravar cada duelo (2 minutos no máximo, sem música), senão perde por falta de comparência.`),
      payLine(s, l, abroad),
    ], 0);
  }
  for (const g of groups) {
    const until = new Date(g.recordUntil).getTime();
    const closes = new Date(g.closesAt).getTime();
    const opens = new Date(g.opensAt).getTime();
    const all = g.entries.every((e) => e.audioPath);
    const decided = all ? now >= closes : now >= until;
    for (const e of g.entries) {
      const reg = regs.get(`${g.id}:${e.slot}`);
      const s = reg ? byReg.get(reg) : undefined;
      if (!s) continue;
      const l = singerLang(s.whatsapp, s.parish);
      const other = g.entries.find((o) => o.slot !== e.slot);
      const label = duelLabel(g.label, l);
      const vs = other ? T(l, ` contre ${other.singerName}`, ` against ${other.singerName}`, ` contra ${other.singerName}`) : '';
      if (!e.audioPath && now < until) {
        push(`d:${g.id}:${reg}`, 'duel', s, [
          T(l, 'Paix à vous !', 'Peace be with you!', 'A paz esteja consigo!'), '',
          T(l, `*La Belle Voix KCC* : votre duel « ${label} »${vs} est ouvert.`, `*La Belle Voix KCC*: your duel “${label}”${vs} is open.`, `*La Belle Voix KCC*: o seu duelo «${label}»${vs} está aberto.`),
          T(l, `Enregistrez votre voix avant ${fmtKin(g.recordUntil, l)} (heure de Kinshasa ; le temps restant s’affiche aussi dans votre lien), sinon le duel est perdu par forfait :`, `Record your voice before ${fmtKin(g.recordUntil, l)} (Kinshasa time; the time left is also shown in your link), otherwise the duel is lost by forfeit:`, `Grave a sua voz antes de ${fmtKin(g.recordUntil, l)} (hora de Kinshasa; o tempo que falta também aparece no seu link), senão perde o duelo por falta de comparência:`),
          `${myUrl(s.singerKey)}?lang=${l}`,
          payLine(s, l, abroad),
        ], new Date(g.recordUntil).getTime() - RECORD_HOURS * 3600_000);
        if (until - now < 6 * 3600_000) {
          push(`r:${g.id}:${reg}`, 'rappel', s, [
            T(l, `*La Belle Voix KCC* : il reste moins de 6 heures pour enregistrer votre voix pour « ${label} ». Après ${fmtKin(g.recordUntil, l)}, le duel est perdu.`, `*La Belle Voix KCC*: less than 6 hours left to record your voice for “${label}”. After ${fmtKin(g.recordUntil, l)}, the duel is lost.`, `*La Belle Voix KCC*: faltam menos de 6 horas para gravar a sua voz para «${label}». Depois de ${fmtKin(g.recordUntil, l)}, o duelo está perdido.`),
            `${myUrl(s.singerKey)}?lang=${l}`,
          ], until - 6 * 3600_000);
        }
      }
      if (all && now >= opens && now < closes) {
        push(`v:${g.id}:${reg}`, 'vote', s, [
          T(l, `*La Belle Voix KCC* : le vote de « ${label} »${vs} est ouvert jusqu’à ${fmtKin(g.closesAt, l)}. Partagez ce lien pour que vos proches écoutent et votent :`, `*La Belle Voix KCC*: voting for “${label}”${vs} is open until ${fmtKin(g.closesAt, l)}. Share this link so your friends listen and vote:`, `*La Belle Voix KCC*: a votação de «${label}»${vs} está aberta até ${fmtKin(g.closesAt, l)}. Partilhe este link para que os seus ouçam e votem:`),
          `${groupUrl(g.id)}?lang=${l}`,
        ], opens);
      }
      if (decided && now - (all ? closes : until) < 3 * 24 * 3600_000) {
        push(`x:${g.id}:${reg}`, 'resultat', s, [
          T(l, `*La Belle Voix KCC* : le duel « ${label} »${vs} est terminé. Voir le résultat :`, `*La Belle Voix KCC*: the duel “${label}”${vs} is over. See the result:`, `*La Belle Voix KCC*: o duelo «${label}»${vs} terminou. Ver o resultado:`),
          `${groupUrl(g.id)}?lang=${l}`,
          T(l, 'Votre prochain duel apparaîtra dans votre lien personnel :', 'Your next duel will appear in your personal link:', 'O seu próximo duelo aparecerá no seu link pessoal:'),
          `${myUrl(s.singerKey)}?lang=${l}`,
        ], all ? closes : until);
      }
    }
  }
  const order: MsgKind[] = ['rappel', 'duel', 'vote', 'resultat', 'bienvenue'];
  return out.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.at - b.at);
}

export const KIND_LABEL: Record<MsgKind, string> = { bienvenue: 'Bienvenue et lien personnel', duel: 'Duel ouvert', rappel: 'Rappel : moins de 6 h', vote: 'Vote ouvert', resultat: 'Résultat' };
export const SITE = PUBLIC_SITE_URL;

/* ------------------------------------------------------------------ */
/* Message pour les groupes WhatsApp : toutes les nouveautés depuis le  */
/* dernier message envoyé, en un seul texte (rien de privé dedans).    */
/* ------------------------------------------------------------------ */
const GROUP_KEY = 'groupe:';

/** Heure du dernier message envoyé aux groupes (0 s'il n'y en a jamais eu). */
export async function lastGroupSent(): Promise<number> {
  const { data } = await db().from('contest_sent').select('sent_at').like('key', `${GROUP_KEY}%`).order('sent_at', { ascending: false }).limit(1);
  const r = (data ?? []) as { sent_at: string }[];
  return r.length ? new Date(r[0].sent_at).getTime() : 0;
}
export async function markGroupSent() {
  const { error } = await db().from('contest_sent').insert({ key: `${GROUP_KEY}${new Date().toISOString()}` });
  if (error) throw error;
}

const shortParish = (p: string) => p.replace(/^(Paroisse|Section autonome)\s+(de\s+|du\s+|des\s+|d[’']\s*)?/i, '').replace(/\s*\(.*\)$/, '');

/** Le texte du jour pour les groupes WhatsApp, ou null s'il n'y a rien de nouveau. */
export function groupDigest(draw: DrawRow[], groups: AdminGroup[], since: number, l: 'fr' | 'en' | 'pt', now = Date.now()): string | null {
  const t = (iso: string) => (iso ? new Date(iso).getTime() : 0);
  const blocks: string[] = [];
  const name = (d: { singerName: string; parish: string }) => `${d.singerName} (${shortParish(d.parish)})`;

  const fresh = draw.filter((d) => t(d.createdAt) > since).sort((a, b) => t(a.createdAt) - t(b.createdAt));
  if (fresh.length) {
    blocks.push([T(l, '*Nouveaux inscrits*', '*New singers*', '*Novos inscritos*'),
      ...fresh.map((d) => `- ${name(d)} : ${duelLabel(d.pool, l)}`)].join('\n'));
  }
  const pools = [...new Set(draw.map((d) => d.pool))].sort();
  const full = pools.filter((p) => { const m = draw.filter((d) => d.pool === p); return m.length >= 4 && m.some((d) => t(d.createdAt) > since); });
  if (full.length) {
    blocks.push([T(l, '*Groupes complets*', '*Full groups*', '*Grupos completos*'),
      ...full.map((p) => `- ${duelLabel(p, l)} : ${draw.filter((d) => d.pool === p).map((d) => d.singerName).join(', ')}`)].join('\n'));
  }
  const vs = (g: AdminGroup) => g.entries.map((e) => name(e)).join(T(l, ' contre ', ' vs ', ' contra '));
  const created = groups.filter((g) => { const c = t(g.recordUntil) - RECORD_HOURS * 3600_000; return c > since && c <= now; });
  if (created.length) {
    blocks.push([T(l, `*Nouveaux duels* (les chanteurs ont ${RECORD_HOURS} heures pour enregistrer)`, `*New duels* (singers have ${RECORD_HOURS} hours to record)`, `*Novos duelos* (os cantores têm ${RECORD_HOURS} horas para gravar)`),
      ...created.map((g) => `- ${duelLabel(g.label, l)} : ${vs(g)}`)].join('\n'));
  }
  const voting = groups.filter((g) => g.entries.every((e) => e.audioPath) && t(g.opensAt) > since && t(g.opensAt) <= now && now < t(g.closesAt));
  if (voting.length) {
    blocks.push([T(l, '*Vote ouvert : écoutez et votez avec votre nom et votre paroisse*', '*Voting open: listen and vote with your name and parish*', '*Votação aberta: ouça e vote com o seu nome e a sua paróquia*'),
      ...voting.map((g) => `- ${duelLabel(g.label, l)} : ${vs(g)}`)].join('\n'));
  }
  const ended = groups.filter((g) => {
    const all = g.entries.every((e) => e.audioPath);
    const end = all ? t(g.closesAt) : t(g.recordUntil);
    return end > since && end <= now;
  });
  if (ended.length) {
    blocks.push([T(l, '*Duels terminés : résultats et classement sur le site*', '*Duels over: results and table on the site*', '*Duelos terminados: resultados e classificação no site*'),
      ...ended.map((g) => `- ${duelLabel(g.label, l)} : ${vs(g)}${g.entries.every((e) => e.audioPath) ? '' : T(l, ' (forfait)', ' (forfeit)', ' (falta de comparência)')}`)].join('\n'));
  }
  if (!blocks.length) return null;
  return [
    T(l, '*La Belle Voix KCC : les nouvelles du concours*', '*La Belle Voix KCC: contest news*', '*La Belle Voix KCC: notícias do concurso*'),
    '',
    T(l, 'Paix à vous !', 'Peace be with you!', 'A paz esteja convosco!'),
    '',
    blocks.join('\n\n'),
    '',
    T(l, 'Ouvert à tous les KCCistes du monde. Le concours, les groupes et l’inscription gratuite :', 'Open to all KCCistes around the world. The contest, the groups and free sign-up:', 'Aberto a todos os KCCistas do mundo. O concurso, os grupos e a inscrição grátis:'),
    `${SITE}/concours?lang=${l}`,
  ].join('\n');
}
