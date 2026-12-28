import { answerQuestion } from '@/lib/assistant'
import { bookingTurn, isSideQuestion, sanitizeState, wantsBooking, wantsCancel } from '@/lib/booking-chat'
import { refusalFor, screenMessage } from '@/lib/guardrails'
import { askModel, classifyIntent, type Turn } from '@/lib/llm'
import { guardJson } from '@/lib/security'
import { detectAndTranslate, looksEnglish, translatableCodes, translateTexts } from '@/lib/translate'

const MAX_MESSAGE = 600
const MAX_HISTORY = 6

function clean(value: unknown) {
  return typeof value === 'string'
    ? value
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    : ''
}

export const maxDuration = 30

export async function POST(request: Request) {
  const gate = await guardJson(request, { name: 'chat', perClient: 60, global: 300, windowMs: 10 * 60_000, maxBytes: 12_000 })
  if (!gate.ok) return gate.response

  const body = (gate.body ?? {}) as { message?: unknown; history?: unknown; booking?: unknown; chatLang?: unknown }
  const carriedLang = typeof body.chatLang === 'string' && translatableCodes.has(body.chatLang) ? body.chatLang : null
  let lang: string | null = null
  let message = clean(body.message)
  if (!message) return Response.json({ error: 'Type a question first.' }, { status: 400 })
  if (message.length > MAX_MESSAGE) {
    return Response.json({ error: 'Keep your question under 600 characters.' }, { status: 400 })
  }

  // Orby answers in the language the visitor writes in, whatever language the site is set to. Calendar buttons are
  // sent in English, so they keep the language the conversation was already in.
  if (/^[A-Za-z]{3}, [A-Za-z]{3} \d{1,2} \d{1,2}:\d{2} (AM|PM)$/.test(message)) {
    lang = carriedLang
  } else if (!looksEnglish(message)) {
    const found = await detectAndTranslate(message)
    if (found) {
      message = clean(found.english) || message
      lang = translatableCodes.has(found.lang) ? found.lang : null
    } else if (/[^\x00-\x7F]/.test(message)) {
      // The language service is busy. Reading the message untranslated would misfire, so ask for a retry and keep the booking as it was.
      return Response.json({
        text: 'I am getting a lot of messages at the moment and could not read that one. Please send it again in a few seconds.',
        booking: sanitizeState(body.booking),
        lang: carriedLang,
      })
    }
  }

  const history: Turn[] = Array.isArray(body.history)
    ? body.history
        .slice(-MAX_HISTORY)
        .map((turn: unknown): Turn | null => {
          const item = turn as { role?: unknown; text?: unknown }
          const text = clean(item?.text).slice(0, MAX_MESSAGE)
          if (!text || (item?.role !== 'user' && item?.role !== 'assistant')) return null
          return { role: item.role, text }
        })
        .filter((turn): turn is Turn => turn !== null)
    : []

  const booking = sanitizeState(body.booking)

  // Replies are translated fresh and never cached, because they can contain a visitor's name or email.
  async function done(payload: { text: string; links?: { label: string; href: string }[]; [key: string]: unknown }) {
    if (lang) {
      const links = payload.links ?? []
      // Line by line is far more reliable than one long block; list markers and bold markers are kept.
      const lines = payload.text.split('\n').map((line) => {
        const m = /^(\s*(?:[-*]|\d+\.)\s+)?([\s\S]*)$/.exec(line)!
        return { prefix: m[1] ?? '', body: m[2] }
      })
      const toDo = lines.filter((line) => /\p{L}/u.test(line.body))
      const sources = [...toDo.map((line) => line.body), ...links.map((link) => link.label)]
      const out = await translateTexts(lang, sources, { cache: false })
      // A line the model handed back unchanged is tried once more on its own.
      const same = out.map((text, i) => (text === sources[i] && sources[i].length > 20 && /\s/.test(sources[i]) ? i : -1)).filter((i) => i >= 0)
      if (same.length > 0) {
        const again = await translateTexts(lang, same.map((i) => sources[i]), { cache: false })
        same.forEach((index, n) => {
          out[index] = again[n]
        })
      }
      toDo.forEach((line, i) => {
        line.body = out[i]
      })
      payload = {
        ...payload,
        text: lines.map((line) => line.prefix + line.body).join('\n'),
        links: links.length ? links.map((link, i) => ({ ...link, label: out[toDo.length + i] })) : payload.links,
      }
    }
    return Response.json({ ...payload, lang })
  }

  try {
    // Booking runs as its own conversation: it asks for what is missing and remembers earlier turns.
    const inFlow = booking !== null && Boolean(booking.asking || booking.startIso) && !isSideQuestion(message)
    const ruleHit =
      wantsBooking(message, history) || wantsCancel(message) || (Boolean(booking?.mine?.length) && /^(cancel|cancel it|cancel that)\W*$/i.test(message))
    // Keywords miss plenty ('cancel', 'scrap that', 'can we talk friday?'), so ask the model what the visitor means.
    let intent: 'book' | 'cancel' | 'other' | null = null
    if (!inFlow && !ruleHit && screenMessage(message) === null) {
      intent = await classifyIntent(message, history, Boolean(booking?.mine?.length))
    }
    if (inFlow || ruleHit || intent === 'book' || intent === 'cancel') {
      const blocked = screenMessage(message)
      if (blocked === 'injection' || blocked === 'abuse') {
        return done({ text: refusalFor(blocked), booking })
      }
      const reply = await bookingTurn(message, booking, Date.now(), intent === 'cancel' ? 'cancel' : intent === 'book' ? 'book' : undefined, lang)
      return done({ text: reply.text, links: reply.links, choices: reply.choices, days: reply.days, booking: reply.state })
    }

    const answer = await answerQuestion(message, history)
    if (answer.unmatched) {
      // Nothing structured matched: let the model answer from the site's own facts, keeping the helpful links.
      const generated = await askModel(message, history)
      if (generated) {
        const links = answer.links?.filter((link) => link.href.startsWith('mailto:') || link.href === '#contact')
        return done({ text: generated, links, booking })
      }
    }
    const { unmatched: _unmatched, ...reply } = answer
    return done({ ...reply, booking })
  } catch (error) {
    console.log('[portfolio] Assistant failed:', error instanceof Error ? error.stack : error)
    return Response.json({ error: 'The assistant could not answer right now. Please try again.' }, { status: 500 })
  }
}
