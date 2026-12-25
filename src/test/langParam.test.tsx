import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { I18nProvider, useI18n } from '@/i18n';

function Probe() {
  const { locale, chosen } = useI18n();
  return <p>{`${locale}:${chosen}`}</p>;
}

afterEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('langue dans le lien (?lang=)', () => {
  it('ouvre le site en portugais sans choix de langue', () => {
    window.history.replaceState(null, '', '/jeux/feux-unicite?lang=pt');
    render(<I18nProvider><Probe /></I18nProvider>);
    expect(screen.getByText('pt:true')).toBeInTheDocument();
    expect(localStorage.getItem('kcc.locale')).toBe('pt');
  });

  it('l’emporte sur la langue enregistrée', () => {
    localStorage.setItem('kcc.locale', 'fr');
    window.history.replaceState(null, '', '/?lang=en');
    render(<I18nProvider><Probe /></I18nProvider>);
    expect(screen.getByText('en:true')).toBeInTheDocument();
  });

  it('ignore une langue inconnue', () => {
    window.history.replaceState(null, '', '/?lang=xx');
    render(<I18nProvider><Probe /></I18nProvider>);
    expect(screen.getByText('fr:false')).toBeInTheDocument();
  });
});
