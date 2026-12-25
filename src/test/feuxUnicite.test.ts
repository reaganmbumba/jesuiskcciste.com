import { describe, expect, it } from 'vitest';
import { FALSE_WORDS, TRUE_WORDS } from '@/content/jeu-feux-unicite';

describe('jeu Feux d’artifice de l’unicité', () => {
  it('a des paroles courtes et traduites, et chaque fausse parole donne sa correction', () => {
    for (const w of [...TRUE_WORDS, ...FALSE_WORDS]) for (const v of [w.text.fr, w.text.en, w.text.pt, w.note.fr, w.note.en, w.note.pt]) expect(v.trim().length).toBeGreaterThan(0);
    for (const w of [...TRUE_WORDS, ...FALSE_WORDS]) expect(w.text.fr.length).toBeLessThanOrEqual(42);
    for (const w of FALSE_WORDS) expect(w.note.fr.startsWith('Faux')).toBe(true);
    expect(new Set([...TRUE_WORDS, ...FALSE_WORDS].map((w) => w.text.fr)).size).toBe(TRUE_WORDS.length + FALSE_WORDS.length);
  });
});
