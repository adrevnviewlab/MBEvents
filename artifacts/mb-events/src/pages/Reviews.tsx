import { brand, profiles, reviews } from '@/lib/content';
import { Awards, FinalCta, Ratings, ReviewQuote, SectionHeading, VideoTestimonials, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { TextLink } from '@/components/site/ui';

export function ReviewsPage() {
  return (
    <>
      <PageHero
        eyebrow="Reviews & awards"
        title="What they said"
        accent="after the last song."
        subtitle={`${reviews.length} reviews from couples and families, two of them on video. Their words, not ours.`}
        film="rob-krista"
      />
      <section className={sectionClass}>
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Star ratings" title="Five stars on every site" accent="that lists us." text="We can’t edit a word on any of these sites. Open any box to read the reviews where they were posted." />
          <Ratings className="mt-12" />
        </div>
      </section>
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
          <SectionHeading eyebrow="In writing" title="Every word" accent="is theirs." text="Copied exactly as they were written. Under each one is the site it was posted on, so you can check it." />
          <div className="mt-12 columns-1 gap-5 md:columns-2 lg:columns-3">
            {reviews.map((review) => (
              <div key={review.name} className="mb-5 break-inside-avoid">
                <ReviewQuote name={review.name} full />
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-2xl text-base leading-7 text-[var(--mb-muted)]">Want to talk to someone who booked us? Call {brand.phone} and ask for references. We’ll put you in contact with past clients.</p>
          <div className="mt-10 rounded-2xl border border-[var(--mb-line-strong)] p-6 sm:p-8">
            <h3 className="font-display text-3xl">Booked us before? Tell the next family.</h3>
            <p className="mt-2 max-w-xl text-base leading-7 text-[var(--mb-muted)]">A few lines from you help the next couple choose. Pick the site you already use.</p>
            <div className="mt-3 flex flex-wrap gap-x-8">
              <TextLink href={profiles.google}>Review us on Google</TextLink>
              <TextLink href={profiles.theknot}>The Knot</TextLink>
              <TextLink href={profiles.weddingwire}>WeddingWire</TextLink>
              <TextLink href={profiles.liweddings}>LIWeddings.com</TextLink>
            </div>
          </div>
        </div>
      </section>
      <Awards />
      <FinalCta testPrefix="reviews-final" />
    </>
  );
}
