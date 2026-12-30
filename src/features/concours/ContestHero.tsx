import type { ReactNode } from 'react';
import { Mic2, Music2 } from 'lucide-react';

/** En-tête coloré de « La Belle Voix KCC » (page du concours, inscription). */
export function ContestHero({ eyebrow, title, text, chips, children }: { eyebrow: string; title: string; text?: string; chips?: string[]; children?: ReactNode }) {
  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-night-900 via-[#3a1650] to-[#8a2a3c] px-4 pb-10 pt-9 text-white">
      <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-gold/40 blur-[90px]" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-fuchsia-500/30 blur-[90px]" aria-hidden />
      <Music2 className="pointer-events-none absolute right-6 top-24 h-16 w-16 rotate-12 text-white/10" aria-hidden />
      <Music2 className="pointer-events-none absolute bottom-6 right-24 h-10 w-10 -rotate-12 text-gold-300/25" aria-hidden />
      <div className="relative mx-auto max-w-xl">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 text-night shadow-lg"><Mic2 className="h-6 w-6" aria-hidden /></span>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold-200">{eyebrow}</p>
        </div>
        <h1 className="mt-4 font-display text-[2rem] font-semibold leading-tight drop-shadow-sm">{title}</h1>
        {text && <p className="mt-3 text-[15px] leading-relaxed text-white">{text}</p>}
        {chips && chips.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {chips.map((c) => <li key={c} className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold text-white ring-1 ring-white/25">{c}</li>)}
          </ul>
        )}
        {children}
      </div>
    </header>
  );
}

/** Couleurs des étapes (cercle de l'icône). */
export const STEP_COLORS = ['bg-rose-100 text-rose-700', 'bg-fuchsia-100 text-fuchsia-700', 'bg-sky-100 text-sky-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700'];
