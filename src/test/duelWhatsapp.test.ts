import { describe, expect, it, beforeEach } from 'vitest';
import { buildWhatsapp, dialCodeForParish, formatWhatsapp, splitWhatsapp } from '@/lib/whatsappNumber';
import { cleanPlayer, readPlayer, savePlayer } from '@/features/games/scores';
import { readFileSync } from 'node:fs';

describe('numéro WhatsApp du duel des paroisses', () => {
  beforeEach(() => localStorage.clear());

  it('construit le numéro international', () => {
    expect(buildWhatsapp('+243', '0812 345 678')).toBe('+243812345678');
    expect(buildWhatsapp('+243', '+244 923 456 789')).toBe('+244923456789');
    expect(buildWhatsapp('+243', '12')).toBeNull();
    expect(formatWhatsapp('+243812345678')).toBe('+243 812 345 678');
    expect(splitWhatsapp('+244923456789')).toEqual({ code: '+244', local: '923456789' });
    expect(dialCodeForParish('Paroisse de Pika Pende (Kongo Central)')).toBe('+243');
  });

  it('garde le numéro dans le téléphone, même quand un autre jeu ne le demande pas', () => {
    savePlayer({ name: 'Reagan', parish: 'Paroisse de Pika Pende (Kongo Central)', whatsapp: '+243812345678' });
    savePlayer({ name: 'Reagan', parish: 'Paroisse de Pika Pende (Kongo Central)' });
    expect(readPlayer()?.whatsapp).toBe('+243812345678');
    expect(cleanPlayer({ name: 'a b', parish: 'p', whatsapp: 'abc' }).whatsapp).toBeUndefined();
  });

  it('n’envoie jamais le numéro avec le score public', () => {
    const src = readFileSync('src/features/games/scores.ts', 'utf8');
    const insert = src.split('\n').find((l) => l.includes(".from('game_scores').insert"));
    expect(insert).toBeDefined();
    expect(insert).not.toMatch(/whatsapp/);
  });
});
