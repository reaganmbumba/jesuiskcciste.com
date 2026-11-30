import { describe, expect, it } from 'vitest';
import { chromeLink, classify, detectBrowser, helpSteps } from './mediaAccess';

describe('accès caméra de l’invité', () => {
  it('reconnaît les navigateurs Android', () => {
    expect(detectBrowser('Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 EdgA/120.0')).toBe('edge');
    expect(detectBrowser('Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')).toBe('chrome');
    expect(detectBrowser('Mozilla/5.0 (Linux; Android 13) SamsungBrowser/23.0 Chrome/115 Mobile Safari/537.36')).toBe('samsung');
    expect(detectBrowser('Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 [FB_IAB/FB4A]')).toBe('inapp');
  });
  it('classe les erreurs de getUserMedia', () => {
    const err = (name: string) => Object.assign(new Error('x'), { name });
    expect(classify(err('NotAllowedError'))).toBe('refuse');
    expect(classify(err('NotReadableError'))).toBe('occupe');
    expect(classify(err('NotFoundError'))).toBe('absent');
    expect(classify(err('OverconstrainedError'))).toBe('inconnu');
  });
  it('donne les étapes Edge et le lien Chrome', () => {
    const h = helpSteps('edge', true, 'refuse');
    expect(h.steps.join(' ')).toMatch(/Microsoft Edge › Autorisations/);
    expect(chromeLink('https://jesuiskcciste.com/invite-direct?t=abc&n=X')).toBe('intent://jesuiskcciste.com/invite-direct?t=abc&n=X#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fjesuiskcciste.com%2Finvite-direct%3Ft%3Dabc%26n%3DX;end');
  });
});
