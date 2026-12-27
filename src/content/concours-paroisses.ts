/**
 * Concours payant des paroisses (/jeux/concours-paroisses).
 *
 * Chaque paroisse (ou section autonome) qui veut concourir paie une inscription.
 * Le concours se joue sur « Le duel des paroisses » : le classement des paroisses
 * inscrites désigne les 3 gagnantes, qui se partagent la cagnotte.
 *
 * Tout se règle ici : montant, part des 3 premiers, part gardée pour l'organisation,
 * paroisses inscrites (valeur officielle « Paroisse de X (Lieu) », comme dans le duel).
 */
export const CONTEST = {
  /** Inscription par paroisse, en dollars. */
  entryFee: 20,
  /** Part de la cagnotte gardée pour l'organisation (0 = tout va aux gagnants). */
  organizerShare: 0,
  /** Part des 3 premiers dans ce qui est distribué (total = 1). */
  prizeShares: [0.5, 0.3, 0.2] as const,
  /** Dates du concours (AAAA-MM-JJ), null tant qu'elles ne sont pas annoncées. */
  startDate: null as string | null,
  endDate: null as string | null,
};

/** Paroisses qui ont payé leur inscription (valeurs de DUEL_PARISHES). */
export const REGISTERED_PARISHES: string[] = [];

export interface PrizePlan { parishes: number; pot: number; organizer: number; distributed: number; prizes: [number, number, number] }

const cents = (v: number) => Math.round(v * 100) / 100;

/** Cagnotte et prix des 3 premiers pour un nombre de paroisses inscrites. */
export function prizePlan(parishes: number, c: Pick<typeof CONTEST, 'entryFee' | 'organizerShare' | 'prizeShares'> = CONTEST): PrizePlan {
  const n = Math.max(0, Math.floor(parishes));
  const pot = cents(n * c.entryFee);
  const organizer = cents(pot * c.organizerShare);
  const distributed = cents(pot - organizer);
  const [a, b] = c.prizeShares.map((s) => cents(distributed * s));
  // Le 3e prend le reste, pour que la somme tombe juste au centime près.
  const prizes: [number, number, number] = [a, b, cents(distributed - a - b)];
  return { parishes: n, pot, organizer, distributed, prizes };
}
