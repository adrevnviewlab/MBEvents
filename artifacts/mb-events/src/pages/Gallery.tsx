import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { gallery, galleryGroups, type GalleryGroup } from '@/lib/content';
import { FinalCta, Photo } from '@/components/site/blocks';
import { useDialog } from '@/components/site/dialog';
import { PageHero } from '@/components/site/Layout';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button } from '@/components/site/ui';

type Item = (typeof gallery)[number];

function Lightbox({ items, index, onMove, onClose }: { items: Item[]; index: number; onMove: (index: number) => void; onClose: () => void }) {
  const { openBuilder } = useSiteFunnels();
  const ref = useDialog(onClose);
  const item = items[index];
  const go = (step: number) => onMove((index + step + items.length) % items.length);
  const round = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/25 text-[var(--mb-ivory)] hover:border-[var(--mb-champagne)] hover:text-[var(--mb-champagne)]';
  // Drawn on top of the whole page, so the site header can't cover the close button.
  return createPortal(
    <div
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={item.caption}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') go(1);
        if (event.key === 'ArrowLeft') go(-1);
      }}
      className="fixed inset-0 z-50 flex flex-col bg-[var(--mb-ink)] font-sans text-[var(--mb-ivory)] outline-none"
    >
      <div className="flex items-center justify-between gap-4 p-4">
        <p className="text-sm text-[var(--mb-muted)]">
          {index + 1} of {items.length}
        </p>
        <button type="button" data-testid="button-lightbox-close" onClick={onClose} aria-label="Close" className={round}>
          <X size={20} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-4">
        <Photo key={item.photo} name={item.photo} alt={item.alt} eager className="h-full max-h-full w-full object-contain" />
      </div>
      <div className="flex items-center justify-between gap-4 p-4 sm:p-6">
        <button type="button" data-testid="button-lightbox-back" onClick={() => go(-1)} aria-label="Photo before" className={round}>
          <ArrowLeft size={20} />
        </button>
        <div className="text-center">
          <p className="font-display text-2xl">{item.caption}</p>
          <button
            type="button"
            data-testid="button-lightbox-build"
            onClick={() => {
              onClose();
              openBuilder({ note: `Photo: ${item.caption}`, selectedType: item.type });
            }}
            className="min-h-11 text-xs font-extrabold uppercase tracking-[.12em] text-[var(--mb-champagne)] hover:text-[var(--mb-ivory)]"
          >
            I want something like this
          </button>
        </div>
        <button type="button" data-testid="button-lightbox-next" onClick={() => go(1)} aria-label="Next photo" className={round}>
          <ArrowRight size={20} />
        </button>
      </div>
    </div>,
    document.body,
  );
}

export function GalleryPage() {
  const { openDate } = useSiteFunnels();
  const [group, setGroup] = useState<GalleryGroup | 'All'>('All');
  const [open, setOpen] = useState<number | null>(null);
  const items = group === 'All' ? gallery : gallery.filter((item) => item.group === group);
  return (
    <>
      <PageHero
        eyebrow="Real events"
        title="Our rooms, our gear,"
        accent="our guests."
        subtitle="These photos are from MB Events jobs. Tap one to see it full size."
        photo="cloud-dance"
        photoAlt="Couple walking through low clouds inside a cone of laser light"
        photoClass="object-[50%_38%]"
      >
        <Button onClick={openDate} variant="red" testId="button-gallery-date">
          Check my date
        </Button>
      </PageHero>
      <section className="px-5 pb-20 pt-10 text-[var(--mb-ivory)] sm:px-8 lg:px-12 lg:pb-28 lg:pt-14">
        <div className="mx-auto max-w-7xl">
          <div role="group" aria-label="Filter photos" className="flex flex-wrap gap-2">
            {(['All', ...galleryGroups] as const).map((name) => (
              <button
                key={name}
                type="button"
                data-testid={`button-filter-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`}
                aria-pressed={group === name}
                onClick={() => setGroup(name)}
                className={`min-h-11 rounded-full border px-4 text-sm font-bold transition-colors ${
                  group === name
                    ? 'border-[var(--mb-champagne)] bg-[var(--mb-champagne)] text-[var(--mb-ink)]'
                    : 'border-[var(--mb-line-strong)] hover:border-[var(--mb-champagne)]'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="mt-8 columns-2 gap-3 lg:columns-3 lg:gap-4">
            {items.map((item, i) => (
              <button
                key={item.photo}
                type="button"
                data-testid={`button-photo-${item.photo}`}
                onClick={() => setOpen(i)}
                className="group mb-3 block w-full break-inside-avoid overflow-hidden rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mb-champagne)] lg:mb-4 lg:rounded-2xl"
              >
                <Photo name={item.photo} alt={item.alt} sizes="(min-width: 1024px) 32vw, 48vw" className="h-auto w-full transition-transform duration-700 group-hover:scale-[1.03]" />
              </button>
            ))}
          </div>
        </div>
      </section>
      <FinalCta testPrefix="gallery-final" />
      {open !== null && <Lightbox items={items} index={open} onMove={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}
