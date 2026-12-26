import { describe, expect, it } from 'vitest';
import {
  FACE_FIRST_BONUS, FACE_QUESTIONS, FACE_SECONDS, answer, cleanCode, drawFaceRounds, everyoneAnswered, isFaceState, joinRoom, leaveRoom,
  newCode, newRoom, nextQuestion, readRecord, reveal, roundAt, roundResults, saveResult, showQuestion, startMatch, totals, validCode, winner,
} from '@/features/games/faceAFace';

const host = { id: 'h', name: 'Reagan M.', parish: 'Paroisse de Pika Pende (Kongo Central)' };
const guest = { id: 'g', name: 'Marie K.', parish: 'Paroisse de Matete (Kinshasa)' };

function started() {
  let s = newRoom('4821', host, 0);
  s = joinRoom(s, guest);
  s = startMatch(s, 0);
  return showQuestion(s, 3000);
}

describe('face-à-face en direct', () => {
  it('donne un code de 4 chiffres', () => {
    for (let i = 0; i < 50; i++) expect(validCode(newCode())).toBe(true);
    expect(cleanCode(' 48-21 9')).toBe('4821');
    expect(validCode('0123')).toBe(false);
  });

  it('tire 10 questions différentes', () => {
    const r = drawFaceRounds();
    expect(r).toHaveLength(FACE_QUESTIONS);
    expect(new Set(r.map((x) => x.id)).size).toBe(FACE_QUESTIONS);
  });

  it('accepte un seul invité, qui peut revenir', () => {
    let s = newRoom('4821', host, 0);
    s = joinRoom(s, guest);
    expect(s.guest?.id).toBe('g');
    expect(joinRoom(s, guest)).toBe(s);
    expect(joinRoom(s, { id: 'x', name: 'Autre', parish: 'P' })).toBe(s);
    expect(leaveRoom(s, 'g').guest).toBeNull();
  });

  it('compte 10 + vitesse, et +5 au plus rapide qui trouve', () => {
    let s = started();
    const right = roundAt(s)!.correct;
    s = answer(s, 'g', s.match, 0, { chosen: right, ms: 2500 });
    expect(everyoneAnswered(s)).toBe(false);
    s = answer(s, 'h', s.match, 0, { chosen: right, ms: 6000 });
    expect(everyoneAnswered(s)).toBe(true);
    s = reveal(s, 9000);
    const r = roundResults(s, 0);
    expect(r.g).toEqual({ correct: true, points: 10 + 10 + FACE_FIRST_BONUS, first: true });
    expect(r.h).toEqual({ correct: true, points: 10 + 9, first: false });
    expect(totals(s).g.points).toBe(25);
  });

  it('une seule réponse par question, et pas de réponse à une autre question', () => {
    let s = started();
    const right = roundAt(s)!.correct;
    const wrong = (right + 1) % 3;
    s = answer(s, 'h', s.match, 0, { chosen: wrong, ms: 1000 });
    const again = answer(s, 'h', s.match, 0, { chosen: right, ms: 1200 });
    expect(again).toBe(s);
    expect(answer(s, 'g', s.match, 1, { chosen: right, ms: 1 })).toBe(s);
    expect(answer(s, 'g', s.match + 1, 0, { chosen: right, ms: 1 })).toBe(s);
  });

  it('le temps écoulé vaut 0 point, et la partie se termine après 10 questions', () => {
    let s = started();
    for (let i = 0; i < FACE_QUESTIONS; i++) {
      const right = roundAt(s)!.correct;
      s = answer(s, 'h', s.match, i, { chosen: right, ms: 99999 });
      s = reveal(s, 0);
      expect(s.answers.g[i]).toEqual({ chosen: null, ms: FACE_SECONDS * 1000 });
      s = nextQuestion(s, 0);
    }
    expect(s.status).toBe('end');
    expect(totals(s).h.points).toBe(FACE_QUESTIONS * (10 + FACE_FIRST_BONUS));
    expect(totals(s).g.points).toBe(0);
    expect(winner(s)).toBe('h');
    const rematch = startMatch(s, 0);
    expect(rematch.match).toBe(2);
    expect(rematch.status).toBe('countdown');
  });

  it('refuse un message mal formé', () => {
    expect(isFaceState({ code: '1' })).toBe(false);
    expect(isFaceState(started())).toBe(true);
  });

  it('garde le bilan, une seule fois par partie', () => {
    localStorage.clear();
    saveResult('4821-h', 1, 'win');
    saveResult('4821-h', 1, 'win');
    saveResult('4821-h', 2, 'loss');
    expect(readRecord()).toEqual({ wins: 1, losses: 1, draws: 0 });
  });
});
