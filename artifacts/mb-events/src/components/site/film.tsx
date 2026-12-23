import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pause, Play } from 'lucide-react';

const FILMS = `${import.meta.env.BASE_URL}media/film/`;

/**
 * Silent looping clips in public/media/film, and the extra sizes each one has:
 * "tall" fills a phone screen, "small" sits inside a card.
 *
 * reel is the home page mix. rob-krista and dan-cindy are real MB Events couples.
 * wedding, nightclub, band, and sparkler are atmosphere clips. Never caption them as MB's own jobs.
 */
const films: Record<string, readonly ('tall' | 'small')[]> = {
  reel: ['tall'],
  wedding: ['tall', 'small'],
  nightclub: ['tall', 'small'],
  band: ['tall', 'small'],
  'rob-krista': ['tall', 'small'],
  'dan-cindy': ['small'],
  sparkler: [],
};

export type FilmName = 'reel' | 'wedding' | 'nightclub' | 'band' | 'rob-krista' | 'dan-cindy' | 'sparkler';

// One switch for every clip on the page, so "Pause video" really stops all of them.
let paused = false;
const listeners = new Set<() => void>();
const setPaused = (next: boolean) => {
  paused = next;
  listeners.forEach((notify) => notify());
};
const usePaused = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => paused,
    () => false,
  );

/** People who ask for less motion or less data keep the still picture. */
const wantsStill = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * A silent clip that fills its parent. The still picture shows first. The clip loads
 * shortly before it is seen, plays only while it is on screen, and fades in over the still.
 */
export function Film({ name, card = false, eager = false, className = '' }: { name: FilmName; card?: boolean; eager?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState('');
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const isPaused = usePaused();
  const hasTall = !card && films[name].includes('tall');

  useEffect(() => {
    if (!box.current || wantsStill()) return;
    const size = card ? '-small' : hasTall && window.matchMedia('(max-aspect-ratio: 1/1)').matches ? '-tall' : '';
    // The page itself always loads first.
    const load = () => setSrc(`${FILMS}${name}${size}.mp4`);
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      if (document.readyState === 'complete') load();
      else window.addEventListener('load', load, { once: true });
    }, { rootMargin: '300px' });
    const seen = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 });
    near.observe(box.current);
    seen.observe(box.current);
    return () => {
      near.disconnect();
      seen.disconnect();
      window.removeEventListener('load', load);
    };
  }, [name, card, hasTall]);

  useEffect(() => {
    const clip = video.current;
    if (!clip) return;
    if (visible && !isPaused) {
      clip.muted = true;
      // A phone in low-power mode refuses to autoplay. The still picture stays, which is fine.
      clip.play().catch(() => undefined);
    } else {
      clip.pause();
    }
  }, [src, visible, isPaused]);

  return (
    <div ref={box} className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <picture>
        {hasTall && <source media="(max-aspect-ratio: 1/1)" srcSet={`${FILMS}${name}-tall.webp`} />}
        <img
          src={`${FILMS}${name}.webp`}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </picture>
      {src && (
        <video
          ref={video}
          data-film={name}
          src={src}
          muted
          loop
          playsInline
          preload="auto"
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${playing ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  );
}

/** Stops or starts every silent clip on the page. */
export function FilmToggle({ className = '' }: { className?: string }) {
  const isPaused = usePaused();
  const Icon = isPaused ? Play : Pause;
  return (
    <button
      type="button"
      data-testid="button-film-toggle"
      onClick={() => setPaused(!isPaused)}
      aria-label={isPaused ? 'Play background video' : 'Pause background video'}
      className={`flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-black/35 text-white hover:border-[var(--mb-champagne)] hover:text-[var(--mb-champagne)] motion-reduce:hidden ${className}`}
    >
      <Icon size={16} fill="currentColor" aria-hidden />
    </button>
  );
}
