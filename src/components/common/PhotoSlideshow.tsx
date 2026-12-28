import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useI18n } from '@/i18n';

/** Diaporama animé : une photo à la fois, défilement automatique, flèches et glisser du doigt. */
export function PhotoSlideshow({ photos, interval = 3500 }: { photos: string[]; interval?: number }) {
  const { tx } = useI18n();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const touchX = useRef<number | null>(null);
  const n = photos.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => go(1), interval);
    return () => window.clearTimeout(t);
  }, [i, playing, interval]); // eslint-disable-line react-hooks/exhaustive-deps

  // Seules la photo affichée et ses voisines sont chargées.
  const near = (k: number) => k === i || k === (i + 1) % n || k === (i - 1 + n) % n;

  return (
    <div className="mb-6">
      <div
        className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-night-950 sm:aspect-[4/3]"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) { setPlaying(false); go(dx < 0 ? 1 : -1); }
        }}
      >
        {photos.map((src, k) => near(k) && (
          <img
            key={src}
            src={src}
            alt=""
            className={`absolute inset-0 h-full w-full object-contain transition-all duration-700 ease-out ${k === i ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`}
          />
        ))}
        <button type="button" onClick={() => { setPlaying(false); go(-1); }} aria-label={tx('Photo précédente', 'Previous photo', 'Foto anterior')} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white backdrop-blur hover:bg-black/65">
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" onClick={() => { setPlaying(false); go(1); }} aria-label={tx('Photo suivante', 'Next photo', 'Foto seguinte')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white backdrop-blur hover:bg-black/65">
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/50 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? tx('Pause', 'Pause', 'Pausa') : tx('Lecture', 'Play', 'Reproduzir')}>
            {playing ? <Pause className="h-3.5 w-3.5" aria-hidden /> : <Play className="h-3.5 w-3.5" aria-hidden />}
          </button>
          <span>{i + 1} / {n}</span>
        </div>
        <div className="absolute inset-x-0 top-0 h-1 bg-white/15">
          <div className="h-full bg-gold-400 transition-[width] duration-500" style={{ width: `${((i + 1) / n) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
