export const profile = {
  name: "Theo",
  fullName: "Theodhore Riyanto",
  role: "Full-stack Developer & Web3 Builder",
  email: "theodhore.dev@gmail.com",
  github: "https://github.com/theodhorex",
  x: "https://x.com/0xnoxxs",
  description:
    "Theodhore Riyanto (Theo) builds web applications, tools for developers and AI agents, and on-chain interfaces.",
};

type Project = {
  slug: string;
  name: string;
  year: string;
  field: string;
  title: string;
  body: string;
  repo?: string;
  demo?: string;
  status?: string;
  featured?: boolean;
  artwork?: {
    width: number;
    height: number;
    alternateWidth?: number;
    alternateHeight?: number;
    alt: string;
    alternateAlt: string;
  };
};

const entries: Project[] = [
  {
    slug: "sigma-virtual-office",
    name: "SIGMA Virtual Office",
    year: "2026",
    field: "Real-time collaboration",
    title: "A virtual office you can walk through",
    body: "Walk up to a teammate to talk, move into a private room, or build a custom pixel-art floor plan. Phaser powers the workspace and LiveKit handles proximity audio.",
    repo: "SIGMA_Virtual_Office",
    status: "In development",
    featured: true,
    artwork: {
      width: 1015,
      height: 913,
      alt: "Pixel-art office with desks, a lounge, and a koi pond",
      alternateAlt: "Floor-plan editor with a furniture catalog",
    },
  },
  {
    slug: "cleargate",
    name: "ClearGate",
    year: "2026",
    field: "AI agents · X Layer",
    title: "Programmable spending controls for AI agents",
    body: "An on-chain vault checks who an agent can pay and how much it can spend. Teams can require approvals and settle several authorized payments in a batch on X Layer testnet.",
    repo: "ClearGate",
    status: "Testnet",
    featured: true,
  },
  {
    slug: "metropolix",
    name: "Metropolix",
    year: "2026",
    field: "Game · NEAR",
    title: "A pixel city builder with an on-chain economy",
    body: "Players build fantasy cities and save them to a Rust contract on NEAR. They can trade, raid other cities, and verify the economy in the browser.",
    repo: "metropolix",
    demo: "https://metropolix-city.vercel.app/play",
    featured: true,
    artwork: {
      width: 1280,
      height: 800,
      alt: "Metropolix city-building game",
      alternateAlt: "Metropolix project overview",
    },
  },
  {
    slug: "worker-dashboard",
    name: "Worker Dashboard",
    year: "2026",
    field: "Developer tools · Bun",
    title: "A live monitor for AI workers",
    body: "A dashboard that runs locally and reads existing worker logs to show token usage, runtimes, completed runs, and fallback models. It also lets operators change the order in which workers try models.",
    repo: "worker-dashboard",
    featured: true,
    artwork: {
      width: 964,
      height: 1440,
      alternateWidth: 1382,
      alternateHeight: 1440,
      alt: "Worker monitor with activity, token usage, and recent runs",
      alternateAlt: "Leaderboard comparing model performance and usage",
    },
  },
  {
    slug: "sigma-finance",
    name: "SIGMA Finance",
    year: "2026",
    field: "ERP · Accounting",
    title: "Double-entry bookkeeping from spreadsheet imports",
    body: "The finance module imports transactions from CSV and Excel, posts balanced journal entries, and produces reports for profit and loss and the balance sheet.",
    repo: "sigma_finance_features",
  },
  {
    slug: "annual-agenda",
    name: "Annual Agenda",
    year: "2026",
    field: "Planning · Next.js",
    title: "A full year of agendas in one view",
    body: "Teams can put meetings, training, and deadlines on a year-long timeline, drill into individual weeks, and export the agenda to Excel or PDF.",
    repo: "ichibot-kanban-agenda",
  },
  {
    slug: "scrip",
    name: "Scrip",
    year: "2026",
    field: "AI agents · NEAR",
    title: "Spending limits for AI agents",
    body: "Scrip gives agents a budget through a spending mandate on NEAR. The contract checks the recipient, amount, and frequency before authorizing a payment.",
    repo: "scrip",
    demo: "https://scrip-dev.vercel.app/try",
    artwork: {
      width: 1280,
      height: 800,
      alt: "Scrip project artwork",
      alternateAlt: "Scrip project overview",
    },
  },
  {
    slug: "event-ticketing",
    name: "Event Ticketing",
    year: "2026",
    field: "Full-stack · Next.js",
    title: "Event checkout and QR check-in",
    body: "Organizers create events and ticket tiers. Attendees buy tickets and check in with a QR code. The checkout handles concurrent purchases against limited ticket stock.",
    repo: "event_ticketing",
  },
  {
    slug: "dss-project",
    name: "Student Stress DSS",
    year: "2026",
    field: "Machine learning · Python",
    title: "An explainable decision-tree project",
    body: "A Flask and scikit-learn prototype that uses questionnaire responses to explore patterns in student stress. It shows the decision path behind each prediction.",
    repo: "DSS_Project",
  },
  {
    slug: "kasirin",
    name: "KasirIn",
    year: "2026",
    field: "Desktop · VB.NET",
    title: "A Windows desktop point-of-sale app",
    body: "A Windows Forms project with screens for checkout, products, suppliers, expenses, and sales reports.",
    repo: "KasirIn",
  },
  {
    slug: "dead-man-switch",
    name: "Dead Man’s Switch",
    year: "2026",
    field: "Hackathon · Sui",
    title: "A last message for EVE Frontier pilots",
    body: "Pilots set a check-in interval and choose a beneficiary. If the interval runs out, a Move contract on Sui testnet can release the deposit and final message.",
    repo: "dead-man-switch",
    demo: "https://dead-mans-switch-gilt.vercel.app/",
    artwork: {
      width: 1280,
      height: 800,
      alt: "Dead Man’s Switch project artwork",
      alternateAlt: "Dead Man’s Switch project overview",
    },
  },
  {
    slug: "jurnal-sekolah",
    name: "Jurnal Sekolah",
    year: "2023",
    field: "Education · Laravel",
    title: "A digital journal for teachers",
    body: "A collaborative Laravel project for recording school journal entries and organizing class and student records.",
    repo: "jurnal_sekolah",
  },
  {
    slug: "koperasi-sekolah",
    name: "Koperasi Sekolah",
    year: "2023",
    field: "School operations · Laravel",
    title: "Inventory and checkout for a school co-op",
    body: "A Laravel application with a cashier workflow, product and stock management, and transaction reports.",
    repo: "koperasi-sekolah",
  },
  {
    slug: "lelang",
    name: "Lelang",
    year: "2023",
    field: "Auction platform · Laravel",
    title: "Auction listings and bidding",
    body: "A Laravel web app for creating auction listings, placing bids, and managing user profiles.",
    repo: "lelang-new",
  },
  {
    slug: "program-ts",
    name: "Program TS",
    year: "2022",
    field: "Administration · Laravel",
    title: "Class and equipment requirements",
    body: "An early Laravel project for recording class details and equipment requirements, with an administrative review workflow.",
    repo: "program_ts",
  },
  {
    slug: "certification-inixindo",
    name: "Certification Inixindo",
    year: "2022",
    field: "Certificates · Laravel",
    title: "Certificate records and PDF export",
    body: "A Laravel project for adding and editing certificate records and generating printable PDFs.",
    repo: "Certification_Inixindo",
  },
  {
    slug: "loakin",
    name: "Loakin",
    year: "2022",
    field: "Mobile · Flutter",
    title: "A mobile catalog for secondhand items",
    body: "An early Flutter project with screens for browsing listings by category, viewing item details, and posting items.",
    repo: "loakin_app_new",
  },
];

export const projects = entries.map((project) => ({
  ...project,
  repository: project.repo && `${profile.github}/${project.repo}`,
  artwork: project.artwork && {
    ...project.artwork,
    cover: `/theo/projects/${project.slug}.webp`,
    alternate: `/theo/projects/${project.slug}-alt.webp`,
  },
}));
