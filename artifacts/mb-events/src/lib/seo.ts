import { SITE_URL, brand, faqs, liWeddingsYears, otherAwards, profiles } from '@/lib/content';
import { notFoundPage, type PageInfo } from '@/lib/pages';

type JsonLd = Record<string, unknown>;

export function absoluteUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function localBusinessJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'EntertainmentBusiness',
    '@id': `${SITE_URL}/#business`,
    name: brand.name,
    alternateName: brand.short,
    description: brand.about,
    telephone: '+1-855-627-6863',
    email: brand.email,
    url: `${SITE_URL}/`,
    logo: absoluteUrl('/assets/mb-events-logo.png'),
    image: absoluteUrl('/media/real/og.jpg'),
    address: {
      '@type': 'PostalAddress',
      streetAddress: brand.address,
      addressLocality: 'Wantagh',
      addressRegion: 'NY',
      postalCode: '11793',
      addressCountry: 'US',
    },
    areaServed: ['Nassau County, NY', 'Suffolk County, NY', 'New York City', 'Westchester County, NY'],
    award: [
      ...liWeddingsYears.map((year) => `LIWeddings.com Best of ${year}`),
      ...otherAwards.filter((award) => award.kind === 'won').map((award) => `${award.by} ${award.title} ${award.year}`),
    ],
    sameAs: Object.values(profiles),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

function jsonLdFor(path: string): JsonLd | JsonLd[] | null {
  if (path === '/' || path === '/about') return localBusinessJsonLd();
  if (path === '/contact') return [localBusinessJsonLd(), faqJsonLd(faqs)];
  return null;
}

type HeadTag = { tag: 'meta' | 'link'; key: string; keyName: 'name' | 'property' | 'rel'; value: string };

/** One list of head tags, used both when the page is built and when a visitor moves between pages. */
export function headFor(page: PageInfo) {
  const image = absoluteUrl('/media/real/og.jpg');
  const url = absoluteUrl(page.path);
  const missing = page === notFoundPage;
  const tags: HeadTag[] = [
    { tag: 'meta', keyName: 'name', key: 'description', value: page.description },
    { tag: 'meta', keyName: 'name', key: 'robots', value: missing ? 'noindex, follow' : 'index, follow' },
    { tag: 'meta', keyName: 'property', key: 'og:type', value: 'website' },
    { tag: 'meta', keyName: 'property', key: 'og:site_name', value: brand.short },
    { tag: 'meta', keyName: 'property', key: 'og:title', value: page.title },
    { tag: 'meta', keyName: 'property', key: 'og:description', value: page.description },
    { tag: 'meta', keyName: 'property', key: 'og:url', value: url },
    { tag: 'meta', keyName: 'property', key: 'og:image', value: image },
    { tag: 'meta', keyName: 'property', key: 'og:image:alt', value: 'Guests dancing in a pink-lit ballroom at an MB Events party' },
    { tag: 'meta', keyName: 'name', key: 'twitter:card', value: 'summary_large_image' },
    { tag: 'meta', keyName: 'name', key: 'twitter:title', value: page.title },
    { tag: 'meta', keyName: 'name', key: 'twitter:description', value: page.description },
    { tag: 'meta', keyName: 'name', key: 'twitter:image', value: image },
  ];
  return { title: page.title, tags, canonical: missing ? null : url, jsonLd: jsonLdFor(page.path) };
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const JSON_LD_ID = 'mb-jsonld';

/** Head tags as text, for the pages we build ahead of time. */
export function headHtml(page: PageInfo) {
  const head = headFor(page);
  return [
    `<title>${escapeHtml(head.title)}</title>`,
    ...head.tags.map((t) => `<${t.tag} ${t.keyName}="${t.key}" content="${escapeHtml(t.value)}" />`),
    head.canonical ? `<link rel="canonical" href="${escapeHtml(head.canonical)}" />` : '',
    head.jsonLd ? `<script id="${JSON_LD_ID}" type="application/ld+json">${JSON.stringify(head.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n    ');
}

/** Update the live page's head when a visitor moves to another page. */
export function applyHead(page: PageInfo) {
  const head = headFor(page);
  document.title = head.title;
  for (const tag of head.tags) {
    let node = document.head.querySelector(`meta[${tag.keyName}="${tag.key}"]`);
    if (!node) {
      node = document.createElement('meta');
      node.setAttribute(tag.keyName, tag.key);
      document.head.appendChild(node);
    }
    node.setAttribute('content', tag.value);
  }
  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!head.canonical) canonical?.remove();
  else {
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', head.canonical);
  }
  document.getElementById(JSON_LD_ID)?.remove();
  if (head.jsonLd) {
    const script = document.createElement('script');
    script.id = JSON_LD_ID;
    script.type = 'application/ld+json';
    script.text = JSON.stringify(head.jsonLd);
    document.head.appendChild(script);
  }
}
