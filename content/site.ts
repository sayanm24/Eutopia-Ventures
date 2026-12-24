/**
 * EUTOPIA VENTURES — all editable site content lives here.
 * Rule: real facts only. No invented stats, reviews, logos or awards.
 * `null` / TODO values are hidden or shown as placeholders until filled in.
 */

export type WorkStatus = "live" | "in-development" | "planning";
export type FounderId = "debanjan" | "sayan";

export interface Work {
  id: string;
  name: string;
  oneLiner: string;
  tags: string[];
  status: WorkStatus;
  year: number | null; // TODO when null
  url: string | null;
  /** Placeholder visual until real screenshots exist: two gradient stops. */
  visual: { from: string; to: string; accent: string };
  /** Real artwork for the card's visual side. fit "cover" (default) crops to fill; "contain" shows the whole image over a blurred copy of itself. position = CSS object-position. */
  image?: { src: string; alt: string; position?: string; fit?: "cover" | "contain" };
}

export interface Founder {
  id: FounderId;
  name: string;
  firstName: string;
  role: string;
  bio: string | null; // TODO
  photo: string | null; // path under /public, e.g. "/founders/sayan.jpg"
  socials: { label: string; href: string; show?: "qr" | "word" }[];
}

export interface ProcessStep {
  name: string;
  /** 1-based week the step starts and ends in (inclusive). */
  start: number;
  end: number;
  summary: string;
  points: string[];
  aiAccelerated?: boolean;
  ongoing?: boolean;
}

export interface ProcessTrack {
  id: string;
  label: string;
  weeks: number;
  steps: ProcessStep[];
}

export interface FaqItem {
  q: string;
  a: string;
  todo?: boolean;
}

export const site = {
  name: "EUTOPIA VENTURES",
  shortName: "EUTOPIA",
  description:
    "EUTOPIA VENTURES is a founder-led studio in Kolkata, India. We build ventures, brands, experiences and digital products: web apps, AI products, brand identities and fan experiences.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  email: "team.eutopiaventures@gmail.com",
  udyam: "UDYAM-WB-10-0236751", // MSME Udyam registration, shown in the footer
  phone: null as string | null, // hidden while null
  domain: null as string | null, // TODO: buy a domain (needed for branded booking emails)
  location: "Kolkata, India",
  timeZone: "Asia/Kolkata",
  status: "Open for projects",
  socials: [] as { label: string; href: string }[], // TODO: company socials
} as const;

/** Where the QR code on the business card points. */
export const cardQrUrl = "https://eutopia-ventures.vercel.app";

// ---------- Pages, sections and visibility (contract: docs/PLAN-restructure.md 3.1 / 3.4) ----------

export type PageKey = "experiences" | "studio"; // "/" (home) can never be hidden
export type ItemKey = "statusBadge"; // the "Open for projects" badge everywhere
export const sectionKeys = {
  home: ["cardShowcase", "experiencesSpotlight", "studioCard", "works", "trailer", "whyUs", "founders", "faq", "askAi", "contact"],
  studio: ["services", "process", "join", "cta"],
  experiences: ["screenings", "meetups", "merch", "cta"],
} as const;
export type SectionPage = keyof typeof sectionKeys; // "home" | "studio" | "experiences"
export type SectionKey = { [P in SectionPage]: `${P}.${(typeof sectionKeys)[P][number]}` }[SectionPage];
// e.g. "home.works", "studio.process", "experiences.merch"

export const visibilityDefaults = {
  pages: { experiences: true, studio: true },
  sections: Object.fromEntries(
    Object.entries(sectionKeys).flatMap(([p, ks]) => ks.map((k) => [`${p}.${k}`, true])),
  ) as Record<SectionKey, boolean>,
  works: { skyhaze: true, "fandom-fest": true, "eutopia-chat": false, "portfolio-maker": false } as Record<string, boolean>,
  items: { statusBadge: true },
};

export type NavIcon = "home" | "works" | "experiences" | "studio" | "join" | "about" | "founders" | "faq" | "contact";
/** Sidebar link. `section` / `page` tie it to a visibility switch (hidden if either is off). */
export type NavItem = {
  label: string;
  href: string;
  icon?: NavIcon;
  section?: SectionKey;
  page?: PageKey;
  hidden?: true;
  children?: readonly NavItem[];
};

/** One menu for every page, in sidebar order. Hrefs are always absolute ("/#works"). */
export const nav: readonly NavItem[] = [
  { label: "Home", href: "/", icon: "home" },
  { label: "Works", href: "/#works", icon: "works", section: "home.works" },
  {
    label: "Experiences",
    href: "/experiences",
    icon: "experiences",
    page: "experiences",
    children: [
      { label: "Cinema Fan Expo", href: "/experiences#screenings", section: "experiences.screenings" },
      { label: "Merch", href: "/experiences#merch", section: "experiences.merch" },
      { label: "Meetups", href: "/experiences#meetups", section: "experiences.meetups" },
    ],
  },
  {
    label: "Studio",
    href: "/studio",
    icon: "studio",
    page: "studio",
    children: [
      { label: "Services", href: "/studio#services", section: "studio.services" },
      { label: "Process", href: "/studio#process", section: "studio.process" },
      { label: "Join", href: "/studio#join", section: "studio.join" },
    ],
  },
  { label: "About", href: "/#about", icon: "about", section: "home.whyUs" },
  { label: "Founders", href: "/#founders", icon: "founders", section: "home.founders" },
  { label: "FAQ", href: "/#faq", icon: "faq", section: "home.faq" },
  { label: "Contact", href: "/#contact", icon: "contact", section: "home.contact" },
];

/** "Join" section: anyone can write to us to join the team. */
export const join = {
  eyebrow: "Join",
  headline: "Want to build with us?",
  body: "We are two founders, and we like meeting people who make things. Tell us what you do and what you would want to work on.",
} as const;

/**
 * Business card, back side. Phone numbers are stored only as Morse (one group per digit), so no
 * readable number is in the page or the code. Morse is a code, not encryption: anyone can decode it.
 * To take a number off the card, set its value to "".
 */
export const cardMorse: Record<FounderId, string> = {
  debanjan: "--... ----. ---.. ----- ---.. -.... ..... .---- --... ....-",
  sayan: "---.. ----- .---- --... --... -.... -.... ..--- .---- .----",
};

export const hero = {
  eyebrow: "Founder-led venture studio · Kolkata",
  headline: "We build ventures, brands, experiences and digital products.",
  subtitle:
    "Two founders who design and write the code: web apps, AI products, brands and fan experiences, from first sketch to launch.",
} as const;

export const services = [
  "Product & UI/UX Design",
  "Web Development",
  "AI Products",
  "Branding",
] as const;

export const works: Work[] = [
  {
    id: "skyhaze",
    name: "SkyHaze",
    oneLiner:
      "A weather app that plays music matched to the sky: YouTube for everyone, Spotify Premium on request. Formerly EUTOPIA Weather.",
    tags: ["Weather", "Music", "YouTube", "Spotify", "Vercel"],
    status: "live",
    year: 2026,
    url: "https://eutopia-weather.vercel.app",
    visual: { from: "#0E1A3A", to: "#2B4C8C", accent: "#F3D98E" },
    image: { src: "/media/works/skyhaze.png", alt: "SkyHaze on phone and laptop: live forecast, 3D weather globe and music for the weather", fit: "contain" },
  },
  {
    id: "fandom-fest",
    name: "EUTOPIA Experiences",
    oneLiner: "Experiential Entertainment & Fandom Commerce",
    tags: [], // TODO
    status: "in-development",
    year: null,
    url: "/experiences",
    visual: { from: "#2A0F1F", to: "#6B1E3A", accent: "#F3D98E" },
    image: { src: "/media/works/experiences.png", alt: "EUTOPIA Experiences merch stand in a cinema lobby: T-shirts, figures, keychains and order QR codes", position: "58% 50%" },
  },
  {
    id: "anime-expos",
    name: "Anime Conventions and Fandom Expos",
    oneLiner: "Curated conventions, expos and community gatherings built for anime and pop-culture fans.",
    tags: [],
    status: "in-development",
    year: null,
    url: null,
    visual: { from: "#1A0F2E", to: "#4A2370", accent: "#F3D98E" },
    image: { src: "/media/anime/night-gate.webp", alt: "Yuto, a swordsman in an ivory coat, looks back over his shoulder on a lantern-lit wisteria lane as a horned demon walks towards him", position: "56% 70%" },
  },
  {
    id: "eutopia-chat",
    name: "EUTOPIA Chat", // TODO: confirm final name
    oneLiner: "",
    tags: ["Real-time", "Messaging"],
    status: "in-development",
    year: null,
    url: null,
    visual: { from: "#0B2420", to: "#1D5A4C", accent: "#F3D98E" },
  },
  {
    id: "portfolio-maker",
    name: "Portfolio Maker",
    oneLiner: "Build a portfolio site in minutes.",
    tags: ["Website builder"],
    status: "planning",
    year: null,
    url: null,
    visual: { from: "#231A0C", to: "#5C4318", accent: "#F3D98E" },
  },
];

export const statusLabel: Record<WorkStatus, string> = {
  live: "Live",
  "in-development": "In development",
  planning: "Planning",
};

/** Chapters of the hero studio loop, in order. `start` = second the chapter begins in the 32 s video. Status comes from `works`. */
export const studioStory = [
  { workId: "skyhaze", name: "SkyHaze", build: "Building SkyHaze", business: "Tracking sales and users", start: 0 },
  { workId: "fandom-fest", name: "EUTOPIA Experiences", build: "Building EUTOPIA Experiences", business: "Emailing a partner about a SkyHaze demo", start: 10.5 },
  { workId: "portfolio-maker", name: "EUTOPIA Portfolio", build: "Prototyping Portfolio", business: "Inviting creators to Anime Fandom", start: 21 },
] as const;

/** /experiences page + home spotlight card. Admin-editable (lib/content-schema.ts). Facts only: in development. */
export const experiences = {
  eyebrow: "EUTOPIA Experiences",
  headline: "Experiential entertainment & fandom commerce",
  intro:
    "In-theatre merch showcases, anime meetups and pre-order merch drops for fans. EUTOPIA Experiences is in development; this is what we are building.",
  screenings: { title: "In theatre merch showcase", body: "Our merch on show in theatres, so fans can see it up close in the places where they already gather to watch." },
  meetups: { title: "Anime meetups", body: "In-person meetups where anime fans come together around the shows they love." },
  merch: { title: "Pre-order merch drops", body: "Limited merch drops you pre-order, so each run is made for the fans who want it." },
  cta: { headline: "Want to be part of it?", body: "Tell us what you would like to see, or talk to us about working together." },
  spotlight: {
    eyebrow: "EUTOPIA Experiences",
    headline: "Experiential entertainment & fandom commerce",
    body: "In-theatre merch showcases, anime meetups and pre-order merch drops for fans. In development.",
    linkLabel: "Explore Experiences",
  },
};

/** Home card linking to /studio. Admin-editable. */
export const studioCard = {
  eyebrow: "EUTOPIA Studio",
  headline: "Design and code for your product",
  body: "Web apps, websites, AI products and brands, designed and built by the two founders, with a week-by-week plan.",
  linkLabel: "Explore the Studio",
} as const;

/**
 * Section headings (eyebrow, headline + highlighted tail, optional side text). Admin-editable.
 * `accent` is the gold-foil part shown after `headline`.
 */
export interface SectionHeading {
  eyebrow: string;
  headline: string;
  accent: string;
  body: string;
}
export const sectionHeadings = {
  works: {
    eyebrow: "Selected works",
    headline: "Products we build",
    accent: "and ship",
    body: "Our own products, from live to still on the drawing board. Each one is designed and coded by the two of us.",
  },
  trailer: {
    eyebrow: "Product trailer",
    headline: "SkyHaze",
    accent: "in 99 seconds",
    body: "The launch trailer for SkyHaze, our weather app with a soundtrack. Turn the sound on.",
  },
  services: { eyebrow: "What we do", headline: "", accent: "", body: "From first sketch to shipped product" },
  process: {
    eyebrow: "How we work",
    headline: "A plan you can",
    accent: "see, week by week",
    body: "A typical plan for each kind of project. After our first call you get one made for your project.",
  },
  whyUs: {
    eyebrow: "About",
    headline: "A small studio,",
    accent: "on purpose",
    body: "EUTOPIA VENTURES is two founders in Kolkata. We keep it small so the people you talk to are the people doing the work.",
  },
  founders: { eyebrow: "The founders", headline: "The two people", accent: "you’ll work with", body: "" },
  faq: { eyebrow: "FAQ", headline: "Good", accent: "questions", body: "" },
} satisfies Record<string, SectionHeading>;
export type HeadingKey = keyof typeof sectionHeadings;

export const trailer = {
  title: "SkyHaze — product trailer",
  mp4: "/media/trailer.mp4",
  webm: "/media/trailer.webm",
  preview: "/media/trailer-preview.mp4",
  poster: "/media/trailer-poster.jpg",
} as const;

export const whyUs = [
  {
    title: "Founders who design and code",
    body: "The people who design your product also build it. What you approve in the design is what ships.",
  },
  {
    title: "Working prototypes, early",
    body: "You click through a real coded prototype early in the project, not a static picture, and give feedback on your own devices.",
  },
  {
    title: "Talk to the founders directly",
    body: "No account managers in between. You speak with the two people who make the decisions and write the code.",
  },
  {
    title: "Modern, AI-assisted workflow",
    body: "We use AI tools to move faster on research, prototyping and code, and we review every result ourselves.",
  },
] as const;

/** Typical plans per project type. TODO(founders): confirm week ranges. */
export const processTracks: ProcessTrack[] = [
  {
    id: "product",
    label: "Product & UI/UX",
    weeks: 8,
    steps: [
      { name: "Discovery", start: 1, end: 1, summary: "We learn your goals, users and constraints, and agree on what success looks like.", points: ["Kick-off call with both founders", "Goals, users and scope written down", "Risks and open questions listed"] },
      { name: "UX flows", start: 1, end: 2, summary: "We map the key journeys and screens before any visual polish.", points: ["User flows for the core tasks", "Wireframes you can comment on", "Agreed screen list"] },
      { name: "Live prototype", start: 2, end: 5, summary: "A clickable, coded prototype that grows into the real frontend.", points: ["Real code, not a picture", "Feedback on your own devices", "Iterate weekly"], aiAccelerated: true },
      { name: "UI & design system", start: 3, end: 6, summary: "Visual design and a reusable component system.", points: ["Typography, colour, components", "Responsive layouts", "Accessible by default"] },
      { name: "Backend & integrations", start: 5, end: 7, summary: "Data, auth, payments and third-party APIs wired in.", points: ["Database and auth", "APIs and integrations", "Admin tools where needed"] },
      { name: "QA & launch", start: 7, end: 8, summary: "Testing across devices, performance work and go-live.", points: ["Cross-device testing", "Performance and SEO checks", "Deploy and hand-over"] },
      { name: "Support", start: 8, end: 8, summary: "We stay on for fixes and improvements after launch.", points: ["Bug fixes", "Iterations from real usage"], ongoing: true },
    ],
  },
  {
    id: "website",
    label: "Website",
    weeks: 5,
    steps: [
      { name: "Discovery", start: 1, end: 1, summary: "Goals, audience, content and references.", points: ["Kick-off call", "Sitemap and content plan"] },
      { name: "UX flows", start: 1, end: 2, summary: "Page structure and wireframes.", points: ["Wireframes", "Content hierarchy"] },
      { name: "Live prototype", start: 2, end: 3, summary: "A coded prototype of the key pages.", points: ["Real code in the browser", "Feedback on your devices"], aiAccelerated: true },
      { name: "UI & design system", start: 2, end: 4, summary: "Visual design, motion and components.", points: ["Brand-fit visuals", "Motion and interactions"] },
      { name: "Backend & integrations", start: 3, end: 4, summary: "CMS, forms, booking and analytics.", points: ["Editable content", "Forms and integrations"] },
      { name: "QA & launch", start: 4, end: 5, summary: "Testing, performance and go-live.", points: ["Lighthouse and SEO checks", "Deploy"] },
      { name: "Support", start: 5, end: 5, summary: "Fixes and updates after launch.", points: ["Content updates", "Fixes"], ongoing: true },
    ],
  },
  {
    id: "ai",
    label: "AI product",
    weeks: 8,
    steps: [
      { name: "Discovery", start: 1, end: 1, summary: "Which problem AI should solve, and how we will know it works.", points: ["Use cases and data", "Success criteria"] },
      { name: "UX flows", start: 1, end: 2, summary: "How people will work with the AI, including failure cases.", points: ["Flows and edge cases", "Trust and feedback loops"] },
      { name: "Live prototype", start: 2, end: 4, summary: "A working prototype with real model calls.", points: ["Real outputs early", "Prompt and model experiments"], aiAccelerated: true },
      { name: "UI & design system", start: 3, end: 6, summary: "Interface and components for the product.", points: ["Responsive UI", "Accessible components"] },
      { name: "Backend & integrations", start: 4, end: 7, summary: "Model pipeline, data, auth and evaluation.", points: ["APIs and storage", "Evaluation and guardrails"] },
      { name: "QA & launch", start: 7, end: 8, summary: "Testing, monitoring and go-live.", points: ["Quality checks", "Deploy and monitor"] },
      { name: "Support", start: 8, end: 8, summary: "Improve with real usage after launch.", points: ["Fixes", "Model and prompt updates"], ongoing: true },
    ],
  },
  {
    id: "branding",
    label: "Branding",
    weeks: 4,
    steps: [
      { name: "Discovery & audit", start: 1, end: 1, summary: "Who you are, who you serve, and where your current brand stands.", points: ["Brand workshop", "Audit of existing assets", "References and competitors"] },
      { name: "Strategy & naming", start: 1, end: 2, summary: "Positioning, tone of voice and, when needed, a name.", points: ["Positioning and tone of voice", "Naming options when needed"] },
      { name: "Identity design", start: 2, end: 3, summary: "Logo, type and colour, shown in real contexts, not just on a white page.", points: ["Several directions to compare", "Logo, typography, colour"], aiAccelerated: true },
      { name: "Guidelines & assets", start: 3, end: 4, summary: "Usage rules and files prepared for web, product and print.", points: ["Brand guidelines", "Export kits and templates"] },
      { name: "Rollout", start: 4, end: 4, summary: "Final delivery and help applying the brand afterwards.", points: ["Final asset delivery", "Ongoing design help"], ongoing: true },
    ],
  },
];

export const founders: Founder[] = [
  {
    id: "debanjan",
    name: "Debanjan Roy",
    firstName: "Debanjan",
    role: "Co-founder & CEO",
    bio: null, // TODO
    photo: null, // TODO: /public/founders/debanjan.jpg
    socials: [
      { label: "GitHub", href: "https://github.com/debanjannnn05" },
    ],
  },
  {
    id: "sayan",
    name: "Sayan Mahata",
    firstName: "Sayan",
    role: "Co-founder & CTO",
    bio: null, // TODO
    photo: null, // TODO: /public/founders/sayan.jpg
    socials: [
      { label: "LinkedIn", href: "https://www.linkedin.com/in/sayanm24/" },
      { label: "GitHub", href: "https://github.com/sayanm24" },
      { label: "Instagram", href: "https://www.instagram.com/sayanm.24/" },
    ],
  },
];

export const faq: FaqItem[] = [
  {
    q: "What does EUTOPIA VENTURES do?",
    a: "We design and build digital products: web apps, websites, AI products and brand identities. The same two founders handle research, design and code, so nothing gets lost between a designer and a developer.",
  },
  {
    q: "How much does a project cost?",
    a: "TODO: pricing answer.",
    todo: true,
  },
  {
    q: "How long does a project take?",
    a: "It depends on scope. After the first call we send a week-by-week plan, like the one on our Studio page, so you know what happens when.",
  },
  {
    q: "How do we start working together?",
    a: "Book a free 30-minute call with one of the founders using “Let's talk”. We talk through what you need, why it matters and what success looks like, then follow up with a plan.",
  },
  {
    q: "Who will I work with?",
    a: "Directly with the founders, Debanjan and Sayan. There are no account managers in between.",
  },
  {
    q: "Do you use AI in your work?",
    a: "Yes. We use AI tools to speed up research, prototyping and coding. Every output is reviewed by us before it reaches you.",
  },
  {
    q: "What happens after launch?",
    a: "We stay available for fixes and improvements. The support scope is agreed up front in the proposal.",
  },
];

export interface AiTarget {
  name: string;
  /** With `{q}`: the prompt is prefilled through the URL. Without: we copy the prompt and open the site. */
  url: string;
}

export const askAi = {
  prompt:
    "Tell me about EUTOPIA VENTURES, the digital product studio from Kolkata, India, founded by Debanjan Roy and Sayan Mahata. What do they build, and what is it like to work with them?",
  // Prefill support per third-party sources (2026-12); not tested in a browser yet. TODO: click-test each.
  targets: [
    { name: "ChatGPT", url: "https://chatgpt.com/?q={q}" },
    { name: "Perplexity", url: "https://www.perplexity.ai/search?q={q}" },
    { name: "Google AI Mode", url: "https://www.google.com/search?udm=50&q={q}" },
    { name: "Claude", url: "https://claude.ai/new" }, // ?q= reported unreliable → copy fallback
    { name: "Gemini", url: "https://gemini.google.com/app" }, // no documented prefill
    { name: "Grok", url: "https://grok.com/" }, // prefill reported but unconfirmed
  ] satisfies AiTarget[],
} as const;

/** Site-wide announcement (admin-editable). mode: "off" | "popup" | "banner". */
export const announcement = {
  mode: "popup",
  headline: "We're inviting multiplexes and screens across India to partner with us",
  body: "We're developing fan screenings and in-theatre merch showcases with cinemas. Both are in development.",
  bookLabel: "Book a call",
  emailLabel: "Email us",
  emailSubject: "Partnering with EUTOPIA",
} as const;

export const cta = {
  headline: "Start your project with EUTOPIA VENTURES",
} as const;

export const booking = {
  /**
   * Starting availability (IST) used until the founders save their own hours in /admin.
   * TODO(founders): replace with real hours in the admin panel.
   */
  defaultWeekly: {
    "0": [],
    "1": [{ start: "11:00", end: "13:00" }, { start: "15:00", end: "18:00" }],
    "2": [{ start: "11:00", end: "13:00" }, { start: "15:00", end: "18:00" }],
    "3": [{ start: "11:00", end: "13:00" }, { start: "15:00", end: "18:00" }],
    "4": [{ start: "11:00", end: "13:00" }, { start: "15:00", end: "18:00" }],
    "5": [{ start: "11:00", end: "13:00" }, { start: "15:00", end: "18:00" }],
    "6": [],
  },
  minNoticeHours: 12,
  horizonDays: 21,
  durationMinutes: 30,
  medium: "Google Meet",
  intro:
    "In this call we map out what you need, why it matters and what success looks like. By the end we'll both know the scope, and whether we're the right team for it.",
} as const;
