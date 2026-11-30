import { describe, expect, it } from 'vitest';
import { channelName, parseRegieMsg, readInviteLink } from '@/features/studio/invite';

describe('invité à distance de la régie', () => {
  it('lit le lien de la régie', () => {
    expect(readInviteLink('?t=Ab3dEf6hIj9kLm2nOp&n=KCC%20Pika%20Pende')).toEqual({ token: 'Ab3dEf6hIj9kLm2nOp', regie: 'KCC Pika Pende' });
    expect(readInviteLink('?t=court').token).toBe('');
    expect(readInviteLink('?t=abc-def-ghi-jkl-mno-pqr').token).toBe('');
    expect(channelName('Ab3dEf6hIj9kLm2nOp')).toBe('studio-invite-Ab3dEf6hIj9kLm2nOp');
  });
  it('ne garde que les messages de la régie', () => {
    expect(parseRegieMsg({ from: 'regie', type: 'welcome', gid: 'x1', retour: 'abcdefgh12' })).toEqual({ from: 'regie', type: 'welcome', gid: 'x1', retour: 'abcdefgh12' });
    expect(parseRegieMsg({ from: 'regie', type: 'welcome', gid: 'x1', retour: '<script>' })).toEqual({ from: 'regie', type: 'welcome', gid: 'x1', retour: null });
    expect(parseRegieMsg({ from: 'regie', type: 'tally', state: 'program', live: 1 })).toEqual({ from: 'regie', type: 'tally', gid: undefined, state: 'program', live: true });
    expect(parseRegieMsg({ from: 'guest', type: 'hello' })).toBeNull();
    expect(parseRegieMsg({ from: 'regie', type: 'tally', state: 'rouge' })).toBeNull();
    expect(parseRegieMsg(null)).toBeNull();
  });
});
