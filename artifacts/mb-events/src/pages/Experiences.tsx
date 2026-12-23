import { experiences } from '@/lib/content';
import { FinalCta, Photo, sectionClass } from '@/components/site/blocks';
import { PageHero } from '@/components/site/Layout';
import { useSiteFunnels } from '@/components/site/site-funnels';
import { Button, TextLink } from '@/components/site/ui';

export function ExperiencesPage() {
  const { openBuilder } = useSiteFunnels();
  return (
    <>
      <PageHero
        eyebrow="Experiences"
        title="Pick the feeling."
        accent="We’ll build the night."
        subtitle="Three starting points. Choose the closest one and change anything you like."
        film="barn-dance"
        photo="led-floor-stars"
        photoAlt="LED dance floor in front of a stage with a starlight curtain"
      />
      <section className={`mb-band-soft ${sectionClass}`}>
        <div className="mx-auto max-w-7xl space-y-16 lg:space-y-24">
          {experiences.map((exp, i) => (
            <article key={exp.id} className="grid gap-7 lg:grid-cols-2 lg:items-center lg:gap-16">
              <Photo
                name={exp.id === 'nightclub' ? 'dance-crowd' : exp.photo}
                sizes="(min-width: 1024px) 46vw, 92vw"
                className={`aspect-[4/3] w-full rounded-2xl object-cover ${i % 2 ? 'lg:order-2' : ''}`}
              />
              <div>
                <h2 className="font-display text-4xl leading-none sm:text-5xl">{exp.title}</h2>
                <p className="mt-4 text-xl text-[var(--mb-champagne)]">{exp.tagline}</p>
                <p className="mt-4 max-w-lg text-lg leading-8 text-[var(--mb-muted)]">{exp.detail}</p>
                <ul className="mt-6 max-w-lg divide-y divide-[var(--mb-line-strong)] border-y border-[var(--mb-line-strong)]">
                  {exp.includes.map((item) => (
                    <li key={item} className="py-3 text-base font-bold">
                      {item}
                    </li>
                  ))}
                </ul>
                <Button onClick={() => openBuilder({ source: 'experience', experienceId: exp.id })} variant="red" testId={`button-get-experience-${exp.id}`} className="mt-8">
                  Build this one
                </Button>
              </div>
            </article>
          ))}
        </div>
        <div className="mx-auto mt-14 max-w-7xl">
          <TextLink href="/services">Or see each service on its own</TextLink>
        </div>
      </section>
      <FinalCta testPrefix="experiences-final" />
    </>
  );
}
