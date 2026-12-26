import { describe, expect, it } from 'vitest';
import { searchWaParishes, summarizeWa, waSummaryText, WA_PARISHES } from '@/features/census/whatsappCensus';

describe('recensement WhatsApp', () => {
  it('compte par paroisse, hommes et femmes', () => {
    const s = summarizeWa([
      { parish: 'Paroisse de Matete (Kinshasa)', sex: 'M' },
      { parish: 'Paroisse de Matete (Kinshasa)', sex: 'F' },
      { parish: 'Paroisse de Matete (Kinshasa)', sex: 'F' },
      { parish: 'Paroisse de Paris (France)', sex: 'M' },
    ]);
    expect(s).toMatchObject({ total: 4, men: 2, women: 2 });
    expect(s.parishes[0]).toEqual({ parish: 'Paroisse de Matete (Kinshasa)', total: 3, men: 1, women: 2 });
    const text = waSummaryText(s, new Date('2026-12-26T10:00:00Z'));
    expect(text).toContain('1. Paroisse de Matete (Kinshasa) : 3 (1 H, 2 F)');
    expect(text).toContain('jesuiskcciste.com/recensement-whatsapp');
  });

  it('trouve une paroisse sans accents et propose toute la liste officielle', () => {
    expect(WA_PARISHES.length).toBeGreaterThan(170);
    expect(searchWaParishes('matete').some((p) => p.value === 'Paroisse de Matete (Kinshasa)')).toBe(true);
    expect(searchWaParishes('montreal').length).toBeGreaterThan(0);
  });
});

describe('numéro WhatsApp', () => {
  it('ajoute l’indicatif et retire le 0 du début', async () => {
    const { buildWhatsapp, formatWhatsapp, dialCodeForParish } = await import('@/features/census/whatsappCensus');
    expect(buildWhatsapp('+243', '0812 345 678')).toBe('+243812345678');
    expect(buildWhatsapp('+243', '812345678')).toBe('+243812345678');
    expect(buildWhatsapp('+243', '+243 812 345 678')).toBe('+243812345678');
    expect(buildWhatsapp('+243', '243812345678')).toBe('+243812345678');
    expect(buildWhatsapp('+33', '06 12 34 56 78')).toBe('+33612345678');
    expect(buildWhatsapp('+243', '123')).toBeNull();
    expect(formatWhatsapp('+243812345678')).toBe('+243 812 345 678');
    expect(dialCodeForParish('Paroisse de Paris (France)')).toBe('+33');
    expect(dialCodeForParish('Paroisse de Montréal (Canada)')).toBe('+1');
  });
});
