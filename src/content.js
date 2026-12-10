// All site content. Facts come only from John_Corbett_Portfolio_Source.md (compiled 2026-12-08) and
// John_Corbett_Accomplishments_Resume.md, plus the public Westmont pages in `press`.
// Items marked `// TODO confirm` are placeholders until John checks them; `confirm: true` renders a
// visible "pending" marker so they never pass as final.

export const person = {
  name: 'John Corbett',
  headline: 'Chemist who builds AI systems that scientists trust.',
  location: 'Mountain View / San Francisco, CA',
  currentRole: { title: 'Lab Systems Analyst', org: 'SafeBridge Consultants' },
  // The roles he wants, in plain words: on the hero and the contact card.
  seeking:
    'Looking for applied AI roles in life sciences, and computational chemistry, cheminformatics and ML-for-science roles.',
  shortBio:
    'Analytical chemist and software engineer who builds AI systems that scientists trust. Sole developer of the LIMS my lab runs on, with AI sample intake built in. Three years of LC-MS/MS and high-resolution MS for 40+ pharma and biotech clients, plus machine learning for molecules (Communications Chemistry, 2024) and DFT research on HPC clusters.',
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
      'Before Commencement each year, Westmont names an Outstanding Graduate in every department. I was the 2022 Outstanding Graduate in Religious Studies, recognised for pairing academic excellence with servant-leadership and engagement with issues that matter, in and out of the classroom.',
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
    headline: 'I’m a chemist who builds AI systems that scientists trust.',
    lines: [
      'I build Claude-powered tools for a regulated mass-spec lab, wrote the LIMS the whole lab runs on, and co-authored a benchmark of machine learning for drug discovery.',
      person.seeking,
    ],
    stats: [
      { value: '520+', label: 'projects since Aug 2023' },
      { value: '40+', label: 'pharma and biotech clients' },
      { value: '~165,000', label: 'lines in my LIMS' },
    ],
    showRole: true,
    bare: true,
  },
  {
    // Lab automation: software driving physical hardware.
    id: 'bench',
    step: 'bench',
    kicker: '1 m · The bench',
    headline: 'Liquid-handler automation, with no vendor API.',
    lines: [
      'Redesigned a Hamilton Scorpion for the lab’s workflow: 3D-printed fixtures and an operator UI for bench scientists.',
      'The LIMS plans each extraction batch and writes the instrument files; SCIEX OS results flow straight back into automated review.',
    ],
    bright: true,
    readout: { before: '4 hours', after: '13 min', label: 'sample prep' },
    more: [
      'Reworked the rack-placement logic: loads spanning more than 2 plates went from 35% to 0 of 194.',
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
      'Reads scanned client submission forms into draft LIMS records. Staff review every draft, and doubtful values arrive flagged.',
      'Built and compared two approaches against ground truth: Claude with structured JSON output and model sandboxing, and a fully local pipeline (Docling, Llama 3.2 Vision) that keeps client data on the lab network.',
      'Tested a LoRA fine-tune for extraction: no significant gain, so I kept the simpler pipeline.',
    ],
    bright: true,
    readout: { value: '0', unit: 'of 3,243', label: 'wrong values reaching review unflagged (36 real scans)' },
    more: [
      'Built around evaluation against ground truth, human-in-the-loop review, and prompt and context design.',
      'Document AI at archive scale: crawled 4,880 legacy files, OCR’d 7,460 scanned pages, classified 784 method notes and imported 61 verified methods, each checked against known-good values.',
    ],
  },
  {
    // Bench-level science, with AI in it, defended to a client.
    id: 'ms',
    step: 'ms',
    kicker: '1 cm → µm · Inside the QTOF',
    headline: 'An ADC degradation service on high-resolution MS.',
    lines: [
      'Brought the lab’s new SCIEX ZenoTOF 8600 into routine use with no established playbook; I’m still its sole operator.',
      'Designed the workflow from primary literature and defended it to a top-10 pharma client’s leadership. They adopted it: a new service line.',
      'Given raw TOF data, Claude worked out the degradation pathway of an antibody-drug conjugate reacting with a cleaning agent.',
    ],
    bright: true,
    readout: { value: '2', unit: 'weeks', label: 'from new instrument to routine use' },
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
    headline: 'Computational chemistry and machine learning for molecules.',
    lines: [
      'Co-author of the Goldilocks paper: few-shot learning wins on very small datasets, transformers (MolBART) on small-to-medium diverse ones. I implemented model architectures.',
      'ML internship: generative molecular models (GANs, VAEs, transformers) in PyTorch for antiviral design, with RDKit pipelines to curate and featurize the data.',
      'Honors research: DFT on HPC clusters to map the reaction pathways of the oxenium cation.',
    ],
    bright: true,
    readout: { value: '2024', unit: '', label: 'Communications Chemistry 7, 134' },
    link: { label: 'doi.org/10.1038/s42004-024-01220-4', href: 'https://doi.org/10.1038/s42004-024-01220-4' },
    more: [
      // TODO confirm: DFT method detail (from the 2025 cover letter) is still accurate
      {
        text: 'Gaussian 16: B3LYP/6-31G(d) geometry optimizations, energetics refined with B2PLYP-D3/def2-TZVP and B3LYP-D3BJ/def2-TZVP in gas phase and solvent models; Bash scripts automated input prep, job submission and results parsing.',
        confirm: true,
      },
      'Research with Prof. Brandon Haines at Westmont from summer 2021; Major Honors in Chemistry (2022).',
      'Machine Learning Intern, Collaborations Pharmaceuticals (2022).',
    ],
  },
  {
    id: 'data',
    step: 'data',
    kicker: 'Data',
    headline: 'Every instrument writes to one place.',
    lines: [],
    transition: true,
  },
  {
    // The flagship: engineering scale, auditability, and the road from prototype to trusted system.
    id: 'system',
    step: 'system',
    kicker: 'The system · Flagship',
    headline: 'I built the LIMS the whole lab runs on. Alone.',
    lines: [
      'Interviewed chemists, hygienists and billing staff, replaced one paper or spreadsheet workflow at a time, and validated each release number for number against the old process.',
      'Custody locked by database triggers; report signatures bound to a hash of the exact content signed. Used in internal and external audits.',
    ],
    readout: { value: '~165,000', unit: 'lines of code', label: '512 API endpoints · 144 tables · one author' },
    stats: [
      { value: '~24,900', label: 'samples tracked (2026)' },
      { value: '714', label: 'projects (2026)' },
      { value: '22', label: 'accounts: lab, IH, billing' },
    ],
    more: [
      'React, Node/Express, PostgreSQL, Python Flask microservices, Playwright PDF generation. 190 migrations, 72 automated test files, 60+ screens.',
      'Designed against 21 CFR Part 11, ISO/IEC 17025:2017 §7.5 and AIHA LAP Policy Module 9.',
      'Rebuilt the industrial hygiene workflow: 10 hygienists have submitted 105 projects and 7,318 samples electronically, with one-click report tables in place of retyping into Word.',
      'Traced every mismatch between the LIMS and a legacy spreadsheet to its rounding rules, then set one calculation for all projects.',
      'The accounts-receivable dashboard reads the monthly file in the browser and stores nothing, by design.',
    ],
  },
  {
    // Communication and teaching: workshops, talks, training, advising founders.
    id: 'door',
    step: 'door',
    kicker: 'Outside the lab',
    headline: 'I teach what I build.',
    lines: [
      'Trained every LIMS user across the lab, industrial hygiene and billing, and taught technicians extraction, QC and the mass spec behind them.',
      'Designed the challenges for the Stanford Datathon for Social Good (May 2026) on Hope’s Corner data, and gave the 20-minute dataset talk.',
      'Fulbright English Teaching Assistant at a Czech nursing school: two semesters of my own curriculum.',
    ],
    readout: { value: '22', unit: 'people', label: 'trained on the LIMS, across three departments' },
    more: [
      'Advised ViralMoment, a venture-backed video AI startup (part-time, 2022–2025), on its computer vision pipeline and video sentiment analysis.',
      // TODO confirm: wording of the safety line
      {
        text: 'Why safe AI in life sciences matters to me: I work in pharmaceutical industrial hygiene, where one mistake with a potent compound hurts a real person.',
        confirm: true,
      },
      'I came to computational chemistry wanting diagnostic tools that are cheaper and more durable for low-income communities.',
    ],
    credit: 'Karan Gathani architected the Hope’s Corner data system; I do data entry and gave the presentation.',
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
      'Fulbright, Czech Republic (2022–23). Eagle Scout. Spanish (advanced); learning Czech.',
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
            'Sole architect and developer of the lab’s LIMS (React, Node/Express, Python Flask, PostgreSQL): system of record for 714 projects and about 24,900 samples in 2026, used in internal and external audits.',
            'Built AI sample intake that reads scanned client forms into draft LIMS records; on 36 real scans (3,243 values), no wrong value reached review unflagged. Compared Claude with a fully local document-AI pipeline; a LoRA fine-tune gave no significant gain.',
            'Recovered the lab’s method history: 4,880 legacy files and 7,460 scanned pages into 61 verified, structured methods.',
            'Integrated a Hamilton Scorpion liquid handler with no vendor API: sample prep from 4 hours to 13 minutes.',
            'Sole operator of the SCIEX ZenoTOF 8600. Designed an ADC degradation workflow and defended it to a top-10 pharma client’s leadership; they adopted it, opening a new service line.',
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
    { domain: 'LLM applications', items: ['Claude (headless Claude Code, structured JSON output)', 'Prompt and context design', 'Evaluation against ground truth', 'Human-in-the-loop review', 'Model sandboxing', 'LoRA fine-tuning', 'Local vision models (Llama 3.2 Vision, Docling, RapidOCR)'] },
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
