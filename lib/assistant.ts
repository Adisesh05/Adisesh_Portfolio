import { getAvailableSlots } from '@/lib/bookings'
import { refusalFor, screenMessage } from '@/lib/guardrails'
import { getPosts } from '@/lib/posts'
import { profile } from '@/lib/profile'
import { scheduling } from '@/lib/scheduling'

export type AssistantLink = {
  label: string
  href: string
  hint?: string
  external?: boolean
}

export type AssistantAnswer = {
  text: string
  /** True when no structured topic matched, so the reply is only the generic fallback. */
  unmatched?: boolean
  links?: AssistantLink[]
  download?: AssistantLink
}

type PostSummary = {
  slug: string
  title: string
  description: string
  date: string
  tags: string[]
  body: string
}

type Topic = AssistantAnswer | null

const RESUME_DOWNLOAD: AssistantLink = {
  label: 'Download résumé (PDF)',
  href: profile.resume.file,
  hint: profile.resume.meta,
}

const CONTACT_LINKS: AssistantLink[] = [
  { label: 'Email Adisesh', href: `mailto:${profile.email}`, hint: profile.email },
  { label: 'Book a 30-minute intro call', href: '#contact', hint: 'Calendar in the Contact section' },
]

const STOPWORDS = new Set([
  'a', 'about', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'been', 'can', 'could', 'did', 'do', 'does', 'for',
  'from', 'get', 'give', 'has', 'have', 'he', 'her', 'him', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it',
  'its', 'me', 'more', 'most', 'my', 'of', 'on', 'or', 'our', 'please', 'show', 'so', 'some', 'tell', 'that',
  'the', 'their', 'them', 'there', 'these', 'they', 'this', 'to', 'us', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'who', 'why', 'will', 'with', 'would', 'you', 'your',
])

// Words that name a category rather than a specific entry ("project", "experience"...).
const GENERIC_WORDS = new Set([
  'project', 'projects', 'work', 'works', 'build', 'builds', 'built', 'app', 'apps', 'platform', 'platforms',
  'portfolio', 'shipped', 'demo', 'demos', 'recent', 'experience', 'intern', 'internship', 'role', 'roles',
  'company', 'companies', 'history', 'job', 'jobs', 'skill', 'skills', 'blog', 'post', 'posts', 'writing',
  'essay', 'essays', 'article', 'articles', 'anything', 'something', 'stuff', 'thing', 'things', 'details',
  'info', 'information', 'overview', 'summary', 'recent', 'latest', 'worked', 'working', 'used', 'using', 'know', 'knows',
])

function normalize(input: string) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function words(normalized: string) {
  return normalized.split(' ').filter(Boolean)
}

function contentWords(normalized: string) {
  return words(normalized).filter((word) => word.length > 2 && !STOPWORDS.has(word))
}

// Prefix match: "project" hits "projects" and "project's" without matching "work".
function mentions(text: string, stems: string[]) {
  return stems.some((stem) => new RegExp(`\\b${stem}`).test(text))
}

function stem(word: string) {
  return word.replace(/(ing|ies|ed|es|s)$/, '')
}

function wordsMatch(left: string, right: string) {
  const a = stem(left)
  const b = stem(right)
  if (a === b) return true
  if (a.length < 4 || b.length < 4) return false
  return a.startsWith(b) || b.startsWith(a)
}

function overlap(queryWords: string[], target: string) {
  const targetWords = words(normalize(target)).map(stem)
  return queryWords.filter((word) => targetWords.some((candidate) => wordsMatch(word, candidate))).length
}

// Picks the entry a question is clearly about, ignoring category words like "projects" or "experience".
function bestMatch<T>(query: string, items: T[], haystackOf: (item: T) => string) {
  const queryWords = contentWords(query)
  const distinctive = queryWords.filter((word) => !GENERIC_WORDS.has(word))
  const scored = items
    .map((item) => ({
      item,
      score: overlap(queryWords, haystackOf(item)),
      distinctiveHits: distinctive.length > 0 ? overlap(distinctive, haystackOf(item)) : 0,
    }))
    .sort((a, b) => b.score - a.score)
  const best = scored[0]
  if (!best) return null
  if (best.score >= 2) return best
  if (distinctive.length > 0 && distinctive.length <= 3 && best.distinctiveHits > 0) return best
  return null
}

function joinList(items: string[]) {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

const readableDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

function readableDate(iso: string) {
  const parsed = Date.parse(iso)
  return Number.isFinite(parsed) ? readableDateFormatter.format(parsed) : iso
}

function trimToSentence(text: string, maxLength: number) {
  if (text.length <= maxLength) return text
  const cut = text.slice(0, maxLength)
  const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '))
  return lastStop > maxLength * 0.5 ? cut.slice(0, lastStop + 1) : `${cut.trimEnd()}…`
}

function plainParagraphs(body: string) {
  return body
    .replace(/^---[\s\S]*?---/, '')
    .split(/\n{2,}/)
    .map((block) =>
      block
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^>\s?/gm, '')
        .replace(/^\s*[-*]\s+/gm, '')
        .replace(/[*_`]/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((paragraph) => paragraph.length > 70)
}

function projectLink(project: (typeof profile.projects)[number]): AssistantLink {
  if (project.href) {
    return { label: project.title, href: project.href, hint: 'Live project', external: true }
  }
  return { label: project.title, href: '#work', hint: 'Hackathon build, see it in Projects' }
}

function answerProjects(query: string): Topic {
  const best = bestMatch(
    query,
    profile.projects,
    (project) => `${project.title} ${project.summary} ${project.outcome} ${project.tags.join(' ')}`,
  )

  if (best) {
    const project = best.item
    const blocks = [
      `**${project.title}**: ${project.summary}`,
      [`- **Outcome**: ${project.outcome}`, `- **Stack**: ${project.tags.join(' · ')}`].join('\n'),
    ]
    if (!project.href) blocks.push('Built at a national hackathon, so there is no public link.')
    return {
      text: blocks.join('\n\n'),
      links: [projectLink(project), { label: 'All projects', href: '#work', hint: 'Project carousel' }],
    }
  }

  const live = profile.projects.filter((project) => project.href).length
  const hackathon = profile.projects.length - live
  const mix = [
    live > 0 ? `${live} live ${live === 1 ? 'platform' : 'platforms'}` : '',
    hackathon > 0 ? `${hackathon} national-hackathon ${hackathon === 1 ? 'win' : 'wins'}` : '',
  ]
    .filter(Boolean)
    .join(' and ')

  return {
    text: [
      `**${profile.projects.length} builds on the site**${mix ? ` (${mix})` : ''}:`,
      profile.projects.map((project) => `- **${project.title}**: ${project.summary}`).join('\n'),
    ].join('\n\n'),
    links: [
      ...profile.projects.filter((project) => project.href).map(projectLink),
      { label: 'Projects section', href: '#work', hint: `All ${profile.projects.length} builds` },
    ],
  }
}

function answerAbout(): Topic {
  return {
    text: `Hi, I\'m **Orby**. I live on my master ${profile.name}\'s portfolio and I tell visitors about him: his projects, experience, skills, education, writing and the résumé. I can also check his open call slots and book one for you.`,
    links: [{ label: 'Profile section', href: '#profile' }],
  }
}

// "Has he used Kafka?" should land on the skill, not whichever project shares a word with the question.
function answerSpecificSkill(query: string): Topic {
  const queryWords = contentWords(query).filter((word) => !GENERIC_WORDS.has(word) && word.length >= 3)
  if (queryWords.length === 0) return null

  const hits: { skill: string; group: string }[] = []
  for (const group of profile.skills) {
    for (const item of group.items) {
      const itemWords = words(normalize(item)).filter((word) => word.length >= 2)
      const matched = queryWords.some((word) => itemWords.some((candidate) => candidate === word))
      if (matched || query.includes(normalize(item))) hits.push({ skill: item, group: group.label })
    }
  }
  if (hits.length === 0 || hits.length > 3) return null

  const usedIn = (skill: string) => {
    const key = normalize(skill)
    const roles = profile.experience.filter((role) => role.stack.some((tool) => normalize(tool) === key)).map((role) => role.company)
    const builds = profile.projects.filter((project) => project.tags.some((tag) => normalize(tag) === key)).map((project) => project.title)
    return [...roles, ...builds]
  }

  const lines = hits.map(({ skill, group }) => {
    const places = usedIn(skill)
    return `- **${skill}**: listed under ${group}${places.length ? `, used at or in ${joinList(places)}` : ''}`
  })

  return {
    text: [`**Yes, it is on ${profile.name}'s stack:**`, lines.join('\n')].join('\n\n'),
    links: [{ label: 'Skills section', href: '#skills', hint: 'All five groups' }],
  }
}

function answerResume(): Topic {
  return {
    text: [
      `**${profile.resume.title}**`,
      `${profile.resume.description} (${profile.resume.meta}). Tap the button below to download it, or open the preview at the bottom of the page.`,
    ].join('\n\n'),
    download: RESUME_DOWNLOAD,
    links: [{ label: 'Résumé section', href: '#resume', hint: 'Preview on the page' }],
  }
}

async function answerBooking(): Promise<AssistantAnswer> {
  let slots: Awaited<ReturnType<typeof getAvailableSlots>> = []
  try {
    slots = await getAvailableSlots(7)
  } catch {
    slots = []
  }

  const next = slots.slice(0, 3)
  const text =
    next.length > 0
      ? [
          '**Next open slots:**',
          next.map((slot) => `- **${slot.dateLabel}**: ${slot.timeLabel}`).join('\n'),
          `Intro calls are ${scheduling.slotMinutes} minutes on any day of the week (${scheduling.timezoneLabel}). Pick a time in the Contact section calendar and the booking is confirmed with a calendar invite.`,
        ].join('\n\n')
      : `**The calendar has no open slots in the next week.** Intro calls are ${scheduling.slotMinutes} minutes on any day of the week (${scheduling.timezoneLabel}). Send a message with a couple of times that suit you and I'll make one work.`

  return {
    text,
    links: [
      { label: 'Open the booking calendar', href: '#contact', hint: 'Contact section' },
      { label: 'Email instead', href: `mailto:${profile.email}`, hint: profile.email },
    ],
  }
}

function article(role: string) {
  return /^[aeiou]/i.test(role) || /^AI\b/.test(role) ? 'an' : 'a'
}

function answerCurrentRole(): Topic {
  const role = profile.experience[0]
  return {
    text: [
      role.period.endsWith('Present')
        ? `**${profile.name} is currently ${article(role.role)} ${role.role} at ${role.company}** (since ${role.period.replace(' to Present', '')}).`
        : `**${profile.name} has no internship running at the moment.** His most recent one was ${article(role.role)} ${role.role} at ${role.company} (${role.period.replace(' to ', ' to ')}). He is finishing his final year at SRM.`,
      role.summary,
    ].join('\n\n'),
    links: [{ label: 'Experience section', href: '#experience', hint: 'All three roles' }],
  }
}

function answerSocial(query: string): Topic {
  const wanted = profile.socials.filter((social) => query.includes(social.label.toLowerCase()))
  const list = wanted.length > 0 ? wanted : profile.socials.filter((social) => social.href.startsWith('http'))
  return {
    text: list.map((social) => `**${social.label}**: ${social.handle}`).join('\n'),
    links: list.map((social) => ({ label: social.label, href: social.href, hint: social.handle, external: true })),
  }
}

function answerExperience(query: string): Topic {
  const wantsAll = /\b(how many|all|every|list|each|overview|summary|summari[sz]e|history)\b/.test(query)
  const best = wantsAll ? null : bestMatch(
    query,
    profile.experience,
    (role) => `${role.company} ${role.role} ${role.summary} ${role.highlights.join(' ')} ${role.stack.join(' ')}`,
  )

  if (best) {
    const role = best.item
    return {
      text: [
        `**${role.company}**: ${role.role}`,
        role.summary,
        [
          `- **When**: ${role.period}`,
          `- **Stack**: ${role.stack.join(' · ')}`,
          `- **Highlight**: ${role.highlights[0]}`,
        ].join('\n'),
      ].join('\n\n'),
      links: [{ label: 'Experience section', href: '#experience', hint: 'All three roles' }],
    }
  }

  return {
    text: [
      '**Three internships** across applied AI, AI-driven automation, and full-stack products:',
      profile.experience
        .map((role) => `- **${role.company}**: ${role.role} (${role.period}). ${role.summary}`)
        .join('\n'),
    ].join('\n\n'),
    links: [{ label: 'Experience section', href: '#experience' }],
  }
}

function answerSkills(): Topic {
  return {
    text: [
      `**${profile.name}'s stack**, grouped the way the Skills section groups it:`,
      profile.skills.map((group) => `- **${group.label}**: ${group.items.join(', ')}`).join('\n'),
    ].join('\n\n'),
    links: [{ label: 'Skills section', href: '#skills', hint: 'All five groups' }],
  }
}

function answerEducation(): Topic {
  const entry = profile.education[0]
  const certifications = profile.certifications.map((cert) => (cert.issuer ? `${cert.name} (${cert.issuer})` : cert.name))
  return {
    text: [
      `**${entry.degree}, ${entry.field}**\n${entry.institution} · ${entry.period}`,
      entry.note ?? '',
      [
        `- **CGPA**: ${entry.cgpa} / ${entry.cgpaMax}`,
        `- **Certifications**: ${joinList(certifications)}`,
      ].join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n'),
    links: [{ label: 'Education & certifications', href: '#education' }],
  }
}

function answerCertifications(): Topic {
  return {
    text: [
      `**${profile.certifications.length} certifications:**`,
      profile.certifications
        .map((cert) => `- **${cert.name}**${cert.issuer ? `: ${cert.issuer}` : ''}${cert.focus ? `. ${cert.focus}` : ''}`)
        .join('\n'),
    ].join('\n\n'),
    links: [{ label: 'Certifications', href: '#education' }],
  }
}

function answerAchievements(): Topic {
  return {
    text: [
      '**Awards and milestones**, newest first:',
      profile.achievements
        .map((item) => `- **${item.year} · ${item.kind}**: ${item.title}. ${item.detail.replace(/\bmy\b/g,'his')}`)
        .join('\n'),
    ].join('\n\n'),
    links: [{ label: 'Achievements', href: '#achievements', hint: 'All of them' }],
  }
}

function answerFocus(): Topic {
  return {
    text: [
      `${profile.name} is an AI engineer intern at Tredence and a final-year CSE (AI & ML) student at SRM. He builds agent platforms, retrieval, and test automation.`,
      '**Four focus areas:**',
      profile.focus.map((item) => `- **${item.title}**: ${item.description}`).join('\n'),
    ].join('\n\n'),
    links: [{ label: 'Profile section', href: '#profile' }],
  }
}

function answerContact(): Topic {
  const socials = profile.socials
    .filter((social) => social.href.startsWith('http'))
    .map((social) => ({ label: social.label, href: social.href, hint: social.handle, external: true }))
  return {
    text: [
      `**Fastest ways to reach ${profile.name}:**`,
      [
        `- **Email**: ${profile.email}`,
        `- **Phone**: ${profile.phone}`,
        `- **Working hours**: remote, on ${profile.timezoneLabel}`,
        '- **Message**: the contact form in the Contact section',
      ].join('\n'),
    ].join('\n\n'),
    links: [
      { label: 'Contact section', href: '#contact', hint: 'Form and booking calendar' },
      { label: 'Email', href: `mailto:${profile.email}`, hint: profile.email },
      ...socials,
    ],
  }
}

function answerPlacement(): Topic {
  const latest = profile.experience[0]
  return {
    text: [
      `**${profile.name}** is a final-year CSE (AI & ML) student at SRM. His most recent role was ${article(latest.role)} ${latest.role} at ${latest.company}.`,
      'He is open to remote work. Everything he has shipped is on this page, and the résumé covers it on one page.',
    ].join('\n\n'),
    links: [
      { label: 'Email about a role', href: `mailto:${profile.email}`, hint: profile.email },
      { label: 'Experience section', href: '#experience' },
    ],
    download: RESUME_DOWNLOAD,
  }
}

function answerLocation(): Topic {
  return {
    text: `**Adisesh works remotely** on ${profile.timezoneLabel}. Intro calls are scheduled in ${scheduling.timezoneLabel}, and the booking calendar shows each slot in your local time too.`,
    links: [{ label: 'Contact section', href: '#contact' }],
  }
}

function answerPosts(posts: PostSummary[], query: string): Topic {
  if (posts.length === 0) {
    return {
      text: 'No essays are published yet. The writing section will fill in as new pieces go up.',
      links: [{ label: 'Writing', href: '/blog' }],
    }
  }

  const best = bestMatch(query, posts, (post) => `${post.title} ${post.description} ${post.tags.join(' ')}`)

  if (best) {
    const post = best.item
    return {
      text: [
        `**${post.title}**`,
        post.description,
        post.date ? `Published ${readableDate(post.date)}.` : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
      links: [{ label: `Read: ${post.title}`, href: `/blog/${post.slug}`, hint: post.tags.join(' · ') }],
    }
  }

  return {
    text: [
      `**${profile.name} writes** essays on evaluation and retrieval, and notes from his internships, hackathons, and events:`,
      posts
        .map(
          (post) =>
            `- **${post.title}**: ${post.description}${post.date ? ` (${readableDate(post.date)})` : ''}`,
        )
        .join('\n'),
    ].join('\n\n'),
    links: posts.map((post) => ({
      label: post.title,
      href: `/blog/${post.slug}`,
      hint: post.description,
    })),
  }
}

// Pulls the single paragraph from the essays that best matches a free-form question.
function findPostExcerpt(posts: PostSummary[], query: string) {
  const queryWords = contentWords(query)
  if (queryWords.length === 0) return null

  let best: { post: PostSummary; paragraph: string; score: number } | null = null

  for (const post of posts) {
    for (const paragraph of plainParagraphs(post.body)) {
      const hits = overlap(queryWords, `${paragraph} ${post.title} ${post.tags.join(' ')}`)
      const score = hits / queryWords.length
      if (hits >= 2 && (!best || score > best.score)) best = { post, paragraph, score }
    }
  }

  if (!best || best.score < 0.34) return null
  return best
}

// True when the question names one of the given entries ("PMOEZ", "Tredence", an essay title).
function namesAny(query: string, labels: string[]) {
  const queryWords = contentWords(query).filter((word) => !GENERIC_WORDS.has(word) && word.length >= 4)
  if (queryWords.length === 0) return false
  const labelWords = labels.flatMap((label) => words(normalize(label)))
  return queryWords.some((word) => labelWords.some((label) => label.length >= 4 && wordsMatch(word, label)))
}

const FOLLOW_UP = /^(tell me more|more|go on|elaborate|continue|and|why|how|how so|what about (that|it|this|them)|can you (explain|elaborate)|explain( that| it)?|expand|really|ok(ay)?( and)?|so)\b/

export async function answerQuestion(
  rawMessage: string,
  history: { role: 'user' | 'assistant'; text: string }[] = [],
): Promise<AssistantAnswer> {
  const blocked = screenMessage(rawMessage)
  if (blocked) {
    return {
      text: refusalFor(blocked),
      links: blocked === 'private' ? CONTACT_LINKS : [{ label: 'Projects', href: '#work' }, { label: 'Writing', href: '/blog' }, ...CONTACT_LINKS],
    }
  }

  const query = normalize(rawMessage)
  // "Tell me more" only makes sense with context, which the keyword rules do not have.
  if (query && history.length > 0 && words(query).length <= 6 && FOLLOW_UP.test(query)) {
    return { unmatched: true, text: `Could you say which part you mean? Ask about a project, a role, or a skill.`, links: CONTACT_LINKS }
  }

  // Open-ended pitch questions ("why hire him?") need a composed answer, not a keyword dump.
  if (/\bwhy\b.*\b(hire|choose|pick|select)\b|\bstrengths?\b|\bwhat makes (him|adisesh)\b|\bbest at\b|\bstand out\b/.test(query)) {
    const focus = answerFocus()
    return { unmatched: true, text: focus?.text ?? '', links: [...(focus?.links ?? []), ...CONTACT_LINKS] }
  }

  if (!query) {
    return {
      text: `Ask about ${profile.name}'s projects, experience, skills, writing, or résumé.`,
      links: [{ label: 'Projects', href: '#work' }],
    }
  }

  const greeting =
    words(query).length <= 4 &&
    /^(hi|hello|hey|hola|namaste|greetings|good (morning|afternoon|evening))\b/.test(query)
  if (greeting) {
    return {
      text: `Hi, I\'m **Orby**! I will be telling you about my master ${profile.name}: his projects, experience, skills, writing and résumé. What would you like to know?`,
      links: [
        { label: 'Projects', href: '#work' },
        { label: 'Writing', href: '/blog' },
      ],
      download: RESUME_DOWNLOAD,
    }
  }

  if (mentions(query, ['thanks', 'thank you', 'cheers', 'bye', 'goodbye'])) {
    return {
      text: `Anytime. If anything here is worth following up, ${profile.email} reaches ${profile.name} directly.`,
      links: CONTACT_LINKS,
    }
  }

  const wantsResume = mentions(query, ['resume', 'cv', 'curriculum', 'pdf', 'download'])
  const posts: PostSummary[] = ((await getPosts()).slice(0, 6) as unknown as {
    slug: string
    title: string
    body: string
    data: { description?: string; date?: string; tags?: string[] }
  }[]).map((post) => ({
    slug: post.slug,
    title: post.title,
    description: post.data.description ?? '',
    date: post.data.date ?? '',
    tags: post.data.tags ?? [],
    body: post.body,
  }))

  const topics: Topic[] = []

  const wantsSocial = /\b(github|linkedin)\b/.test(query) && !/\b(know|knows|use|used|using|experience|familiar|skill|proficien|good at)\b/.test(query)
  if (wantsSocial) topics.push(answerSocial(query))
  const skillHit = wantsSocial ? null : answerSpecificSkill(query)
  if (skillHit) topics.push(skillHit)
  if (/\bwho (are|r) (you|u)\b|\bwhat are you\b|\bwho made you\b/.test(query)) topics.push(answerAbout())

  if (wantsResume) topics.push(answerResume())
  const projectStems = ['project', 'built', 'build', 'apps', 'platform', 'portfolio', 'shipped', 'case study', 'demo']
  if (mentions(query, projectStems) || namesAny(query, profile.projects.map((project) => project.title))) {
    topics.push(answerProjects(query))
  }
  if (!skillHit && mentions(query, ['book', 'booking', 'schedule', 'slot', 'calendar', 'meeting', 'appointment', 'intro call', 'reserve', 'reservation', '30 min', '30 minute', 'availability', 'available'])) {
    topics.push(await answerBooking())
  }
  const wantsCurrent = /\b(currently|current (job|role|company|employer|position)|right now|these days|working now|work now|presently)\b|\bwhere (is|does) (he|adisesh) work/.test(query)
  if (wantsCurrent) topics.push(answerCurrentRole())
  const experienceStems = ['experience', 'intern', 'company', 'companies', 'employer', 'work history', 'job', 'role at', 'tredence', 'zurich', 'mahindra', 'kotak', 'nanavati']
  if (
    (!wantsCurrent && mentions(query, experienceStems)) ||
    namesAny(query, profile.experience.map((role) => `${role.company} ${role.role}`))
  ) {
    topics.push(answerExperience(query))
  }
  if (mentions(query, ['skill', 'stack', 'tech', 'technolog', 'tool', 'framework', 'language', 'librar', 'proficien', 'good at', 'expertise'])) {
    topics.push(answerSkills())
  }
  if (mentions(query, ['education', 'college', 'university', 'srm', 'degree', 'cgpa', 'gpa', 'b tech', 'study', 'studying', 'student', 'school', 'coursework', 'graduat', 'pass out', 'batch', 'final year'])) {
    topics.push(answerEducation())
  }
  if (mentions(query, ['certif', 'coursera', 'nptel', 'ibm', 'iit'])) {
    topics.push(answerCertifications())
  }
  if (mentions(query, ['achievement', 'award', 'hackathon', 'prize', 'won', 'win', 'codechef', 'dsa', 'competitive', 'milestone', 'rating'])) {
    topics.push(answerAchievements())
  }
  if (!wantsSocial && mentions(query, ['contact', 'email', 'mail', 'phone', 'reach', 'hire', 'linkedin', 'github', 'social', 'get in touch'])) {
    topics.push(answerContact())
  }
  if (mentions(query, ['writing', 'blog', 'essay', 'article', 'post', 'posts', 'wrote', 'publish', 'read']) || namesAny(query, posts.map((post) => post.title))) {
    topics.push(answerPosts(posts, query))
  }
  if (mentions(query, ['about you', 'about adisesh', 'about him', 'about his', 'yourself', 'background', 'bio', 'introduce', 'who is adisesh', 'who is he', 'who s he', 'overview', 'what do you do', 'what does he do', 'what does adisesh', 'work on', 'focus', 'speciali'])) {
    topics.push(answerFocus())
  }
  if (mentions(query, ['open to', 'hiring', 'opportunit', 'looking for', 'full time', 'recruit', 'available for'])) {
    topics.push(answerPlacement())
  }
  if (mentions(query, ['where is', 'where does', 'where do', 'location', 'based', 'city', 'timezone', 'time zone', 'remote', 'relocat'])) {
    topics.push(answerLocation())
  }

  const chosen = topics.filter((topic): topic is AssistantAnswer => topic !== null).slice(0, 2)

  if (chosen.length > 0) {
    const merged: AssistantAnswer = {
      text: chosen.map((topic) => topic.text).join('\n\n'),
      links: dedupeLinks(chosen.flatMap((topic) => topic.links ?? [])),
      download: chosen.find((topic) => topic.download)?.download,
    }
    return merged
  }

  // No structured topic matched: look for a paragraph in the essays that answers the question.
  const excerpt = findPostExcerpt(posts, query)
  if (excerpt) {
    return {
      text: [
        `From the essay **“${excerpt.post.title}”**:`,
        `> ${trimToSentence(excerpt.paragraph, 300)}`,
      ].join('\n\n'),
      links: [{ label: `Read: ${excerpt.post.title}`, href: `/blog/${excerpt.post.slug}`, hint: excerpt.post.tags.join(' · ') }],
    }
  }

  return {
    unmatched: true,
    text: `**That is not covered on ${profile.name}'s site.** Try asking about projects, experience, skills, education, achievements, writing, or the résumé. Or reach out directly.`,
    links: [
      { label: 'Projects', href: '#work' },
      { label: 'Experience', href: '#experience' },
      { label: 'Writing', href: '/blog' },
      ...CONTACT_LINKS,
    ],
  }
}

function dedupeLinks(links: AssistantLink[]) {
  const seen = new Set<string>()
  return links.filter((link) => {
    const key = `${link.href}|${link.label}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
