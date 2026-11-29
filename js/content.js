/* ------------------------------------------------------------------
   CONTENT — edit this file to change the work, tools and contact.
   preview: an image path, or "vector:menu" for a drawn (SVG) preview.
   hero (optional): the Selected work card's image — wins over preview.
   live (optional): a status line shown on the card with a green dot, in place of the org · type label.
   video (optional): { src, poster } — the card gets a play button that opens it in an overlay, with sound.
   file / serial / type / org / role / status feed the data-card readouts.
------------------------------------------------------------------- */
window.SITE = {
  email: "ar.kalloldeb@gmail.com",
  band: ["Signal found", "Design.sys", "Still building", "Ship_it", "Vol_03", "Signal over noise"],
  work: [
    { title: "Reimagining Digital Menu", line: "A revolutionary digital menu that redefines this space and creates a paradigm experience, currently live in marquee restaurants in Bangalore.",
      file: "DINEOUT.DAT", serial: "PRJ-01-A", org: "Swiggy", type: "Product", role: "Design lead", status: "Shipped", live: "Live in top restaurants in Bangalore — Biergarten, Roxie, Tropika, ICB", preview: "vector:menu", hero: "assets/work/work-dineout.jpg", video: { src: "case-studies/assets/digital-menu/promo-film.mp4", poster: "case-studies/assets/digital-menu/promo-hero.jpg" }, href: "case-studies/digital-menu.html" },
    { title: "Dineout Redesign", line: "Redesigning the whole Dineout storefront experience, creating the ideal intersection of design, product, tech and business.",
      file: "HOME.DAT", serial: "PRJ-02-H", org: "Swiggy", type: "Product", role: "Design manager", status: "Shipped", preview: "assets/work/work-dineout-home-hero.jpg", hero: "assets/work/work-dineout-home-hero.jpg", heroPos: "50% 22%", href: "case-studies/dineout-home.html" },
    { title: "Sustane", line: "A nutrition and health app that knows Indian food and your body's numbers, and tells you what to do about both.",
      file: "SUSTANE.DAT", serial: "PRJ-03-S", org: "Quantifit", type: "iPhone app", role: "Designer + builder", status: "App Store", live: "Personal project — Live on the App Store", preview: "assets/work/work-sustane.jpg", hero: "assets/work/work-sustane-hero.jpg", heroPos: "50% 22%", href: "case-studies/sustane.html" }, // heroPos: where the cover sits in the card (lower % = the picture sits lower)
    { title: "Omni Coach", line: "A training app with a coach in your pocket. Every morning, today's plan adapts to how your body is actually doing.",
      file: "OMNI.DAT", serial: "PRJ-04-C", org: "Quantifit", type: "iPhone + Watch", role: "Designer + builder", status: "App Store", live: "Personal project — Live on the App Store", preview: "assets/work/work-omni.jpg", hero: "assets/work/work-omni-hero.jpg", heroPos: "50% 34%", href: "case-studies/omni-coach.html" },
    // ready for later (Social Manager now lives in the Human × AI ring below):
    // { title: "Video Editor", line: "Raw phone clips go in; a captioned, graded, ready-to-post reel comes out. A whole edit suite behind one button.",
    //   file: "EDIT.DAT", serial: "PRJ-04-D", org: "Independent", type: "Tool", role: "Designer + builder", status: "Beta", preview: "assets/work/laptop.webp", href: "#" },
  ],
  // §04 fusion — the back of the card, after the hands touch. Edit freely.
  // tools: [name, daily?] — daily ones are drawn filled (your everyday drivers)
  ai: {
    lede: "An early adopter, fluent in Claude, GPT and Gemini, and at home with image, video and coding models. I've built tools with them and woven them into my everyday workflow, to cut the busywork, move faster and ship well-thought-out work in a fraction of the time.",
    // the ring of cards round the flower hand: each opens its case study (line: the one-line subtext on the card)
    projects: [
      { title: "Iconcraft", type: "Icon studio", status: "Live", line: "An icon studio that draws real, editable vectors.", preview: "assets/work/ai-iconcraft-clean.jpg", video: { src: "case-studies/assets/iconcraft/iconcraft-promo-1x1.mp4", poster: "case-studies/assets/iconcraft/iconcraft-promo-1x1-poster.jpg" }, href: "case-studies/iconcraft.html" }, // video (optional): the card gets "Play video", in the same overlay as Selected work
      { title: "Social Manager", type: "Content engine", status: "Running", line: "An AI content engine that runs two brands' social calendars.", preview: "assets/work/ai-social-clean.jpg", href: "case-studies/social-manager.html" },
      { title: "Pixel Pilot", type: "Design QA tool", status: "Adopted at Swiggy", line: "An AI design review that compares the mock with the build.", preview: "assets/work/ai-pixel-pilot-cover.jpg", href: "case-studies/pixel-pilot.html" },
    ],
    // ready for later (their case studies are already in case-studies/):
    // { title: "Portfolio Reviewer", type: "Hiring tool", status: "Built", preview: "assets/work/ai-reviewer.jpg", href: "case-studies/portfolio-reviewer.html" },
    // { title: "Chat Wrapped", type: "Consumer app", status: "Launch-ready", preview: "assets/work/ai-chat.jpg", href: "case-studies/chat-wrapped.html" },
    // { title: "Shubh Invites", type: "Consumer app", status: "Launch-ready", preview: "assets/work/ai-invites.jpg", href: "case-studies/shubh-invites.html" },
    products: [
      { name: "Social Manager", line: "An AI content engine that plans, writes, renders and queues a brand's whole social calendar." },
      { name: "Omni Coach", line: "An AI coach that rewrites your plan around how your week actually went." },
      { name: "Video Editor", line: "Raw phone clips in; a captioned, graded, ready-to-post reel out." },
    ],
    tools: [
      ["ChatGPT", true], ["Claude", true], ["Claude Code", true], ["Gemini", true], ["Emergent", true], ["Cursor", false],
      ["Midjourney", false], ["Runway", false], ["ElevenLabs", false], ["Perplexity", false], ["Lovable", false], ["v0", false],
    ],
  },
  // §05 what I do: the disciplines, one big line each; scrolling lights them up in turn. Edit freely.
  craft: [
    { name: "UX", line: "Flows that feel obvious. Research, information architecture and interaction design, from the first sketch to the shipped pixel.", tags: ["Research", "IA", "Interaction", "Prototyping"] },
    { name: "CX", line: "The whole journey, not just the screen: the moments before, after and between, across product, service and support.", tags: ["Journeys", "Service design", "Touchpoints"] },
    { name: "Leadership", line: "Setting the bar and the direction. Turning strategy into a plan people believe in, and making the call when it matters.", tags: ["Vision", "Strategy", "Design reviews"] },
    { name: "Team Management", line: "Hiring, growing and unblocking designers, with rituals that keep a team shipping and still proud of the work.", tags: ["Hiring", "Mentoring", "Rituals", "Ops"] },
    { name: "Creative Coding", line: "Three.js, shaders and motion. Prototypes that run in the browser, not just mock-ups — this site included.", tags: ["Three.js", "WebGL", "Motion", "Remotion"] },
    { name: "AI Specialist", line: "Building with models every day: agents, pipelines and whole products designed and shipped with AI on the team.", tags: ["Claude", "Agents", "Automation", "Prompting"] },
  ],
  // the lab (no longer on the page; kept for later): things you can grab and throw. kind: paper | o (red) | pink | line | dot | x
  tools: [
    ["Product design", "paper"], ["Design systems", "o"], ["Figma", "line"], ["Prototyping", "pink"], ["UX research", "line"],
    ["Team leadership", "o"], ["Motion", "paper"], ["Three.js", "line"], ["Creative code", "pink"], ["AI workflows", "o"],
    ["Strategy", "line"], ["Remotion", "paper"], ["", "dot"], ["", "x"], ["", "dot"], ["", "x"],
  ],
};
