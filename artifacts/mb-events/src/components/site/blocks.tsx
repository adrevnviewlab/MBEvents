import { useState } from 'react';
import { CalendarDays, Check, ChevronDown, Phone, Play, Plus } from 'lucide-react';
import {
  R,
  brand,
  faqs,
  liWeddingsYears,
  otherAwards,
  packages,
  photoUrl,
  photoUrlSmall,
  profiles,
  reviews,
  videoTestimonials,
  type Faq,
} from '@/lib/content';
import { photoSizes, type PhotoName } from '@/lib/photos';
import { Reveal, RevealGroup, RevealItem } from '@/components/site/motion';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button, SectionEyebrow, TextLink } from '@/components/site/ui';

export const sectionClass = 'px-5 py-20 text-[var(--mb-ivory)] sm:px-8 lg:px-12 lg:py-28';

/** A real MB Events photo, sent at the right size for the screen. */
export function Photo({
  name,
  alt = '',
  className,
  sizes = '100vw',
  eager = false,
}: {
  name: PhotoName;
  alt?: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
}) {
  const [width, height] = photoSizes[name];
  // Tall photos keep a 720px-wide small version, enough for a sharp full-width phone photo.
  const smallWidth = height > width ? 720 : Math.min(width, 800);
  return (
    <img
      src={photoUrl(name)}
      srcSet={smallWidth < width ? `${photoUrlSmall(name)} ${smallWidth}w, ${photoUrl(name)} ${width}w` : undefined}
      sizes={smallWidth < width ? sizes : undefined}
      width={width}
      height={height}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={className}
    />
  );
}

export function SectionHeading({
  eyebrow,
  title,
  accent,
  text,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  text?: string;
}) {
  return (
    <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end md:gap-12">
      <div>
        <SectionEyebrow>{eyebrow}</SectionEyebrow>
        <h2 className="mt-5 max-w-3xl text-balance font-display text-[2.6rem] leading-[1] sm:text-6xl">
          {title}
          {accent && (
            <>
              {' '}
              <em className="text-[var(--mb-champagne)]">{accent}</em>
            </>
          )}
        </h2>
      </div>
      {text && <p className="max-w-sm text-base leading-7 text-[var(--mb-muted)]">{text}</p>}
    </Reveal>
  );
}

/* ---------------------------------------------------------------- */
/* Awards                                                            */
/* ---------------------------------------------------------------- */

function Badge({ year, className = '' }: { year: number; className?: string }) {
  return (
    <img
      src={`${R}liweddings-${year}.webp`}
      width={360}
      height={390}
      alt={`LIWeddings.com Best of ${year}, voted by Long Island brides`}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

export function Awards({ id = 'awards' }: { id?: string }) {
  return (
    <section id={id} data-testid="section-awards" className={`scroll-mt-20 border-b border-[var(--mb-line)] ${sectionClass}`}>
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          eyebrow="Voted by Long Island brides"
          title="Best of LIWeddings.com,"
          accent="six years in a row."
          text="Every year from 2018 to 2023. Tap a badge to see our page on LIWeddings.com."
        />
        <RevealGroup className="mt-12 grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-5 lg:grid-cols-6" stagger={0.06}>
          {liWeddingsYears.map((year) => (
            <RevealItem key={year}>
              <a
                href={profiles.liweddings}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`link-award-${year}`}
                className="block rounded-xl transition-transform duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mb-champagne)]"
              >
                <Badge year={year} className="h-auto w-full drop-shadow-[0_18px_30px_rgba(0,0,0,.45)]" />
              </a>
            </RevealItem>
          ))}
        </RevealGroup>
        <RevealGroup className="mt-12 grid grid-cols-2 overflow-hidden rounded-2xl border border-[var(--mb-line-strong)] lg:grid-cols-4" stagger={0.06}>
          {otherAwards.map((award, i) => (
            <RevealItem
              key={`${award.by}-${award.year}`}
              className={`flex flex-col border-[var(--mb-line-strong)] p-5 sm:p-7 ${i % 2 ? 'border-l' : ''} ${i > 1 ? 'border-t lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
            >
              <p className="font-mono text-[11px] uppercase tracking-[.14em] text-[var(--mb-champagne)]">
                {award.kind === 'won' ? award.year : `${award.year} nominee`}
              </p>
              <p className="mt-3 font-display text-2xl leading-tight sm:text-3xl">{award.by}</p>
              <p className="mt-1 text-sm leading-6 text-[var(--mb-ivory-soft)]">{award.title}</p>
              {award.href && (
                <a
                  href={award.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex min-h-11 items-end text-xs text-[var(--mb-muted)] underline decoration-[var(--mb-line-strong)] underline-offset-4 hover:text-[var(--mb-champagne)]"
                >
                  See our page on {award.by}
                </a>
              )}
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}

/** Small version of the awards, for the footer and inside other pages. */
export function AwardsStrip({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between ${className}`}>
      <a
        href={profiles.liweddings}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="LIWeddings.com Best of 2018, 2019, 2020, 2021, 2022, and 2023 (opens in a new tab)"
        className="flex max-w-xl flex-1 gap-2 sm:gap-4"
      >
        {liWeddingsYears.map((year) => (
          <Badge key={year} year={year} className="h-auto w-[14.5%] max-w-[84px]" />
        ))}
      </a>
      <ul className="space-y-1.5 text-sm leading-6 text-[var(--mb-ivory-soft)]">
        <li>LIWeddings.com Best of, 2018 to 2023</li>
        <li>The Knot Best of Weddings, 2016 and 2018 Pick</li>
        <li>WeddingWire Couples’ Choice Awards, 2017</li>
        <li className="text-[var(--mb-muted)]">Nominated: Bethpage Best of L.I., 2016</li>
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Packages                                                          */
/* ---------------------------------------------------------------- */

const packageAdds: Record<string, string[]> = {
  silver: ['Full sound system', '2 moving-head lights'],
  gold: ['Two 60" TVs', '60-picture montage', 'Zap photography'],
};

export function PackageCards({ testPrefix }: { testPrefix: string }) {
  const { openBuilder } = useSiteFunnels();
  return (
    <RevealGroup className="mt-12 grid gap-5 lg:grid-cols-3" stagger={0.08}>
      {packages.map((pack) => (
        <RevealItem as="article" key={pack.id} className="mb-card flex flex-col overflow-hidden">
          <Photo name={pack.photo} alt={`${pack.name} DJ package setup`} className="aspect-[2/1] w-full object-cover" />
          <div className="flex flex-1 flex-col p-6 sm:p-7">
            <h3 className="font-display text-3xl">{pack.name}</h3>
            <p className="mt-2 text-base leading-7 text-[var(--mb-muted)]">{pack.line}</p>
            <ul className="mb-7 mt-6 space-y-2.5">
              {pack.includes.map((item) => {
                const added = packageAdds[pack.id]?.includes(item);
                const Icon = added ? Plus : Check;
                return (
                  <li key={item} className={`flex gap-3 text-[15px] leading-6 ${added ? 'font-bold text-[var(--mb-champagne)]' : 'text-[var(--mb-ivory-soft)]'}`}>
                    <Icon size={17} className="mt-1 shrink-0 text-[var(--mb-champagne)]" aria-hidden />
                    {item}
                  </li>
                );
              })}
            </ul>
            <Button
              onClick={() => openBuilder({ source: 'service', serviceIds: ['entertainment'], note: `${pack.name} package` })}
              variant="outline"
              testId={`button-${testPrefix}-${pack.id}`}
              className="mt-auto w-full"
            >
              Get a price for {pack.id}
            </Button>
          </div>
        </RevealItem>
      ))}
    </RevealGroup>
  );
}

/* ---------------------------------------------------------------- */
/* Reviews                                                           */
/* ---------------------------------------------------------------- */

export function ReviewQuote({ name, full = false }: { name: string; full?: boolean }) {
  const review = reviews.find((r) => r.name === name);
  if (!review) return null;
  const isExcerpt = !full && review.short !== review.full;
  return (
    <figure className="mb-card flex h-full flex-col p-6 sm:p-8">
      <blockquote className={full ? 'text-base leading-7 text-[var(--mb-ivory-soft)]' : 'font-display text-2xl leading-snug'}>
        “{isExcerpt && /^[a-z]/.test(review.short) ? '…' : ''}
        {full ? review.full : review.short}”
      </blockquote>
      <figcaption className="mt-auto pt-6">
        <span className="block font-bold">{review.name}</span>
        <span className="text-sm text-[var(--mb-muted)]">{review.detail}</span>
      </figcaption>
    </figure>
  );
}

function VideoCard({ video }: { video: (typeof videoTestimonials)[number] }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure className="mb-card overflow-hidden">
      <div className="relative aspect-video bg-[var(--mb-charcoal)]">
        {playing ? (
          <video data-testid={`video-${video.id}`} className="h-full w-full object-cover" controls autoPlay playsInline poster={video.poster}>
            <source src={video.src} type="video/mp4" />
          </video>
        ) : (
          <button
            type="button"
            data-testid={`button-play-${video.id}`}
            onClick={() => setPlaying(true)}
            aria-label={`Play ${video.names}’s video, ${video.length}, with sound`}
            className="group absolute inset-0 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--mb-champagne)]"
          >
            <img src={video.poster} alt="" width={1280} height={720} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[var(--mb-champagne)] text-[var(--mb-ink)] shadow-2xl transition-transform group-hover:scale-110">
              <Play size={26} fill="currentColor" className="ml-1" aria-hidden />
            </span>
          </button>
        )}
      </div>
      <figcaption className="flex flex-col gap-x-4 px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:px-6">
        <span className="font-display text-2xl">{video.names}</span>
        <span className="text-sm text-[var(--mb-muted)]">{video.detail}</span>
      </figcaption>
    </figure>
  );
}

export function VideoTestimonials() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {videoTestimonials.map((video) => (
        <Reveal key={video.id}>
          <VideoCard video={video} />
        </Reveal>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Questions                                                         */
/* ---------------------------------------------------------------- */

export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="divide-y divide-[var(--mb-line-strong)] border-y border-[var(--mb-line-strong)]">
      {items.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 text-lg font-bold leading-7 text-[var(--mb-ivory)] hover:text-[var(--mb-champagne)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mb-champagne)] [&::-webkit-details-marker]:hidden">
            {item.q}
            <ChevronDown size={20} className="shrink-0 text-[var(--mb-champagne)] transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="max-w-2xl pb-6 text-base leading-7 text-[var(--mb-muted)]">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

export function FaqSection({ questions, title = 'Good to know' }: { questions: string[]; title?: string }) {
  const items = questions.map((q) => faqs.find((faq) => faq.q === q)).filter((faq): faq is Faq => Boolean(faq));
  return (
    <section className={sectionClass}>
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <SectionEyebrow>Common questions</SectionEyebrow>
          <h2 className="mt-5 font-display text-4xl leading-none sm:text-5xl">{title}</h2>
          <TextLink href="/contact#questions" className="mt-5">
            See every answer
          </TextLink>
        </div>
        <FaqList items={items} />
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- */
/* Last ask on every page                                            */
/* ---------------------------------------------------------------- */

export function FinalCta({
  title = 'Is your date open?',
  text = 'Popular dates can book a year ahead. Send us yours and we’ll check the calendar. An inquiry does not hold the date. A signed contract and deposit do.',
  testPrefix = 'footer',
}: {
  title?: string;
  text?: string;
  testPrefix?: string;
}) {
  const { openBuilder, openDate } = useSiteFunnels();
  return (
    <section className="bg-[var(--mb-champagne)] px-5 py-20 text-[var(--mb-ink)] sm:px-8 lg:px-12 lg:py-24">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-10 lg:flex-row lg:items-end">
        <div>
          <h2 className="max-w-2xl text-balance font-display text-5xl leading-none sm:text-7xl">{title}</h2>
          <p className="mt-5 max-w-lg text-base leading-7 text-[var(--mb-ink)]/80">{text}</p>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={openDate} variant="dark" testId={`button-${testPrefix}-date`} showArrow={false} className="!bg-[var(--mb-ink)] !text-[var(--mb-ivory)] hover:!bg-[var(--mb-charcoal)]">
              Check my date
              <CalendarDays size={15} aria-hidden />
            </Button>
            <Button onClick={() => openBuilder()} variant="ghost" testId={`button-${testPrefix}-build`} className="!border-[var(--mb-ink)]/40 !text-[var(--mb-ink)] hover:!border-[var(--mb-ink)] hover:!bg-transparent hover:!text-[var(--mb-ink)]">
              Build my event
            </Button>
          </div>
          <a href={`tel:${brand.phoneTel}`} className="inline-flex min-h-11 items-center gap-2 text-base font-bold underline decoration-[var(--mb-ink)]/30 underline-offset-4 hover:decoration-[var(--mb-ink)]">
            <Phone size={16} aria-hidden />
            Or call {brand.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
