import { Check } from 'lucide-react';
import { boothFeatures, photoBooths } from '@/lib/content';
import { BoothFeature, FaqSection, FinalCta, Photo, SectionHeading, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { Reveal, RevealGroup, RevealItem } from '@/components/site/motion';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button } from '@/components/site/ui';

export function PhotoBoothsPage() {
  const { openBuilder, openDate } = useSiteFunnels();
  return (
    <>
      <PageHero
        eyebrow="Photo booths & 3D rooms"
        title="Something to take home"
        accent="besides the cake."
        subtitle="Six booths, an audio guest book, and custom 3D rooms. Prints for the guest book, and photos sent straight to your guests’ phones."
        photo="mirror-booth-group"
        photoAlt="Wedding party striking poses for a mirror booth photo"
      >
        <Button onClick={() => openBuilder({ source: 'service', serviceIds: ['photo-experiences'] })} variant="red" testId="button-booths-build">
          Add a booth to my event
        </Button>
        <Button onClick={openDate} variant="outline" testId="button-booths-date" showArrow={false}>
          Check my date
        </Button>
      </PageHero>
      <BoothFeature page />
      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Pick your booth" title="Eight ways to" accent="get the picture." />
          <RevealGroup className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {photoBooths.map((booth) => (
              <RevealItem as="article" key={booth.id} className="mb-card flex flex-col overflow-hidden">
                <Photo name={booth.photo} alt={`${booth.name} at an MB Events party`} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="aspect-[4/3] w-full object-cover" />
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-3xl">{booth.name}</h3>
                  <p className="mb-5 mt-2 text-base leading-7 text-[var(--mb-muted)]">{booth.text}</p>
                  <button
                    type="button"
                    data-testid={`button-booth-${booth.id}`}
                    onClick={() => openBuilder({ source: 'service', serviceIds: ['photo-experiences'], note: booth.name })}
                    className="mt-auto inline-flex min-h-11 items-center self-start text-[15px] font-bold text-[var(--mb-champagne)] hover:text-[var(--mb-ivory)]"
                  >
                    Ask about this one
                  </button>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>
      <section className={sectionClass}>
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
          <Reveal className="grid grid-cols-2 gap-4">
            <Photo name="booth-album" alt="Guest book with photo strips and handwritten notes" sizes="(min-width: 1024px) 46vw, 92vw" className="col-span-2 aspect-[16/10] w-full rounded-2xl object-cover" />
            <Photo name="room-3d-graffiti" alt="Walk-in photo room with pink graffiti walls and gold balloons" sizes="(min-width: 1024px) 23vw, 46vw" className="aspect-square w-full rounded-2xl object-cover" />
            <Photo name="mirror-booth" alt="Mirror photo booth lit up at an evening party" sizes="(min-width: 1024px) 23vw, 46vw" className="aspect-square w-full rounded-2xl object-cover" />
          </Reveal>
          <div>
            <h2 className="font-display text-4xl leading-[1.02] sm:text-5xl">On paper and on their phones.</h2>
            <p className="mt-5 max-w-xl text-lg leading-8 text-[var(--mb-muted)]">Tell us what matters most to you and we’ll match the booth to it.</p>
            <ul className="mt-7 space-y-3">
              {boothFeatures.map((feature) => (
                <li key={feature} className="flex gap-3 text-lg leading-7">
                  <Check size={20} className="mt-1 shrink-0 text-[var(--mb-champagne)]" aria-hidden />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <FaqSection questions={['How early should I book?', 'How do you work out the price?', 'How far will you travel?', 'Are you insured?']} />
      <FinalCta testPrefix="booths-final" />
    </>
  );
}
