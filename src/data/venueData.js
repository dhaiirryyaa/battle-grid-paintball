export const VENUE = {
  name: 'Battle Grid Paintball',
  shortName: 'BATTLE GRID',
  tagline: 'Tactical Paintball Arena',
  address:
    'No. 16/17, Panchsheela Block, BEML Layout 3rd Stage, Rajarajeshwari Nagar, Bengaluru, Karnataka 560098',
  area: 'RR Nagar, South Bengaluru',
  coordinates: { lat: 12.9151931, lng: 77.5268744 },
  googleMapsUrl: 'https://maps.app.goo.gl/JxGj65KxNyjck4TG9',
  hours: '8:00 AM – 10:00 PM',
  days: 'Open All Days (Mon – Sun)',
  arrivalNote: 'Arrive 15 minutes early for registration, safety briefing & gear-up.',
  whatsappNumber: '919800000000', // Replace with venue's official WhatsApp number
  phoneDisplay: 'Book via WhatsApp / Playo / District',
  email: 'hello@battlegridpaintball.in', // Replace with official email
  heroHighlights: [
    { label: 'Arena Type', value: 'Rain-Proof', sub: 'Covered tactical turf' },
    { label: 'Open Daily', value: '8AM–10PM', sub: 'Floodlit evening slots' },
    { label: 'Group Sizes', value: '4 – 12 (RR Nagar) / 4 – 20 (Electronic City)', sub: 'Squads & corporate' },
    { label: 'Packages From', value: '₹599', sub: 'All safety gear included' },
  ],
};

export const GAME_MODES = [
  {
    id: 'tdm',
    name: 'Team Deathmatch',
    code: 'MODE 01',
    intensity: 'High',
    minPlayers: 4, maxPlayers: 16,
    duration: '15–20 mins / round',
    tagline: 'Pure squad elimination. Outflank, communicate, survive.',
    description:
      'Two squads start at opposite bunker zones on the paintball field. Eliminate all opposing players before the buzzer sounds to claim the grid.',
    objectives: [
      'Best-of-3 round format with side swaps',
      'Live marshal calls & instant hit checks',
      'Works great for first-timers and competitive squads',
    ],
    proTip: 'Use crossfire lanes along the angled steel bunkers instead of rushing center.',
    accent: '#ff5359',
  },
  {
    id: 'ctf',
    name: 'Capture The Flag',
    code: 'MODE 02',
    intensity: 'Tactical',
    minPlayers: 6, maxPlayers: 20,
    duration: '20 mins / round',
    tagline: 'Hold the line, break the flank, extract the flag.',
    description:
      'A high-strategy objective match where one missed call costs the zone. Split your squad into defenders, suppressors, and a fast runner to breach enemy HQ.',
    objectives: [
      'Central or dual-base flag extraction layouts',
      'Encourages real-time radio-style callouts',
      'Respawn option available for longer firefights',
    ],
    proTip: 'Pin the opposing defender with controlled bursts while your flanker sprints low.',
    accent: '#ff5359',
  },
  {
    id: 'last-squad',
    name: 'Last Squad Standing',
    code: 'MODE 03',
    intensity: 'Extreme',
    minPlayers: 6, maxPlayers: 24,
    duration: '10–15 mins / drop',
    tagline: 'Inspired by battle-royale zone pushes. Zero second chances.',
    description:
      'Tightening playable boundaries force every team closer to the center bunker cluster as the clock ticks down. High adrenaline and rapid decision-making.',
    objectives: [
      'Shrinking play zone announced every 3 minutes',
      'Single-elimination tension with spectator deck view',
      'Crowd favorite for weekend squad rivalries',
    ],
    proTip: 'Conserve your paint early—the final 2 minutes around the center require ammo.',
    accent: '#ff5359',
  },
  {
    id: 'corporate',
    name: 'Corporate Showdown',
    code: 'MODE 04',
    intensity: 'Custom',
    minPlayers: 12, maxPlayers: 40,
    duration: '2 – 3 hours',
    tagline: 'Structured team-building tournaments built for energy.',
    description:
      'Turn off Slack and lead under pressure. We organize bracket-style mini-tournaments with dedicated marshals, team jerseys, live scoreboards, and podium photos.',
    objectives: [
      'Custom round-robin or knockout tournament bracket',
      'Dedicated host, safety briefing & scoreboard tracking',
      'Flexible weekday & weekend corporate slots',
    ],
    proTip: 'Mix departments across squads for instant bonding and friendly rivalry.',
    accent: '#ff5359',
  },
  {
    id: 'birthday',
    name: 'Birthday Blitz',
    code: 'MODE 05',
    intensity: 'Fun / All-Levels',
    minPlayers: 8, maxPlayers: 24,
    duration: '90 – 120 mins',
    tagline: 'VIP arena takeover with custom modes & squad photos.',
    description:
      'Celebrate with an unforgettable action session. Enjoy private bunker matches, bonus ammo for the birthday MVP, and dedicated hangout space between rounds.',
    objectives: [
      'Protect the VIP / Birthday Captain special round',
      'Group photo session in full tactical loadout',
      'Easy add-on ammo refills for nonstop action',
    ],
    proTip: 'Book an evening floodlit slot for peak energy and dramatic arena atmosphere.',
    accent: '#ff5359',
  },
];

export const PACKAGES = [
  {
    id: 'rookie',
    name: 'Rookie Drop',
    badge: 'Starter',
    pellets: 50,
    pricePerPlayer: {
      standard: 599,
      birthday: 579,
      corporate: 549,
    },
    duration: '45 mins arena slot',
    description: 'Ideal for first-time players testing the grid with a quick, high-energy session.',
    features: [
      '50 paintballs per player',
      'Semi-auto tactical marker',
      'Full-face anti-fog mask & chest vest',
      'Safety briefing & live referee',
      '2–3 action-packed game rounds',
    ],
    popular: false,
  },
  {
    id: 'tactical',
    name: 'Tactical Strike',
    badge: 'Most Popular',
    pellets: 100,
    pricePerPlayer: {
      standard: 849,
      birthday: 799,
      corporate: 769,
    },
    duration: '60–75 mins arena slot',
    description: 'The sweet spot for squads who want multiple game modes and real tactical depth.',
    features: [
      '100 paintballs per player',
      'Upgraded balanced marker + neck guard',
      'Full-face anti-fog mask & armored vest',
      'Choice of TDM, Capture the Flag & Royale',
      'Referee-led tournament rounds + squad photo',
    ],
    popular: true,
  },
  {
    id: 'apex',
    name: 'Apex Loadout',
    badge: 'Full Send',
    pellets: 150,
    pricePerPlayer: {
      standard: 1199,
      birthday: 1099,
      corporate: 1049,
    },
    duration: '90+ mins arena slot',
    description: 'Maximum firepower and extended arena time for competitive squads and events.',
    features: [
      '150 paintballs per player',
      'Priority marker + tactical gloves & jumpsuit',
      'Full protective loadout & anti-fog mask',
      'Custom private game modes & bracket scoring',
      'Dedicated host & post-match highlight photos',
    ],
    popular: false,
  },
];

export const EXTRA_AMMO_ADDON = {
  label: 'Extra 50 Pellets Pod',
  price: 250,
  description: 'Keep the firefight going without pausing your squad momentum.',
};

export const PACKAGE_MODES = [
  { id: 'standard', label: 'Standard Squad', note: 'Friends & weekend crews (4+ players)' },
  { id: 'birthday', label: 'Birthday / Private', note: 'Special discounts for 8+ party guests' },
  { id: 'corporate', label: 'Corporate Outing', note: 'Best group rates for 12+ team members' },
];

export const GEAR_ITEMS = [
  {
    title: 'Full-Face Anti-Fog Mask',
    detail: 'High-visibility thermal lenses engineered for clear sightlines during play.',
    code: 'GEAR-01',
  },
  {
    title: 'Armored Chest & Neck Vest',
    detail: 'Lightweight padded tactical vests that absorb impact without restricting movement.',
    code: 'GEAR-02',
  },
  {
    title: 'Semi-Auto Paintball Marker',
    detail: 'Maintained, calibrated markers chronograph-checked for fair and safe gameplay.',
    code: 'GEAR-03',
  },
  {
    title: 'Referee & Safety Briefing',
    detail: 'Every session begins with a 15-minute hands-on briefing led by trained marshals.',
    code: 'SAFE-04',
  },
  {
    title: 'Rain-Proof Covered Arena',
    detail: 'Bengaluru rain never cancels your match—overhead shelter keeps the turf playable.',
    code: 'TURF-05',
  },
  {
    title: 'Sanitized Changing Area',
    detail: 'Dedicated locker/changing zones and washrooms so you can freshen up post-match.',
    code: 'BASE-06',
  },
];

const arenaPhotos = [
  ['cover', 'De099j7lIx8', 'Action', 'Behind cover', 'A masked player aims from behind stacked hay bales.', '22 Oct 2026'],
  ['friends', 'DdPHmLdkz8o', 'Squads', 'Red vs blue', 'Six friends pose beside the arena netting.', '13 Sep 2026'],
  ['lineup', 'DfLsW_FFL04', 'Squads', 'Squad lineup', 'Five players pose between the tyre bunkers.', '31 Oct 2026'],
  ['squads', 'DfLtJl3FKKQ', 'Arena', 'Under the lights', 'Both teams together inside the covered arena.', '31 Oct 2026'],
].map(([id, post, category, title, caption, stat])=>({
  id, category, title, caption, stat, tag:'Instagram', accent:'#fff', gradient:'bg-black',
  imageUrl:'/images/bg-'+id+'.jpg',
  source:'https://www.instagram.com/battlegridpaintball/p/'+post+'/',
}));

export const GALLERY_ITEMS = [
  ...arenaPhotos,
  {
    id: 1,
    category: 'Arena',
    title: 'Covered Tactical Bunker Grid',
    caption: 'Rain-proof overhead canopy with multi-angle cover lanes built for fast CQB action.',
    tag: 'RAIN-PROOF TURF',
    gradient: 'from-[#1a2510] via-[#0f1612] to-[#090B0D]',
    accent: '#ff5359',
    stat: '12+ Bunkers',
    imageUrl: '/images/grid-1.webp',
  },
  {
    id: 2,
    category: 'Action',
    title: 'Mid-Round Flanking Push',
    caption: 'Tight squad communication during a high-intensity Team Deathmatch push.',
    tag: 'TDM MATCH',
    gradient: 'from-[#28160c] via-[#17120e] to-[#090B0D]',
    accent: '#ff5359',
    stat: 'High Tempo',
    imageUrl: '/images/grid-2.webp',
  },
  {
    id: 3,
    category: 'Gear',
    title: 'Calibrated Tactical Loadout',
    caption: 'Freshly sanitized anti-fog masks, padded vests, and semi-auto markers ready for drop.',
    tag: 'PRO GEAR',
    gradient: 'from-[#11222b] via-[#0e151a] to-[#090B0D]',
    accent: '#ff5359',
    stat: 'Chrono-Checked',
    imageUrl: '/images/grid-3.webp',
  },
  {
    id: 4,
    category: 'Squads',
    title: 'Corporate Tournament Day',
    caption: 'Bengaluru tech teams battling through a custom knockout bracket under floodlights.',
    tag: 'TEAM BUILDING',
    gradient: 'from-[#23142e] via-[#140f1a] to-[#090B0D]',
    accent: '#ff5359',
    stat: '24 Players',
    imageUrl: '/images/grid-4.webp',
  },
  {
    id: 5,
    category: 'Arena',
    title: 'Floodlit Night Drop Zone',
    caption: 'Play after work until 10:00 PM with crisp stadium-grade lighting across every corner.',
    tag: 'NIGHT PLAY',
    gradient: 'from-[#16201a] via-[#101417] to-[#090B0D]',
    accent: '#ff5359',
    stat: 'Open till 10 PM',
    imageUrl: '/images/grid-5.webp',
  },
  {
    id: 6,
    category: 'Action',
    title: 'Capture The Flag Breach',
    caption: 'Split-second decisions at the center bunker to secure the winning extraction.',
    tag: 'OBJECTIVE MODE',
    gradient: 'from-[#2b121b] via-[#171014] to-[#090B0D]',
    accent: '#ff5359',
    stat: '20 Min Round',
    imageUrl: '/images/grid-6.webp',
  },
  {
    id: 7,
    category: 'Squads',
    title: 'Birthday Blitz Victory Photo',
    caption: 'Post-match podium celebration with full gear and bragging rights intact.',
    tag: 'CELEBRATIONS',
    gradient: 'from-[#222010] via-[#141410] to-[#090B0D]',
    accent: '#ff5359',
    stat: 'VIP Session',
    imageUrl: '/images/grid-7.webp',
  },
  {
    id: 8,
    category: 'Gear',
    title: 'Ammo Pods & Briefing Zone',
    caption: 'Rapid pellet refills between rounds so squads spend more time on the field.',
    tag: 'FAST RELOAD',
    gradient: 'from-[#112420] via-[#0e1514] to-[#090B0D]',
    accent: '#ff5359',
    stat: 'Bio-Degradable',
    imageUrl: '/images/grid-8.webp',
  },
];

export const TIME_SLOTS = [
  { time: '08:30 AM', period: 'Morning', status: 'Open' },
  { time: '10:00 AM', period: 'Morning', status: 'Open' },
  { time: '11:30 AM', period: 'Morning', status: 'Fast Filling' },
  { time: '02:00 PM', period: 'Afternoon', status: 'Open' },
  { time: '03:30 PM', period: 'Afternoon', status: 'Open' },
  { time: '05:00 PM', period: 'Evening', status: 'Popular' },
  { time: '06:30 PM', period: 'Evening', status: 'Popular' },
  { time: '08:00 PM', period: 'Night', status: 'Floodlit' },
];

export const FAQS = [
  {
    q: 'Does getting hit by a paintball hurt?',
    a: 'It feels like a quick snap of a rubber band. Every player receives a padded chest vest, neck protection, and a full-face anti-fog mask. Plus, our markers are chronograph-checked for a safe, balanced impact.',
  },
  {
    q: 'What if it rains during our booked slot?',
    a: 'Battle Grid Paintball features a covered, rain-proof tactical arena in RR Nagar—so Bengaluru showers never cancel or delay your match.',
  },
  {
    q: 'What should I wear to the venue?',
    a: 'Wear comfortable, breathable athletic clothes and closed-toe running or sports shoes with good grip. Paintballs are washable and bio-degradable, and ask the arena about optional jumpsuits.',
  },
  {
    q: 'How early should our squad arrive?',
    a: 'Please arrive at least 15 minutes before your scheduled slot for check-in, gear allocation, and the mandatory safety briefing so you get your full playtime on the field.',
  },
  {
    q: 'Can we buy extra paintballs during the game?',
    a: 'Yes! Extra 50-pellet refill pods can be added during online booking or purchased on-site between rounds anytime.',
  },
  {
    q: 'Is it suitable for first-timers and birthday/corporate groups?',
    a: 'Absolutely. Most weekend players are first-timers. Our marshals explain rules clearly, balance teams, and run custom modes for birthdays and corporate team-building events.',
  },
];
