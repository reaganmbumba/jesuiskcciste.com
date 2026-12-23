import type { GroupEdition } from './types';

export type { GroupEdition, GroupMessage } from './types';

const files = import.meta.glob<{ edition: GroupEdition }>('./20*.ts', { eager: true });

/** Toutes les éditions, la plus récente d'abord. */
export const GROUP_EDITIONS: GroupEdition[] = Object.values(files)
  .map((m) => m.edition)
  .sort((a, b) => b.date.localeCompare(a.date));

export const groupEdition = (date: string) => GROUP_EDITIONS.find((e) => e.date === date) ?? null;

/** Lien à mettre sous le message dans WhatsApp, par ex. « Em português : … ». */
export const groupMessageUrl = (date: string, index: number, lang: 'pt' | 'en' | 'fr' = 'pt') =>
  `https://jesuiskcciste.com/groupe/${date}?lang=${lang}#m${index + 1}`;
