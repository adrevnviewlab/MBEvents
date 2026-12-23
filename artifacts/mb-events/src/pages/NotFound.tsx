import { PageHero } from '@/components/site/Layout';
import { LinkButton } from '@/components/site/ui';

export function NotFoundPage() {
  return (
    <PageHero eyebrow="Page not found" title="That room isn’t here." subtitle="The page may have moved. Everything we do is one tap from the home page." photo="led-floor-stars">
      <LinkButton href="/" testId="link-not-found-home" variant="gold">
        Go to the home page
      </LinkButton>
      <LinkButton href="/contact">Contact us</LinkButton>
    </PageHero>
  );
}
