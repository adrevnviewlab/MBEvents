import { brand } from '@/lib/content';
import { Awards, FinalCta, MeetMike, Photo, Ratings, SectionHeading, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { RevealGroup, RevealItem } from '@/components/site/motion';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button, TextLink } from '@/components/site/ui';

const promises = [
  ['We meet you first', 'Before your day, we sit down with you and go through the details: the announcements, the songs, the timing.'],
  ['We bring backup', 'Backup equipment comes with us to every event, just in case.'],
  ['We’re licensed and insured', 'Fully licensed and insured. Many venues ask for proof of insurance, and we have it.'],
  ['We don’t sell to your guests', 'We never advertise at your event or solicit the people you invited.'],
];

export function AboutPage() {
  const { openDate } = useSiteFunnels();
  return (
    <>
      <PageHero
        eyebrow="About us"
        title="We love music. We love people."
        accent="We love entertaining."
        subtitle={brand.about}
        photo="dance-crowd"
        photoAlt="Guests dancing with their hands up in a pink-lit ballroom"
      >
        <Button onClick={openDate} variant="red" testId="button-about-date">
          Check my date
        </Button>
      </PageHero>
      <MeetMike band={false} />
      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
          <figure>
            <Photo name="hora-lift" alt="Guests lifting a man on a chair during the hora at an MB Events party" sizes="(min-width: 1024px) 46vw, 92vw" className="aspect-[3/2] w-full rounded-2xl border border-[var(--mb-line-strong)] object-cover" />
            <figcaption className="mt-3 text-sm leading-6 text-[var(--mb-muted)]">The hora at an MB Events party.</figcaption>
          </figure>
          <div>
            <h2 className="font-display text-4xl leading-[1.02] sm:text-5xl">It’s about you, not about us.</h2>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[var(--mb-ivory-soft)]">{brand.goal}</p>
            <p className="mt-4 max-w-xl text-lg leading-8 text-[var(--mb-muted)]">
              Every event is different, so we adapt to yours and watch the small details the whole way through.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-8">
              <TextLink href="/services">What we do</TextLink>
              <TextLink href="/reviews">What clients say</TextLink>
            </div>
          </div>
        </div>
      </section>
      <section className={sectionClass}>
        <div className="mx-auto max-w-7xl">
          <h2 className="max-w-2xl font-display text-4xl leading-[1.02] sm:text-5xl">What you can count on.</h2>
          <RevealGroup className="mt-10 grid gap-x-12 gap-y-9 sm:grid-cols-2">
            {promises.map(([title, text]) => (
              <RevealItem key={title} className="border-t border-[var(--mb-champagne)]/60 pt-5">
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="mt-2 max-w-md text-base leading-7 text-[var(--mb-muted)]">{text}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>
      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Reviews" title="Five stars on every site" accent="that lists us." text="Open any box to read the reviews where they were posted." />
          <Ratings className="mt-12" />
        </div>
      </section>
      <Awards />
      <FinalCta testPrefix="about-final" />
    </>
  );
}
