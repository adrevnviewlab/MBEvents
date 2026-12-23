import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Menu, Phone, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { A, brand } from '@/lib/content';
import { BuildMyEventWizard, CheckMyDateModal, FindVenueModal } from '@/components/site/funnels';
import { AwardsStrip, Photo } from '@/components/site/blocks';
import { FunnelsContext, type BuilderOptions, type SiteFunnels } from '@/components/site/site-funnels';
import { Film, FilmToggle, type FilmName } from '@/components/site/film';
import { captureLeadAttribution } from '@/lib/leads';
import type { PhotoName } from '@/lib/photos';

export const navLinks = [
  { href: '/services', label: 'Services' },
  { href: '/packages', label: 'Packages' },
  { href: '/photo-booths', label: 'Photo Booths' },
  { href: '/gallery', label: 'Real Events' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/contact', label: 'Contact' },
];

const eventLinks = [
  { href: '/weddings', label: 'Weddings' },
  { href: '/sweet-16', label: 'Sweet 16s' },
  { href: '/quinceanera', label: 'Quinceañeras' },
  { href: '/mitzvah', label: 'Bar & Bat Mitzvahs' },
  { href: '/birthday', label: 'Birthdays' },
  { href: '/corporate', label: 'Corporate' },
  { href: '/school', label: 'School Events' },
  { href: '/private-party', label: 'Private Parties' },
];

const moreLinks = [
  { href: '/about', label: 'About Us' },
  { href: '/experiences', label: 'Experiences' },
  { href: '/venues', label: 'Venues' },
  { href: '/partners', label: 'Partners' },
  { href: '/areas', label: 'Areas We Serve' },
];

const testName = (label: string) => label.toLowerCase().replace(/\s+/g, '-');

const CTA_SPRING = { type: 'spring' as const, stiffness: 420, damping: 17, mass: 0.8 };

export function SiteHeader({ onDate }: { onDate: () => void }) {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [location] = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  const isCurrent = (href: string) => location === href || location.startsWith(`${href}/`);
  const mobileLink = (l: { href: string; label: string }, className: string) => (
    <Link
      key={l.href}
      href={l.href}
      data-testid={`link-mobile-${testName(l.label)}`}
      onClick={() => setMenu(false)}
      aria-current={isCurrent(l.href) ? 'page' : undefined}
      className={`${className} ${isCurrent(l.href) ? 'text-[var(--mb-champagne)]' : 'text-[var(--mb-ivory)]'} active:text-[var(--mb-champagne)]`}
    >
      {l.label}
    </Link>
  );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-500 ${
        menu
          ? 'border-white/12 bg-[var(--mb-ink)]'
          : scrolled
            ? 'border-white/12 bg-[var(--mb-ink)]/85 backdrop-blur-2xl'
            : 'border-transparent bg-gradient-to-b bg-no-repeat from-[var(--mb-ink)]/80 to-transparent'
      }`}
    >
      <div className={`mx-auto flex max-w-[86rem] items-center justify-between gap-6 px-5 transition-[padding] duration-500 sm:px-8 lg:px-12 ${scrolled ? 'py-3' : 'py-5'}`}>
        <Link data-testid="link-home-logo" href="/" className="flex shrink-0 items-center" onClick={() => setMenu(false)}>
          <img src={`${A}mb-events-logo.png`} width={392} height={57} alt={`${brand.name}, home`} className="h-8 w-auto sm:h-9" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 xl:flex">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              data-testid={`link-nav-${testName(l.label)}`}
              aria-current={isCurrent(l.href) ? 'page' : undefined}
              className={`whitespace-nowrap text-[13px] font-bold transition-colors hover:text-[var(--mb-champagne)] ${
                isCurrent(l.href) ? 'text-[var(--mb-champagne)]' : 'text-[var(--mb-ivory)]'
              }`}
            >
              {l.label}
            </Link>
          ))}
          <a href={`tel:${brand.phoneTel}`} data-testid="link-header-phone" className="whitespace-nowrap text-[13px] font-bold text-[var(--mb-ivory)] hover:text-[var(--mb-champagne)]">
            {brand.phone}
          </a>
          <motion.button
            data-testid="button-header-date"
            type="button"
            onClick={onDate}
            whileHover={{ y: -2, scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            transition={CTA_SPRING}
            className="whitespace-nowrap rounded-full bg-[var(--mb-champagne)] px-5 py-2.5 text-[13px] font-extrabold text-[var(--mb-ink)] transition-colors hover:bg-[var(--mb-ivory)]"
          >
            Check my date
          </motion.button>
        </nav>
        <motion.button data-testid="button-mobile-menu" type="button" whileTap={{ scale: 0.85 }} onClick={() => setMenu(!menu)} className="-mr-2.5 flex h-11 w-11 items-center justify-center text-[var(--mb-ivory)] xl:hidden" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}>
          <motion.span animate={{ rotate: menu ? 90 : 0 }} transition={CTA_SPRING} className="inline-flex">
            {menu ? <X /> : <Menu />}
          </motion.span>
        </motion.button>
      </div>
      <AnimatePresence initial={false}>
        {menu && (
          <motion.nav
            key="mobile-menu"
            aria-label="Main"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 30, mass: 0.9 }}
            className="overflow-hidden border-t border-white/10 bg-[var(--mb-ink)] xl:hidden"
          >
            <div className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain px-5 pb-32 pt-2 sm:px-8">
              {navLinks.map((l) => mobileLink(l, 'block border-b border-[var(--mb-line)] py-3.5 font-display text-2xl'))}
              <div className="mt-6 grid grid-cols-2 gap-x-6">
                <div>
                  <p className="text-sm font-bold text-[var(--mb-champagne)]">Events</p>
                  <div className="mt-1">{eventLinks.map((l) => mobileLink(l, 'flex min-h-11 items-center text-[15px]'))}</div>
                </div>
                <div>
                  <p className="text-sm font-bold text-[var(--mb-champagne)]">More</p>
                  <div className="mt-1">
                    {moreLinks.map((l) => mobileLink(l, 'flex min-h-11 items-center text-[15px]'))}
                    <a href="/planner" className="flex min-h-11 items-center text-[15px]">Client planner</a>
                  </div>
                </div>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-sm font-bold text-[var(--mb-champagne)]">{title}</p>
      <div className="mt-3 flex flex-col">{children}</div>
    </div>
  );
}

const footerLink = 'inline-flex min-h-11 md:min-h-9 items-center text-[15px] text-white/80 hover:text-[var(--mb-champagne)]';

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--mb-glass-border)] bg-[var(--mb-ink)]/60 px-5 pb-32 pt-14 text-[var(--mb-ivory)] sm:px-8 lg:px-12 xl:pb-10">
      <div className="mx-auto max-w-7xl">
        <AwardsStrip className="border-b border-[var(--mb-line-strong)] pb-12" />
        <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <img src={`${A}mb-events-logo.png`} width={392} height={57} alt={brand.name} loading="lazy" className="h-9 w-auto" />
            <p className="mt-5 max-w-xs text-[15px] leading-7 text-[var(--mb-muted)]">
              DJ, MC, lighting, LED floors, and photo booths. Fully licensed and insured. Based in Wantagh, working across Long Island and the Tri-State area.
            </p>
            <address className="mt-5 text-[15px] not-italic leading-7 text-white/80">
              <a data-testid="link-footer-phone" href={`tel:${brand.phoneTel}`} className="block hover:text-[var(--mb-champagne)]">
                {brand.phone} · {brand.phoneWord}
              </a>
              <a data-testid="link-footer-email" href={`mailto:${brand.email}`} className="block break-all hover:text-[var(--mb-champagne)]">
                {brand.email}
              </a>
              {brand.address}, {brand.city}
            </address>
          </div>
          <FooterColumn title="Events">
            {eventLinks.map((l) => (
              <Link key={l.href} href={l.href} className={footerLink}>{l.label}</Link>
            ))}
          </FooterColumn>
          <FooterColumn title="What we do">
            {navLinks.slice(0, 5).map((l) => (
              <Link key={l.href} href={l.href} className={footerLink}>{l.label}</Link>
            ))}
            <Link href="/experiences" className={footerLink}>Experiences</Link>
          </FooterColumn>
          <FooterColumn title="Company">
            {moreLinks.filter((l) => l.href !== '/experiences').map((l) => (
              <Link key={l.href} href={l.href} className={footerLink}>{l.label}</Link>
            ))}
            <Link href="/contact" className={footerLink}>Contact</Link>
            <a href="/planner" className={footerLink}>Client planner</a>
          </FooterColumn>
        </div>
        <div className="mt-12 flex flex-col justify-between gap-2 border-t border-[var(--mb-line)] pt-5 text-sm text-[var(--mb-muted)] sm:flex-row">
          <span suppressHydrationWarning>© {new Date().getFullYear()} {brand.name}</span>
          <Link href="/privacy" className="hover:text-[var(--mb-champagne)]">Privacy policy</Link>
        </div>
      </div>
    </footer>
  );
}

/** Top of every inside page: a full-width clip or photo with the words over it. */
export function PageHero({
  eyebrow,
  title,
  accent,
  subtitle,
  film,
  photo,
  photoAlt = '',
  photoClass = 'object-center',
  children,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  subtitle?: string;
  film?: FilmName;
  photo?: PhotoName;
  photoAlt?: string;
  photoClass?: string;
  children?: ReactNode;
}) {
  const hasPicture = Boolean(film || photo);
  // An upright clip with a wide photo: the clip fills a phone, and sits in a frame over the photo on a computer.
  const framed = Boolean(film && photo);
  return (
    <section
      className={`relative flex items-end overflow-hidden px-5 pt-32 text-[var(--mb-ivory)] sm:px-8 lg:px-12 ${framed ? 'hero-framed ' : ''}${
        hasPicture ? 'min-h-[88svh] pb-14 lg:min-h-[80svh] lg:pb-20' : 'pb-10 sm:pt-36'
      }`}
    >
      {photo && (!film || framed) && (
        <Photo
          name={photo}
          alt={photoAlt}
          eager={!framed}
          sizes="(max-aspect-ratio: 1/1) 180vw, 100vw"
          className={`hero-photo absolute inset-0 h-full w-full object-cover ${framed ? 'hero-photo-wide ' : ''}${photoClass}`}
        />
      )}
      {film && (framed ? (
        <div className="hero-film">
          <Film name={film} eager className="film-fade" />
          <FilmToggle className="film-corner-toggle" />
        </div>
      ) : (
        <Film name={film} eager className={photoClass} />
      ))}
      {hasPicture && <div className="hero-veil absolute inset-0" aria-hidden />}
      <div className="hero-words relative mx-auto w-full max-w-7xl">
        <p className="text-base font-bold">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl text-balance font-display text-[2.9rem] leading-[.98] sm:text-6xl xl:text-[5.25rem]">
          {title}
          {accent && <> <span className="block">{accent}</span></>}
        </h1>
        {subtitle && <p className="mt-5 max-w-xl text-lg leading-8">{subtitle}</p>}
        {children && (
          <div className="mt-7 flex flex-wrap gap-2.5 max-sm:[&>*]:flex-1 max-sm:[&>*]:whitespace-nowrap max-sm:[&>*]:px-3 sm:gap-3">{children}</div>
        )}
      </div>
      {film && !framed && <FilmToggle className="absolute right-5 top-24 z-10 sm:right-8 lg:bottom-20 lg:right-12 lg:top-auto" />}
    </section>
  );
}

/** Header, footer, and pop-ups around every page. */
export function SiteShell({ children }: { children: ReactNode }) {
  const [builder, setBuilder] = useState<BuilderOptions | null>(null);
  const [dateCheck, setDateCheck] = useState(false);
  const [venueModal, setVenueModal] = useState(false);

  useEffect(() => {
    captureLeadAttribution();
  }, []);

  const openBuilder: SiteFunnels['openBuilder'] = (opts = {}) => {
    setDateCheck(false);
    setVenueModal(false);
    setBuilder({ ...opts, source: opts.source ?? 'website_builder' });
  };
  const openDate = () => {
    setBuilder(null);
    setVenueModal(false);
    setDateCheck(true);
  };
  const openVenue = () => {
    setBuilder(null);
    setDateCheck(false);
    setVenueModal(true);
  };

  return (
    <FunnelsContext.Provider value={{ openBuilder, openDate, openVenue }}>
      <div className="mb-site relative min-h-screen overflow-x-hidden bg-transparent">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:bg-[var(--mb-champagne)] focus:px-4 focus:py-2 focus:text-sm focus:font-extrabold focus:text-[var(--mb-ink)]"
        >
          Skip to main content
        </a>
        <SiteHeader onDate={openDate} />
        <main id="main-content" tabIndex={-1} className="outline-none">{children}</main>
        <SiteFooter />
        {!builder && !dateCheck && !venueModal && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.15 }}
          className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t border-[var(--mb-glass-border)] bg-[var(--mb-ink)]/85 p-3 backdrop-blur-2xl xl:hidden"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <a
            data-testid="link-sticky-call"
            href={`tel:${brand.phoneTel}`}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-[var(--mb-champagne)]/50 text-sm font-extrabold text-[var(--mb-ivory)]"
          >
            <Phone size={16} aria-hidden />
            Call us
          </a>
          <motion.button whileTap={{ scale: 0.96 }} data-testid="button-sticky-date" type="button" onClick={openDate} className="min-h-12 flex-[1.4] rounded-full bg-[var(--mb-champagne)] text-sm font-extrabold text-[var(--mb-ink)]">
            Check my date
          </motion.button>
        </motion.div>
        )}
        {builder && (
          <BuildMyEventWizard
            source={builder.source}
            selectedType={builder.selectedType}
            experienceId={builder.experienceId}
            initialServices={builder.serviceIds}
            initialVenue={builder.venueName}
            initialVenueId={builder.venueId}
            initialVendorId={builder.vendorId}
            initialDate={builder.eventDate}
            initialDateUnknown={builder.eventDateUnknown}
            initialNote={builder.note}
            onClose={() => setBuilder(null)}
          />
        )}
        {dateCheck && (
          <CheckMyDateModal
            onClose={() => setDateCheck(false)}
            onContinueBuild={({ selectedType, eventDate }) => {
              setDateCheck(false);
              openBuilder({ source: 'date_check', selectedType, eventDate });
            }}
          />
        )}
        {venueModal && (
          <FindVenueModal
            onClose={() => setVenueModal(false)}
            onRequest={({ venueName, venueId }) => {
              setVenueModal(false);
              openBuilder({ source: 'venue_finder', venueName, venueId });
            }}
          />
        )}
      </div>
    </FunnelsContext.Provider>
  );
}
