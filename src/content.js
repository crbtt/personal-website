// All site content. Facts come only from John_Corbett_Portfolio_Source.md (compiled 2026-12-08).
// Items marked `// TODO confirm` are placeholders until John checks them; `confirm: true` renders a
// visible "pending" marker so they never pass as final.

export const person = {
  name: 'John Corbett',
  headline: 'Analytical chemist who builds lab software and machine learning for molecules',
  location: 'Mountain View, CA',
  // TODO confirm: job title ("Lab Systems Analyst" is marked [confirm] in the accomplishments doc)
  currentRole: { title: 'Lab Systems Analyst', org: 'SafeBridge Consultants', confirm: true },
  // TODO confirm: whether SafeBridge may be named on the site (open question 2)
  shortBio:
    'Analytical chemist and self-taught software engineer. Runs LC-MS/MS and QTOF analyses for pharmaceutical clients and built, on his own, the LIMS his lab runs on.',
  // Portrait on the contact card. Files live in public/ (4:5 crop of "Friendly Outdoor Portrait.png").
  portrait: { webp: 'john-corbett.webp', jpg: 'john-corbett.jpg', alt: 'John Corbett' },
};

export const contact = {
  // TODO confirm: which email goes on the site (fulbrightmail.org or gmail.com)
  email: { value: 'john.corbett@fulbrightmail.org', confirm: true },
  linkedin: 'https://www.linkedin.com/in/john--corbett',
  // TODO confirm: GitHub handle
  github: { value: 'https://github.com/crbtt', label: 'crbtt', confirm: true },
  // TODO confirm: résumé PDF file to publish
  resumePdf: { value: '/john-corbett-resume.pdf', confirm: true },
};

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
export const beats = [
  {
    id: 'lab',
    step: 'lab',
    kicker: '10 m · The lab',
    headline: 'Analytical chemist who builds lab software and machine learning for molecules.',
    lines: ['Runs LC-MS/MS and high-resolution mass spec for pharmaceutical clients, and built, on his own, the LIMS his whole lab runs on.'],
    stats: [
      { value: '520+', label: 'projects since Aug 2023' },
      { value: '40+', label: 'pharma and biotech clients' },
      { value: '~165,000', label: 'lines in the LIMS' },
    ],
    showRole: true,
    bare: true,
  },
  {
    id: 'bench',
    step: 'bench',
    kicker: '1 m · The bench',
    headline: 'Liquid-handler automation, with no vendor API.',
    lines: [
      'Redesigned a Hamilton Scorpion for the lab’s workflow: 3D-printed fixtures and an operator UI for bench scientists.',
      'The LIMS plans each extraction batch and writes the instrument files.',
    ],
    bright: true,
    readout: { before: '4 hours', after: '13 min', label: 'sample prep' },
    more: [
      'Loads spanning more than 2 plates: 35% → 0 of 194.',
      'Co-designed a fully robotic sample-to-mass-spec workflow with Hamilton Company (designed, pending budget approval).',
    ],
  },
  {
    id: 'vial',
    step: 'vial',
    kicker: '10 cm · The sample',
    headline: 'AI sample intake that flags its own mistakes.',
    lines: [
      'Claude reads scanned client submission forms into draft LIMS records for staff review.',
      'Locally hosted document AI keeps sensitive client data on the lab network.',
    ],
    bright: true,
    readout: { value: '0', unit: 'of 3,243', label: 'wrong values reaching review unflagged (36 real scans)' },
    more: [
      'Built around evaluation against ground truth, human-in-the-loop review, structured JSON output and model sandboxing.',
      'A LoRA fine-tune for extraction gave no significant improvement, so it wasn’t used.',
    ],
  },
  {
    id: 'ms',
    step: 'ms',
    kicker: '1 cm → µm · Inside the QTOF',
    headline: 'An ADC degradation service on high-resolution MS.',
    lines: [
      'Brought the new SCIEX ZenoTOF 8600 into routine use with no established playbook.',
      'Designed the workflow from primary literature and defended it in a technical review with a top-10 pharma client’s leadership. They adopted it: a new service line.',
    ],
    bright: true,
    readout: { value: '2', unit: 'weeks', label: 'from new instrument to routine use' },
    more: [
      'Deconvolution and top-down proteomics; worked through methods with specialists at ASMS 2026 (San Diego).',
      'Given raw TOF data, Claude worked out the degradation pathway of an antibody-drug conjugate reacting with a cleaning agent.',
    ],
  },
  {
    id: 'molecule',
    step: 'molecule',
    kicker: '1 nm · The molecule',
    headline: 'Machine learning for molecules, before the lab.',
    lines: [
      'Co-author of the Goldilocks paper, comparing classical ML, LLMs and few-shot learning for drug discovery.',
      'ML internship: generative molecular models (GANs, VAEs, transformers) in PyTorch for antiviral design. Before that, DFT on HPC clusters.',
    ],
    bright: true,
    readout: { value: '2024', unit: '', label: 'Communications Chemistry 7, 134' },
    link: { label: 'doi.org/10.1038/s42004-024-01220-4', href: 'https://doi.org/10.1038/s42004-024-01220-4' },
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
    id: 'system',
    step: 'system',
    kicker: 'The system · Flagship',
    headline: 'He built the LIMS the whole lab runs on. Alone.',
    lines: [
      'Sample login, plate layout, results review, reports, chain of custody and billing used to be spreadsheets and paper.',
      'Custody locked by database triggers; report signatures bound to a hash of the exact content signed.',
    ],
    readout: { value: '~165,000', unit: 'lines of code', label: '512 API endpoints · 144 tables · one author' },
    stats: [
      { value: '~24,900', label: 'samples tracked (2026)' },
      { value: '714', label: 'projects (2026)' },
      { value: '22', label: 'accounts: lab, IH, billing' },
    ],
    more: [
      'React, Node/Express, PostgreSQL, Python Flask microservices, Playwright PDF generation.',
      'Designed against 21 CFR Part 11, ISO/IEC 17025:2017 §7.5 and AIHA LAP Policy Module 9. Used in internal and external audits.',
    ],
  },
  {
    id: 'door',
    step: 'door',
    kicker: 'Outside the lab',
    headline: 'The person beyond the work.',
    lines: [
      'Volunteer team lead at Hope’s Corner in Mountain View: Monday and Wednesday morning check-in and data entry.',
      'Fulbright English Teaching Assistant at a Czech nursing school; in college, directed free medical clinics.',
    ],
    readout: { value: '22', unit: 'LIMS users', label: 'trained across lab, IH and billing, plus chemists and technicians' },
    more: [
      'Designed the challenges for the Stanford Datathon for Social Good (May 29, 2026) on Hope’s Corner data and gave the 20-minute dataset talk.',
    ],
    credit: 'Karan Gathani architected the Hope’s Corner data system; John does data entry and gave the presentation.',
    warm: true,
  },
  {
    id: 'contact',
    step: 'door',
    kicker: 'Contact',
    headline: 'Get in touch.',
    lines: ['Looking at cheminformatics, ML-for-science and applied-AI-in-life-sciences roles.'],
    contact: true,
    warm: true,
  },
];

/* Quick-read résumé view. */
export const resume = {
  experience: [
    {
      org: 'SafeBridge Consultants (Trinity Consultants), Sunnyvale, CA',
      roles: [
        {
          title: 'Lab Systems Analyst', // TODO confirm
          confirm: true,
          dates: 'Mar 2025 – present',
          highlights: [
            'Sole architect and developer of the lab’s LIMS, the system of record for the entire lab.',
            'Sole operator of the SCIEX ZenoTOF 8600 QTOF.',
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
      roles: [{ title: 'Machine Learning Intern', dates: 'May 2022 – Aug 2022', highlights: ['Designed and trained generative molecular models (GANs, VAEs, transformers) in PyTorch for antiviral small-molecule design.', 'Built RDKit and pandas pipelines for curating and featurizing molecular datasets.'] }],
    },
    {
      org: 'Westmont College Chemistry Department',
      roles: [{ title: 'Student Researcher', dates: 'Jun 2021 – May 2022', highlights: ['DFT calculations (Gaussian/GaussView, Python, Bash) on HPC clusters to map oxenium cation reaction pathways.'] }],
    },
  ],
  publications: [
    {
      citation:
        'Snyder SH, Vignaux PA, Ozalp MK, Gerlach J, Puhl AC, Lane TR, Corbett J, Urbina F, Ekins S. “The Goldilocks paradigm: comparing classical machine learning, large language models, and few-shot learning for drug discovery applications.” Communications Chemistry 7, 134 (2024).',
      href: 'https://doi.org/10.1038/s42004-024-01220-4',
      contribution: 'Wrote some of the model architectures.',
    },
  ],
  talks: [
    'Stanford Datathon for Social Good, May 29, 2026: nonprofit data, models and forecasting for community needs.',
    'Fulbright Czech National Winter Conference, Jan 15, 2023: pedagogy and engaging community needs.',
    'Westmont Chemistry Major Honors presentation, May 10, 2022: DFT investigation of the oxenium cation.',
  ],
  skills: [
    { domain: 'ML & AI', items: ['PyTorch', 'Generative models (GANs, VAEs, transformers)', 'RDKit', 'LLM applications with Claude', 'Evaluation against ground truth', 'Human-in-the-loop review', 'LoRA fine-tuning', 'Llama 3.2 Vision, Docling, RapidOCR'] },
    { domain: 'Software', items: ['Python (NumPy, SciPy, pandas, Flask)', 'JavaScript / TypeScript', 'React', 'Node.js / Express', 'SQL / PostgreSQL', 'REST APIs', 'Git', 'Automated testing', 'Bash'] },
    { domain: 'Mass spectrometry', items: ['LC-MS/MS (SCIEX 7500, API 4000)', 'HRMS (SCIEX ZenoTOF 8600)', 'SCIEX OS', 'Intact protein deconvolution', 'Top-down proteomics', 'ADCs, peptides, small molecules', 'Method development and validation'] },
    { domain: 'Lab automation', items: ['Hamilton Scorpion', 'Robotic workflow design', '3D-printed fixtures'] },
    { domain: 'Regulated data', items: ['21 CFR Part 11', 'ISO/IEC 17025', 'AIHA LAP', 'GxP', 'Audit trails', 'E-signatures', 'Chain of custody'] },
    { domain: 'Computational chemistry', items: ['DFT (Gaussian/GaussView) on HPC clusters'] },
  ],
  education: [
    'Westmont College, May 2022: B.S. Chemistry, B.A. Biology, B.A. Religious Studies. GPA 3.97. Major Honors in Chemistry.',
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
