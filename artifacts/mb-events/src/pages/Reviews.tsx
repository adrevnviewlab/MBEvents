import { brand, profiles, reviews } from '@/lib/content';
import { Awards, FinalCta, ReviewQuote, SectionHeading, VideoTestimonials, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { TextLink } from '@/components/site/ui';

export function ReviewsPage() {
  return (
    <>
      <PageHero
        eyebrow="Reviews & awards"
        title="What they said"
        accent="after the last song."
        subtitle="Two couples on video, and notes from families we’ve worked with. Their words, not ours."
        photo="dance-crowd"
        photoAlt="Guests dancing with their hands up in a pink-lit ballroom"
      />
      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="On video" title="Straight from" accent="the dance floor." />
          <div className="mt-12">
            <VideoTestimonials />
          </div>
        </div>
      </section>
      <section className={sectionClass}>
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="In writing" title="Every word" accent="is theirs." />
          <div className="mt-12 columns-1 gap-5 md:columns-2 lg:columns-3">
            {reviews.map((review) => (
              <div key={review.name} className="mb-5 break-inside-avoid">
                <ReviewQuote name={review.name} full />
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-2xl text-base leading-7 text-[var(--mb-muted)]">Want to talk to someone who booked us? Call {brand.phone} and ask for references. We’ll put you in contact with past clients.</p>
          <div className="mt-2 flex flex-wrap gap-x-8">
            <TextLink href={profiles.liweddings}>LIWeddings.com</TextLink>
            <TextLink href={profiles.theknot}>The Knot</TextLink>
            <TextLink href={profiles.weddingwire}>WeddingWire</TextLink>
          </div>
        </div>
      </section>
      <Awards />
      <FinalCta testPrefix="reviews-final" />
    </>
  );
}
