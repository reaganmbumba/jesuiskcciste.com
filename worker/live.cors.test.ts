import { describe, expect, it } from 'vitest';
import { handleLive } from './live';

describe('relais vidéo : appels depuis la régie sans installation', () => {
  it('répond au contrôle préalable du navigateur', async () => {
    const r = await handleLive(new Request('https://jesuiskcciste.com/api/live/guest', { method: 'OPTIONS' }), {}, 'guest');
    expect(r.status).toBe(204);
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(r.headers.get('Access-Control-Allow-Headers')).toMatch(/Content-Type/);
  });
  it('ajoute l’autorisation d’origine aux réponses', async () => {
    const r = await handleLive(new Request('https://jesuiskcciste.com/api/live/guest', { method: 'POST', body: '{}' }), {}, 'guest');
    expect(r.status).toBe(503);
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });
});
