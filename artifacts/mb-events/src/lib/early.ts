/**
 * Pictures further down the page are fetched about three screens before they are reached.
 * Browsers pick their own distance for lazy pictures, and on iPhones it is short enough
 * that pictures popped in while scrolling.
 */
let watcher: IntersectionObserver | undefined;

export function fetchEarly(img: HTMLImageElement | null) {
  if (!img || typeof IntersectionObserver === 'undefined') return;
  watcher ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLImageElement).loading = 'eager';
        watcher?.unobserve(entry.target);
      }
    },
    { rootMargin: '2400px 0px' },
  );
  watcher.observe(img);
  return () => watcher?.unobserve(img);
}
