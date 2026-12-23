import type { PhotoName } from '@/lib/photos';

export type PageInfo = {
  path: string;
  title: string;
  description: string;
  photo?: PhotoName;
};

/** Every public page: its browser title, search description, and share picture. */
export const pages: PageInfo[] = [
  { path: '/', title: 'MB Events | Long Island DJ, Lighting & Event Production', description: 'DJ, MC, lighting, LED dance floors, and photo booths for weddings, Sweet 16s, mitzvahs, and parties. LIWeddings.com Best of 2018 to 2023. Wantagh, NY.' },
  { path: '/services', title: 'DJ, Lighting, LED Floors & Lounge | MB Events', description: 'DJ and MC, uplighting and lasers, LED dance floors and stages, lounge furniture, photo booths, montages, karaoke, casino nights, and planning help.', photo: 'ballroom-red' },
  { path: '/packages', title: 'DJ Packages for Weddings & Parties | MB Events', description: 'Compare the Basic, Silver, and Gold DJ packages. Each one includes a DJ and MC, 5½ hours, lighting, and an online wedding planner.', photo: 'blue-setup' },
  { path: '/photo-booths', title: 'Photo Booth Rental on Long Island | MB Events', description: 'Mirror, open-air, LED, ring, and 360 photo booths, plus custom 3D rooms. Prints, GIFs, video, green screen, and photos sent to guests’ phones.', photo: 'mirror-booth-couple' },
  { path: '/gallery', title: 'Real Event Photos | MB Events', description: 'Photos from real MB Events nights: dance floors, light-up stages, LED floors, lounge setups, and photo booths across Long Island.', photo: 'dance-crowd' },
  { path: '/reviews', title: 'Reviews & Awards | MB Events', description: 'Read what couples and families wrote after their MB Events night, watch two couples on video, and see our wedding awards.', photo: 'mirror-booth-group' },
  { path: '/experiences', title: 'Nightclub, Luxury, or Full Takeover | MB Events', description: 'Three ways to set up your event: nightclub energy, modern luxury, or one team running the whole room.', photo: 'led-robot' },
  { path: '/weddings', title: 'Long Island Wedding DJ & MC | MB Events', description: 'Wedding DJ, MC, uplighting, dancing on the clouds, photo booth, and planning help. We meet with every couple before the day.', photo: 'stage-gold' },
  { path: '/sweet-16', title: 'Sweet 16 DJ, Lighting & Stage | MB Events', description: 'Sweet 16 DJ and MC with club lighting, light-up stage, LED dance floor, photo montage, and candle lighting music on Long Island.', photo: 'sweet-16-stage' },
  { path: '/quinceanera', title: 'Quinceañera DJ & Bilingual MC | MB Events', description: 'Bilingual DJs and MCs who know the waltz, the brindis, the scepter, and the court. Quinceañera entertainment across Long Island.', photo: 'stage-pink' },
  { path: '/mitzvah', title: 'Bar & Bat Mitzvah DJ and MC | MB Events', description: 'MC, DJ, and dance leader in one team for bar, bat, and b’nai mitzvahs on Long Island and across the Tri-State area.', photo: 'hora-lift' },
  { path: '/corporate', title: 'Corporate Event Entertainment | MB Events', description: 'Holiday parties, awards nights, casino nights, game shows, and karaoke for companies on Long Island and in the Tri-State area.', photo: 'screens-setup' },
  { path: '/birthday', title: 'Birthday Party DJ & LED Dance Floor | MB Events', description: 'Birthday party DJ, LED dance floor, karaoke, photo booths, and photo montages in your backyard, tent, or ballroom.', photo: 'led-floor-tent' },
  { path: '/school', title: 'School Dance & Graduation DJ | MB Events', description: 'Clean-music DJs and MCs for school dances, graduation nights, field days, family nights, and fundraisers on Long Island.', photo: 'stage-green' },
  { path: '/private-party', title: 'Private Party DJ & Lounge Setup | MB Events', description: 'DJ, lighting, lounge furniture, and LED bars for anniversaries, engagements, reunions, pool parties, and block parties.', photo: 'lounge-led' },
  { path: '/venues', title: 'Venues We Work With | MB Events', description: 'See a venue we work with regularly, or tell us your date and guest count and we will help you look for a room.', photo: 'ballroom-blue' },
  { path: '/partners', title: 'Photo, Video & Venue Partners | MB Events', description: 'The Long Island photographers, video team, and venue MB Events works with regularly.', photo: 'father-daughter' },
  { path: '/about', title: 'About Michael Bryan Events | Wantagh, NY', description: 'A fully licensed and insured mobile DJ and entertainment company in Wantagh, NY. LIWeddings.com Best of 2018 to 2023.', photo: 'truss-setup' },
  { path: '/areas', title: 'Areas We Serve on Long Island | MB Events', description: 'MB Events works across Nassau and Suffolk, the five boroughs, Westchester, and the Tri-State area. See the towns we serve.', photo: 'led-floor-patio' },
  { path: '/contact', title: 'Contact & Common Questions | MB Events', description: 'Call 855-MBSOUND (627-6863), email mike@mbeventsny.com, or send a note. Answers about price, deposit, music, travel, and insurance.', photo: 'ballroom-blue' },
  { path: '/privacy', title: 'Privacy Policy | MB Events', description: 'How Michael Bryan Events collects, uses, and protects the information you share with us.' },
];

export const notFoundPage: PageInfo = {
  path: '/404',
  title: 'Page not found | MB Events',
  description: 'That page is not here. Head back to the MB Events home page.',
};

export function normalizePath(path: string) {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, '');
  return clean || '/';
}

export function pageFor(path: string): PageInfo {
  const wanted = normalizePath(path);
  return pages.find((page) => page.path === wanted) ?? notFoundPage;
}
