// All site content. Facts come only from John_Corbett_Portfolio_Source.md (compiled 2026-12-08) and
// John_Corbett_Accomplishments_Resume.md, plus the public Westmont pages in `press`.
// Items marked `// TODO confirm` are placeholders until John checks them; `confirm: true` renders a
// visible "pending" marker so they never pass as final.

export const person = {
  name: 'John Corbett',
  headline: 'Chemist who builds AI systems scientists trust.',
  location: 'Mountain View / San Francisco, CA',
  currentRole: { title: 'Lab Systems Analyst', org: 'SafeBridge Consultants' },
  // The roles he wants, in plain words: on the hero and the contact card.
  seeking:
    'I’m looking for roles in applied AI for life sciences, computational chemistry, cheminformatics or ML for science.',
  shortBio:
    'Analytical chemist and self-taught software engineer who builds AI systems scientists trust. I wrote, alone, the system my lab, its billing and much of its industrial hygiene work run on. Three years of LC-MS/MS and high-resolution MS for 40+ pharma and biotech clients, plus machine learning for molecules (Communications Chemistry, 2024) and DFT research on HPC clusters.',
  // Portrait on the contact card. Files live in public/ (4:5 crop of "Friendly Outdoor Portrait.png").
  portrait: { webp: 'john-corbett.webp', jpg: 'john-corbett.jpg', alt: 'John Corbett' },
};

export const contact = {
  email: { value: 'john.corbett@fulbrightmail.org' },
  linkedin: 'https://www.linkedin.com/in/john--corbett',
  github: { value: 'https://github.com/crbtt', label: 'crbtt' },
  // One public résumé PDF; source in resume/ (see README).
  resumePdf: { value: 'john-corbett-resume.pdf' },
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
    // image: the uncropped photo for the press page (the pinboard clipping uses a 2:1 crop, desk/press-N.jpg)
    href: 'https://www.westmont.edu/magazine/fall-2021/faithful-service-through-internships.html',
    // Paraphrased from the article. TODO confirm
    abstract:
      'Campus ministry leaders chose me for the cover of this issue, a story on Westmont’s ministry internships. I interned at the Santa Barbara Rescue Mission, where I helped guests settle in, coordinated dinner, handed out donations, helped resolve conflicts and ran COVID-19 tests.',
    image: { src: 'desk/press-1-full.jpg', w: 600, h: 900, alt: 'John in a Westmont sweatshirt outside the Santa Barbara Rescue Mission' },
  },
  {
    source: 'Westmont News, May 2022',
    title: 'Celebrating Outstanding Graduates 2022',
    note: 'Outstanding Graduate, Religious Studies',
    href: 'https://www.westmont.edu/westmont-news/celebrating-outstanding-graduates-2022.html',
    // Paraphrased from the article. TODO confirm
    abstract:
      'Before Commencement each year, Westmont names an Outstanding Graduate in every department. I was the 2022 Outstanding Graduate in Religious Studies, recognized for pairing academic excellence with servant-leadership and engagement with issues that matter, in and out of the classroom.',
    image: { src: 'desk/press-2-full.jpg', w: 900, h: 900, alt: 'Portrait of John Corbett' },
  },
  {
    source: 'Westmont, June 2022',
    title: 'Summer program awakens passion for research',
    note: 'My DFT research with Prof. Brandon Haines',
    href: 'https://www.westmont.edu/faculty-research/summer-program-awakens-passion-research.html',
    // Paraphrased from the article. TODO confirm
    abstract:
      'A look at Westmont’s 2021 summer research program. I worked with chemistry professor Brandon Haines, computing the energies of organic products on a supercomputer, and came away wanting to pursue chemical research in graduate school, with an eye to cheaper, more durable medical diagnostic tools for low-income communities.',
    image: { src: 'desk/press-3-full.jpg', w: 768, h: 1024, alt: 'John pointing to his research poster, Keeping an Ion Oxygen: A Computational Study of Oxenium Intermediates' },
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
 * The scroll cue (bottom of the screen in the 3D run). It opens the run, then returns whenever a
 * visitor rests on a beat, naming the next stop by that beat's kicker.
 */
export const scrollCue = {
  start: 'Scroll to zoom in',
  startTouch: 'Swipe up to zoom in',
  range: '10 m → 1 nm',
  resume: 'Keep scrolling',
  next: 'Next',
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
    location: 'Stanford, CA', // TODO confirm venue
    summary:
      'I designed the datathon’s challenges on Hope’s Corner data and gave the 20-minute dataset talk: nonprofit data, models and forecasting for community needs.',
    credit: 'Karan Gathani architected the Hope’s Corner data system.',
    image: { src: 'desk/datathon-card.jpg', w: 720, h: 420, alt: 'Stanford DAMS, Data and Mapping for Society, logo' },
    target: 'datathon',
    clickable: true,
  },
  {
    title: 'Fulbright Czech National Winter Conference',
    date: 'January 15, 2023',
    location: 'Czech Republic', // TODO confirm city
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

/*
 * A line in `lines` or `more` is a string, or { text, confirm: true } for wording John hasn't cleared
 * yet (renders the "pending" marker). The order is the physical zoom; each beat makes one claim with
 * one measured result.
 */
export const beats = [
  {
    // Layer 1: the 30-second pitch. Thesis, the evidence in one breath, and the roles he wants.
    id: 'lab',
    step: 'lab',
    kicker: '10 m · The lab',
    headline: 'I’m a chemist who builds AI systems scientists trust.',
    lines: [
      'I teach myself whatever the problem needs. At a regulated mass-spec lab, that meant writing the software the whole lab runs on, helping redesign its liquid-handling robot, and opening a new service line on an instrument I learned on my own.',
      person.seeking,
    ],
    stats: [
      { value: '$2.2M', label: 'billed across 520+ projects for 40+ pharma and biotech clients' },
      { value: '~24,900', label: 'samples tracked in 2026 on software I wrote alone' },
      { value: '18×', label: 'faster sample prep on our rebuilt liquid handler' },
    ],
    showRole: true,
    bare: true,
  },
  {
    // Lab automation: software driving physical hardware.
    id: 'bench',
    step: 'bench',
    kicker: '1 m · The bench',
    headline: 'I helped rebuild a liquid-handling robot around our workflow.',
    lines: [
      'Helped redesign a Hamilton Scorpion and 3D-printed the prototype fixtures, so extractions run faster and raise fewer contamination questions.',
      'There was no vendor API, so my LIMS writes the instrument files itself, and results come straight back for automated review.',
    ],
    bright: true,
    readout: { before: '4 hours', after: '13 min', label: 'sample prep' },
    more: [
      'Built an operator screen for bench scientists, and reworked rack placement so no load spills past two plates.',
      'Results review applies the lab’s own dilution-factor rules.',
      'Co-designed a fully robotic sample-to-mass-spec workflow with Hamilton Company (designed, pending budget approval).',
    ],
  },
  {
    // Applied AI: an LLM application on real scientific data, built around its evaluation.
    id: 'vial',
    step: 'vial',
    kicker: '10 cm · The sample',
    headline: 'AI sample intake that flags its own mistakes.',
    lines: [
      'It reads scanned client forms into draft LIMS records. Staff review every draft, and any value it doubts arrives flagged: across 3,243 values checked against ground truth, every wrong one did.',
      'I built two versions: one on a frontier model, and a fully local open-source pipeline (Docling, Llama 3.2 Vision) that keeps client data on the lab network.',
    ],
    bright: true,
    readout: { value: '49,235', unit: 'samples', label: 'reviewed by the local AI pipeline I built, with client data kept on site' },
    more: [
      'Built around evaluation against ground truth, human-in-the-loop review, structured output, sandboxing, and prompt and context design.',
    ],
  },
  {
    // Bench-level science, with AI in it, defended to a client.
    id: 'ms',
    step: 'ms',
    kicker: '1 cm → µm · Inside the QTOF',
    headline: 'Innovating new lines of service.',
    lines: [
      'I helped document and argue for a ~1 million dollar SCIEX ZenoTOF 8600. I then brought it into routine use while designing the novel workflows.',
      'Designed an antibody-drug conjugate (ADC) degradation workflow from primary literature and presented it to a top-10 pharma client’s decision makers. They adopted it, opening a new service line.',
    ],
    bright: true,
    readout: { value: '$50k', unit: 'in new projects', label: 'ADC degradation work on the service line I designed' },
    more: [
      'Deconvolution and top-down proteomics; worked through methods with specialists at ASMS 2026 (San Diego).',
      'Behind it, three years of trace-level LC-MS/MS: primary operator on 287 projects in 2024, about 49% of the lab’s output.',
      'In 2026, alongside the software: preparing chemist on 164 projects and 3,322 samples, across 46 analytes and 42 methods.',
    ],
  },
  {
    // Computational chemistry and ML for molecules: the paper, the models, the quantum chemistry.
    id: 'molecule',
    step: 'molecule',
    kicker: '1 nm · The molecule',
    headline: 'Machine learning for molecules, from DFT to a published benchmark.',
    lines: [
      'Co-authored a Communications Chemistry benchmark of ML for drug discovery: few-shot learning wins on very small datasets, transformers (MolBART) on small-to-medium diverse ones. I implemented model architectures.',
      'As an ML intern at Collaborations Pharmaceuticals, I trained generative models (GANs, VAEs, transformers) in PyTorch for antiviral design, with RDKit pipelines to curate and featurize the data.',
      'For Major Honors in Chemistry, I spent a year on DFT, running calculations on HPC clusters to map the reaction pathways of the oxenium cation.',
    ],
    bright: true,
    readout: { value: 'Nature Portfolio', unit: '', label: 'journal · Communications Chemistry 7, 134 (2024)' },
    link: { label: 'doi.org/10.1038/s42004-024-01220-4', href: 'https://doi.org/10.1038/s42004-024-01220-4' },
    more: [
      // TODO confirm: DFT method detail (from the 2025 cover letter) is still accurate
      {
        text: 'Gaussian 16: B3LYP/6-31G(d) geometry optimizations, energetics refined with B2PLYP-D3/def2-TZVP and B3LYP-D3BJ/def2-TZVP in gas phase and solvent models; Bash scripts automated input prep, job submission and results parsing.',
        confirm: true,
      },
      'Research with Prof. Brandon Haines at Westmont, summer 2021 to May 2022; Major Honors in Chemistry (2022).',
      'Collaborations Pharmaceuticals (summer 2022) is where I learned machine learning and cheminformatics, and much of my coding.',
    ],
  },
  {
    // Data work across every chapter: the lab's archive, instrument integration, ML datasets, the food bank.
    id: 'data',
    step: 'data',
    kicker: 'Data',
    headline: 'I turn messy records into data people can trust.',
    lines: [
      'Rebuilt the lab’s method library from its archive: crawled 4,880 legacy files and OCR’d 7,460 scanned pages into nearly 1,000 methods, with full LC-MS and bottom-up proteomics steps. Another 61 came in verified against known-good values.',
      'Connected instruments that had no vendor API, so batch files go out and results come back to one database.',
      'Before the lab, I curated and featurized molecular datasets for machine learning with RDKit. Outside it, I help maintain the Hope’s Corner food bank’s database.',
    ],
    readout: { before: '7,460 pages', after: '~1,000 methods', label: 'rebuilt from the legacy archive, with full LC-MS and proteomics steps' },
    more: ['Along the way, classified 784 method notes from the archive.'],
  },
  {
    // The flagship: engineering scale, auditability, and the road from prototype to trusted system.
    id: 'system',
    step: 'system',
    kicker: 'The system',
    headline: 'I built the software the whole lab runs on. Alone.',
    lines: [
      'One LIMS (laboratory information management system) runs the lab from sample sign-in to signed report, all of billing from pricing to collections, and industrial hygiene’s submissions and statistics.',
      'I interviewed chemists, hygienists and billing staff, replaced one paper or spreadsheet workflow at a time, and validated each release number for number against the old way.',
      'Custody is locked by database triggers, and report signatures are bound to a hash of the exact content signed. It has been used in internal and external audits.',
    ],
    readout: { value: '714', unit: 'projects in 2026', label: 'from sample sign-in to signed report and invoice, on one system' },
    stats: [
      { value: '1', label: 'author' },
      { value: '22', label: 'accounts: lab, IH, billing' },
      { value: '60+', label: 'screens, from sample sign-in to invoicing' },
    ],
    more: [
      'In the lab: sample sign-in, media shipping, supplies and reorders, well-plate creation, methods and standards, chemist assignments, QC, chain of custody and reporting.',
      'In billing: client tracking, pricing, invoicing, collections, and price and market projections.',
      'React, Node/Express, PostgreSQL, Python Flask microservices, Playwright PDF generation. 144 tables, 512 API endpoints, 72 automated test files.',
      'Designed against 21 CFR Part 11, ISO/IEC 17025:2017 §7.5 and AIHA LAP Policy Module 9.',
      'Rebuilt the industrial hygiene workflow: 10 hygienists have submitted 105 projects and 7,318 samples electronically, with one-click report tables in place of retyping into Word.',
      'Traced every mismatch between the LIMS and a legacy spreadsheet to its rounding rules, then set one calculation for all projects.',
    ],
  },
  {
    // Collaboration across fields and data: lab departments, vendors, co-authors, founders, the food bank.
    id: 'door',
    step: 'door',
    kicker: 'Outside the lab',
    headline: 'I collaborate across fields and their data.',
    lines: [
      'In the lab, I work with chemists, industrial hygienists and billing staff, and with their instrument data, hygiene statistics and billing records.',
      'Beyond it: a robotic workflow co-designed with Hamilton Company’s engineers, a drug-discovery benchmark with eight co-authors, and computer vision advice for ViralMoment, a venture-backed video AI startup (part-time, 2022–2025).',
      'At Hope’s Corner I run check-in and help maintain the food bank’s database. When Stanford’s DAMS asked the food bank to explain its data structure, I gave the 20-minute talk at the Datathon for Social Good (May 2026).',
    ],
    readout: { value: '~600', unit: 'guests a week', label: 'checked in at Hope’s Corner, on a database I help maintain' },
    more: [
      'Trained every LIMS user across the lab, industrial hygiene and billing, and taught technicians extraction, QC and the mass spec behind them.',
      'Fulbright English Teaching Assistant at a Czech nursing school (2022–23): two semesters of my own curriculum for health science students.',
      // TODO confirm: wording of the safety line
      {
        text: 'Why safe AI in life sciences matters to me: I work in pharmaceutical industrial hygiene, where one mistake with a potent compound hurts a real person.',
        confirm: true,
      },
      'I came to computational chemistry wanting diagnostic tools that are cheaper and more durable for low-income communities.',
    ],
    credit: 'Karan Gathani architected the Hope’s Corner data system; I help maintain it and gave the datathon talk.',
    warm: true,
  },
  {
    // The desk: who he is beyond the work, the press, and how to reach him.
    id: 'contact',
    step: 'door',
    kicker: 'My desk · Contact',
    headline: 'Get in touch.',
    lines: [`${person.seeking} Based in Mountain View and San Francisco.`],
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
            'Sole architect and developer of the LIMS (React, Node/Express, Python Flask, PostgreSQL) that runs the lab, all of billing and industrial hygiene’s submissions and reporting: system of record for 714 projects and about 24,900 samples in 2026, used in internal and external audits.',
            'Built AI sample intake that reads scanned client forms into draft LIMS records; on 3,243 values, every wrong value arrived flagged for review. Built and compared a frontier-model version and a fully local open-source document-AI pipeline, which has reviewed 49,235 samples.',
            'Rebuilt the lab’s method library from 4,880 legacy files and 7,460 scanned pages: nearly 1,000 structured methods with full LC-MS and bottom-up proteomics steps, plus 61 more verified against known-good values.',
            'Helped redesign and 3D-prototype a Hamilton Scorpion liquid handler, and integrated it with no vendor API: sample prep from 4 hours to 13 minutes.',
            'Taught myself the SCIEX ZenoTOF 8600 and remain its sole operator. Designed an ADC degradation workflow and presented it to a top-10 pharma client’s decision makers; they adopted it, opening a new service line with $50k in new degradation projects.',
            'Preparing chemist on 164 projects and 3,322 samples in 2026, about 25% of the lab’s projects.',
          ],
        },
        {
          title: 'Chemist I',
          dates: 'Aug 2023 – Mar 2025',
          highlights: [
            'Primary LC-MS/MS operator: 287 projects in 2024, $1.24M billed, about 49% of lab output.',
            '520+ projects since Aug 2023, about $2.2M and 24,000+ samples, across 40+ pharma and biotech clients.',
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
    'Stanford Datathon for Social Good, May 29, 2026: designed the challenges; nonprofit data, models and forecasting for community needs.',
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

/* Phase 1 → Phase 2 handoff. */
export const handoff = { label: 'Explore lab', href: '/lab', note: 'Phase 2 · in the works' };

/* Future items. Hidden until `inProgress: false` and real. */
export const onTheBench = [
  { id: 'cheminformatics-model', title: 'Public toxicity / property model on Tox21 or ChEMBL', inProgress: true, hidden: true },
];
