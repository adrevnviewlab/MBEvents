import { affiliates } from '@/lib/content';
import type { PhotoName } from '@/lib/photos';
import { useDirectory } from '@/lib/directory';
import { FinalCta, Photo, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { SpringCard } from '@/components/site/motion';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button, TextLink } from '@/components/site/ui';

const home = affiliates[0];

const rooms: { photo: PhotoName; caption: string; alt: string }[] = [
  { photo: 'ballroom-red', caption: 'In a ballroom', alt: 'Red-lit ballroom with a light pattern across the dance floor' },
  { photo: 'led-floor-tent', caption: 'Under a tent', alt: 'LED dance floor under a white tent with chairs around it' },
  { photo: 'led-floor-patio', caption: 'On a patio', alt: 'LED dance floor on a brick patio' },
];

export function VenuesPage() {
  const { openBuilder } = useSiteFunnels();
  const live = useDirectory('venues');
  const needVenue = () => openBuilder({ source: 'venue_finder', note: 'Looking for a venue' });
  return (
    <>
      <PageHero
        eyebrow="Venues"
        title="Have a room?"
        accent="Need a room?"
        subtitle="We set up in ballrooms, restaurants, tents, and backyards. If you’re still looking, tell us your date and guest count and we’ll help."
        photo="chandelier-setup"
        photoAlt="White light-up DJ booth and curved steps under a crystal chandelier"
      >
        <Button onClick={needVenue} variant="red" testId="button-venues-page-finder">
          Help me find a venue
        </Button>
      </PageHero>
      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto max-w-7xl">
          <h2 className="font-display text-4xl sm:text-5xl">Rooms we’ve set up</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3 sm:gap-4">
            {rooms.map((room) => (
              <figure key={room.photo}>
                <Photo name={room.photo} alt={room.alt} sizes="(min-width: 640px) 31vw, 92vw" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                <figcaption className="mt-3 text-base font-bold">{room.caption}</figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-16 grid gap-6 rounded-2xl border border-[var(--mb-line-strong)] p-6 sm:p-9 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <p className="text-base font-bold text-[var(--mb-champagne)]">Our venue affiliate</p>
              <h2 className="mt-2 font-display text-4xl leading-none sm:text-5xl">{home.name}</h2>
              <p className="mt-4 text-lg leading-8 text-[var(--mb-ivory-soft)]">{home.area}</p>
            </div>
            <div>
              <p className="text-lg leading-8 text-[var(--mb-muted)]">{home.text} Book the room with them and the entertainment with us.</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2">
                <Button onClick={() => openBuilder({ source: 'venue_finder', venueName: 'Rocco Anthony’s, East Rockaway' })} variant="outline" testId="button-venue-rocco">
                  Plan my event here
                </Button>
                {home.href && <TextLink href={home.href}>{home.linkLabel}</TextLink>}
              </div>
            </div>
          </div>
          {live.length > 0 && (
            <div className="mt-20">
              <h2 className="font-display text-4xl sm:text-5xl">More rooms</h2>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {live.map((venue) => (
                  <SpringCard
                    key={venue.id}
                    label={`Plan my event at ${venue.name}`}
                    onClick={() => openBuilder({ source: 'venue_finder', venueName: venue.name, venueId: venue.id })}
                    className="overflow-hidden"
                  >
                    {venue.photos[0] && <img src={venue.photos[0].url} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover" />}
                    <div className="p-5">
                      <h3 className="font-display text-3xl leading-tight">{venue.name}</h3>
                      <p className="mt-1 text-[15px] text-[var(--mb-champagne)]">{venue.serviceArea || venue.area}</p>
                      {venue.capacity && <p className="mt-2 text-[15px] text-[var(--mb-muted)]">{venue.capacity} guests</p>}
                      {venue.description && <p className="mt-2 text-[15px] leading-6 text-[var(--mb-muted)]">{venue.description}</p>}
                    </div>
                  </SpringCard>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
      <FinalCta testPrefix="venues-final" />
    </>
  );
}
