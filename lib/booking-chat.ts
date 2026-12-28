// Conversational booking. Entirely rule-based (no model sees visitor text here), so a visitor
// cannot talk it into anything other than the one thing it does: book an offered, free slot.
//
// The conversation state travels with each request and comes back in each reply. The server never
// trusts it: every field is re-validated, and the slot is checked against the real calendar again
// at the moment of booking.

import { cancelBooking, createBooking, getAvailableSlots, getBookingByToken } from '@/lib/bookings'
import { checkRateLimitShared } from '@/lib/rate-limit'
import { dateKeyFor, scheduling, slotDateKey, type Slot } from '@/lib/scheduling'
import { emailField } from '@/lib/validation'

export type Asking = 'when' | 'name' | 'email' | 'topic' | 'confirm' | 'cancel_confirm'

export type BookingState = {
  asking?: Asking
  name?: string
  email?: string
  topic?: string
  startIso?: string
  /** Local calendar day the visitor picked, as YYYY-MM-DD. */
  day?: string
  /** Local time of day in minutes from midnight, kept until a day is known. */
  minutes?: number
  /**
   * Cancel secrets for calls booked in THIS conversation. They live only in the browser tab's chat memory,
   * so a new chat, a reload or another visitor starts with none and cannot cancel anyone's call.
   */
  mine?: string[]
  /** The call the visitor is being asked to confirm cancelling. */
  cancelToken?: string
  /** Slots shown in the last reply, so "the first one" and "yes" have something to point at. */
  offered?: string[]
}

export type BookingReply = {
  text: string
  state: BookingState | null
  choices?: string[]
  /** Dates (YYYY-MM-DD) that have open times; the chat shows a calendar when this is set. */
  days?: string[]
  links?: { label: string; href: string; hint?: string }[]
}

const MINUTE = 60_000
const DAY = 86_400_000
const OFFSET = scheduling.utcOffsetMinutes
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH_WORDS =
  'january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec'
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const ASKING: Asking[] = ['when', 'name', 'email', 'topic', 'confirm', 'cancel_confirm']
const TOKEN = /^[a-f0-9]{48}$/

const CONTACT_LINKS = [{ label: 'Open the booking calendar', href: '#contact', hint: 'Contact section' }]

/* ----------------------------- state validation ----------------------------- */

export function sanitizeState(raw: unknown): BookingState | null {
  if (!raw || typeof raw !== 'object') return null
  const input = raw as Record<string, unknown>
  const state: BookingState = {}

  const text = (value: unknown, max: number) =>
    typeof value === 'string' && !/[\u0000-\u001f\u007f]/.test(value) && value.trim().length > 0
      ? value.trim().slice(0, max)
      : undefined

  if (typeof input.asking === 'string' && (ASKING as string[]).includes(input.asking)) state.asking = input.asking as Asking
  const name = text(input.name, 80)
  if (name && name.length >= 2) state.name = name
  const email = text(input.email, 160)
  if (email && emailField.safeParse(email).success) state.email = email.toLowerCase()
  const topic = text(input.topic, 120)
  if (topic && topic.length >= 2) state.topic = topic
  if (typeof input.startIso === 'string' && !Number.isNaN(Date.parse(input.startIso))) {
    state.startIso = new Date(input.startIso).toISOString()
  }
  if (typeof input.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.day)) state.day = input.day
  if (typeof input.minutes === 'number' && Number.isInteger(input.minutes) && input.minutes >= 0 && input.minutes < 1440) {
    state.minutes = input.minutes
  }
  if (Array.isArray(input.mine)) {
    const tokens = input.mine.filter((value): value is string => typeof value === 'string' && TOKEN.test(value)).slice(0, 3)
    if (tokens.length > 0) state.mine = tokens
  }
  if (typeof input.cancelToken === 'string' && TOKEN.test(input.cancelToken)) state.cancelToken = input.cancelToken
  if (Array.isArray(input.offered)) {
    state.offered = input.offered
      .filter((value): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value)))
      .slice(0, 8)
      .map((value) => new Date(value).toISOString())
  }
  return Object.keys(state).length > 0 ? state : null
}

/** What survives between bookings in one chat: this visitor's own calls, and the name and email they already gave. */
function carry(state: BookingState | null, extra: Partial<BookingState> = {}): BookingState | null {
  if (!state) return Object.keys(extra).length > 0 ? extra : null
  const kept: BookingState = { ...extra }
  if (state.mine?.length && !('mine' in extra)) kept.mine = state.mine
  if (state.name) kept.name = state.name
  if (state.email) kept.email = state.email
  return Object.keys(kept).length > 0 ? kept : null
}
function mineOnly(state: BookingState | null): BookingState | null {
  return carry(state)
}

/* ----------------------------- cancel intent ----------------------------- */

const CANCEL_BOOKING =
  /\b(cancel|call off|withdraw|delete|remove|undo|drop)\b.*\b(booking|booked|appointment|meeting|call|slot|session|reservation)\b|\b(cancel|call off|undo) (it|that|this)\b|\b(reschedule|rebook|move|change)\b.*\b(booking|booked|appointment|meeting|call|slot|session)\b/i

export function wantsCancel(message: string) {
  return CANCEL_BOOKING.test(message.trim())
}

/* -------------------------------- date maths -------------------------------- */

function localParts(ms: number) {
  const shifted = new Date(ms + OFFSET * MINUTE)
  return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth(), d: shifted.getUTCDate(), wd: shifted.getUTCDay() }
}

function key(y: number, m: number, d: number) {
  const normal = new Date(Date.UTC(y, m, d))
  return `${normal.getUTCFullYear()}-${String(normal.getUTCMonth() + 1).padStart(2, '0')}-${String(normal.getUTCDate()).padStart(2, '0')}`
}

function addDays(dayKey: string, days: number) {
  const [y, m, d] = dayKey.split('-').map(Number)
  return key(y, m - 1, d + days)
}

function minutesOf(slot: Slot) {
  const shifted = new Date(Date.parse(slot.iso) + OFFSET * MINUTE)
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes()
}

const dayLabelFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

function dayLabel(dayKey: string) {
  const [y, m, d] = dayKey.split('-').map(Number)
  return dayLabelFormat.format(new Date(Date.UTC(y, m - 1, d)))
}

/* ------------------------------- text parsing ------------------------------- */

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/i

function extractEmail(text: string) {
  const match = text.match(EMAIL_RE)
  if (!match) return undefined
  return emailField.safeParse(match[0]).success ? match[0].toLowerCase() : undefined
}

type When = { day?: string; minutes?: number; part?: 'morning' | 'afternoon' | 'evening'; otherZone?: boolean; ambiguous?: number }

function parseWhen(input: string, now: number): When {
  const text = ` ${input.toLowerCase().replace(EMAIL_RE, ' ')} `
  const today = localParts(now)
  const todayKey = key(today.y, today.m, today.d)
  const result: When = {}
  let rest = text

  const take = (pattern: RegExp) => {
    const match = rest.match(pattern)
    if (match) rest = rest.replace(match[0], ' ')
    return match
  }

  if (/\b(pst|pdt|est|edt|cst|cdt|mst|gmt|utc|cet|cest|bst|sgt|jst|aest|my time ?zone|my local time)\b/.test(text)) {
    result.otherZone = true
  }

  // Day: relative words, weekdays, then explicit dates.
  if (take(/\bday after (?:tomorrow|tmrw)\b/)) result.day = addDays(todayKey, 2)
  else if (take(/\b(?:tomorrow|tmrw|tmr)\b/)) result.day = addDays(todayKey, 1)
  else if (take(/\b(?:today|tonight|2day)\b/)) result.day = todayKey
  else {
    const monthPattern = MONTH_WORDS
    const dm = take(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s*)?(${monthPattern})\\b`))
    const md = dm ? null : take(new RegExp(`\\b(${monthPattern})\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b`))
    const parts = dm ? { day: Number(dm[1]), month: MONTHS.indexOf(dm[2].slice(0, 3)) } : md ? { day: Number(md[2]), month: MONTHS.indexOf(md[1].slice(0, 3)) } : null
    if (parts && parts.day >= 1 && parts.day <= 31) {
      let year = today.y
      if (key(year, parts.month, parts.day) < todayKey) year += 1
      result.day = key(year, parts.month, parts.day)
    } else {
      const slash = take(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/)
      if (slash && Number(slash[1]) >= 1 && Number(slash[1]) <= 31 && Number(slash[2]) >= 1 && Number(slash[2]) <= 12) {
        let year = slash[3] ? Number(slash[3]) : today.y
        if (year < 100) year += 2000
        if (!slash[3] && key(year, Number(slash[2]) - 1, Number(slash[1])) < todayKey) year += 1
        result.day = key(year, Number(slash[2]) - 1, Number(slash[1]))
      } else {
        const wd = take(/\b(next|this|coming)?\s*(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)\b/)
        if (wd) {
          const target = WEEKDAYS.indexOf(wd[2].slice(0, 3))
          let delta = (target - today.wd + 7) % 7
          if (wd[1] === 'next' && delta === 0) delta = 7
          result.day = addDays(todayKey, delta)
        } else {
          // A bare ordinal such as "27th" means that day of this month, or next month if it has passed.
          const ord = take(/\b(\d{1,2})(?:st|nd|rd|th)\b/)
          if (ord && Number(ord[1]) >= 1 && Number(ord[1]) <= 31) {
            let month = today.m
            let year = today.y
            if (key(year, month, Number(ord[1])) < todayKey) {
              month += 1
              if (month > 11) {
                month = 0
                year += 1
              }
            }
            result.day = key(year, month, Number(ord[1]))
          }
        }
      }
    }
  }

  // Time of day.
  const ampm = take(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)(?![a-z])/)
  if (ampm) {
    let hour = Number(ampm[1]) % 12
    if (ampm[3].startsWith('p')) hour += 12
    const minute = ampm[2] ? Number(ampm[2]) : 0
    if (Number(ampm[1]) >= 1 && Number(ampm[1]) <= 12 && minute < 60) result.minutes = hour * 60 + minute
  } else {
    const clock = take(/\b([01]?\d|2[0-3]):([0-5]\d)\b/)
    if (clock) result.minutes = Number(clock[1]) * 60 + Number(clock[2])
    else if (take(/\bnoon\b/)) result.minutes = 12 * 60
    else {
      const at = take(/\b(?:at|around|by|@)\s*(\d{1,2})(?:\s*o'?clock)?\b/)
      if (at && Number(at[1]) >= 1 && Number(at[1]) <= 12) {
        // "at 6" could be morning or evening: noon is clear, anything else gets asked.
        if (Number(at[1]) === 12) result.minutes = 12 * 60
        else result.ambiguous = Number(at[1])
      }
    }
  }

  if (/\b(morning|mornin|am slot)\b/.test(rest)) result.part = 'morning'
  else if (/\bafternoon\b/.test(rest)) result.part = 'afternoon'
  else if (/\b(evening|night|tonight|late)\b/.test(text)) result.part = 'evening'

  return result
}

const NAME_STOP =
  /^(free|available|looking|interested|from|here|fine|good|ok|okay|ready|in|a|an|the|not|sorry|just|trying|wondering|writing|calling|reaching|hiring|recruiting|working|studying|going|coming|also|so|very|happy|keen|a student|student|booking|confirming|yes|no|sure)\b/i

function titleCase(value: string) {
  return value
    .split(/\s+/)
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word))
    .join(' ')
}

function cleanName(candidate: string) {
  const stripped = candidate
    .replace(/[^a-zA-Z .'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b(pls|please|thanks|thank you|thx)\b/gi, '')
    .trim()
  const wordsInName = stripped.split(' ').filter(Boolean)
  if (stripped.length < 2 || stripped.length > 60 || wordsInName.length > 4) return undefined
  if (NAME_STOP.test(stripped)) return undefined
  return titleCase(stripped)
}

function extractName(text: string) {
  const match = text.match(
    /\b(?:my name is|my name's|name is|i am|i'm|im|this is|call me|it's|its|name:)\s+([a-z][a-z .'-]{1,40}?)(?=\s*(?:[,.;!?]|$)|\s+(?:and|my|email|e-mail|mail|at|on|for|to|from|pls|please|about|regarding|wants?|would|tomorrow|today)\b)/i,
  )
  return match ? cleanName(match[1]) : undefined
}

function extractTopic(text: string) {
  const stripped = text.replace(EMAIL_RE, ' ')
  const match = stripped.match(
    /\b(?:about|regarding|re:|to discuss|to talk about|to talk|topic(?: is)?[:\s]|discuss(?:ing)?|concerning)\s+(.{3,100}?)(?=\s*(?:[,;]|\.\s|$)|\s+(?:my name|i'm|i am|email|e-mail|at \d|tomorrow|today|on [a-z]+day|on \d)\b)/i,
  )
  const topic = match?.[1]?.replace(/\s+/g, ' ').trim()
  if (!topic || topic.length < 3 || /^(me|us|him|it|that|this|something|stuff|things?)$/i.test(topic)) return undefined
  return topic.charAt(0).toUpperCase() + topic.slice(1, 120)
}

const YES = /^(y|yes|yep|yeah|yup|sure|ok|okay|confirm|confirmed|book it|go ahead|do it|correct|right|looks good|sounds good|perfect|that works|works for me|please do|yes please)\b/i
const NO = /^(no|nope|nah|wrong|not that|change|edit|different)\b/i
const CANCEL = /^(cancel|stop|never ?mind|forget it|drop it|abort|exit|quit|start over|no thanks|not now)\b|\b(cancel (this|the|my) (booking|call|meeting)|never ?mind)\b/i

/* ------------------------------ intent detection ----------------------------- */

const BOOK_VERB = /\b(book|booking|schedule|scheduling|reserve|arrange|set ?up|fix|lock in|grab|get)\b/i
const MEET_NOUN = /\b(call|calls|meet|meeting|meetings|metting|meting|meetng|slot|slots|appointment|appt|session|chat|talk|catch ?up|interview|demo|intro|time)\b/i
const QUESTION_ABOUT_PROCESS = /^(how|what|why|where|which|does|do|is|are|can you explain|tell me about)\b/i

export function wantsBooking(message: string, history: { role: string; text: string }[], now = Date.now()) {
  const text = message.trim()
  if (text.length === 0) return false
  if (CANCEL.test(text)) return false

  const asksForIt = BOOK_VERB.test(text) && MEET_NOUN.test(text)
  const asksAvailability = /\b(available|availability|free (on|at|tomorrow|today|this|next)|open slots?|any slots?|next slot)\b/i.test(text)
  const when = parseWhen(text, now)
  const hasWhen = Boolean(when.day || when.minutes !== undefined)

  if (asksForIt && !QUESTION_ABOUT_PROCESS.test(text)) return true
  if (/\b(i|we) (want|need|would like|d like|wanna|'d like) (to )?(book|schedule|meet|talk|speak|set up|arrange)\b/i.test(text)) return true
  if (/\b(can|could|may) (i|we) (book|schedule|meet|talk|speak|get a (call|slot))\b/i.test(text)) return true
  if (asksAvailability && (hasWhen || /\b(adisesh|him|he)\b/i.test(text))) return true

  // A bare day or time ("dec 27th pls") right after the assistant offered slots.
  const lastAssistant = [...history].reverse().find((turn) => turn.role === 'assistant')?.text.toLowerCase() ?? ''
  if (hasWhen && /open slots|open times|booking calendar|which (time|slot)|pick a (time|slot)|book/.test(lastAssistant)) return true
  return false
}

/* --------------------------------- replies ---------------------------------- */

function slotChoice(slot: Slot) {
  return slot.clockLabel
}

function spread<T>(items: T[], max: number) {
  if (items.length <= max) return items
  const picked: T[] = []
  for (let i = 0; i < max; i++) picked.push(items[Math.round((i * (items.length - 1)) / (max - 1))])
  return picked
}

async function loadSlots() {
  try {
    return await getAvailableSlots(scheduling.searchDays)
  } catch {
    return null
  }
}

function unavailableReply(state: BookingState | null): BookingReply {
  return {
    text: 'The calendar will not load right now, so I cannot check times. You can book from the Contact section or send a message and Adisesh will reply.',
    state,
    links: CONTACT_LINKS,
  }
}

function nextDaysWithSlots(slots: Slot[], after: string | undefined, count: number) {
  const days = new Map<string, Slot[]>()
  for (const slot of slots) {
    const dayKey = slotDateKey(slot.iso)
    if (after && dayKey <= after) continue
    days.set(dayKey, [...(days.get(dayKey) ?? []), slot])
  }
  return [...days.entries()].slice(0, count)
}

function offerDay(state: BookingState, dayKey: string, slots: Slot[], lead: string): BookingReply {
  const daySlots = slots.filter((slot) => slotDateKey(slot.iso) === dayKey)
  if (daySlots.length === 0 && dayKey < dateKeyFor(Date.now())) {
    return { text: 'That date has already passed. Which day would you like instead?', state: { ...state, asking: 'when', day: undefined, minutes: undefined, offered: [] } }
  }
  const lastDay = slots.length > 0 ? slotDateKey(slots[slots.length - 1].iso) : undefined
  if (daySlots.length === 0 && lastDay && dayKey > lastDay) {
    return {
      text: `I can only book up to three weeks ahead, so ${dayLabel(dayKey)} is too far out. The latest day with openings is ${dayLabel(lastDay)}. Which day suits you?`,
      state: { ...state, asking: 'when', day: undefined, minutes: undefined, offered: [] },
    }
  }
  if (daySlots.length === 0) {
    const upcoming = nextDaysWithSlots(slots, dayKey, 3)
    if (upcoming.length === 0) {
      return {
        text: `${dayLabel(dayKey)} has no open times, and nothing else is free in the next three weeks. Send a message from the Contact section and Adisesh will find a time.`,
        state: { ...state, asking: 'when', day: undefined, minutes: undefined, offered: [] },
        links: CONTACT_LINKS,
      }
    }
    const offered = upcoming.map(([, list]) => list[0])
    return {
      text: [
        `${dayLabel(dayKey)} has nothing open. The next free days are:`,
        offered.map((slot) => `- **${slot.dateLabel}**, from ${slot.timeLabel}`).join('\n'),
        'Tell me a day and time that suits you.',
      ].join('\n\n'),
      state: { ...state, asking: 'when', day: undefined, minutes: undefined, offered: offered.map((slot) => slot.iso) },
      choices: offered.map((slot) => `${slot.dateLabel} ${slot.clockLabel}`),
    }
  }
  const shown = spread(daySlots, 6)
  return {
    text: [
      lead,
      `**${dayLabel(dayKey)}** is open at ${shown.map((slot) => slot.clockLabel).join(', ')} (${scheduling.timezoneLabel}). Which time works?`,
    ].join(' '),
    state: { ...state, asking: 'when', day: dayKey, minutes: undefined, offered: shown.map((slot) => slot.iso) },
    choices: shown.map(slotChoice),
  }
}

function summary(state: BookingState, slots?: Slot[]) {
  const when = state.startIso ? slots?.find((slot) => slot.iso === state.startIso) : undefined
  const label = when ? `${when.dateLabel} at ${when.timeLabel}` : state.startIso ?? ''
  return [
    `Here is the booking:`,
    `- **When:** ${label}, 30 minutes`,
    `- **Name:** ${state.name}`,
    `- **Email:** ${state.email}`,
    `- **Topic:** ${state.topic}`,
    `Shall I book it? A confirmation and calendar invite will go to ${state.email}.`,
  ].join('\n')
}

function nextQuestion(state: BookingState, slots?: Slot[]): BookingReply {
  if (!state.startIso) {
    return { text: 'What day and time would you like? For example "tomorrow evening" or "Dec 30 at 6pm".', state: { ...state, asking: 'when' } }
  }
  if (!state.name) return { text: 'Got the time. What is your name?', state: { ...state, asking: 'name' } }
  if (!state.email) {
    return {
      text: `Thanks${state.name ? `, ${state.name.split(' ')[0]}` : ''}. What email should the invite go to?`,
      state: { ...state, asking: 'email' },
    }
  }
  if (!state.topic) {
    return {
      text: 'And what would you like to talk about? A few words is enough, for example "a project idea" or "agent platform project".',
      state: { ...state, asking: 'topic' },
    }
  }
  return {
    text: summary(state, slots),
    state: { ...state, asking: 'confirm', offered: [] },
    choices: ['Yes, book it', 'Change something', 'Cancel'],
  }
}

/** Resolve a day plus time to one real, free slot; otherwise answer with the closest options. */
function resolveSlot(state: BookingState, slots: Slot[], when: When): BookingReply | { state: BookingState } {
  const day = state.day
  const minutes = state.minutes
  if (!day) {
    if (minutes === undefined) return { state }
    // Time but no day: show the next days that have that time free.
    const matches = slots.filter((slot) => minutesOf(slot) === minutes).slice(0, 4)
    if (matches.length === 0) {
      return {
        text: `Nothing is open at that time in the next three weeks. Calls run in the mornings (6:00 to 12:30) and evenings (5:00 to 11:30 pm), ${scheduling.timezoneLabel}. Which time else works?`,
        state: { ...state, minutes: undefined, asking: 'when' },
      }
    }
    return {
      text: `That time is open on ${matches.map((slot) => slot.dateLabel).join(', ')}. Which day?`,
      state: { ...state, asking: 'when', offered: matches.map((slot) => slot.iso) },
      choices: matches.map((slot) => slot.dateLabel),
    }
  }

  const daySlots = slots.filter((slot) => slotDateKey(slot.iso) === day)

  if (minutes !== undefined) {
    const exact = daySlots.find((slot) => minutesOf(slot) === minutes)
    if (exact) return { state: { ...state, startIso: exact.iso, day: undefined, minutes: undefined, offered: [] } }
    // Not available: offer the closest times that day.
    const closest = [...daySlots].sort((a, b) => Math.abs(minutesOf(a) - minutes) - Math.abs(minutesOf(b) - minutes)).slice(0, 3)
    if (closest.length === 0) return offerDay({ ...state, minutes: undefined }, day, slots, '')
    const shown = closest.sort((a, b) => a.iso.localeCompare(b.iso))
    return {
      text: `That exact time is not open on ${dayLabel(day)}${minutes >= 12 * 60 + 30 && minutes < 17 * 60 ? ' (calls run 6:00 to 12:30 and 5:00 to 11:30 pm)' : ''}. The closest are ${shown.map((slot) => slot.clockLabel).join(', ')}. Which one?`,
      state: { ...state, asking: 'when', minutes: undefined, offered: shown.map((slot) => slot.iso) },
      choices: shown.map(slotChoice),
    }
  }

  if (when.part) {
    const filtered = daySlots.filter((slot) => {
      const m = minutesOf(slot)
      return when.part === 'morning' ? m < 12 * 60 + 30 : when.part === 'evening' ? m >= 17 * 60 : m >= 12 * 60 && m < 17 * 60
    })
    if (filtered.length === 0) {
      const alt = when.part === 'afternoon' ? ' There are no afternoon slots: calls run mornings (6:00 to 12:30) and evenings (5:00 to 11:30 pm).' : ''
      return offerDay({ ...state, minutes: undefined }, day, slots, `Nothing open in the ${when.part} that day.${alt}`)
    }
    const shown = spread(filtered, 6)
    return {
      text: `On **${dayLabel(day)}** I have ${shown.map((slot) => slot.clockLabel).join(', ')} (${scheduling.timezoneLabel}). Which time?`,
      state: { ...state, asking: 'when', offered: shown.map((slot) => slot.iso) },
      choices: shown.map(slotChoice),
    }
  }

  return offerDay(state, day, slots, '')
}

function isReply(value: BookingReply | { state: BookingState }): value is BookingReply {
  return 'text' in value
}

/* ------------------------------- main entry --------------------------------- */

async function runBookingTurn(
  rawMessage: string,
  incoming: BookingState | null,
  now = Date.now(),
  hint?: 'book' | 'cancel',
  lang?: string | null,
): Promise<BookingReply> {
  const message = rawMessage.trim()
  let state: BookingState = { ...(incoming ?? {}) }
  const asking = state.asking

  // Cancelling a call is only possible for one booked earlier in this same chat.
  if (asking === 'cancel_confirm' && state.cancelToken) {
    if (YES.test(message)) {
      const token = state.cancelToken
      const result = await cancelBooking(token)
      const remaining = (state.mine ?? []).filter((value) => value !== token)
      const next = carry(state, { mine: remaining.length > 0 ? remaining : undefined })
      if (result.ok) {
        return {
          text: [
            `**Done, your call on ${result.booking.fullDateLabel} at ${result.booking.timeLabel} is cancelled.** The time is free again.`,
            result.visitorEmail === 'sent' ? `A cancellation email has gone to ${result.booking.email}, and Adisesh has been told.` : 'Adisesh has been told. The confirmation email could not be sent.',
            'Want to pick a new time? Just say so.',
          ].join('\n\n'),
          state: next,
        }
      }
      const reason =
        result.error === 'already_cancelled' ? 'That call was already cancelled.' : result.error === 'past' ? 'That call has already happened.' : 'I could not cancel it just now. Please use the cancel link in your confirmation email.'
      return { text: reason, state: next }
    }
    return { text: 'Okay, I have left your booking as it is.', state: carry(state) }
  }

  const bareCancel = !asking && (state.mine?.length ?? 0) > 0 && /^(cancel|cancel it|cancel that|cancel please|please cancel)\W*$/i.test(message)
  if ((hint === 'cancel' || wantsCancel(message) || bareCancel) && !asking) {
    const tokens = state.mine ?? []
    const live: { token: string; label: string }[] = []
    for (const token of tokens) {
      const found = await getBookingByToken(token).catch(() => null)
      if (found && found.status === 'confirmed') live.push({ token, label: `${found.fullDateLabel} at ${found.timeLabel}` })
    }
    if (live.length === 0) {
      return {
        text: 'I can only cancel a call that was booked in this conversation, and there is none here. To cancel an earlier booking, use the cancel link in your confirmation email.',
        state: mineOnly(state),
      }
    }
    const target = live[live.length - 1]
    return {
      text: `Cancel your call on **${target.label}**? A cancellation email will go to you and to Adisesh, and the time will be free again.`,
      state: { ...carry(state), asking: 'cancel_confirm', cancelToken: target.token },
      choices: ['Yes, cancel it', 'No, keep it'],
    }
  }

  if (CANCEL.test(message)) {
    return { text: 'No problem, nothing was booked. Ask me to book a call whenever you like.', state: mineOnly(state) }
  }

  // Confirmation step.
  if (asking === 'confirm' && state.startIso && state.name && state.email && state.topic) {
    const edit = parseWhen(message, now)
    const hasNewInfo = Boolean(extractEmail(message) || extractName(message) || extractTopic(message) || edit.day || edit.minutes !== undefined)
    if (YES.test(message) && !hasNewInfo) return finalize(state, now, lang)
    if (NO.test(message) && !hasNewInfo) {
      return {
        text: 'Sure. What should I change: the time, your name, your email, or the topic? Just tell me the new value.',
        state: { ...state, asking: undefined },
        choices: ['Time', 'Name', 'Email', 'Topic', 'Cancel'],
      }
    }
  }

  // Quick replies that name a field to change.
  if (!asking) {
    const field = message.toLowerCase().match(/^(time|name|email|topic)$/)?.[1]
    if (field && state.startIso && state.name && state.email && state.topic) {
      const prompt: Record<string, { ask: Asking; text: string }> = {
        time: { ask: 'when', text: 'What day and time instead?' },
        name: { ask: 'name', text: 'What name should I use?' },
        email: { ask: 'email', text: 'Which email should the invite go to?' },
        topic: { ask: 'topic', text: 'What is the new topic?' },
      }
      const next = { ...state }
      if (field === 'time') next.startIso = undefined
      return { text: prompt[field].text, state: { ...next, asking: prompt[field].ask } }
    }
  }

  // "the 2nd one" picks from the options just shown; it must not be read as the 2nd of the month.
  const shownOptions = state.offered ?? []
  const ordinalPick = shownOptions.length > 0 && message.length <= 30
    ? message.toLowerCase().match(/^(?:the |option |number |#)?(first|1st|second|2nd|third|3rd|fourth|4th|earliest|last|latest)(?: one| option| slot| time| day)?\s*(?:please|pls)?[.!]*$/)?.[1]
    : undefined
  const when = ordinalPick ? ({} as When) : parseWhen(message, now)
  if (when.otherZone) {
    return {
      text: `I book in ${scheduling.timezoneLabel} only, and I cannot convert time zones reliably. Please give the time in ${scheduling.timezoneLabel} (for example, 6:00 pm ${scheduling.timezoneLabel}).`,
      state: { ...state, asking: state.asking ?? 'when' },
    }
  }

  if (when.ambiguous && when.minutes === undefined) {
    const hour = when.ambiguous
    return {
      text: `Did you mean ${hour} am or ${hour} pm (${scheduling.timezoneLabel})?`,
      state: { ...state, asking: state.asking ?? 'when', day: when.day ?? state.day },
      choices: [`${hour} am`, `${hour} pm`],
    }
  }

  // Pull everything useful out of the message, whatever order it arrives in.
  const email = extractEmail(message)
  if (email) state.email = email
  else if (asking === 'email') {
    return { text: 'That does not look like a valid email address. Could you type it again?', state }
  }

  const explicitName = extractName(message)
  if (explicitName) state.name = explicitName
  else if (asking === 'name') {
    const candidate = cleanName(message.replace(/^(it'?s|its|i'?m|i am|my name is|this is|name:?)\s+/i, ''))
    if (!candidate) return { text: 'I did not catch a name there. What should I call you?', state }
    state.name = candidate
  }

  const explicitTopic = extractTopic(message)
  if (explicitTopic) state.topic = explicitTopic
  else if (asking === 'topic') {
    const topic = message.replace(/\s+/g, ' ').slice(0, 120)
    if (topic.length < 3 || /[\u0000-\u001f]/.test(topic)) return { text: 'Could you say a few words about what you would like to discuss?', state }
    state.topic = topic.charAt(0).toUpperCase() + topic.slice(1)
  }

  // Slot selection.
  const slots = await loadSlots()
  if (slots === null) return unavailableReply(state)

  const needsSlot = !state.startIso || when.day || when.minutes !== undefined || when.part
  if (needsSlot) {
    if (when.day) {
      state.day = when.day
      if (when.minutes === undefined) state.minutes = undefined
    }
    if (when.minutes !== undefined) state.minutes = when.minutes

    // "the first one", "2nd", "yes" against the options we just showed.
    const offered = (state.offered ?? []).map((iso) => slots.find((slot) => slot.iso === iso)).filter((slot): slot is Slot => Boolean(slot))
    if (!when.day && when.minutes === undefined && offered.length > 0) {
      const ordinal = ordinalPick
      let chosen: Slot | undefined
      if (ordinal) {
        const index = { first: 0, '1st': 0, earliest: 0, second: 1, '2nd': 1, third: 2, '3rd': 2, fourth: 3, '4th': 3 }[ordinal]
        chosen = ordinal === 'last' || ordinal === 'latest' ? offered[offered.length - 1] : index !== undefined ? offered[index] : undefined
      } else if (YES.test(message) && offered.length === 1) chosen = offered[0]
      if (chosen && !state.startIso) {
        state.startIso = chosen.iso
        state.day = undefined
        state.minutes = undefined
        state.offered = []
      } else if (chosen) {
        state.startIso = chosen.iso
        state.offered = []
      }
    }

    if (!state.startIso || when.day || when.minutes !== undefined || when.part) {
      if (state.day || state.minutes !== undefined || when.part) {
        const resolved = resolveSlot({ ...state }, slots, when)
        if (isReply(resolved)) return resolved
        state = resolved.state
      } else if (!state.startIso) {
        // No date information yet: show the soonest openings.
        const soonest = nextDaysWithSlots(slots, undefined, 3)
        if (soonest.length === 0) {
          return {
            text: 'The calendar has no open slots in the next three weeks. Send a message from the Contact section and Adisesh will find a time.',
            state: mineOnly(state),
            links: CONTACT_LINKS,
          }
        }
        const offered = soonest.map(([, list]) => list[0])
        const lines = offered.map((slot) => `- **${slot.dateLabel}**, ${slot.timeLabel}`).join('\n')
        return {
          text: [
            `Happy to book that. These are the next open times:`,
            lines,
            `Pick one, or tell me another day and time (calls are ${scheduling.slotMinutes} minutes, ${scheduling.timezoneLabel}). I will then ask for your name, email and what you want to discuss.`,
          ].join('\n\n'),
          state: { ...state, asking: 'when', offered: offered.map((slot) => slot.iso) },
          choices: offered.map((slot) => `${slot.dateLabel} ${slot.clockLabel}`),
        }
      }
    }
  }

  // A previously chosen time may have been taken since: re-check before moving on.
  if (state.startIso && !slots.some((slot) => slot.iso === state.startIso)) {
    const day = slotDateKey(state.startIso)
    return offerDay({ ...state, startIso: undefined }, day, slots, 'That time has just been taken.')
  }

  return nextQuestion(state, slots)
}

async function finalize(state: BookingState, now: number, lang?: string | null): Promise<BookingReply> {
  if (!(await checkRateLimitShared('chat-booking', 12, 60 * MINUTE))) {
    return {
      text: 'A lot of bookings are coming in right now. Please use the calendar in the Contact section, or try again in a little while.',
      state: mineOnly(state),
      links: CONTACT_LINKS,
    }
  }

  const outcome = await createBooking({
    name: state.name!,
    email: state.email!,
    topic: state.topic!,
    startIso: state.startIso!,
    source: 'chatbot',
    lang,
  })

  if (outcome.ok) {
    const emailLine =
      outcome.visitorEmail === 'sent'
        ? `A confirmation with a calendar invite is on its way to ${state.email}. Check spam if it does not show up.`
        : `The slot is yours, but the confirmation email could not be sent. Adisesh has the booking and will follow up at ${state.email}.`
    return {
      text: [`**You're booked.** ${outcome.fullDateLabel}, ${outcome.timeLabel} (${outcome.durationMinutes} minutes).`, emailLine, 'You can cancel it here in this chat any time by saying "cancel my booking". Looking forward to it!'].join('\n\n'),
      state: carry(state, { mine: [...(state.mine ?? []), outcome.cancelToken].slice(-3) }),
    }
  }

  const slots = await loadSlots()
  if (outcome.error === 'slot_taken' && slots) {
    return offerDay({ ...state, startIso: undefined, asking: 'when' }, slotDateKey(state.startIso!), slots, 'Someone just took that time.')
  }
  if (outcome.error === 'invalid_slot' && slots) {
    return offerDay({ ...state, startIso: undefined, asking: 'when' }, dateKeyFor(now + DAY), slots, 'That time is no longer on offer.')
  }
  if (outcome.error === 'too_many') {
    return {
      text: 'That email already has two upcoming calls booked. Reply to one of the confirmation emails if you want to change it.',
      state: mineOnly(state),
    }
  }
  return unavailableReply(state)
}

/** A question about something else, asked in the middle of a booking, should get a normal answer. */
export function isSideQuestion(message: string, now = Date.now()) {
  const text = message.trim()
  if (extractEmail(text)) return false
  const when = parseWhen(text, now)
  if (when.day || when.minutes !== undefined || when.part || when.ambiguous) return false
  if (CANCEL.test(text) || YES.test(text) || NO.test(text)) return false
  return /\?\s*$/.test(text) || /^(what|how|why|who|where|which|when|tell me|show me|list|does|do|is|are|can you)\b/i.test(text)
}

export async function bookingTurn(
  rawMessage: string,
  incoming: BookingState | null,
  now = Date.now(),
  hint?: 'book' | 'cancel',
  lang?: string | null,
): Promise<BookingReply> {
  const reply = await runBookingTurn(rawMessage, incoming, now, hint, lang)
  // While we are asking for a day, let the visitor tap one on a calendar as well as type it.
  if (reply.state?.asking === 'when' && !reply.state.startIso && !reply.state.day) {
    const slots = await loadSlots()
    if (slots && slots.length > 0) reply.days = [...new Set(slots.map((slot) => slotDateKey(slot.iso)))]
  }
  return reply
}
