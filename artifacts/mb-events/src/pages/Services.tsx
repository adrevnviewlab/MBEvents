import { serviceCategories } from '@/lib/content';
import { FinalCta, Photo, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button, TextLink } from '@/components/site/ui';

export function ServicesPage() {
  const { openBuilder } = useSiteFunnels();
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Everything the room needs,"
        accent="from one team."
        subtitle="Book one thing or all of it. The same crew sets it up, runs it, and packs it away."
        photo="chandelier-setup"
        photoAlt="White light-up DJ booth and curved steps under a crystal chandelier"
      />
      <nav aria-label="Services on this page" className="px-5 pt-8 sm:px-8 lg:px-12">
        <ul className="no-scrollbar -mx-5 flex max-w-7xl gap-2 overflow-x-auto px-5 sm:mx-auto sm:flex-wrap sm:px-0">
          {serviceCategories.map((cat) => (
            <li key={cat.id}>
              <a href={`#${cat.id}`} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border border-[var(--mb-line-strong)] px-4 text-sm font-bold text-[var(--mb-ivory)] hover:border-[var(--mb-champagne)] hover:text-[var(--mb-champagne)]">
                {cat.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <section className={sectionClass}>
        <div className="mx-auto max-w-7xl space-y-16 lg:space-y-24">
          {serviceCategories.map((cat, i) => (
            <article key={cat.id} id={cat.id} className="grid scroll-mt-24 gap-7 lg:grid-cols-2 lg:items-center lg:gap-16">
              <Photo
                name={cat.photo}
                sizes="(min-width: 1024px) 46vw, 92vw"
                className={`aspect-[4/3] w-full rounded-2xl object-cover ${i % 2 ? 'lg:order-2' : ''}`}
              />
              <div>
                <h2 className="font-display text-4xl leading-none sm:text-5xl">{cat.title}</h2>
                <p className="mt-5 max-w-xl text-lg leading-8 text-[var(--mb-muted)]">{cat.detail}</p>
                <ul className="mt-6 grid grid-cols-2 gap-x-5 gap-y-1 text-[15px] font-bold sm:gap-x-8 sm:text-base">
                  {cat.items.map((item) => (
                    <li key={item} className="border-b border-[var(--mb-line)] py-2">
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
                  <Button onClick={() => openBuilder({ source: 'service', serviceIds: [cat.id] })} variant="outline" testId={`button-service-build-${cat.id}`}>
                    Add to my event
                  </Button>
                  {cat.href && <TextLink href={cat.href}>{cat.id === 'entertainment' ? 'See DJ packages' : 'See every booth'}</TextLink>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <FinalCta testPrefix="services-final" />
    </>
  );
}
