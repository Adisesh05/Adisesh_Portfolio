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
    'I\'m Adisesh, a final-year CSE (AI & ML) student at SRM. This year I interned as an AI engineer at Tredence, working on agent platforms, retrieval, and the test automation that keeps AI features from breaking in production.',

  quote: {
    lead: 'You don’t need to see the whole path.',
    emphasis: 'Keep learning, keep building,',
    close: 'and the next step usually shows up.',
  },

  portrait: '/images/portrait.jpg' as string | null,
  portraitLabel: 'Portrait, 4:5',

  bio: [
    'I\'m studying computer science with an AI & ML specialisation at SRM Institute of Science and Technology. Outside class I build AI tools that real people use: workflow automation at Tredence, UI regression testing at Zurich Kotak General Insurance, and recommendation and analytics tools at Mahindra.',
    'Most of it sits where language models meet automation. That means event-driven platforms made of reusable planning, execution, and self-healing parts, retrieval for enterprise use cases, and multi-agent pipelines that turn UI behaviour into repeatable tests. I care about what actually changed: hours saved, bugs traced to a root cause, revision cycles cut in half.',
    'Away from the screen I cook, and I play music (Grade 5, Trinity College London). I speak English, Hindi, Tamil and Marathi, and a little German.',
  ],

  focus: [
    {
      title: 'Agentic workflow automation',
      description:
        'Event-driven platforms built from reusable planning, execution, and self-healing parts, using LangGraph, Temporal, and tool-using agents.',
    },
    {
      title: 'Adaptive & hybrid RAG',
      description:
        'Retrieval that picks a strategy for each query (keyword, vector, or reranked) and sticks to what the sources say.',
    },
    {
      title: 'AI-driven test automation',
      description:
        'Multi-agent pipelines that read a UI, write checks for each scenario, and schedule regression runs in Java and Selenium.',
    },
    {
      title: 'Full-stack AI products',
      description:
        'FastAPI, React, and PostgreSQL behind LLM features, with auth, RBAC, real-time state, and a human reviewing the output.',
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
        'A LangGraph multi-agent platform where role-scoped agents analyse media, refine content, and edit together in one workspace.',
      outcome:
        'Edits need human approval and can be undone. It logged 30 tracked changes, and prompt tuning brought revision cycles down from 5-6 passes to 2-3.',
      tags: ['LangGraph', 'FAISS', 'React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Clerk', 'Resend'],
      image: '/images/projects/media-intelligence.png',
      imageLabel: 'Media Intelligence Platform',
      href: 'https://collabora-sigma.vercel.app',
    },
    {
      title: 'PMOEZ: Workflow Manager',
      summary:
        'A multi-tenant project management app with organization-level access control, role-based permissions, and automated onboarding emails.',
      outcome:
        'Real-time Kanban boards keep 50+ concurrent tasks in sync across shared project boards.',
      tags: ['React', 'TypeScript', 'Tailwind CSS', 'Clerk', 'Neon', 'Sanity'],
      image: '/images/projects/pmoez.png',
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
        'Built workflow automation for client projects in finance, insurance, healthcare, and hospitality, on an event-driven platform with reusable planning, execution, and self-healing components.',
        'Implemented adaptive and hybrid RAG pipelines for contextual retrieval and workflow execution, adjusting the retrieval and orchestration logic to each enterprise use case.',
        'Wrote automation scripts for end-to-end platform testing, workflow health checks, and database and API audit-trail validation, which took a lot of repetitive manual checking off the team.',
        'Fixed production issues through structured log analysis and root-cause debugging, which improved traceability, workflow reliability, and release stability.',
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
        'An AI-powered regression testing MVP that checks a product the way a customer would use it, from the first input to the final confirmation.',
      highlights: [
        'Built an AI-powered regression testing MVP in Java and Selenium, using the company\'s internal AI models, that automates 6+ testing workflows.',
        'Built a multi-agent pipeline that analyses UI elements, generates test cases, and runs the regression tests.',
        'Scheduled the regression runs with cron jobs and generated Excel results automatically, which cut about 5 hours a week of manual reporting.',
        'Designed a privacy-first AI architecture with a secure database layer, so internal automation modules can use a local LLM safely.',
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
        'Four systems for one dealership: a car recommendation engine, an AI support chatbot, a sales dashboard, and automatic insurance renewal reminders.',
      highlights: [
        'Built a recommendation system that suggests car models from a buyer\'s budget and preferences, which improved lead conversion by about 25%.',
        'Built an AI customer support chatbot that handled over 70% of queries and passed the rest to a person, which cut manual effort by about 30%.',
        'Designed an admin dashboard that tracks monthly sales, targets, and employee performance.',
        'Automated insurance renewal reminder emails, which raised response rates by about 40%.',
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
        'National-level 24-hour hackathon at RETROFEST’26. Took first place for an AI travel planner designed and deployed in 24 hours.',
    },
    {
      year: '2026',
      kind: 'Award',
      title: '3rd prize, Atlas of Insights',
      detail: 'Datathon at RETROFEST’26, a national-level symposium.',
    },
    {
      year: '2025',
      kind: 'Milestone',
      title: '900+ DSA & CP problems',
      detail:
        'A competitive programming milestone, along with a 1400+ CodeChef rating. This is where most of my problem-solving habits come from.',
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
        'National-level hackathon at Aurganon’24. Took first place for an e-commerce site with a support chatbot and AI recommendations.',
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
      note: 'Final-year undergraduate specialising in artificial intelligence and machine learning.',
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
    description: 'One page covering education, three internships, skills, projects, and awards.',
    meta: 'PDF · 1 page',
    file: '/resumes/resume.pdf',
  } satisfies Resume,
}
