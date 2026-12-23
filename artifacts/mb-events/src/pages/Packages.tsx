import { serviceCategories } from '@/lib/content';
import { FaqSection, FinalCta, PackageCards, Photo, SectionHeading, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { SpringCard } from '@/components/site/motion';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button } from '@/components/site/ui';

const extras = serviceCategories.filter((cat) => cat.id !== 'entertainment' && cat.id !== 'event-planning');

export function PackagesPage() {
  const { openDate } = useSiteFunnels();
  return (
    <>
      <PageHero
        eyebrow="DJ packages"
        title="Basic, Silver,"
        accent="or Gold."
        subtitle="Every package comes with a DJ, an MC, 5½ hours, and an online planner for your songs and timeline. Setup and breakdown are free."
        photo="dj-booth-white"
        photoAlt="White DJ booth with light columns and moving lights, washed in blue"
      >
        <Button onClick={openDate} variant="red" testId="button-packages-date">
          Check my date
        </Button>
      </PageHero>
      <section className="px-5 pb-20 pt-10 text-[var(--mb-ivory)] sm:px-8 lg:px-12 lg:pb-28 lg:pt-14">
        <div className="mx-auto max-w-7xl">
          <h2 className="sr-only">Compare the packages</h2>
          <p className="max-w-2xl text-base leading-7 text-[var(--mb-muted)]">
            A gold plus sign marks what each package adds over the one before it.
          </p>
          <PackageCards testPrefix="package" />
          <p className="mt-8 max-w-2xl text-base leading-7 text-[var(--mb-muted)]">
            Your price depends on the type of event, the hours, the guest count, and the extras you choose. Tell us those and we’ll give you a number.
          </p>
        </div>
      </section>
      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Add to any package" title="Then make it" accent="yours." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {extras.map((cat) => (
              <SpringCard key={cat.id} href={cat.href ?? `/services#${cat.id}`} label={cat.title} className="overflow-hidden">
                <Photo name={cat.photo} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="aspect-[3/2] w-full object-cover" />
                <div className="p-5">
                  <h3 className="font-display text-2xl">{cat.title}</h3>
                  <p className="mt-1 text-[15px] leading-6 text-[var(--mb-muted)]">{cat.tagline}</p>
                </div>
              </SpringCard>
            ))}
          </div>
        </div>
      </section>
      <FaqSection
        title="Price, deposit, and the fine print"
        questions={['How do you work out the price?', 'Do you need a contract and deposit?', 'How early should I book?', 'Can we choose the music?', 'Do you bring backup equipment?']}
      />
      <FinalCta testPrefix="packages-final" />
    </>
  );
}
