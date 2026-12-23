import { areas, brand } from '@/lib/content';
import { FaqSection, FinalCta } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button } from '@/components/site/ui';

export function AreasPage() {
  const { openDate } = useSiteFunnels();
  return (
    <>
      <PageHero
        eyebrow="Areas we serve"
        title="Based in Wantagh."
        accent="We come to you."
        subtitle="We work across Nassau and Suffolk, the five boroughs, Westchester, and the rest of the Tri-State area. We also travel farther, including out of the country."
        photo="led-floor-patio"
        photoAlt="LED dance floor in red, blue, and yellow on a brick patio"
      >
        <Button onClick={openDate} variant="red" testId="button-areas-date">
          Check my date
        </Button>
      </PageHero>
      <section className="px-5 pb-20 pt-10 text-[var(--mb-ivory)] sm:px-8 lg:px-12 lg:pb-28 lg:pt-14">
        <div className="mx-auto max-w-7xl space-y-14">
          {areas.map((area) => (
            <div key={area.county}>
              <h2 className="font-display text-4xl sm:text-5xl">{area.county}</h2>
              <ul className="mt-6 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-5">
                {area.towns.map((town) => (
                  <li key={town} className="border-b border-[var(--mb-line)] py-3 text-base">
                    {town}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="max-w-2xl text-lg leading-8 text-[var(--mb-muted)]">
            Don’t see your town? Call{' '}
            <a href={`tel:${brand.phoneTel}`} className="font-bold text-[var(--mb-ivory)] underline underline-offset-4 hover:text-[var(--mb-champagne)]">
              {brand.phone}
            </a>{' '}
            and ask.
          </p>
        </div>
      </section>
      <FaqSection questions={['How far will you travel?', 'How early should I book?', 'How do you work out the price?']} />
      <FinalCta testPrefix="areas-final" />
    </>
  );
}
