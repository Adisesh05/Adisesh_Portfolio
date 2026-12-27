// Single source of truth for everything shown on the site and known by the assistant.
// Content mirrors Adisesh's résumé; update this file to keep the site in sync.

export type Project = {
  title: string
  summary: string
  outcome: string
  tags: string[]
  image: string | null
  imageLabel: string
  href: string | null
}

export type Achievement = {
  year: string
  kind: string
  title: string
  detail: string
}

export type Education = {
  degree: string
  field: string
  institution: string
  period: string
  cgpa: string
  cgpaMax: string
  note?: string
  coursework: string[]
}

export type Certification = {
  name: string
  issuer?: string
  year?: string
  focus?: string
}

export type ExperienceImage = {
  src: string
  alt: string
}

export type Experience = {
  period: string
  role: string
  company: string
  summary: string
  highlights: string[]
  stack: string[]
  images: ExperienceImage[]
}

export type SkillGroup = {
  label: string
  items: string[]
}

export type Social = {
  label: string
  handle: string
  href: string
}

export type Resume = {
  title: string
  description: string
  meta: string
  file: string
}

export const profile = {
  name: 'Adisesh',
  fullName: 'Adisesh R. Rao',
  role: 'AI Engineer',
  email: 'adisesh2267@gmail.com',
  phone: '+91 73392 02983',
  timezoneLabel: 'IST',

  headline: ['I build AI systems that', 'work outside the demo.'],
  focusLine: 'agents · RAG · AI-driven testing',
  intro:
    'I\'m Adisesh, a final-year CSE (AI & ML) student at SRM. I interned as an AI engineer at Tredence, working on agent platforms, retrieval, and test automation.',

  quote: {
    lead: 'You don’t need to see the whole path.',
    emphasis: 'Keep learning, keep building,',
    close: 'and the next step usually shows up.',
  },

  portrait: '/images/portrait.jpg' as string | null,
  portraitLabel: 'Portrait, 4:5',

  bio: [
    'I\'m a final-year CSE (AI & ML) student at SRM. I build AI tools that real people use: workflow automation at Tredence, UI regression testing at Zurich Kotak General Insurance, and recommendation tools at Mahindra.',
    'Most of my work is where language models meet automation: event-driven platforms, retrieval for enterprise use cases, and multi-agent test pipelines. I care about what changed: hours saved, bugs traced to a root cause, revision cycles cut in half.',
    'Away from the screen I cook and play music (Grade 5, Trinity College London). I speak English, Hindi, Tamil, Marathi, and a little German.',
  ],

  focus: [
    {
      title: 'Agentic workflow automation',
      description:
        'Event-driven platforms with planning, execution, and self-healing parts, built on LangGraph and Temporal.',
    },
    {
      title: 'Adaptive & hybrid RAG',
      description:
        'Retrieval that picks keyword, vector, or reranked search per query and sticks to the sources.',
    },
    {
      title: 'AI-driven test automation',
      description:
        'Multi-agent pipelines that read a UI, write the checks, and schedule regression runs.',
    },
    {
      title: 'Full-stack AI products',
      description:
        'FastAPI, React, and PostgreSQL behind LLM features, with auth, roles, and human review.',
    },
  ],

  skills: [
    {
      label: 'Languages',
      items: ['Python', 'Java', 'C / C++', 'SQL'],
    },
    {
      label: 'AI & ML',
      items: [
        'TensorFlow',
        'Keras',
        'scikit-learn',
        'PySpark',
        'LangChain',
        'LangGraph',
        'Temporal',
        'Transformers',
        'RAG',
      ],
    },
    {
      label: 'Development',
      items: ['Spring Boot', 'React.js', 'Apache Kafka', 'Express.js', 'Node.js', 'FastAPI'],
    },
    {
      label: 'Cloud, DevOps & Data',
      items: ['Azure', 'Docker', 'Kubernetes', 'Jenkins', 'Git / GitHub', 'PostgreSQL', 'MongoDB', 'Redis', 'Pinecone'],
    },
    {
      label: 'Testing & Tooling',
      items: ['MCP Servers', 'Cucumber', 'Grafana', 'Kibana', 'Postman'],
    },
  ] satisfies SkillGroup[],

  projects: [
    {
      title: 'Media Intelligence Platform',
      summary:
        'A LangGraph multi-agent platform where role-scoped agents analyse media and edit content together.',
      outcome:
        'Edits need human approval and can be undone. Prompt tuning cut revision cycles from 5-6 passes to 2-3.',
      tags: ['LangGraph', 'FAISS', 'React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Clerk', 'Resend'],
      image: '/images/projects/media-intelligence-light.png',
      imageLabel: 'Media Intelligence Platform',
      href: 'https://collabora-sigma.vercel.app',
    },
    {
      title: 'PMOEZ: Workflow Manager',
      summary:
        'A multi-tenant project manager with organization-level access, role-based permissions, and onboarding emails.',
      outcome:
        'Real-time Kanban boards keep 50+ concurrent tasks in sync.',
      tags: ['React', 'TypeScript', 'Tailwind CSS', 'Clerk', 'Neon', 'Sanity'],
      image: '/images/projects/pmoez-home.png',
      imageLabel: 'PMOEZ workflow manager',
      href: 'https://pmoez.vercel.app',
    },
  ] satisfies Project[],

  experience: [
    {
      period: '07/2026 to 09/2026',
      role: 'AI Engineer Intern',
      company: 'Tredence Inc.',
      summary:
        'Workflow automation and RAG for client projects in finance, insurance, healthcare, and hospitality.',
      highlights: [
        'Built workflow automation on an event-driven platform with reusable planning, execution, and self-healing components.',
        'Implemented adaptive and hybrid RAG pipelines, tuning retrieval and orchestration to each enterprise use case.',
        'Wrote scripts for end-to-end platform testing, workflow health checks, and database and API audit-trail validation.',
        'Fixed production issues through log analysis and root-cause debugging, improving reliability and release stability.',
      ],
      stack: ['Python', 'LangGraph', 'Temporal', 'RAG'],
      images: [
        {
          src: '/images/experience/tredence-team.jpg',
          alt: 'The Tredence team posing together outdoors among palm trees',
        },
        {
          src: '/images/experience/tredence-logo.jpg',
          alt: 'Tredence logo with the tagline Beyond Possible',
        },
      ],
    },
    {
      period: '06/2026 to 07/2026',
      role: 'SDE (AI & Automation) Intern',
      company: 'Zurich Kotak General Insurance',
      summary:
        'An AI-powered regression testing MVP that checks a product the way a customer would use it.',
      highlights: [
        'Built a regression testing MVP in Java and Selenium, using internal AI models, that automates 6+ workflows.',
        'Built a multi-agent pipeline that analyses UI elements, generates test cases, and runs them.',
        'Scheduled runs with cron and generated Excel reports automatically, saving about 5 hours a week.',
        'Designed a privacy-first architecture so internal modules can use a local LLM safely.',
      ],
      stack: ['Java', 'Selenium', 'Multi-agent', 'Excel automation'],
      images: [
        {
          src: '/images/experience/zurich-kotak-office.jpg',
          alt: 'Adisesh in front of the Zurich Kotak General Insurance sign at the office',
        },
        {
          src: '/images/experience/zurich-kotak-logo.jpg',
          alt: 'Zurich Kotak General Insurance logo',
        },
      ],
    },
    {
      period: '05/2025 to 07/2025',
      role: 'SDE Intern',
      company: 'Mahindra Nanavati Automotive',
      summary:
        'Four systems for one dealership: car recommendations, a support chatbot, a sales dashboard, and renewal reminders.',
      highlights: [
        'Built a car recommendation system from budget and preferences, lifting lead conversion by about 25%.',
        'Built a support chatbot that handled 70%+ of queries and handed the rest to a person, cutting manual effort by about 30%.',
        'Designed an admin dashboard for monthly sales, targets, and employee performance.',
        'Automated insurance renewal emails, raising response rates by about 40%.',
      ],
      stack: ['Python', 'FastAPI', 'scikit-learn', 'PostgreSQL', 'Plotly'],
      images: [
        {
          src: '/images/experience/mahindra-nanavati-showroom.jpg',
          alt: 'Inside the Nanavati Mahindra showroom with a Thar on display',
        },
        {
          src: '/images/experience/mahindra-nanavati-logo.jpg',
          alt: 'Mahindra Rise logo',
        },
      ],
    },
  ] satisfies Experience[],

  achievements: [
    {
      year: '2026',
      kind: 'Award',
      title: '1st prize, Uncharted Webworks',
      detail:
        'National 24-hour hackathon at RETROFEST’26, won with an AI travel planner built and deployed in 24 hours.',
    },
    {
      year: '2026',
      kind: 'Award',
      title: '3rd prize, Atlas of Insights',
      detail: 'Datathon at RETROFEST’26.',
    },
    {
      year: '2025',
      kind: 'Milestone',
      title: '900+ DSA & CP problems',
      detail:
        'Plus a 1400+ CodeChef rating. Where most of my problem-solving habits come from.',
    },
    {
      year: '2024',
      kind: 'Award',
      title: 'Runner-up, WHODUNIT Code-a-Thon',
      detail: 'Finished second at the WHODUNIT Code-a-Thon at Texus 2K24.',
    },
    {
      year: '2024',
      kind: 'Award',
      title: '1st prize, CodeCraft',
      detail:
        'National hackathon at Aurganon’24, won with an e-commerce site with a support chatbot and AI recommendations.',
    },
  ] satisfies Achievement[],

  education: [
    {
      degree: 'B.Tech',
      field: 'Computer Science & Engineering, AI & ML Specialization',
      institution: 'SRM Institute of Science and Technology',
      period: '2023 to 2027',
      cgpa: '9.82',
      cgpaMax: '10',
      note: 'Final-year undergraduate specialising in AI and machine learning.',
      coursework: [],
    },
  ] satisfies Education[],

  certifications: [
    { name: 'Databricks Fundamentals Accreditation', issuer: 'Databricks' },
    { name: 'Machine Learning Specialization', issuer: 'DeepLearning.AI · Coursera' },
    { name: 'Generative AI Application Deployment and Monitoring', issuer: 'Databricks' },
    { name: 'Advanced Techniques with Spark Declarative Pipelines', issuer: 'Databricks' },
    { name: 'Advanced Machine Learning Operations', issuer: 'Databricks' },
    { name: 'Software Engineering Job Simulation', issuer: 'Forage' },
    { name: 'Python (Basics) Skill Certification' },
    { name: 'Problem Solving Through Programming in C' },
    { name: 'Database Management Systems (DBMS)' },
    {
      name: 'Generative AI Engineering Professional Certificate',
      issuer: 'IBM · Coursera',
      focus: 'Building and evaluating generative AI applications.',
    },
    {
      name: 'DevOps and Software Engineering Professional Certificate',
      issuer: 'IBM · Coursera',
      focus: 'Cloud-native delivery, CI/CD, and everyday software engineering practice.',
    },
    {
      name: 'Python for Data Science',
      issuer: 'IIT Madras · NPTEL',
      focus: 'Elite + Silver certificate for working with and analysing data in Python.',
    },
  ] satisfies Certification[],

  socials: [
    { label: 'GitHub', handle: '@Adisesh05', href: 'https://github.com/Adisesh05' },
    { label: 'LinkedIn', handle: 'in/adisesh-rao', href: 'https://www.linkedin.com/in/adisesh-rao-10842528a/' },
    { label: 'Email', handle: 'adisesh2267@gmail.com', href: 'mailto:adisesh2267@gmail.com' },
    { label: 'Phone', handle: '+91 73392 02983', href: 'tel:+917339202983' },
  ] satisfies Social[],

  resume: {
    title: 'Résumé: Adisesh R. Rao',
    description: 'One page: education, internships, skills, projects, awards.',
    meta: 'PDF · 1 page',
    file: '/resumes/resume.pdf',
  } satisfies Resume,
}
