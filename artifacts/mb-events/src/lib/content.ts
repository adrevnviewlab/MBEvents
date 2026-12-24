import type { PhotoName } from '@/lib/photos';
import type { FilmName } from '@/components/site/film';

export type EventTypeValue =
  | 'Wedding'
  | 'Sweet 16'
  | 'Quinceañera'
  | 'Bar / Bat Mitzvah'
  | 'Birthday Party'
  | 'Corporate Event'
  | 'School / Graduation Event'
  | 'Private Party'
  | 'Other';

export type LeadSource =
  | 'website_builder'
  | 'date_check'
  | 'venue_finder'
  | 'contact_form'
  | 'experience'
  | 'service';

export type ExperienceId = 'nightclub' | 'luxury' | 'takeover';

export const A = `${import.meta.env.BASE_URL}assets/`;
/** Folder of real MB Events photos and clips. */
export const R = `${import.meta.env.BASE_URL}media/real/`;

export const photoUrl = (name: PhotoName) => `${R}${name}.webp`;
export const photoUrlSmall = (name: PhotoName) => `${R}${name}-800.webp`;

/** The address this build is published at. Set in vite.config.ts. */
export const SITE_URL: string = __SITE_URL__;

export const brand = {
  name: 'Michael Bryan Events',
  short: 'MB Events',
  tagline: 'Your event starts here.',
  phone: '(855) 627-6863',
  phoneWord: '855-MBSOUND',
  phoneTel: '18556276863',
  email: 'mike@mbeventsny.com',
  address: '3034 Merrick Rd',
  city: 'Wantagh, NY 11793',
  hours: 'By appointment · Tri-State & beyond',
  about:
    'Michael Bryan Events is a fully licensed and insured mobile DJ and entertainment company based in Wantagh, on Long Island, serving the Tri-State area and destinations beyond.',
  goal: 'Your event is much more than a one-day party. It’s a milestone in your life. Our goal is to make sure it goes off without a hitch, and that you and your guests leave completely captivated.',
};

/* ------------------------------------------------------------------ */
/* Awards                                                              */
/* ------------------------------------------------------------------ */

export const profiles = {
  liweddings: 'https://www.liweddings.com/vendors/wedding-djs-long-island/michael-bryan-events/',
  theknot: 'https://www.theknot.com/marketplace/michael-bryan-events-wantagh-ny-874995',
  weddingwire: 'https://www.weddingwire.com/biz/michael-bryan-events-wantagh/754289b2e089ccb2.html',
  google: 'https://www.google.com/maps?cid=3718385128060523159',
};

/**
 * Star ratings as each site showed them when we last looked. Check the three pages
 * again before changing a number here.
 */
export const ratingsChecked = 'December 2026';
export const ratings: { site: string; score: string; count: number; note: string; href: string }[] = [
  { site: 'The Knot', score: '5.0', count: 33, note: 'Best of Weddings 2016, 2018 & 2023', href: profiles.theknot },
  { site: 'WeddingWire', score: '5.0', count: 12, note: 'Recommended by 100% of couples', href: profiles.weddingwire },
  { site: 'LIWeddings.com', score: '5.0', count: 12, note: 'Best of, six years in a row', href: profiles.liweddings },
];

/** “Best of” badges shown on the MB Events page at LIWeddings.com. */
export const liWeddingsYears = [2018, 2019, 2020, 2021, 2022, 2023] as const;

/** Awards from the badge on mbeventsny.com and from the MB Events pages on The Knot and WeddingWire. Bethpage was a nomination, so it says so. */
export const otherAwards: { by: string; title: string; year: string; kind: 'won' | 'nominated'; href?: string }[] = [
  { by: 'The Knot', title: 'Best of Weddings', year: '2016, 2018 & 2023', kind: 'won', href: profiles.theknot },
  { by: 'WeddingWire', title: 'Couples’ Choice Awards', year: '2017', kind: 'won', href: profiles.weddingwire },
  { by: 'Bethpage', title: 'Best of L.I.', year: '2016', kind: 'nominated' },
];

/* ------------------------------------------------------------------ */
/* What people book                                                    */
/* ------------------------------------------------------------------ */

export const eventTypes: {
  label: string;
  value: EventTypeValue;
  photo: PhotoName;
  film?: FilmName;
  blurb: string;
  href: string;
}[] = [
  { label: 'Wedding', value: 'Wedding', photo: 'cloud-dance', film: 'floor', blurb: 'From the ceremony prelude to the last dance.', href: '/weddings' },
  { label: 'Sweet 16', value: 'Sweet 16', photo: 'led-floor-pink', blurb: 'Club lighting, an MC, and a stage with their name on it.', href: '/sweet-16' },
  { label: 'Quinceañera', value: 'Quinceañera', photo: 'quince-cake', blurb: 'Bilingual DJs and MCs who know the traditions.', href: '/quinceanera' },
  { label: 'Bar / Bat Mitzvah', value: 'Bar / Bat Mitzvah', photo: 'party-crowd', blurb: 'Planned with taste and dignity, then a full dance floor.', href: '/mitzvah' },
  { label: 'Birthday Party', value: 'Birthday Party', photo: 'lounge-glow', blurb: 'Backyard, tent, or ballroom. We bring the floor.', href: '/birthday' },
  { label: 'Corporate Event', value: 'Corporate Event', photo: 'glow-tables', blurb: 'Holiday parties, awards nights, casino nights, game shows.', href: '/corporate' },
  { label: 'School / Graduation Event', value: 'School / Graduation Event', photo: 'led-floor-stars', blurb: 'Dances, graduation nights, field days, and fundraisers.', href: '/school' },
  { label: 'Private Party', value: 'Private Party', photo: 'lounge-ballroom', blurb: 'Anniversaries, reunions, pool parties, and block parties.', href: '/private-party' },
  { label: 'Other', value: 'Other', photo: 'ballroom-red', blurb: 'Something else in mind? Tell us and we’ll plan around it.', href: '/contact' },
];

export const experiences: {
  id: ExperienceId;
  title: string;
  tagline: string;
  photo: PhotoName;
  film?: FilmName;
  detail: string;
  includes: string[];
}[] = [
  {
    id: 'nightclub',
    title: 'Nightclub Energy',
    tagline: 'Lasers, LED robots, and a floor that lights up.',
    photo: 'led-floor-pink',
    film: 'laser',
    detail:
      'Club-style intelligent lighting and lasers, a DJ and MC driving the room, and dancers to pull people in. A strong fit for Sweet 16s, mitzvahs, and couples who want a packed floor.',
    includes: ['Intelligent lighting & lasers', 'DJ + MC', 'Dancers / party motivators', 'LED dance floor'],
  },
  {
    id: 'luxury',
    title: 'Modern Luxury',
    tagline: 'Soft color, white lounge, every cue on time.',
    photo: 'lounge-windows',
    detail:
      'Uplighting in the color you choose, white lounge furniture with glowing tables, and a host who keeps the night moving without taking it over.',
    includes: ['Uplighting in your color', 'White lounge & LED tables', 'Ceremony & reception music', 'Photo montage on screen'],
  },
  {
    id: 'takeover',
    title: 'Full Takeover',
    tagline: 'One team for the whole room.',
    photo: 'chandelier-setup',
    detail:
      'DJ, MC, lighting, screens, LED stage, photo booth, and planning help from one team, so you have one plan and one number to call.',
    includes: ['DJ + MC', 'Lighting, screens & LED stage', 'Photo booth', 'Planning help'],
  },
];

export const serviceCategories: {
  id: string;
  title: string;
  tagline: string;
  photo: PhotoName;
  items: string[];
  detail: string;
  href?: string;
}[] = [
  {
    id: 'entertainment',
    title: 'DJ & MC',
    tagline: 'A host and a DJ who read the room.',
    photo: 'dj-booth-white',
    items: ['DJ', 'MC', 'Bilingual DJs & MCs', 'Sound systems', 'Ceremony music', 'Live musicians', 'Live percussionist'],
    detail:
      'We play the music you want to hear and make the announcements you choose. Send us your must-plays and a do-not-play list, and take requests from guests. We bring backup equipment to every event.',
    href: '/packages',
  },
  {
    id: 'lighting-production',
    title: 'Lighting & effects',
    tagline: 'Uplighting, moving lights, lasers, dancing on the clouds.',
    photo: 'ballroom-red',
    items: ['Uplighting', 'Moving heads', 'Lasers', 'Dancing on the clouds', 'Sparkler entrances', 'Name in lights'],
    detail:
      'Many rooms have plain walls. We wash them in the color you pick, put your name on the floor, and time the big moments: the entrance, the first dance on a low cloud, the last song.',
  },
  {
    id: 'floors-stages',
    title: 'LED dance floors & stages',
    tagline: 'A floor and stage that light up under you.',
    photo: 'led-floor-stars',
    items: ['LED dance floor', '3D mirror floor', 'Light-up stage', 'Light-up steps', 'Indoor or tent'],
    detail:
      'Light-up floors and stages in any color, set up in a ballroom, under a tent, or in your backyard.',
  },
  {
    id: 'lounge-bars',
    title: 'Lounge & LED bars',
    tagline: 'White sofas, glowing tables, a bar that changes color.',
    photo: 'lounge-ballroom',
    items: ['White lounge sets', 'LED cocktail tables', 'LED bar', 'Ottomans & benches'],
    detail:
      'Give guests a place to sit that still looks like part of the party. White lounge furniture, glowing high-tops, and a light-up bar matched to your colors.',
  },
  {
    id: 'photo-experiences',
    title: 'Photo booths & 3D rooms',
    tagline: 'Mirror, open air, LED, 360, and a robot booth.',
    photo: 'booth-red-carpet',
    items: ['Mirror booth', 'Open-air booth', 'LED booth', 'Ring booth', '360 booth', 'MBOT robot booth', 'Audio guest book', '3D rooms'],
    detail:
      'Prints for the guest book, GIFs and video, green screen, and photos sent straight to your guests’ phones. Or a custom 3D room built around your theme.',
    href: '/photo-booths',
  },
  {
    id: 'photography-video',
    title: 'Photo montages & video',
    tagline: 'Your story on the big screens.',
    photo: 'name-screen',
    items: ['Photo montages', 'Slideshows', 'Large TV screens', 'Photography', 'Videography'],
    detail:
      'Send us your photos and we turn them into a montage for the big screens. You keep a copy. We can also arrange photography and video coverage.',
  },
  {
    id: 'specialty',
    title: 'Extras',
    tagline: 'Karaoke, casino tables, game shows, dancers.',
    photo: 'led-robot',
    items: ['Dancers', 'LED robots', 'Karaoke', 'Casino nights', 'Game shows', 'Theme parties', 'Gaming systems', 'Popcorn & cotton candy', 'Inflatables', 'Party giveaways'],
    detail:
      'Casino tables with dealers, TV-style game shows with real buzzers, karaoke, themed nights, popcorn and cotton candy machines, inflatables, and personalized giveaways.',
  },
  {
    id: 'event-planning',
    title: 'Planning help',
    tagline: 'One plan for the timeline, music, and cues.',
    photo: 'father-daughter',
    items: ['Meeting before the day', 'Online planner', 'Wedding coordination', 'Works with your planner'],
    detail:
      'We meet with you before the date to go through the day in detail. Your songs and timeline live in an online planner. Already have a planner? We work with them.',
  },
];

/* ------------------------------------------------------------------ */
/* DJ packages (from the package cards on mbeventsny.com)              */
/* ------------------------------------------------------------------ */

export const packages: {
  id: string;
  name: string;
  photo: PhotoName;
  line: string;
  includes: string[];
}[] = [
  {
    id: 'basic',
    name: 'Basic Black or White',
    photo: 'package-basic',
    line: 'A clean setup with everything a great dance party needs.',
    includes: ['DJ & MC', '5½ hours', 'Basic lighting', 'White light-up or black-trim front board', 'Speaker scrims', 'Online wedding planner'],
  },
  {
    id: 'silver',
    name: 'Silver',
    photo: 'package-silver',
    line: 'Fuller sound, plus lights that move with the music.',
    includes: ['DJ & MC', '5½ hours', 'Full sound system', '2 moving-head lights', 'White light-up front board', 'Online wedding planner'],
  },
  {
    id: 'gold',
    name: 'Gold',
    photo: 'package-gold',
    line: 'Silver, plus two big screens showing your story.',
    includes: ['DJ & MC', '5½ hours', 'Full sound system', '2 moving-head lights', 'Two 60" TVs', '60-picture montage', 'Zap photography', 'White light-up front board', 'Online wedding planner'],
  },
];

/* ------------------------------------------------------------------ */
/* Photo booths                                                        */
/* ------------------------------------------------------------------ */

export const photoBooths: { id: string; name: string; photo: PhotoName; text: string }[] = [
  { id: 'mirror', name: 'Mirror booth', photo: 'mirror-booth-couple', text: 'A full-length mirror that takes your picture. Room for the whole table.' },
  { id: 'open-air', name: 'Open-air booth', photo: 'open-air-booth', text: 'A backdrop, a prop table, and no walls, so big groups fit in.' },
  { id: 'led', name: 'LED booth', photo: 'led-booth', text: 'A light-up booth in your colors. Shown here with a neon name sign.' },
  { id: 'ring', name: 'Ring Roamer', photo: 'ring-booth', text: 'A ring-light camera that goes to your guests instead of waiting for them.' },
  { id: 'robot', name: 'MBOT robot booth', photo: 'mbot-reception', text: 'A robot photo booth that rolls through the party and comes to your guests.' },
  { id: '360', name: '360 booth', photo: 'booth-360-carpet', text: 'Step on the platform and the camera swings around you for a slow-motion clip.' },
  { id: '3d-room', name: '3D rooms', photo: 'room-3d-neon', text: 'A walk-in set built around your name, colors, or theme.' },
  { id: 'guest-book', name: 'Audio guest book', photo: 'audio-guestbook', text: 'Guests pick up the phone and leave you a message. It also comes as a red phone booth.' },
];

export const boothFeatures = ['Printed photos', 'GIFs', 'Video', 'Green screen', 'Sent to phones by text or email', 'Ready for Facebook & Instagram'];

/* ------------------------------------------------------------------ */
/* Real photos                                                         */
/* ------------------------------------------------------------------ */

export type GalleryGroup = 'On the floor' | 'Setups' | 'LED floors' | 'Lounge & bars' | 'Photo booths';

export const galleryGroups: GalleryGroup[] = ['On the floor', 'Setups', 'LED floors', 'Lounge & bars', 'Photo booths'];

export const gallery: { photo: PhotoName; group: GalleryGroup; caption: string; alt: string; type?: EventTypeValue }[] = [
  { photo: 'led-floor-stars', group: 'LED floors', caption: 'LED floor under a starlight curtain', alt: 'Multicolored LED dance floor in front of a stage with a starlight curtain' },
  { photo: 'lounge-windows', group: 'Lounge & bars', caption: 'White lounge in the ballroom', alt: 'White sofas, ottomans, and glowing cube tables in a bright ballroom with arched windows' },
  { photo: 'dj-booth-white', group: 'Setups', caption: 'White booth, moving lights, blue wash', alt: 'White DJ booth with two light columns, moving-head lights, and speakers lit in blue' },
  { photo: 'led-floor-pink', group: 'LED floors', caption: 'A pink room and a lit floor', alt: 'LED dance floor glowing blue and pink in a ballroom washed in pink light, with guests around it' },
  { photo: 'marquee-letters', group: 'Setups', caption: 'Her name in marquee letters', alt: 'Tall light-up marquee letters spelling a name and the number 16', type: 'Sweet 16' },
  { photo: 'mbot-reception', group: 'Photo booths', caption: 'MBOT, the robot photo booth', alt: 'White robot photo booth with a touch screen rolling through a reception' },
  { photo: 'dance-crowd', group: 'On the floor', caption: 'Hands up, full floor', alt: 'Guests dancing with their hands up in a pink-lit ballroom with two big screens' },
  { photo: 'party-crowd', group: 'On the floor', caption: 'Everybody in', alt: 'Big group of kids and teens waving on the dance floor at a bat mitzvah', type: 'Bar / Bat Mitzvah' },
  { photo: 'cloud-dance', group: 'On the floor', caption: 'Dancing on the clouds', alt: 'Couple walking through low clouds inside a cone of laser light', type: 'Wedding' },
  { photo: 'hora-lift', group: 'On the floor', caption: 'Up for the hora', alt: 'Man lifted on a chair above a clapping crowd', type: 'Bar / Bat Mitzvah' },
  { photo: 'chandelier-setup', group: 'Setups', caption: 'Light-up stage under the chandelier', alt: 'White light-up DJ booth and curved steps under a crystal chandelier' },
  { photo: 'led-robot', group: 'On the floor', caption: 'The LED robot joins in', alt: 'Guest dancing with a tall robot covered in green LED lights' },
  { photo: 'ballroom-red', group: 'Setups', caption: 'Your name in lights', alt: 'Red-lit ballroom with a name projected in light across the dance floor' },
  { photo: 'led-floor-tent', group: 'LED floors', caption: 'LED floor under a tent', alt: 'Colored LED dance floor under a white tent with chairs around it' },
  { photo: 'quince-cake', group: 'On the floor', caption: 'Fifteen', alt: 'Family around a quinceañera cake with the DJ setup behind them', type: 'Quinceañera' },
  { photo: 'booth-group', group: 'Photo booths', caption: 'The whole crew', alt: 'Wedding party striking poses in front of a sparkly backdrop', type: 'Wedding' },
  { photo: 'mirror-booth-group', group: 'Photo booths', caption: 'Everyone in the mirror booth', alt: 'Group of guests posing in front of a full-length mirror photo booth', type: 'Wedding' },
  { photo: 'father-daughter', group: 'On the floor', caption: 'A slow dance', alt: 'Bride slow dancing with a man in a black suit', type: 'Wedding' },
  { photo: 'lounge-blue', group: 'Lounge & bars', caption: 'Glowing high-tops', alt: 'White cocktail tables lit blue with clear stools and white sofas' },
  { photo: 'love-letters', group: 'Setups', caption: 'LOVE in lights', alt: 'Tall light-up LOVE letters in front of a pink-lit DJ booth', type: 'Wedding' },
  { photo: 'sweet-16-girl', group: 'On the floor', caption: 'Sweet 16', alt: 'Girl in a navy gown beside her Sweet 16 dessert table', type: 'Sweet 16' },
  { photo: 'sweet-16-stage', group: 'Setups', caption: 'A stage for a Sweet 16', alt: 'White light-up stage with steps and a name screen at a Sweet 16', type: 'Sweet 16' },
  { photo: 'room-3d-graffiti', group: 'Photo booths', caption: 'Graffiti 3D room', alt: 'Walk-in photo room with pink graffiti walls and gold balloons' },
  { photo: 'led-floor-patio', group: 'LED floors', caption: 'Backyard dance floor', alt: 'LED dance floor in red, blue, and yellow on a brick patio' },
  { photo: 'blue-setup', group: 'Setups', caption: 'All white, washed in blue', alt: 'White DJ booth, light columns, and speakers lit in blue' },
  { photo: 'led-bar', group: 'Lounge & bars', caption: 'The LED bar', alt: 'Bar lit in red, white, and blue' },
  { photo: 'mirror-booth-couple', group: 'Photo booths', caption: 'Just the two of them', alt: 'Couple posing at a mirror photo booth with a silver backdrop', type: 'Wedding' },
  { photo: 'lounge-led-floor', group: 'LED floors', caption: 'Lounge beside the floor', alt: 'White lounge sofas next to a mirrored LED dance floor' },
  { photo: 'stage-pink', group: 'Setups', caption: 'All pink', alt: 'DJ booth, stage, and columns glowing pink', type: 'Quinceañera' },
  { photo: 'name-screen', group: 'Setups', caption: 'Names on the screen', alt: 'Screen showing a couple’s names inside a neon heart', type: 'Wedding' },
  { photo: 'stage-gold', group: 'Setups', caption: 'Warm gold for a wedding', alt: 'Light-up steps and DJ booth in warm gold light with a wedding cake nearby', type: 'Wedding' },
  { photo: 'led-floor', group: 'LED floors', caption: 'Up close on the LED floor', alt: 'Close view of a blue and purple LED dance floor' },
  { photo: 'lounge-led', group: 'Lounge & bars', caption: 'Lounge with glowing tables', alt: 'White sofas around tables glowing green and blue' },
  { photo: 'room-3d-neon', group: 'Photo booths', caption: 'Neon 3D room', alt: 'Walk-in photo room with dripping paint walls and a neon sign' },
  { photo: 'lounge-ballroom', group: 'Lounge & bars', caption: 'Glowing cube tables', alt: 'White lounge benches with silver pillows around glowing blue cube tables' },
  { photo: 'dj-booth-screens', group: 'Setups', caption: 'Two screens with her name', alt: 'White DJ booth between two screens that read Happy Sweet 16, under a crystal chandelier', type: 'Sweet 16' },
  { photo: 'sweet-16-booth', group: 'Setups', caption: 'Light-up stage for the entrance', alt: 'White light-up stage and DJ booth in a red-lit room with name screens', type: 'Sweet 16' },
  { photo: 'room-3d-alexa', group: 'Photo booths', caption: '3D room with her name', alt: 'Walk-in photo room with silver walls, red hearts, and a name repeated in pink' },
  { photo: 'booth-red-carpet', group: 'Photo booths', caption: 'Mirror booth with a red carpet', alt: 'Mirror photo booth at the end of a red carpet lined with light tubes' },
  { photo: 'booth-360-carpet', group: 'Photo booths', caption: '360 booth, red carpet', alt: '360 photo booth platform at the end of a red carpet between light tubes' },
  { photo: 'mbot-ballroom', group: 'Photo booths', caption: 'MBOT before the guests arrive', alt: 'Robot photo booth standing in an empty ballroom under chandeliers' },
  { photo: 'booth-roses', group: 'Photo booths', caption: 'Rose wall backdrop', alt: 'Photo booth facing a wall of red roses' },
  { photo: 'phone-booth', group: 'Photo booths', caption: 'Phone booth guest book', alt: 'Red telephone booth set up in a ballroom as an audio guest book' },
  { photo: 'audio-guestbook', group: 'Photo booths', caption: 'Leave a message', alt: 'Vintage phone on a table beside a neon sign that says Leave a Message' },
  { photo: 'glow-tables', group: 'Lounge & bars', caption: 'Glowing high-tops for cocktail hour', alt: 'Tall cocktail tables glowing blue with clear stools in a wood-paneled room' },
  { photo: 'lounge-glow', group: 'Lounge & bars', caption: 'Lounge beside the party', alt: 'Curved white sofa and glowing tables with guests dancing behind' },
  { photo: 'booth-360-pink', group: 'Photo booths', caption: '360 booth in pink', alt: '360 photo booth platform with light tubes in a pink-lit room' },
  { photo: 'open-air-patio', group: 'Photo booths', caption: 'Open-air booth on the patio', alt: 'Photo booth on a covered patio at sunset with a bride in the garden behind it', type: 'Wedding' },
  { photo: 'booth-flower-wall', group: 'Photo booths', caption: 'Booth and flower wall', alt: 'Photo booth in front of a red and pink flower wall' },
  { photo: 'snowflake-lights', group: 'Setups', caption: 'Snowflakes in light', alt: 'Snowflake patterns projected on white drapes at a winter party' },
];

/* ------------------------------------------------------------------ */
/* Reviews. Client words, copied exactly, typos and all.               */
/* `source` is the public page each one can be read on, and `date`     */
/* is the date shown there. `short` is an unbroken piece of the review. */
/* `full` is the whole review, for the ones mbeventsny.com prints.      */
/* ------------------------------------------------------------------ */

export type ReviewSource = 'The Knot' | 'WeddingWire' | 'LIWeddings.com' | 'Google' | 'Sent to us';

export const reviewLinks: Record<ReviewSource, string | undefined> = {
  'The Knot': profiles.theknot,
  WeddingWire: profiles.weddingwire,
  'LIWeddings.com': profiles.liweddings,
  Google: profiles.google,
  'Sent to us': undefined,
};

export type Review = { name: string; event?: string; source: ReviewSource; date: string; short: string; full?: string };

export const reviews: Review[] = [
  {
    name: 'Dan W',
    source: 'The Knot',
    date: 'December 2022',
    short: 'They arrived early and had everything setup before the event started. Mike is such an easy going guy to work with.',
  },
  {
    name: 'Janet M',
    event: 'Wedding',
    source: 'The Knot',
    date: 'December 2022',
    short: 'All I have to say is, “My wedding was awesome!” and I am very Happy I chose Michael Bryan Events for it.',
  },
  {
    name: 'Steve H',
    event: 'Wedding',
    source: 'The Knot',
    date: 'December 2022',
    short: 'From the ceremony to the reception Michael Bryan Events went above and beyond.',
  },
  {
    name: 'Gregg B',
    event: 'Wedding',
    source: 'The Knot',
    date: 'October 2022',
    short: 'Thank you to Michael Bryan Events for doing such a Great Job for our wedding.',
  },
  {
    name: 'Cindy B',
    event: 'Wedding',
    source: 'The Knot',
    date: 'November 2021',
    short: 'what you want and agree on is exactly what you get, great music and excellent crowd work and kept the flow of the wedding.',
    full: 'Best part of our wedding absolutely blown away by the DJ MC AND PHOTOBOOTH provided by the best MB events. easy to work with, punctual with everything, quick to respond, fair with prices, great with our venue, what you want and agree on is exactly what you get, great music and excellent crowd work and kept the flow of the wedding. our guests over 10 times in a week have told us the DJ was the best theyve heard at any event also special props and recomendation to our DJ who works with MB... DJ ROBERT DePACE!!! this man is beyond what we could ever ask for. thank you again. and id truly recommend MB events to anyone that will listen. Maybe even get married again to relive the party LOL',
  },
  {
    name: 'Abigail G',
    event: 'Wedding',
    source: 'The Knot',
    date: 'July 2021',
    short: 'It was the perfect blend of songs, and we were dancing all night! Mike did an excellent job of catering to our needs and wants.',
    full: 'The BEST DJ EVER!! We had such an amazing time at our wedding, and all of the guests were raving about the music. It was the perfect blend of songs, and we were dancing all night! Mike did an excellent job of catering to our needs and wants. Upon booking, you will receive a portal invite where you can upload all of your songs and timeline. It is incredibly easy and straightforward. You also can’t beat his pricing!! Thank you so much MB Events!!',
  },
  {
    name: 'DeNae H',
    event: 'Wedding',
    source: 'The Knot',
    date: 'April 2021',
    short: 'The sound quality, photo booth, dancing on a cloud and beautiful equipment set up was all amazing.',
    full: 'My husband and I are extremely happy for our decision in choosing MB events for our wedding. Everything was perfect. The sound quality, photo booth, dancing on a cloud and beautiful equipment set up was all amazing. We recommend using this company for your upcoming event. I promise you will not be disappointed!!',
  },
  {
    name: 'Shaun H',
    source: 'The Knot',
    date: 'March 2021',
    short: 'He was so flexible with the ongoing logistical changes and made our day so special!',
    full: 'Mike did a great job! He was so flexible with the ongoing logistical changes and made our day so special!',
  },
  {
    name: 'Ailin S.',
    event: 'Wedding',
    source: 'The Knot',
    date: 'March 2019',
    short: 'What we remember most about them was that they were more relational than business-like.',
    full: 'Several months have gone by since our wedding, and I still am so thankful for Michael Bryan Events. Our wedding was to be a very special one, and no one had been more personable, and attentive than Michael Bryan Events. No other company was as quick to respond to all our questions as they were. They were consistently helpful in journeying with us on the road to our wedding. Music, DJ setup, and photo booth was excellent. What we remember most about them was that they were more relational than business-like. We felt their crew was a important part in celebrating our big day!',
  },
  {
    name: 'Sean',
    event: 'Wedding',
    source: 'Google',
    date: '',
    short: 'Not only were their prices extremely reasonable they went above and beyond to make our day amazing and smooth.',
  },
  {
    name: 'Bryan W',
    event: 'Wedding',
    source: 'The Knot',
    date: 'September 2018',
    short: 'Mike is honest, dependable, and generous.',
    full: 'Michael Bryan Events handled my wedding reception, and I have no regrets. It was a great party and everyone loved it. Mike is honest, dependable, and generous. He will do what ever it takes to please you.',
  },
  {
    name: 'Brian & Rachel M.',
    event: 'Quinceañera',
    source: 'Sent to us',
    date: '',
    short: 'Your Spanish MC Fernando was great with our guests, and your DJ played a great variety of music…',
    full: 'MB really came through for my daughter’s Quinceañera. We must have met with nearly a dozen other DJ companies before we found you guys, and we are sure glad we did! Your Spanish MC Fernando was great with our guests, and your DJ played a great variety of music that both young and older enjoyed. Everyone there was dancing…and that is a huge accomplishment with our family!! MB Sound Productions & Entertainment – thank you so much…you now have a customer for life!',
  },
  {
    name: 'Donna S',
    event: 'Wedding',
    source: 'The Knot',
    date: 'October 2017',
    short: 'Donnie and I just wanted to thank you again for helping make our wedding the best day of our lives.',
  },
  {
    name: 'Steve G',
    event: 'Wedding',
    source: 'The Knot',
    date: 'October 2017',
    short: 'I want to reach out and thank you for the services you provided at my Wedding. Your company is awesome.',
  },
  {
    name: 'Jenna C',
    source: 'The Knot',
    date: 'October 2017',
    short: 'Mike was a really good guy. He went through extra mile to make sure everything ran smooth and easy.',
  },
  {
    name: 'Rob S',
    source: 'The Knot',
    date: 'October 2017',
    short: 'One of a kind DJ’s. I would recommend them for any party.',
  },
  {
    name: 'James T',
    event: 'Wedding',
    source: 'The Knot',
    date: 'October 2017',
    short: 'They did a great job in entertaining the guest at the wedding. Anytime the wife is happy, then I am happy.',
  },
  {
    name: 'Mary S',
    source: 'The Knot',
    date: 'October 2017',
    short: 'MC Mike and DJ Mike M did a great job at our event. Would highly recommend this company.',
  },
  {
    name: 'Steven H',
    event: 'Wedding',
    source: 'The Knot',
    date: 'October 2017',
    short: 'These guys are awesome. Made my wedding a blast, at least the parts I remember.',
  },
  {
    name: 'Mike D',
    event: 'Wedding',
    source: 'The Knot',
    date: 'October 2017',
    short: 'Michael Bryan Events ROCKED my Wedding. Great company easy to deal with.',
  },
  {
    name: 'Diane F',
    event: 'Wedding',
    source: 'The Knot',
    date: 'October 2017',
    short: 'This company rocked my wedding, would highly recommend.',
  },
  {
    name: 'Mike W',
    source: 'The Knot',
    date: 'October 2017',
    short: 'Easy company to deal with, GREAT SERVICE for the money.',
  },
  {
    name: 'Kimberly',
    event: 'Wedding',
    source: 'WeddingWire',
    date: 'December 2016',
    short: 'I have never before been to a wedding where people danced from the first song until the very last.',
    full: 'Thank you so very much! You really made our wedding the BEST EVER! All of our guests agreed that it was the most fun that they had ever had at a wedding. I have never before been to a wedding where people danced from the first song until the very last. You really “felt” the atmosphere and played music that everyone enjoyed. ...If we ever need another DJ we know who to call!',
  },
  {
    name: 'Dian',
    source: 'WeddingWire',
    date: 'December 2016',
    short: 'They didn’t try to steal the show like other companies sometimes do, and let the music do the work.',
    full: 'DJ Mike M & MC Mike B did a great job. We were impressed with there professionalism and there ability to keep everyone dancing. They didn’t try to steal the show like other companies sometimes do, and let the music do the work. We’d recommend Michael Bryan Events to our friends. Well done!',
  },
  {
    name: 'Kate',
    source: 'WeddingWire',
    date: 'December 2016',
    short: 'From the first time I met with Mike at his office, I knew this is the company I would like to go with. Mike is so down to earth and very helpful.',
  },
  {
    name: 'John',
    source: 'WeddingWire',
    date: 'December 2016',
    short: 'We can’t say enough good things about Mike! He did an outstanding job and our guests had a wonderful time.',
  },
  {
    name: 'Jeanette',
    event: 'Wedding',
    source: 'WeddingWire',
    date: 'December 2016',
    short: 'I can’t say enough about how fabulous Michael Bryan Events were at our wedding. The DJ & MC were AWESOME... they got the crowd going.',
  },
  {
    name: 'Allen',
    source: 'WeddingWire',
    date: 'December 2016',
    short: 'The music made a number of our guests dance who we’ve never seen dance!',
  },
  {
    name: 'Kelly',
    event: 'Wedding',
    source: 'LIWeddings.com',
    date: '2015',
    short: 'Mike is the kindest, most generous and profession person I have ever met.',
  },
  {
    name: 'Tracy',
    source: 'LIWeddings.com',
    date: '2015',
    short: 'Excellent doesn’t even begin to tell you how happy we were to have chosen you!',
  },
  {
    name: 'Mary',
    source: 'LIWeddings.com',
    date: '2015',
    short: 'The price we paid for the level of service we got was amazing.',
  },
  {
    name: 'Kim',
    event: 'Sweet 16',
    source: 'LIWeddings.com',
    date: '2015',
    short: 'The biggest concern for my daughter was her songs for her sixteen candles and the songs were all correct and in the right order so she was very happy.',
  },
  {
    name: 'Katy',
    event: 'Wedding',
    source: 'WeddingWire',
    date: 'July 2015',
    short: 'Michael Bryan Events not only came through with providing the perfect music for our wedding, but they helped to plan out the ambiance and setting of the room, as well as providing suggestions for the ceremony.',
  },
];

/** What clients wrote about Mike himself. Each line is from the review of the same name above. */
export const aboutMike: { quote: string; name: string }[] = [
  { quote: 'Mike is honest, dependable, and generous.', name: 'Bryan W' },
  { quote: 'Mike is so down to earth and very helpful.', name: 'Kate' },
  { quote: 'Mike is such an easy going guy to work with.', name: 'Dan W' },
];

export const videoTestimonials = [
  { id: 'rob-krista', names: 'Rob & Krista', detail: 'Wedding · August 17, 2025', src: `${R}rob-krista.mp4`, poster: `${R}rob-krista-poster.webp`, film: 'rob-krista' as const, length: '21 seconds' },
  { id: 'dan-cindy', names: 'Dan & Cindy', detail: 'Wedding · August 2, 2025', src: `${R}dan-cindy.mp4`, poster: `${R}dan-cindy-poster.webp`, film: 'dan-cindy' as const, length: '15 seconds' },
];

/* ------------------------------------------------------------------ */
/* Venues and vendors listed as affiliates on mbeventsny.com           */
/* ------------------------------------------------------------------ */

export const affiliates: { name: string; category: string; area: string; text: string; href?: string; linkLabel?: string }[] = [
  {
    name: 'Rocco Anthony’s',
    category: 'Venue & catering',
    area: '71 Main St, East Rockaway, NY 11518',
    text: 'A venue we work with regularly.',
    href: 'https://roccoscatering.com/',
    linkLabel: 'Visit roccoscatering.com',
  },
  {
    name: 'Long Island Photography & Video',
    category: 'Photo & video',
    area: '3814 Merrick Rd, Seaford, NY 11783',
    text: 'Our video affiliate.',
    href: 'https://www.longislandphotographyandvideo.com/',
    linkLabel: 'Visit their website',
  },
  {
    name: 'Peter D’Angelo',
    category: 'Photography',
    area: 'Long Island',
    text: 'Our photography affiliate. Ask us and we’ll put you in touch.',
  },
];

/* ------------------------------------------------------------------ */
/* Areas (towns mbeventsny.com already has pages for)                  */
/* ------------------------------------------------------------------ */

export const areas: { county: string; towns: string[] }[] = [
  {
    county: 'Nassau County',
    towns: [
      'Bellmore', 'Bethpage', 'East Hills', 'East Massapequa', 'East Meadow', 'East Norwich', 'Farmingdale', 'Freeport', 'Garden City', 'Glen Cove',
      'Glen Head', 'Glenwood Landing', 'Hempstead', 'Hicksville', 'Jericho', 'Levittown', 'Long Beach', 'Massapequa', 'Massapequa Park', 'Mineola',
      'Muttontown', 'North Bellmore', 'North Massapequa', 'North Merrick', 'North Wantagh', 'Old Bethpage', 'Old Westbury', 'Oyster Bay', 'Plainview',
      'Port Washington', 'Rockville Centre', 'Roslyn', 'Seaford', 'Searingtown', 'South Farmingdale', 'Syosset', 'Uniondale', 'Valley Stream', 'Wantagh',
      'Westbury', 'Woodbury',
    ],
  },
  { county: 'Suffolk County', towns: ['Amityville', 'Babylon', 'Bay Shore', 'Huntington'] },
];

/* ------------------------------------------------------------------ */
/* Questions (answers shortened from mbeventsny.com, facts unchanged)  */
/* ------------------------------------------------------------------ */

export type Faq = { q: string; a: string };

export const faqGroups: { title: string; items: Faq[] }[] = [
  {
    title: 'Booking & price',
    items: [
      { q: 'How early should I book?', a: 'As early as you can. Popular dates can book a year ahead. Plan to meet with us at least 4 to 6 months before your event. Closer dates are sometimes open, so it is always worth checking.' },
      { q: 'How do you work out the price?', a: 'Four things: the type of event, how many hours, how many guests and how big the room is, and what you want included, such as sound, lighting, dancers, or giveaways. We charge for performance time only. Setup and breakdown are free.' },
      { q: 'Do you need a contract and deposit?', a: 'Yes. A signed contract and a deposit reserve your date. The deposit is typically at least 20% of your package total. Your contract lists the date the balance is due.' },
      { q: 'Do you have references?', a: 'Yes. Ask us and we will put you in contact with past clients.' },
      { q: 'Are you insured?', a: 'Yes. We are fully licensed and insured. Many venues ask for proof of insurance.' },
    ],
  },
  {
    title: 'Music',
    items: [
      { q: 'Can we choose the music?', a: 'Yes. Choose every song, give us a general idea, or leave it to us. We also take requests from your guests.' },
      { q: 'Can I give you a do-not-play list?', a: 'Of course. Tell us any songs, artists, or styles you do not want to hear.' },
      { q: 'Do you play clean versions?', a: 'Yes. We play radio-edited, clean versions unless you ask for something else.' },
    ],
  },
  {
    title: 'The day itself',
    items: [
      { q: 'What kinds of events do you do?', a: 'Weddings, Sweet 16s, Quinceañeras, bar and bat mitzvahs, corporate events, school functions, graduations, engagement parties, anniversaries, holiday parties, and more.' },
      { q: 'How far will you travel?', a: 'We mostly work across Long Island, the five boroughs, Westchester, and the rest of the Tri-State area. We also travel farther, including out of the country. Travel outside our normal area may cost extra. We tell you before you book, and it is written in your contract.' },
      { q: 'Do you bring backup equipment?', a: 'Yes, to every event.' },
      { q: 'Do you advertise at my event?', a: 'No, and we never solicit your guests. Our logo may appear on some equipment or staff clothing.' },
      { q: 'Can I talk to someone?', a: `Yes. Call us toll free at ${brand.phoneWord}, ${brand.phone}.` },
    ],
  },
];

export const faqs: Faq[] = faqGroups.flatMap((group) => group.items);

/* ------------------------------------------------------------------ */
/* Page copy by event                                                  */
/* ------------------------------------------------------------------ */

export type OccasionCopy = {
  title: string;
  accent: string;
  eyebrow: string;
  lead: string;
  heading: string;
  body: string[];
  bullets: string[];
  /** Top of the page (or `film` when set), then the two beside the text. */
  photos: [PhotoName, PhotoName, PhotoName];
  film?: FilmName;
  /** Names from `reviews` to show on the page. */
  reviewers?: string[];
  faqs: string[];
};

export const weddingCopy: OccasionCopy = {
  title: 'Weddings',
  accent: 'without the stress.',
  eyebrow: 'Long Island wedding DJ & production',
  lead: 'From the ceremony prelude to the last dance, one team handles the music, the lighting, and the timing, so you can enjoy the day with the people you love.',
  heading: 'We meet with you before the day.',
  body: [
    'It is our policy to sit down with every couple in advance and go through the details. We make the announcements you choose and play the music you want to hear.',
    'Already have a planner? We work with them. Need more help? We can coordinate the day, arrange live musicians, and even help you find an officiant.',
  ],
  bullets: ['DJ & MC', 'Ceremony music, live or recorded', 'Uplighting & dancing on the clouds', 'Photo booth & photo montage', 'Online planner for songs & timeline', 'Song requests from your guests'],
  photos: ['lounge-windows', 'cloud-dance', 'mirror-booth-couple'],
  film: 'sparkler',
  reviewers: ['DeNae H', 'Kimberly', 'Abigail G'],
  faqs: ['How early should I book?', 'Can we choose the music?', 'Do you need a contract and deposit?', 'Do you bring backup equipment?'],
};

export const sweet16Copy: OccasionCopy = {
  title: 'Sweet 16s',
  accent: 'done right.',
  eyebrow: 'Once in a lifetime',
  lead: 'You only turn sixteen once. We bring the club to the room: the lights, the stage, the MC, and the songs they actually play.',
  heading: 'Club lighting. Their songs. Clean versions.',
  body: [
    'A DJ mixing current dance tracks, an MC who gets everyone up, and club-style lighting that moves with the music. We play clean versions unless you ask otherwise.',
    'Add a light-up stage for the entrance, a photo montage on big screens, a candle lighting with music for each person, and favors for guests to take home.',
  ],
  bullets: ['DJ & MC', 'Club-style lighting & lasers', 'Light-up stage & LED dance floor', 'Photo & video montage on screen', 'Candle lighting music', 'Party favors & keepsakes'],
  photos: ['led-floor-pink', 'marquee-letters', 'sweet-16-booth'],
  film: 'laser',
  reviewers: ['Kim'],
  faqs: ['Do you play clean versions?', 'Can I give you a do-not-play list?', 'How early should I book?', 'How do you work out the price?'],
};

export const quinceCopy: OccasionCopy = {
  title: 'Quinceañeras,',
  accent: 'every tradition.',
  eyebrow: 'DJs y MCs bilingües',
  lead: 'Bilingual DJs and MCs, a large Latin music selection, and a team that already knows the order of the night.',
  heading: 'We know the order of the night.',
  body: [
    'We help you plan each part, from the first introduction to the last waltz, and cue it at the right moment so the family can watch instead of worry.',
    'Then the floor opens up, with music for the court, the cousins, and the grandparents.',
  ],
  bullets: ['Introduction of the court with the Tiempo de Vals', 'Father–daughter waltz', 'El brindis, the toast', 'Presentation of the scepter', 'Cutting of the cake', 'Final dance with her escort'],
  photos: ['quince-cake', 'led-floor', 'blue-setup'],
  reviewers: ['Brian & Rachel M.'],
  faqs: ['How early should I book?', 'Can we choose the music?', 'How do you work out the price?', 'How far will you travel?'],
};

export const mitzvahCopy: OccasionCopy = {
  title: 'Bar & Bat Mitzvahs',
  accent: 'with taste and dignity.',
  eyebrow: 'A milestone for the whole family',
  lead: 'MC, DJ, and dance leader in one team. We plan the reception with you, then get three generations on the same floor.',
  heading: 'One team instead of three.',
  body: [
    'You do not need to hire an MC, a DJ, and a dance instructor separately. We do all of it, which also helps keep costs down.',
    'We plan the reception carefully with you. Add live musicians, karaoke, favors, custom decorations for your theme, or a coordinator to handle the planning.',
  ],
  bullets: ['MC, DJ & dance leader', 'Hora & candle lighting', 'Music for kids and adults', 'Custom theme decorations', 'Photo booths & 3D rooms', 'Party favors & giveaways'],
  photos: ['hora-lift', 'party-crowd', 'room-3d-alexa'],
  faqs: ['Do you play clean versions?', 'How early should I book?', 'How do you work out the price?', 'Are you insured?'],
};

export const corporateCopy: OccasionCopy = {
  title: 'Corporate events',
  accent: 'people talk about on Monday.',
  eyebrow: 'Holiday parties to awards nights',
  lead: 'Give us the date and the headcount. We can run the whole party, or just the parts you don’t have time for.',
  heading: 'As hands-on or hands-off as you like.',
  body: [
    'Casino tables with dealers. Game shows with real buzzers, on-screen scoring, and questions about your own company. Karaoke with a host. A DJ for background music at cocktail hour and dancing after dinner.',
    'We also handle screens, microphones, and sound for speeches and awards.',
  ],
  bullets: ['Holiday & retirement parties', 'Awards banquets', 'Casino & theme nights', 'Game shows with custom questions', 'Karaoke with a host', 'Summer picnics & family days'],
  photos: ['glow-tables', 'screens-setup', 'lounge-glow'],
  faqs: ['How do you work out the price?', 'Are you insured?', 'Do you advertise at my event?', 'How far will you travel?'],
};

export const birthdayCopy: OccasionCopy = {
  title: 'Birthday parties,',
  accent: 'big or small.',
  eyebrow: 'Backyard, tent, or ballroom',
  lead: 'A first birthday, a 30th, or an 80th. Tell us who it’s for and we’ll plan the music and the room around them.',
  heading: 'The party comes to you.',
  body: [
    'We set up in ballrooms, restaurants, tents, and backyards. A light-up dance floor on the patio changes a party more than almost anything else.',
    'Add karaoke, a photo montage on screen, a photo booth, or popcorn and cotton candy machines.',
  ],
  bullets: ['DJ & MC', 'LED dance floor, indoors or out', 'Photo montage on screen', 'Karaoke & games', 'Photo booths', 'Popcorn, cotton candy & inflatables'],
  photos: ['lounge-glow', 'led-floor-tent', 'room-3d-graffiti'],
  faqs: ['How do you work out the price?', 'Can we choose the music?', 'How early should I book?', 'What kinds of events do you do?'],
};

export const schoolCopy: OccasionCopy = {
  title: 'School events',
  accent: 'for every grade.',
  eyebrow: 'Pre-K to senior year',
  lead: 'Dances, graduation nights, field days, assemblies, and fundraisers, with clean music and an MC who can work with any age.',
  heading: 'Clean music, high energy.',
  body: [
    'Everything we play is the clean, radio-edited version unless you ask for something else. Our MCs can be as high-key or low-key as your school wants.',
    'For family nights we add group dances, contests, and karaoke. For fundraisers and assemblies, a game show with real buzzers.',
  ],
  bullets: ['High school & middle school dances', 'Graduation nights', 'Field days & assemblies', 'Family nights & fundraisers', 'Karaoke', 'Game shows'],
  photos: ['led-floor-stars', 'truss-setup', 'dance-crowd'],
  faqs: ['Do you play clean versions?', 'Are you insured?', 'How do you work out the price?', 'Do you advertise at my event?'],
};

export const privateCopy: OccasionCopy = {
  title: 'Private parties,',
  accent: 'any reason to celebrate.',
  eyebrow: 'Large or small, indoors or out',
  lead: 'Anniversaries, engagements, reunions, pool parties, and block parties. Tell us the place and the people, and we’ll bring the rest.',
  heading: 'You host. We run it.',
  body: [
    'We bring the sound, the lighting, and a host, so you can stay in the party instead of running it.',
    'Want it to feel like a lounge? Add white sofas, glowing tables, and an LED bar.',
  ],
  bullets: ['Anniversaries & engagements', 'Reunions & holiday parties', 'Pool & block parties', 'Lounge furniture & LED bar', 'Karaoke', 'Photo booths'],
  photos: ['lounge-ballroom', 'led-floor-patio', 'love-letters'],
  faqs: ['What kinds of events do you do?', 'How do you work out the price?', 'How far will you travel?', 'Can we choose the music?'],
};
