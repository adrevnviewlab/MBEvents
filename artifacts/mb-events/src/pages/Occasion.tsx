import type { EventTypeValue, OccasionCopy } from '@/lib/content';
import { AwardsStrip, FaqSection, FinalCta, Photo, ReviewQuote, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { Reveal } from '@/components/site/motion';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button, SectionEyebrow, TextLink } from '@/components/site/ui';

/** Shared page for every type of event. */
export function OccasionPage({
  copy,
  eventType,
  testId,
  awards = false,
}: {
  copy: OccasionCopy;
  eventType: EventTypeValue;
  testId: string;
  awards?: boolean;
}) {
  const { openBuilder, openDate } = useSiteFunnels();
  const [hero, second, third] = copy.photos;
  return (
    <>
      <PageHero eyebrow={copy.eyebrow} title={copy.title} accent={copy.accent} subtitle={copy.lead} film={copy.film} photo={hero}>
        <Button onClick={() => openBuilder({ selectedType: eventType })} variant="red" testId={`button-${testId}-build`}>
          Build my event
        </Button>
        <Button onClick={openDate} variant="outline" testId={`button-${testId}-date`} showArrow={false}>
          Check my date
        </Button>
      </PageHero>

      {awards && (
        <section className="border-y border-[var(--mb-line)] px-5 py-10 text-[var(--mb-ivory)] sm:px-8 lg:px-12">
          <AwardsStrip className="mx-auto max-w-7xl" />
        </section>
      )}

      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
          <div>
            <h2 className="text-balance font-display text-4xl leading-[1.02] sm:text-5xl">{copy.heading}</h2>
            {copy.body.map((paragraph) => (
              <p key={paragraph} className="mt-5 max-w-xl text-lg leading-8 text-[var(--mb-muted)]">
                {paragraph}
              </p>
            ))}
            <ul className="mt-8 divide-y divide-[var(--mb-line-strong)] border-y border-[var(--mb-line-strong)]">
              {copy.bullets.map((bullet) => (
                <li key={bullet} className="py-3 text-base font-bold">
                  {bullet}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-x-8">
              <TextLink href="/packages">DJ packages</TextLink>
              <TextLink href="/photo-booths">Photo booths</TextLink>
              <TextLink href="/services#floors-stages">LED floors</TextLink>
            </div>
          </div>
          <Reveal className="grid gap-4">
            <Photo name={second} sizes="(min-width: 1024px) 46vw, 92vw" className="aspect-[3/2] w-full rounded-2xl object-cover object-[50%_32%]" />
            <Photo name={third} sizes="(min-width: 1024px) 46vw, 92vw" className="aspect-[3/2] w-full rounded-2xl object-cover object-[50%_32%]" />
          </Reveal>
        </div>
      </section>

      {copy.reviewers && (
        <section className={sectionClass}>
          <div className="mx-auto max-w-7xl">
            <SectionEyebrow>In their words</SectionEyebrow>
            <div className={`mt-8 grid gap-5 ${copy.reviewers.length > 1 ? 'lg:grid-cols-3' : 'max-w-3xl'}`}>
              {copy.reviewers.map((name) => (
                <ReviewQuote key={name} name={name} />
              ))}
            </div>
            <TextLink href="/reviews" className="mt-5">
              Read every review
            </TextLink>
          </div>
        </section>
      )}

      <FaqSection questions={copy.faqs} />
      <FinalCta testPrefix={`${testId}-final`} />
    </>
  );
}
