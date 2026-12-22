import { describe, expect, it } from 'vitest';
import { GROUP_EDITIONS, groupEdition, groupMessageUrl } from '@/content/groupe';

describe('émission du groupe WhatsApp', () => {
  it('chaque message a son texte français et portugais avec la signature du site', () => {
    expect(GROUP_EDITIONS.length).toBeGreaterThan(0);
    for (const e of GROUP_EDITIONS) {
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const m of e.messages) {
        for (const t of [m.fr, m.pt]) {
          expect(t).toContain('https://jesuiskcciste.com');
          expect(t).toContain('https://chat.whatsapp.com/K30ogMwHp0Z7qmQwBhgKvH');
          expect(t.toLowerCase()).not.toMatch(/kas[eé]s[eé]/);
        }
      }
    }
  });
  it('donne le lien portugais d’un message', () => {
    expect(groupEdition('2026-12-22')?.messages).toHaveLength(7);
    expect(groupMessageUrl('2026-12-22', 2)).toBe('https://jesuiskcciste.com/groupe/2026-12-22?lang=pt#m3');
  });
});
