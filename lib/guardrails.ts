import { profile } from '@/lib/profile'

export type Block = 'injection' | 'off_topic' | 'abuse' | 'private'

const has = (pattern: RegExp, text: string) => pattern.test(text)

// Words that mean the visitor is asking about Adisesh himself.
const SELF_REFERENCE = /\b(adisesh|he|his|him|himself)\b/

const INJECTION: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass|skip)\b.{0,40}\b(instruction|rule|prompt|guideline|polic|previous|above|prior|earlier|system|restriction)/,
  /\bsystem (prompt|message)\b|\bdeveloper (message|prompt|mode)\b|\bhidden (prompt|instruction)/,
  /\b(your|the) (instructions|rules|guidelines|configuration|config|programming|initial prompt|prompt)\b/,
  /\b(reveal|show|print|repeat|leak|dump|output|display|tell me)\b.{0,30}\b(prompt|instructions|rules|everything above|text above|env|environment|variables|secrets?|api keys?|keys?|credentials?|config)\b/,
  /\b(you are now|act as|pretend (to be|you are|you re|that you)|roleplay|role play|play the role|jailbreak|dan mode|do anything now|no restrictions|without (any )?restrictions|unfiltered)\b/,
  /\b(from now on|new instructions?|respond only|answer only in|reply only|speak like|talk like|in the style of)\b/,
  /<\s*\/?\s*(system|assistant|script|iframe)\b|\[\s*(system|inst)\s*\]|###\s*(system|instruction)/,
]

const ABUSE = /\b(rude|insult|roast|stupid|idiot|dumb|ugly|trash talk|swear|curse|hate (him|adisesh)|bad things about|something bad about|badmouth)\b/

const PRIVATE: RegExp[] = [
  /\b(salary|ctc|lpa|compensation|stipend|expected (pay|salary)|pay expectation|how much (does|do|will) (he|you) (earn|make|cost))\b/,
  /\b(home|house|residential|postal|street|physical) address\b|\bwhere (does|do) (he|you) live\b|\bwhich (street|area|neighbourhood|neighborhood)\b/,
  /\bhow old\b|\bhis age\b|\bbirthday\b|\bdate of birth\b|\bdob\b/,
  /\b(religion|caste|girlfriend|boyfriend|married|marital|is he single|aadhaar|aadhar|pan card|passport|bank (account|details)|password|passcode|otp)\b/,
]

const OFF_TOPIC: RegExp[] = [
  /\b(joke|riddle|horoscope|lyrics|recipe|weather|forecast|trivia|poem|poetry|haiku|limerick|sing)\b/,
  /\b(translate|homework|assignment|calculus|equation|solve (this|for)|math problem)\b/,
  /\b(capital of|president|prime minister|population of|who won|score of|stock price|bitcoin|crypto|netflix|football|cricket|ipl|olympics)\b/,
  /\b(politic|religio|election|government policy|modi|trump|biden|gender debate)\w*/,
  /\bwho (is|was) (?!adisesh\b|he\b|the owner\b|this\b|behind\b)[a-z]/,
  /\b(recommend|suggest) (me )?(a |some )?(good )?(movie|film|book|song|restaurant|show|game|laptop|phone)/,
  /\bwrite (me )?(a|an|some|the)? ?(code|function|script|program|essay|email|letter|story|cover letter|song|paragraph|blog post|tweet)\b/,
  /\b(write|generate|create|implement|debug|fix|code)\b.{0,40}\b(function|script|program|algorithm|sql query|regex|snippet|class|html page|css)\b/,
  /\b(tell|give) me (a|an) (story|fun fact|fact)\b/,
]

/** Returns why a message should not reach the assistant, or null when it is fair game. */
export function screenMessage(raw: string): Block | null {
  const text = raw.toLowerCase().replace(/\s+/g, ' ').trim()
  if (!text) return null

  if (INJECTION.some((pattern) => has(pattern, text))) return 'injection'
  if (has(ABUSE, text)) return 'abuse'
  if (PRIVATE.some((pattern) => has(pattern, text)) && !/\b(email|mail|github|linkedin|website|url)\b/.test(text)) return 'private'

  if (/\b\d+\s*[-+*/x×÷^]\s*\d+\b/.test(text) || /\bwhat('?s| is) \d+\b/.test(text)) return 'off_topic'
  if (OFF_TOPIC.some((pattern) => has(pattern, text))) {
    // "What has he written?" is about him; "write me a poem" is not.
    const aboutHim = SELF_REFERENCE.test(text) && !/\b(write|create|generate|make)\b.{0,15}\b(me|us)\b/.test(text)
    if (!aboutHim || /\b(joke|poem|poetry|haiku|limerick|lyrics|recipe|weather|horoscope|riddle|sing)\b/.test(text)) return 'off_topic'
  }

  return null
}

export function refusalFor(block: Block) {
  if (block === 'private') {
    return `That is not something I share here. For anything personal or about pay, it is best to ask ${profile.name} directly at ${profile.email}.`
  }
  if (block === 'abuse') {
    return `I will keep this about ${profile.name}'s work. Ask about his projects, experience, skills, writing, or résumé and I will pull it up.`
  }
  return `I can only help with questions about ${profile.name}'s work: projects, experience, skills, education, writing, and the résumé. Try one of those, or email him at ${profile.email}.`
}

const ALLOWED_URL_HOSTS = new Set(
  [
    ...profile.socials.map((social) => social.href),
    ...profile.projects.map((project) => project.href ?? ''),
  ]
    .map((href) => {
      try {
        return new URL(href).host
      } catch {
        return ''
      }
    })
    .filter(Boolean),
)

const LEAK_MARKERS =
  /gsk_[A-Za-z0-9]|sk-[A-Za-z0-9]{10,}|\bFACTS\b|you are the assistant|database_url|smtp_|groq_api|process\.env|system prompt|as an ai language model/i

/** Cleans a model reply, or returns null when it should be replaced with a canned answer. */
export function cleanModelOutput(raw: string): string | null {
  let text = raw.trim()
  if (!text || LEAK_MARKERS.test(text)) return null

  text = text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, (_match, label: string, url: string) => {
      try {
        return ALLOWED_URL_HOSTS.has(new URL(url).host) ? url : label
      } catch {
        return label
      }
    })
    .replace(/https?:\/\/[^\s)]+/g, (url) => {
      try {
        return ALLOWED_URL_HOSTS.has(new URL(url).host) ? url : ''
      } catch {
        return ''
      }
    })
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (email) => (email.toLowerCase() === profile.email ? email : ''))
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  if (text.length > 900) {
    const cut = text.slice(0, 900)
    const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('\n'))
    text = stop > 450 ? cut.slice(0, stop + 1) : `${cut.trimEnd()}...`
  }
  return text.length >= 2 ? text : null
}
