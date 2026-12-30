import { describe, expect, it } from 'vitest';
import { buildReportPdf, emptyForm, missingFields, reportFileName, reportMessage, youthCount } from '@/features/report/culteReports';

describe('comptes rendus des cultes', () => {
  it('demande les champs obligatoires', () => {
    expect(missingFields(emptyForm())).toEqual(['province', 'place', 'senderName', 'senderRole']);
  });
  it('compte les jeunes et nomme le fichier', () => {
    expect(youthCount('64')).toBe(64);
    expect(reportFileName({ province: 'Muanda', place: 'Paroisse Pika-Pende' })).toBe('compte-rendu-culte-cloture-2026-Paroisse-Pika-Pende.pdf');
  });
  it('prépare le message WhatsApp dans les trois langues', () => {
    const f = { ...emptyForm(), province: 'Muanda', place: 'Pika Pende', youth: '12', activities: ['quiz' as const], senderName: 'A', senderRole: 'B' };
    expect(reportMessage(f, 'fr', 2)).toContain('Quiz biblique');
    expect(reportMessage(f, 'en', 2)).toContain('Bible quiz');
    expect(reportMessage(f, 'pt', 2)).toContain('Quiz bíblico');
  });
  it('fabrique un PDF', () => {
    const f = { ...emptyForm(), province: 'Muanda', place: 'Pika Pende', youth: '3', senderName: 'X', senderRole: 'Y' };
    expect(buildReportPdf(f, [], { locale: 'fr' }).getNumberOfPages()).toBe(1);
  });
});
