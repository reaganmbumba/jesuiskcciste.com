import { describe, expect, it } from 'vitest';
import { buildReportPdf, emptyReport, longDate, missingFields, reportFileName, youthTotal } from '@/features/report/closingReport';

describe('compte rendu du culte de clôture', () => {
  it('demande les champs obligatoires', () => {
    expect(missingFields(emptyReport())).toEqual(['city', 'parish', 'youth', 'activities', 'leaderName', 'leaderRole']);
  });
  it('compte les jeunes et nomme le fichier', () => {
    const r = { ...emptyReport(), boys: '12', girls: '9', parish: 'Pika Pende' };
    expect(youthTotal(r)).toBe(21);
    expect(reportFileName(r)).toBe('compte-rendu-culte-cloture-2026-Pika-Pende.pdf');
  });
  it('écrit la date dans les trois langues', () => {
    expect(longDate('2026-12-30', 'fr')).toBe('mercredi 30 décembre 2026');
    expect(longDate('2026-12-30', 'en')).toBe('Wednesday 30 December 2026');
    expect(longDate('2026-12-30', 'pt')).toBe('quarta-feira, 30 de dezembro de 2026');
  });
  it('fabrique un PDF', () => {
    const r = { ...emptyReport(), city: 'Muanda', parish: 'Pika Pende', boys: '3', leaderName: 'X', leaderRole: 'Y' };
    r.activities.chorale.done = true;
    const doc = buildReportPdf(r, [], { locale: 'fr' });
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });
});
