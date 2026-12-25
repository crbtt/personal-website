// All site content. Facts come only from John_Corbett_Portfolio_Source.md (compiled 2026-12-08) and
// John_Corbett_Accomplishments_Resume.md, plus the public Westmont pages in `press`.
// Items marked `// TODO confirm` are placeholders until John checks them; `confirm: true` renders a
// visible "pending" marker so they never pass as final.

export const person = {
  name: 'John Corbett',
  headline: 'Chemist who builds AI systems scientists trust.',
  location: 'Mountain View / San Francisco, CA',
  currentRole: { title: 'Lab Systems Analyst', org: 'SafeBridge Consultants' },
  // His expertise in one line: on the hero, the contact card and the no-JS page (not a job-hunting line).
  expertise: 'Subject matter expert in applied AI for life sciences.',
  shortBio:
    'Analytical chemist and self-taught software engineer who builds AI systems scientists trust. I’m the sole author of the system my lab, its billing and much of its industrial hygiene work run on. Three years of LC-MS/MS and high-resolution MS for ~40 pharma and biotech clients, plus machine learning for molecules (Communications Chemistry, 2024) and DFT research on HPC clusters.',
  // Portrait on the contact card. Files live in public/ (4:5 crop of "Friendly Outdoor Portrait.png").
  portrait: { webp: 'john-corbett.webp', jpg: 'john-corbett.jpg', alt: 'John Corbett' },
};

export const contact = {
  email: { value: 'john.corbett@fulbrightmail.org' },
  linkedin: 'https://www.linkedin.com/in/john--corbett',
  github: { value: 'https://github.com/crbtt', label: 'crbtt' },
  // One public résumé PDF; source in resume/ (see README).
  resumePdf: { value: 'john-corbett-resume.pdf' },
  // Phones and tablets with a share sheet get a Share link under the contact actions (share area).
  // New copy: John to approve the wording.
  share: { label: 'Share this site' },
};

/*
 * Public third-party write-ups (Westmont College press). Shown prominently on the desk card and in
 * the résumé view. Paraphrase only; never quote at length.
 */
export const press = [
  {
    source: 'Westmont Magazine, Fall 2021 (cover)',
    title: 'Faithful service through internships',
    note: 'My Santa Barbara Rescue Mission internship',
    // image: the uncropped photo for the press page (the pinboard clipping uses a 2:1 crop, desk/press-N.jpg);
    // webp is the same photo, smaller, for browsers that take it
    href: 'https://www.westmont.edu/magazine/fall-2021/faithful-service-through-internships.html',
    abstract:
      'Campus ministry leaders chose me for the cover of this issue, a story on Westmont’s ministry internships. I interned at the Santa Barbara Rescue Mission, where I helped guests settle in, coordinated dinner, handed out donations, helped resolve conflicts and ran COVID-19 tests.',
    image: { src: 'desk/press-1-full.jpg', webp: 'desk/press-1-full.webp', w: 600, h: 900, alt: 'John in a Westmont sweatshirt outside the Santa Barbara Rescue Mission' },
  },
  {
    source: 'Westmont News, May 2022',
    title: 'Celebrating Outstanding Graduates 2022',
    note: 'Outstanding Graduate, Religious Studies',
    href: 'https://www.westmont.edu/westmont-news/celebrating-outstanding-graduates-2022.html',
    abstract:
      'Before Commencement each year, Westmont names an Outstanding Graduate in every department. I was the 2022 Outstanding Graduate in Religious Studies, recognized for pairing academic excellence with servant-leadership and engagement with issues that matter, in and out of the classroom.',
    image: { src: 'desk/press-2-full.jpg', webp: 'desk/press-2-full.webp', w: 900, h: 900, alt: 'Portrait of John Corbett' },
  },
  {
    source: 'Westmont, June 2022',
    title: 'Summer program awakens passion for research',
    note: 'My DFT research with Prof. Brandon Haines',
    href: 'https://www.westmont.edu/faculty-research/summer-program-awakens-passion-research.html',
    abstract:
      'A look at Westmont’s 2021 summer research program. I worked with chemistry professor Brandon Haines, computing the energies of organic products on a supercomputer, and came away wanting to pursue chemical research in graduate school, with an eye to cheaper, more durable medical diagnostic tools for low-income communities.',
    image: { src: 'desk/press-3-full.jpg', webp: 'desk/press-3-full.webp', w: 768, h: 1024, alt: 'John pointing to his research poster, Keeping an Ion Oxygen: A Computational Study of Oxenium Intermediates' },
  },
];

/*
 * The scale bar. Each step is one stop of the camera. `beat` links to a beat id below.
 * `power` is shown in the scale bar; the order is the zoom order, not the importance order.
 */
export const scaleSteps = [
  { id: 'lab', label: '10 m', caption: 'The lab' },
  { id: 'bench', label: '1 m', caption: 'The bench' },
  { id: 'vial', label: '10 cm', caption: 'The sample' },
  { id: 'ms', label: '1 cm', caption: 'The mass spec' },
  { id: 'molecule', label: '1 nm', caption: 'The molecule' },
  { id: 'data', label: 'data', caption: 'The data' },
  { id: 'system', label: 'system', caption: 'The system' },
  { id: 'door', label: 'door', caption: 'Outside the lab' },
];

/*
 * The scroll cue (bottom of the screen in the 3D run, as large as the hero headline). It opens the
 * run, then returns whenever a visitor rests on a beat, naming the next stop by that beat's kicker.
 */
export const scrollCue = {
  start: 'Scroll for my work',
  startTouch: 'Swipe for my work',
  range: '10 m → 1 nm',
  resume: 'Keep scrolling',
  next: 'Next',
  // the last stop (the desk): nothing below it, so the cue points to the clickable desk items
  desk: 'Click for detail',
  deskTouch: 'Tap for detail',
};

// Phones: the note shown when the visit switches from the 3D lab to the still images (App → stillsNote).
// New copy for the phone fallback: John to approve the wording.
export const stillsNote = {
  slow: 'Showing still images: the 3D lab was running slowly on this phone.',
  lost: 'Showing still images: this phone stopped drawing the 3D lab.',
  // data-saver: Android reported Data Saver or a slow connection, so the 3D download waits to be asked for.
  // The size is the gzipped three.js + scene + post-processing chunks from `npm run build` (Dec 2026).
  saver: 'Showing still images to save data on this connection.',
  try3d: 'Try 3D',
  load3d: 'Load the 3D lab (about 420 KB)',
  dismiss: 'OK',
};

/*
 * Beats, in scroll order. Every beat's text is rendered in the DOM.
 * Keep each to: kicker, headline, 1–3 short lines, one key readout. Detail lives in `more`.
 * `bright`: the scene behind the panel is bright (white deck, gold rods, halos), so the panel gets a
 * denser glass and a stronger shade behind it (app.css → --glass, .stage::after).
 */
/*
 * Talks I've given, for the Presentations page (opened from the Czech map and the DAMS card on the
 * pinboard). From resume.talks and the door beat; nothing here links out. `target` is the pinboard
 * item the camera flies to for that talk (Desk.jsx → PIN_TARGETS); `clickable` puts a click target
 * on it. Locations not in the résumé are marked TODO confirm.
 */
export const presentations = [
  {
    title: 'Stanford Datathon for Social Good',
    date: 'May 29, 2026',
    location: 'Stanford, CA',
    summary:
      'I gave the keynote on Hope’s Corner’s data structure and designed the datathon’s challenges on its data: nonprofit data, models and forecasting for community needs.',
    credit: 'Karan Gathani architected the Hope’s Corner data system.',
    image: { src: 'desk/datathon-card.jpg', w: 720, h: 420, alt: 'Stanford DAMS, Data and Mapping for Society, logo' },
    target: 'datathon',
    clickable: true,
  },
  {
    title: 'Fulbright Czech National Winter Conference',
    date: 'January 15, 2023',
    location: 'Czech Republic',
    summary:
      'A talk on pedagogy and engaging community needs, given during my Fulbright year as an English Teaching Assistant at a Czech nursing school.',
    image: { src: 'desk/talk-map.jpg', w: 512, h: 400, alt: 'Hand-drawn map of the Czech Republic marking Praha and Brno' },
    target: 'map',
    clickable: true,
  },
  {
    title: 'Chemistry Major Honors presentation',
    date: 'May 10, 2022',
    location: 'Westmont College, Santa Barbara, CA',
    summary:
      'My Major Honors research in chemistry: a DFT investigation of the reaction pathways of the oxenium cation, computed on HPC clusters with Prof. Brandon Haines.',
    image: { src: 'desk/talk-dft.jpg', w: 640, h: 260, alt: 'Printout of a computed spectrum labelled DFT, orbital energies' },
    target: 'dft',
  },
];

// The tag on each work beat ("Work example · 2 of 6"); beats opt in with `example: n`.
export const workExample = 'Work example';

/*
 * The Education page, opened from the three diplomas on the wall by the desk (Desk.jsx → 'dip-0'…).
 * Facts from the contact beat's `about` and resume.education.
 */
export const education = [
  {
    degree: 'B.S. Chemistry',
    school: 'Westmont College · May 2022',
    meta: 'Major Honors in Chemistry · GPA 3.97 overall',
    summary:
      'My Major Honors research: a year of DFT (density functional theory) on HPC clusters, mapping the reaction pathways of the oxenium cation with Prof. Brandon Haines.',
  },
  {
    degree: 'B.A. Biology',
    school: 'Westmont College · May 2022',
    meta: 'Triple major · GPA 3.97 overall',
    summary: 'Earned alongside my chemistry and religious studies degrees: a triple major.',
  },
  {
    degree: 'B.A. Religious Studies',
    school: 'Westmont College · May 2022',
    meta: 'Outstanding Graduate · GPA 3.97 overall',
    summary:
      'Named the 2022 Outstanding Graduate in Religious Studies, recognized for pairing academic excellence with servant-leadership.',
  },
];

/*
 * Tooltips on the props on John's desk (hover, keyboard focus, or a tap on touch screens).
 * `target` is the prop (Desk.jsx → DESK_PROPS).
 */
export const deskTips = [
  { target: 'books', text: 'Spanish (advanced) · Czech (basic, still learning)' },
  { target: 'award', text: 'Fulbright English Teaching Assistant, Czech Republic (2022–23)' },
  { target: 'medal', text: 'Eagle Scout (2018)' },
  { target: 'molecule', text: 'Major Honors in Chemistry: a year of DFT research'},
];

/*
 * Phones (3D run): the desk is the menu. The contact card shrinks to a strip with this hint, and the
 * things on the desk carry short labels: tap one to open its page.
 * New copy: John to approve the wording.
 */
export const deskNav = {
  hint: 'Tap anything on my desk. The résumé has my contact details.',
  resume: 'Résumé · contact',
  resumeLabel: 'The printed résumé on the desk: open my résumé, with contact details',
  press: 'Featured in',
  talks: 'Talks',
  edu: 'Education',
  game: 'Play',
};

// Footer line shown when visit counting is on (analytics.js). New copy: John to approve the wording.
export const analyticsNote = 'Anonymous visit counts with GoatCounter: no cookies, nothing personal.';

export const beats = [
  {
    // Layer 1: the 30-second pitch. Thesis, his field, and three recent accomplishments that show it.
    id: 'lab',
    step: 'lab',
    kicker: '10 m · The lab',
    headline: 'I’m a chemist who builds AI systems scientists trust.',
    lines: [person.expertise],
    // shown as bullets under the lines (Panel → panel__recent)
    recent: {
      label: 'Recently:',
      items: [
        'Built the software a mass-spec lab runs on',
        'Redesigned a liquid-handling robot to lab specs',
        'Self-taught an instrument, opening an entire new service line',
      ],
    },
    stats: [
      { value: 'Millions', label: 'billed across ~520 projects for ~40 pharma and biotech clients' },
      { value: '~25,000', label: 'samples tracked in 2026 on software I sole-authored' },
      { value: '18×', label: 'faster sample prep on our rebuilt liquid handler' },
    ],
    showRole: true,
    bare: true,
  },
  {
    // Lab automation: software driving physical hardware.
    id: 'bench',
    step: 'bench',
    example: 1,
    kicker: '1 m · The bench',
    headline: 'I rebuilt a liquid-handling robot around our workflow.',
    lines: [
      'Redesigned a Hamilton Scorpion to lab specs and 3D-printed the prototype fixtures. Result: faster extractions, no contamination.',
      'Integrated it with no vendor API: my LIMS writes the instrument files itself, and results come straight back for automated review.',
    ],
    bright: true,
    readout: { before: '~4 hours', after: '~13 min', label: 'sample and report prep' },
    more: [
      'Built an operator screen for bench scientists, and reworked rack placement so no load spills past two plates.',
      'Results review applies the lab’s own dilution-factor rules.',
      'Co-designed a fully robotic sample-to-mass-spec workflow with Hamilton Company.',
    ],
  },
  {
    // Applied AI: an LLM application on real scientific data, built around its evaluation.
    id: 'vial',
    step: 'vial',
    example: 2,
    kicker: '10 cm · The sample',
    headline: 'I built an AI sample intake system that flags its own mistakes.',
    lines: [
      'It scans client forms into draft LIMS records, flagging doubtful values for staff review.',
      { text: 'Tested on ~3,200 values checked by hand, it flagged every value it got wrong.'},
      'Built two versions: one on a frontier model, tested on de-identified forms, and a fully local open-source pipeline (Docling, Llama 3.2 Vision) that keeps client data on the lab network.',
    ],
    bright: true,
    readout: { value: '~50K', unit: 'samples', label: 'reviewed by the local AI pipeline I built, with client data kept on site' },
    more: [
      'Built around evaluation against ground truth, human-in-the-loop review, structured output, sandboxing, and prompt and context design.',
    ],
  },
  {
    // Bench-level science, with AI in it, defended to a client.
    id: 'ms',
    step: 'ms',
    example: 3,
    kicker: '1 cm → µm · Inside the QTOF',
    headline: 'I innovated new lines of service.',
    lines: [
      {
        text: 'Researched and established protocol for SCIEX ZenoTOF 8600, bringing it into routine use and designing the novel workflows.',
      },
      'Designed an antibody-drug conjugate (ADC) degradation workflow from primary literature and presented it to a major pharma client’s decision makers. They adopted it, opening a new service line.',
    ],
    bright: true,
    readout: { value: 'Proteomics', unit: 'top-down & bottom-up', label: 'complex protein breakdowns worked out from raw TOF data' },
    more: [
      'Behind it, three years of trace-level LC-MS/MS as the instrument’s primary operator.',
      'In 2026, alongside the software: preparing chemist on ~200 projects and ~3,500 samples, across ~50 analytes and ~50 methods.',
    ],
  },
  {
    // Computational chemistry and ML for molecules: the paper, the models, the quantum chemistry.
    id: 'molecule',
    step: 'molecule',
    example: 4,
    kicker: '1 nm · The molecule',
    headline: 'I applied machine learning and quantum chemistry to drug discovery.',
    lines: [
      {
        text: 'Co-authored the Goldilocks paper: the best kind of machine learning model for drug discovery depends on how much data you have and how varied it is. Coded model architectures for the comparison.',
      },
      'As an ML intern at Collaborations Pharmaceuticals, trained generative models (GANs, VAEs, transformers) in PyTorch for antiviral design, with RDKit pipelines to curate and featurize the data.',
      'For Major Honors in Chemistry, spent a year on DFT (density functional theory), running calculations on HPC clusters to map the reaction pathways of the oxenium cation.',
    ],
    bright: true,
    // a citation, not a number: the paper's title as the value (Panel → readout--cite)
    readout: {
      value: 'The Goldilocks paradigm',
      cite: true,
      label: 'Communications Chemistry 7, 134 (2024) · co-author',
      href: 'https://doi.org/10.1038/s42004-024-01220-4',
    },
    more: [
      {
        text: 'Gaussian 16: B3LYP/6-31G(d) geometry optimizations, energetics refined with B2PLYP-D3/def2-TZVP and B3LYP-D3BJ/def2-TZVP in gas phase and solvent models; Bash scripts automated input prep, job submission and results parsing.',
      },
    ],
  },
  {
    // Data work across every chapter: the lab's archive, instrument integration, ML datasets, the food bank.
    id: 'data',
    step: 'data',
    example: 5,
    kicker: 'Data',
    headline: 'I turn messy records into data people can trust.',
    lines: [
      'Rebuilt the lab’s method library from its archive: crawled ~4,900 legacy files and OCR’d ~7,500 scanned pages into ~1,000 methods, with full LC-MS and proteomics steps.',
      'Connected instruments that had no vendor API, so batch files go out and results come back to one database.',
      'Before the lab, I curated and featurized molecular datasets for machine learning with RDKit. Outside it, I maintain the Hope’s Corner food bank’s database.',
    ],
    readout: { before: '~7,500 pages', after: '~1,000 methods', label: 'rebuilt from the legacy archive, with full LC-MS and proteomics steps' },
  },
  {
    // The flagship: engineering scale, auditability, and the road from prototype to trusted system.
    id: 'system',
    step: 'system',
    example: 6,
    kicker: 'The system',
    headline: 'I sole-authored the software the international lab runs on.',
    lines: [
      'Built one LIMS (laboratory information management system) to run the lab from sample sign-in to signed report, all of billing from pricing to collections, and industrial hygiene’s submissions and statistics.',
      'Interviewed chemists, hygienists and billing staff, replaced one paper or spreadsheet workflow at a time, and validated each release number for number against the old way.',
      'Designed for a locked chain of custody and tamper-evident signed reports. Used in internal and external audits.',
    ],
    // TODO (Needs John): one sentence crediting the lab's chemists and leadership — the LIMS as a win
    // built *with* the lab. John to write the wording; don't draft it.
    readout: { value: '~700', unit: 'projects in 2026', label: 'sign-in to signed report and invoice, on one system' },
    stats: [
      { value: '3', label: 'Business branches: lab, IH, billing' },
      { value: '80+', label: 'screens, from sample sign-in to invoicing' },
    ],
    more: [
      'React, Node/Express, PostgreSQL, Python Flask microservices, Playwright PDF generation.',
    ],
  },
  {
    // Collaboration across fields and data: lab departments, vendors, co-authors, founders, the food bank.
    id: 'door',
    step: 'door',
    kicker: 'Outside the lab',
    headline: 'I collaborate across fields and their data.',
    lines: [
      'Beyond the lab: a robotic workflow co-designed with Hamilton Company’s engineers, a drug-discovery benchmark with eight co-authors, and computer vision advice for ViralMoment, a venture-backed video AI startup (part-time, 2022–25).',
      'At Hope’s Corner food bank, continue to maintain the organization’s database (and run check-in!). Gave the keynote on Hope’s Corner’s data structure at the Stanford Datathon for Social Good (May 2026).',
    ],
    readout: { value: '~600', unit: 'check-ins a week', label: 'at Hope’s Corner' },
    more: [
      'Trained every LIMS user across the lab, industrial hygiene and billing, and taught technicians extraction, QC and the mass spec behind them.',
      'Fulbright English Teaching Assistant at a Czech nursing school (2022–23): two semesters of my own curriculum for health science students.',
    ],
    credit: 'Karan Gathani architected the Hope’s Corner data system.',
    warm: true,
  },
  {
    // The desk: who he is beyond the work, the press, and how to reach him.
    id: 'contact',
    step: 'door',
    kicker: 'My desk · Contact',
    headline: 'Get in touch.',
    lines: [`${person.expertise} Based in Mountain View and San Francisco.`],
    about: [
      'Westmont College, 2022: B.S. Chemistry, B.A. Biology, B.A. Religious Studies. GPA 3.97, Major Honors in Chemistry, Outstanding Graduate in Religious Studies.',
      'Volunteer team lead at Hope’s Corner, Mountain View. In college, directed free medical clinics and interned at the Santa Barbara Rescue Mission.',
      'US and Czech dual citizen. Fulbright, Czech Republic (2022–23). Eagle Scout. Spanish (advanced); learning Czech.',
    ],
    featured: true,
    contact: true,
    warm: true,
    bright: true, // full text-safe shade: darkens the idle LC-MS/MS stack at the frame's left edge
  },
];

/* Quick-read résumé view. */
export const resume = {
  experience: [
    {
      org: 'SafeBridge Consultants (Trinity Consultants), Sunnyvale, CA',
      roles: [
        {
          title: 'Lab Systems Analyst',
          dates: 'Mar 2025 – present',
          highlights: [
            'Sole architect and developer of the LIMS (React, Node/Express, Python Flask, PostgreSQL) that runs the lab, all of billing and industrial hygiene’s submissions and reporting: system of record for ~700 projects and ~25,000 samples in 2026, used in internal and external audits.',
            'Built AI sample intake that scans client forms into draft LIMS records, flagging doubtful values for staff review; tested on ~3,200 values checked by hand, it flagged every value it got wrong. Built and compared a frontier-model version, tested on de-identified forms, and a fully local open-source document-AI pipeline, which has reviewed ~50,000 samples.',
            'Rebuilt the lab’s method library from ~4,900 legacy files and ~7,500 scanned pages: ~1,000 structured methods with full LC-MS and bottom-up proteomics steps.',
            'Redesigned a Hamilton Scorpion liquid handler to lab specs, 3D-printed its prototype fixtures, and integrated it with no vendor API: sample and report prep from ~4 hours to ~13 minutes (18× faster).',
            'Taught myself the SCIEX ZenoTOF 8600 and remain its sole operator. Designed an ADC degradation workflow and presented it to a major pharma client’s decision makers; they adopted it, opening a new service line.',
            'Preparing chemist on ~200 projects and ~3,500 samples in 2026.',
          ],
        },
        {
          title: 'Chemist I',
          dates: 'Aug 2023 – Mar 2025',
          highlights: [
            'Primary LC-MS/MS operator: ~300 projects in 2024.',
            '~520 projects since Aug 2023, millions billed and ~24,000 samples, across ~40 pharma and biotech clients.',
            'Designed the lab’s quality control systems; developed and validated trace-level LC-MS/MS methods for high-potency compounds.',
          ],
        },
      ],
    },
    {
      org: 'ViralMoment, Menlo Park, CA',
      roles: [{ title: 'AI Consultant (part-time, intermittent)', dates: '2022 – 2025', highlights: ['Advised a venture-backed social video AI startup on its computer vision pipeline and video sentiment analysis tool.'] }],
    },
    {
      org: 'Fulbright, Czech Republic',
      roles: [{ title: 'English Teaching Assistant', dates: 'Aug 2022 – Jun 2023', highlights: ['Taught health science students at a Czech nursing school; wrote original curriculum for two semesters.'] }],
    },
    {
      org: 'Collaborations Pharmaceuticals, Raleigh, NC',
      roles: [{ title: 'Machine Learning Intern', dates: 'May 2022 – Aug 2022', highlights: ['Designed and trained generative molecular models (GANs, VAEs, transformers) in PyTorch for antiviral small-molecule design.', 'Built RDKit and pandas pipelines for curating and featurizing molecular datasets; implemented model architectures for the Goldilocks benchmark.'] }],
    },
    {
      org: 'Westmont College Chemistry Department',
      roles: [{ title: 'Student Researcher', dates: 'Jun 2021 – May 2022', highlights: ['DFT calculations (Gaussian/GaussView, Python, Bash) on HPC clusters to map oxenium cation reaction pathways, with Prof. Brandon Haines.'] }],
    },
  ],
  publications: [
    {
      citation:
        'Snyder SH, Vignaux PA, Ozalp MK, Gerlach J, Puhl AC, Lane TR, Corbett J, Urbina F, Ekins S. “The Goldilocks paradigm: comparing classical machine learning, large language models, and few-shot learning for drug discovery applications.” Communications Chemistry 7, 134 (2024).',
      href: 'https://doi.org/10.1038/s42004-024-01220-4',
      contribution: 'Implemented model architectures.',
    },
  ],
  talks: [
    'Stanford Datathon for Social Good, May 29, 2026: keynote on Hope’s Corner’s data structure; designed the challenges on nonprofit data, models and forecasting for community needs.',
    'Fulbright Czech National Winter Conference, Jan 15, 2023: pedagogy and engaging community needs.',
    'Westmont Chemistry Major Honors presentation, May 10, 2022: DFT investigation of the oxenium cation.',
  ],
  skills: [
    { domain: 'LLM applications', items: ['Prompt and context design', 'Evaluation against ground truth', 'Human-in-the-loop review', 'Structured output', 'Model sandboxing', 'Local open-source models (Llama 3.2 Vision, Docling, RapidOCR)', 'Claude API and headless Claude Code', 'LoRA fine-tuning'] },
    { domain: 'ML & cheminformatics', items: ['PyTorch', 'Generative models (GANs, VAEs, transformers)', 'RDKit', 'pandas', 'Molecular dataset curation and featurization'] },
    { domain: 'Computational chemistry', items: ['DFT (Gaussian/GaussView) on HPC clusters', 'Geometry optimization and refined energetics, gas phase and solvent models', 'Bash job automation'] },
    { domain: 'Software', items: ['Python (NumPy, SciPy, pandas, Flask)', 'JavaScript / TypeScript', 'React', 'Node.js / Express', 'SQL / PostgreSQL (triggers, migrations, views)', 'REST APIs', 'Git', 'Automated testing', 'Bash'] },
    { domain: 'Mass spectrometry', items: ['LC-MS/MS (SCIEX 7500, API 4000)', 'HRMS (SCIEX ZenoTOF 8600)', 'SCIEX OS', 'Intact protein deconvolution', 'Top-down proteomics', 'ADCs, peptides, small molecules', 'Method development and validation'] },
    { domain: 'Lab automation', items: ['Hamilton Scorpion', 'Robotic workflow design', '3D-printed fixtures'] },
    { domain: 'Regulated data', items: ['21 CFR Part 11', 'ISO/IEC 17025', 'AIHA LAP', 'GxP', 'Audit trails', 'E-signatures', 'Chain of custody'] },
  ],
  education: [
    'Westmont College, May 2022: B.S. Chemistry, B.A. Biology, B.A. Religious Studies. GPA 3.97. Major Honors in Chemistry. Outstanding Graduate, Religious Studies.',
    'Fulbright English Teaching Assistant, Czech Republic (2022–2023). Eagle Scout (2018).',
  ],
  languages: 'Spanish (advanced), Czech (basic, studying)',
};

/* Phase 1 → Phase 2 handoff: the contact card's link to /lab. Not shown until the free-roam lab exists. */
export const handoff = { label: 'Explore lab', href: '/lab', note: 'Phase 2 · in the works' };

/* Future items. Hidden until `inProgress: false` and real. */
export const onTheBench = [
  { id: 'cheminformatics-model', title: 'Public toxicity / property model on Tox21 or ChEMBL', inProgress: true, hidden: true },
];

// The recipe menu (the fume hood in the opening view → RecipesPage.jsx). The recipes are in recipes.js.
export const recipesCopy = {
  name: 'Family recipes',
  hotspotTip: 'Family recipes',
  hotspotLabel: 'Fume hood: open my family recipes',
  link: 'Family recipes',
  back: 'All recipes',
  close: 'Close',
  serves: (n) => `Serves ${n}`,
  feeds: 'Feeds',
  fewer: 'One fewer person',
  more: 'One more person',
  scaled: (n) => `Weights for ${n} ${n === '1' ? 'person' : 'people'}`,
  scaledTo: (g, name) => `Scaled to ${g} g ${name}`,
  backTo: (n) => `Back to ${n} people`,
  changeAny: 'Have a different amount? Change any weight and the rest follows.',
  gramsOf: (name) => `Grams of ${name}`,
  view: 'Show',
  resize: 'Drag to resize the recipe. Arrow keys also work; double-click to reset.',
  resizeTip: 'Drag to resize. Double-click to reset.',
  timer: {
    group: (step) => `Timer for ${step}`,
    field: (step) => `Timer length for ${step}`,
    strip: 'Timers',
    less: 'Less time',
    more: 'More time',
    start: 'Start timer',
    pause: 'Pause',
    resume: 'Resume',
    reset: 'Reset',
    recommended: 'Recommended',
    useRecommended: (time) => `Use recommended ${time}`,
    none: 'Set a time',
    up: 'Time’s up',
    paused: 'paused',
    add: (time) => `Add ${time}`,
    said: (step) => `${step}: time’s up`,
  },
  ingredients: 'Ingredients',
  steps: 'Steps',
  notes: 'Notes',
  footnotes: ['Cooking times don’t scale with servings.', 'Weights converted from spoon measures are approximate.'],
};

// The names on the spice bottles by the burner (SpiceShelf.jsx), by ingredient id (recipes.js → goulash).
export const spiceLabels = {
  sweet: 'Sweet paprika',
  hot: 'Hot paprika',
  caraway: 'Ground caraway',
  marjoram: 'Dried marjoram',
  pepper: 'Black pepper',
  cayenne: 'Cayenne',
  salt: 'Salt',
  flour: 'Flour',
};

// Signal to Noise: the art history game on John's desk monitor (src/ui/SignalToNoise.jsx).
// Every user-facing string in the game lives here.
export const signalToNoise = {
  name: 'Signal to Noise',
  hotspotTip: 'Play · Signal to Noise',
  hotspotLabel: 'Desk monitor: play Signal to Noise, an art history game',
  link: 'Play Signal to Noise',
  close: 'Close',
  intro: 'Five paintings start buried in noise. Name the title, the artist and the nationality. Every guess or sharpen clears the picture, and the earlier you get it, the more it pays.',
  headers: { name: 'name it', order: 'order it', done: 'results' },
  painting: (i, n) => `painting ${i} / ${n}`,
  score: 'score',
  easier: 'Easier mode',
  noise: 'noise',
  fields: { title: 'Title', artist: 'Artist', nationality: 'Nationality' },
  placeholders: { title: 'Name the painting', artist: 'Name the artist' },
  guess: 'Guess',
  sharpen: 'Sharpen',
  showChoices: 'Show choices (easier)',
  choicesNote: 'Choices pay half for title and artist. This stays on for the session.',
  next: 'Next painting',
  toBonus: 'Bonus round',
  deepCut: 'deep cut',
  points: (n) => `+${n} points`,
  circa: 'c.',
  live: {
    correct: (field, answer) => `${field} correct: ${answer}`,
    wrong: (field) => `${field} not right.`,
    sharpened: (n) => `Sharpened. ${n} ${n === 1 ? 'look' : 'looks'} left.`,
    reveal: (title, artist) => `Revealed: ${title}, by ${artist}.`,
    ordered: (n, total, pts) => `${n} of ${total} in order. +${pts} points.`,
  },
  orderPrompt: 'Put these in the order they were painted. Oldest first.',
  orderHint: 'Drag a card into place (press and hold on a phone). Or tap two cards to swap them, or use the arrows.',
  yearHidden: 'year hidden',
  earlier: (t) => `Move ${t} earlier`,
  later: (t) => `Move ${t} later`,
  check: 'Check',
  reset: 'Reset',
  shouldBe: (n) => `should be ${n}`,
  seeResults: 'See results',
  breakdown: 'Breakdown',
  timeline: 'Timeline',
  allRight: 'all five in order',
  inOrder: (n, total) => `${n} / ${total} in order`,
  total: 'Total',
  best: 'Best so far',
  playAgain: 'Play again',
  // by score band, lowest first: [minimum score, line]
  verdicts: [
    [0, 'Mostly noise. Run it again with fresh eyes.'],
    [700, 'A signal is in there. Worth another injection.'],
    [1400, 'Clean signal. The peaks are coming through.'],
    [2000, 'Baseline resolved. Every peak where it should be.'],
    [2600, 'Reference standard. Nothing left to calibrate.'],
  ],
};
