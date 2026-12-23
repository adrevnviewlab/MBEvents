import { ArrowRight, CalendarDays, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { R, brand, eventTypes, experiences, gallery, serviceCategories } from '@/lib/content';
import type { PhotoName } from '@/lib/photos';
import {
  Awards,
  FinalCta,
  PackageCards,
  Photo,
  ReviewQuote,
  SectionHeading,
  VideoTestimonials,
  sectionClass,
} from '@/components/site/blocks';
import { Reveal, RevealGroup, RevealItem, SpringCard } from '@/components/site/motion';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button, LinkButton, TextLink } from '@/components/site/ui';

/** Wide photo for computers, tall photo for phones. */
const heroSlides = [
  { wide: 'hero-crowd', tall: 'hero-cloud' },
  { wide: 'hero-red', tall: 'hero-stage' },
  { wide: 'hero-chandelier', tall: 'hero-screen' },
];

function HeroPhotos() {
  // The first photo loads with the page. The others wait until it is ready.
  const [rest, setRest] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setRest(true), 1500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {heroSlides.slice(0, rest ? 3 : 1).map((slide, i) => (
        <picture key={slide.wide} className={`absolute inset-0 ${i ? `hero-slide-${i + 1}` : ''}`}>
          <source media="(max-aspect-ratio: 1/1)" srcSet={`${R}${slide.tall}.webp`} />
          <img src={`${R}${slide.wide}.webp`} alt="" fetchPriority={i ? 'low' : 'high'} className="h-full w-full object-cover" />
        </picture>
      ))}
      <div className="hero-veil absolute inset-0" />
    </div>
  );
}

function Hero() {
  const { openBuilder, openDate } = useSiteFunnels();
  return (
    <section className="relative min-h-[100svh] text-[var(--mb-ivory)]">
      <HeroPhotos />
      <div className="relative mx-auto flex min-h-[100svh] max-w-[86rem] items-end px-5 pb-28 pt-32 sm:px-8 sm:pb-28 lg:px-12 xl:pb-20">
        <div className="max-w-3xl animate-rise">
          <p className="text-sm font-bold text-[var(--mb-ivory)] sm:text-base">Long Island DJ, lighting & event production</p>
          <h1 className="mt-4 font-display text-[clamp(3.6rem,9vw,7.5rem)] leading-[.88] tracking-[-.03em]">
            Your event
            <br />
            <em className="text-[var(--mb-champagne)]">starts here.</em>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-[var(--mb-ivory)]">
            DJ, MC, lighting, LED dance floors, and photo booths for weddings, Sweet 16s, mitzvahs, and parties.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button onClick={() => openBuilder()} variant="red" testId="button-hero-build">
              Build my event
            </Button>
            <Button onClick={openDate} variant="outline" testId="button-hero-date" showArrow={false}>
              Check my date
              <CalendarDays size={15} aria-hidden />
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <a href="#awards" data-testid="link-hero-awards" className="flex items-center gap-3 text-sm leading-5 hover:text-[var(--mb-champagne)]">
              <img src={`${R}liweddings-2023.webp`} width={360} height={391} alt="" className="h-14 w-auto" />
              <span>
                <strong className="block">LIWeddings.com Best of</strong>
                Six years in a row, 2018 to 2023
              </span>
            </a>
            <a href={`tel:${brand.phoneTel}`} className="hidden min-h-11 items-center gap-2 text-sm font-bold hover:text-[var(--mb-champagne)] sm:inline-flex">
              <Phone size={16} className="text-[var(--mb-champagne)]" aria-hidden />
              {brand.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  const items = [...eventTypes.filter((t) => t.value !== 'Other').map((t) => t.label), 'LED dance floors', 'Uplighting', 'Photo booths', '3D rooms', 'Lounge & LED bars'];
  return (
    <div className="overflow-hidden bg-[var(--mb-champagne)] py-3.5 text-[var(--mb-ink)]" aria-hidden="true">
      <div className="marquee-track flex w-max items-center whitespace-nowrap">
        {[...items, ...items].map((item, i) => (
          <span key={i} className="flex items-center gap-9 pr-9 text-sm font-extrabold">
            {item}
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--mb-ink)]/50" />
          </span>
        ))}
      </div>
    </div>
  );
}

function EventTypes() {
  const { openBuilder } = useSiteFunnels();
  return (
    <section id="events" className={sectionClass}>
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="What are you celebrating?" title="Find your kind of" accent="night." text="Pick your event to see how we set it up, with photos from our own jobs." />
        <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {eventTypes.map((type, i) => (
            <SpringCard
              key={type.value}
              testId={`card-event-${i}`}
              label={type.label}
              {...(type.value === 'Other' ? { onClick: () => openBuilder({ selectedType: type.value }) } : { href: type.href })}
              className={`overflow-hidden ${i === 0 ? 'col-span-2 row-span-2 min-h-[380px] lg:min-h-[560px]' : 'min-h-[210px] sm:min-h-[272px]'}`}
            >
              <Photo
                name={type.photo}
                sizes={i === 0 ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--mb-ink)] via-[var(--mb-ink)]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <h3 className={`font-display leading-tight ${i === 0 ? 'text-4xl sm:text-5xl' : 'text-xl sm:text-2xl'}`}>{type.label}</h3>
                <p className={`mt-1 text-sm leading-5 text-white/85 ${i === 0 ? '' : 'hidden sm:block'}`}>{type.blurb}</p>
              </div>
            </SpringCard>
          ))}
        </div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section id="services" className={`mb-band-soft ${sectionClass}`}>
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="What we bring" title="One team for the" accent="whole room." text="Book just the DJ, or the DJ, lights, floor, lounge, and photo booth together." />
        <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {serviceCategories.map((cat) => (
            <SpringCard key={cat.id} testId={`card-service-${cat.id}`} label={cat.title} href={cat.href ?? `/services#${cat.id}`} className="overflow-hidden">
              <Photo name={cat.photo} sizes="(min-width: 1024px) 25vw, 50vw" className="aspect-[4/3] w-full object-cover" />
              <div className="p-4 sm:p-5">
                <h3 className="flex items-center justify-between gap-3 font-display text-xl leading-tight sm:text-2xl">
                  {cat.title}
                  <ArrowRight size={18} className="hidden shrink-0 text-[var(--mb-champagne)] transition-transform group-hover:translate-x-1 sm:block" aria-hidden />
                </h3>
                <p className="mt-2 text-sm leading-5 text-[var(--mb-muted)] sm:text-[15px] sm:leading-6">{cat.tagline}</p>
              </div>
            </SpringCard>
          ))}
        </div>
      </div>
    </section>
  );
}

function Experiences() {
  const { openBuilder } = useSiteFunnels();
  return (
    <section id="experiences" className={sectionClass}>
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="Not sure what you need?" title="Start with a" accent="feeling." text="Three setups people ask for. Pick the closest one and we’ll shape it with you." />
        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {experiences.map((exp) => (
            <SpringCard key={exp.id} className="min-h-[430px] overflow-hidden">
              <Photo name={exp.photo} sizes="(min-width: 1024px) 33vw, 100vw" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--mb-ink)] via-[var(--mb-ink)]/45 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                <h3 className="font-display text-4xl">{exp.title}</h3>
                <p className="mt-2 max-w-xs text-base leading-6 text-white/85">{exp.tagline}</p>
                <button
                  type="button"
                  data-testid={`button-experience-${exp.id}`}
                  onClick={() => openBuilder({ source: 'experience', experienceId: exp.id })}
                  className="relative z-30 mt-3 inline-flex min-h-11 items-center gap-2 text-xs font-extrabold uppercase tracking-[.12em] text-[var(--mb-champagne)] hover:text-[var(--mb-ivory)]"
                >
                  Build this one <ArrowRight size={15} aria-hidden />
                </button>
              </div>
            </SpringCard>
          ))}
        </div>
      </div>
    </section>
  );
}

const previewPhotos: { name: PhotoName; wide?: boolean }[] = [
  { name: 'dance-crowd', wide: true },
  { name: 'led-robot' },
  { name: 'love-letters' },
  { name: 'led-floor-tent' },
  { name: 'father-daughter' },
  { name: 'chandelier-setup', wide: true },
];

function GalleryPreview() {
  return (
    <section id="gallery" className={`mb-band-soft ${sectionClass}`}>
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="Real events" title="Our rooms, our gear," accent="our guests." text="These photos are from MB Events jobs." />
        <div className="mt-12 grid auto-rows-[170px] grid-cols-2 gap-3 sm:auto-rows-[260px] lg:grid-cols-4 lg:gap-4">
          {previewPhotos.map(({ name, wide }) => {
            const item = gallery.find((g) => g.photo === name);
            return (
              <Reveal key={name} className={`overflow-hidden rounded-2xl ${wide ? 'col-span-2' : ''}`}>
                <Photo name={name} alt={item?.alt} sizes={wide ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'} className="h-full w-full object-cover" />
              </Reveal>
            );
          })}
        </div>
        <LinkButton href="/gallery" testId="link-gallery-all" className="mt-8">
          See all {gallery.length} photos
        </LinkButton>
      </div>
    </section>
  );
}

function Packages() {
  return (
    <section id="packages" className={sectionClass}>
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="DJ packages" title="Three ways to" accent="book the DJ." text="Every package comes with a DJ, an MC, and 5½ hours. Setup and breakdown are free." />
        <PackageCards testPrefix="home-package" />
        <TextLink href="/packages" className="mt-6">
          Compare packages and extras
        </TextLink>
      </div>
    </section>
  );
}

function Reviews() {
  return (
    <section id="reviews" className={`mb-band-soft ${sectionClass}`}>
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="Reviews" title="They said it" accent="better than we can." text="Two couples on video right after their weddings, and notes other families sent us." />
        <div className="mt-12">
          <VideoTestimonials />
        </div>
        <RevealGroup className="mt-5 grid gap-5 lg:grid-cols-3" stagger={0.08}>
          {['Kimberly', 'DeNae H', 'Brian & Rachel M.'].map((name) => (
            <RevealItem key={name}>
              <ReviewQuote name={name} />
            </RevealItem>
          ))}
        </RevealGroup>
        <LinkButton href="/reviews" testId="link-reviews-all" className="mt-8">
          Read every review
        </LinkButton>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    ['Tell us about it', 'The type of event, your date if you have one, and roughly how many guests.'],
    ['We check your date', 'We look at the calendar and get back to you. A signed contract and deposit reserve the date.'],
    ['We plan it together', 'We meet before the day. Your songs, timeline, and must-plays live in your online planner.'],
    ['You enjoy the night', 'We set up, run the music and every cue, and pack it all away after the last song.'],
  ];
  return (
    <section className={sectionClass}>
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow="How it works" title="From first call" accent="to last dance." />
        <RevealGroup className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4" stagger={0.08}>
          {steps.map(([title, text], i) => (
            <RevealItem as="article" key={title} className="border-t border-[var(--mb-champagne)]/60 pt-5">
              <p className="font-display text-4xl text-[var(--mb-champagne)]">{i + 1}</p>
              <h3 className="mt-3 text-xl font-bold">{title}</h3>
              <p className="mt-2 text-base leading-7 text-[var(--mb-muted)]">{text}</p>
            </RevealItem>
          ))}
        </RevealGroup>
        <div className="mt-14 flex flex-col gap-5 rounded-2xl border border-[var(--mb-line-strong)] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h3 className="font-display text-3xl">Already booked with us?</h3>
            <p className="mt-2 max-w-xl text-base leading-7 text-[var(--mb-muted)]">Your timeline, checklist, music, and messages are in your client planner.</p>
          </div>
          <a href="/planner" data-testid="link-home-planner" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-3 rounded-full border border-[var(--mb-glass-border)] px-6 text-[11px] font-extrabold uppercase tracking-[.16em] hover:border-[var(--mb-champagne)] hover:text-[var(--mb-champagne)]">
            Open my planner <ArrowRight size={15} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}

export function Home() {
  return (
    <>
      <Hero />
      <Marquee />
      <Awards />
      <EventTypes />
      <Services />
      <Experiences />
      <GalleryPreview />
      <Packages />
      <Reviews />
      <HowItWorks />
      <FinalCta />
    </>
  );
}
