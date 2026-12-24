import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pause, Play } from 'lucide-react';
import { fetchEarly } from '@/lib/early';

const FILMS = `${import.meta.env.BASE_URL}media/film/`;

/**
 * Silent looping clips in public/media/film, and the extra sizes each one has:
 * "tall" fills a phone screen, "small" sits inside a card.
 *
 * reel is the wide mix that opens the home page and the weddings page.
 * rob-krista and dan-cindy came from the old site. The rest are from the owner's own posts,
 * filmed upright on a phone, so the main file is already tall.
 */
const films = {
  reel: ['tall'],
  angelica: ['small'],
  'angelica-party': ['small'],
  'barn-dance': ['small'],
  showroom: ['small'],
  mbot: ['small'],
  'rob-angelica': ['small'],
  'rob-krista': ['tall', 'small'],
  'dan-cindy': ['small'],
} as const satisfies Record<string, readonly ('tall' | 'small')[]>;

export type FilmName = keyof typeof films;

/** The part of each upright clip to keep when it is cropped to a wider box: where the faces are. */
const focusOf: Partial<Record<FilmName, string>> = {
  angelica: '50% 30%',
  'angelica-party': '50% 30%',
  'barn-dance': '50% 40%',
  mbot: '50% 0%',
};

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
export function Film({
  name,
  card = false,
  eager = false,
  focus,
  className = '',
}: {
  name: FilmName;
  card?: boolean;
  eager?: boolean;
  /** Which part of the picture to keep when it is cropped, for example "50% 25%". Each clip has its own default. */
  focus?: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState('');
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const isPaused = usePaused();
  const sizes: readonly string[] = films[name];
  const keep = focus ?? focusOf[name];
  const hasTall = !card && sizes.includes('tall');

  useEffect(() => {
    if (!box.current || wantsStill()) return;
    const size = card ? '-small' : hasTall && window.matchMedia('(max-aspect-ratio: 1/1)').matches ? '-tall' : '';
    // The page itself always loads first. After that the clip is fetched well before it scrolls into view.
    const load = () => setSrc(`${FILMS}${name}${size}.mp4`);
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      if (document.readyState === 'complete') load();
      else window.addEventListener('load', load, { once: true });
    }, { rootMargin: '1400px 0px' });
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
          ref={eager ? undefined : fetchEarly}
          src={`${FILMS}${name}.webp`}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          style={keep ? { objectPosition: keep } : undefined}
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
          style={keep ? { objectPosition: keep } : undefined}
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
