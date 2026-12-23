import { affiliates } from '@/lib/content';
import { useDirectory } from '@/lib/directory';
import { FinalCta, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button, TextLink } from '@/components/site/ui';

export function PartnersPage() {
  const { openBuilder } = useSiteFunnels();
  const live = useDirectory('partners');
  return (
    <>
      <PageHero
        eyebrow="Partners"
        title="People we"
        accent="work with."
        subtitle="Need a photographer, a video team, or a place to hold it? Start with these."
        photo="mirror-booth-couple"
        photoAlt="Couple standing beside a mirror photo booth"
      />
      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto max-w-7xl">
          <h2 className="font-display text-4xl sm:text-5xl">Our affiliates</h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {affiliates.map((partner) => (
              <article key={partner.name} className="mb-card flex flex-col p-6 sm:p-8">
                <p className="text-[15px] font-bold text-[var(--mb-champagne)]">{partner.category}</p>
                <h3 className="mt-2 font-display text-3xl leading-tight">{partner.name}</h3>
                <p className="mt-4 text-base leading-7 text-[var(--mb-ivory-soft)]">{partner.area}</p>
                <p className="mb-5 text-base leading-7 text-[var(--mb-muted)]">{partner.text}</p>
                <div className="mt-auto">
                  {partner.href ? (
                    <TextLink href={partner.href}>{partner.linkLabel}</TextLink>
                  ) : (
                    <button
                      type="button"
                      data-testid="button-partner-ask"
                      onClick={() => openBuilder({ source: 'service', serviceIds: ['photography-video'], note: `Asked about ${partner.name} (${partner.category})` })}
                      className="min-h-11 text-xs font-extrabold uppercase tracking-[.12em] text-[var(--mb-champagne)] hover:text-[var(--mb-ivory)]"
                    >
                      Ask us
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {live.length > 0 && (
            <div className="mt-20">
              <h2 className="font-display text-4xl sm:text-5xl">More partners</h2>
              <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {live.map((partner) => (
                  <article key={partner.id} className="mb-card flex flex-col overflow-hidden">
                    {partner.photos[0] && <img src={partner.photos[0].url} alt="" className="aspect-[3/2] w-full object-cover" loading="lazy" />}
                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-[15px] font-bold text-[var(--mb-champagne)]">
                        {partner.category}
                        {partner.verified && ' · MB Verified'}
                      </p>
                      <h3 className="mt-2 font-display text-3xl">{partner.name}</h3>
                      <p className="mt-2 text-base leading-7 text-[var(--mb-muted)]">{partner.description}</p>
                      <p className="mb-6 mt-2 text-[15px] text-[var(--mb-ivory-soft)]">{partner.area}</p>
                      <Button
                        onClick={() => openBuilder({ source: 'service', vendorId: partner.id, note: `Quote request: ${partner.name} (${partner.category})` })}
                        variant="outline"
                        testId={`button-partner-${partner.id}`}
                        className="mt-auto self-start"
                      >
                        Request quote
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
              <p className="mt-8 text-[15px] leading-6 text-[var(--mb-muted)]">MB Verified means we have worked with or vetted this partner. It is not a legal, safety, or quality guarantee.</p>
            </div>
          )}
        </div>
      </section>
      <FinalCta testPrefix="partners-final" />
    </>
  );
}
