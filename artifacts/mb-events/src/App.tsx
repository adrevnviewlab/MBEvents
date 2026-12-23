import { useEffect, useRef } from 'react';
import { Redirect, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Home } from '@/components/site/Home';
import { SiteShell } from '@/components/site/Layout';
import { AboutPage } from '@/pages/About';
import { AreasPage } from '@/pages/Areas';
import { BirthdayPage } from '@/pages/Birthday';
import { ContactPage } from '@/pages/Contact';
import { CorporatePage } from '@/pages/Corporate';
import { ExperiencesPage } from '@/pages/Experiences';
import { GalleryPage } from '@/pages/Gallery';
import { MitzvahPage } from '@/pages/Mitzvah';
import { NotFoundPage } from '@/pages/NotFound';
import { PackagesPage } from '@/pages/Packages';
import { PartnersPage } from '@/pages/Partners';
import { PhotoBoothsPage } from '@/pages/PhotoBooths';
import { PrivacyPage } from '@/pages/Privacy';
import { PrivatePartyPage } from '@/pages/PrivateParty';
import { QuincePage } from '@/pages/Quince';
import { ReviewsPage } from '@/pages/Reviews';
import { SchoolPage } from '@/pages/School';
import { ServicesPage } from '@/pages/Services';
import { Sweet16Page } from '@/pages/Sweet16';
import { VenuesPage } from '@/pages/Venues';
import { WeddingsPage } from '@/pages/Weddings';
import { pageFor } from '@/lib/pages';
import { applyHead } from '@/lib/seo';

/** On each page change: right title, and start at the top (or at the #section in the link). */
function PageChange() {
  const [location] = useLocation();
  const first = useRef(true);
  const usedBackButton = useRef(false);

  useEffect(() => {
    const onPop = () => {
      usedBackButton.current = true;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    applyHead(pageFor(location));
    const wasFirst = first.current;
    const wentBack = usedBackButton.current;
    first.current = false;
    usedBackButton.current = false;
    const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
    if (target) target.scrollIntoView({ behavior: 'instant' });
    else if (!wasFirst && !wentBack) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location]);

  return null;
}

function Pages() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/services" component={ServicesPage} />
      <Route path="/packages" component={PackagesPage} />
      <Route path="/photo-booths" component={PhotoBoothsPage} />
      <Route path="/gallery" component={GalleryPage} />
      <Route path="/reviews" component={ReviewsPage} />
      <Route path="/experiences" component={ExperiencesPage} />
      <Route path="/weddings" component={WeddingsPage} />
      <Route path="/sweet-16" component={Sweet16Page} />
      <Route path="/quinceanera" component={QuincePage} />
      <Route path="/mitzvah" component={MitzvahPage} />
      <Route path="/corporate" component={CorporatePage} />
      <Route path="/birthday" component={BirthdayPage} />
      <Route path="/school" component={SchoolPage} />
      <Route path="/private-party" component={PrivatePartyPage} />
      <Route path="/venues" component={VenuesPage} />
      <Route path="/partners" component={PartnersPage} />
      <Route path="/about" component={AboutPage} />
      <Route path="/areas" component={AreasPage} />
      <Route path="/contact" component={ContactPage} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/portfolio"><Redirect to="/gallery" replace /></Route>
      <Route path="/stories/rob-krista"><Redirect to="/reviews" replace /></Route>
      <Route component={NotFoundPage} />
    </Switch>
  );
}

/** `ssrPath` is only set while the pages are being pre-built. */
export default function App({ ssrPath }: { ssrPath?: string }) {
  return (
    <ErrorBoundary>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')} ssrPath={ssrPath}>
        <PageChange />
        <SiteShell>
          <Pages />
        </SiteShell>
      </WouterRouter>
    </ErrorBoundary>
  );
}
