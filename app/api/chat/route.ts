import { answerQuestion } from '@/lib/assistant'
import { bookingTurn, isSideQuestion, sanitizeState, wantsBooking, wantsCancel } from '@/lib/booking-chat'
import { refusalFor, screenMessage } from '@/lib/guardrails'
import { askModel, classifyIntent, type Turn } from '@/lib/llm'
import { guardJson } from '@/lib/security'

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

  const body = (gate.body ?? {}) as { message?: unknown; history?: unknown; booking?: unknown }
  const message = clean(body.message)
  if (!message) return Response.json({ error: 'Type a question first.' }, { status: 400 })
  if (message.length > MAX_MESSAGE) {
    return Response.json({ error: 'Keep your question under 600 characters.' }, { status: 400 })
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
        return Response.json({ text: refusalFor(blocked), booking })
      }
      const reply = await bookingTurn(message, booking, Date.now(), intent === 'cancel' ? 'cancel' : intent === 'book' ? 'book' : undefined)
      return Response.json({ text: reply.text, links: reply.links, choices: reply.choices, days: reply.days, booking: reply.state })
    }

    const answer = await answerQuestion(message, history)
    if (answer.unmatched) {
      // Nothing structured matched: let the model answer from the site's own facts, keeping the helpful links.
      const generated = await askModel(message, history)
      if (generated) {
        const links = answer.links?.filter((link) => link.href.startsWith('mailto:') || link.href === '#contact')
        return Response.json({ text: generated, links, booking })
      }
    }
    const { unmatched: _unmatched, ...reply } = answer
    return Response.json({ ...reply, booking })
  } catch (error) {
    console.log('[portfolio] Assistant failed:', error instanceof Error ? error.stack : error)
    return Response.json({ error: 'The assistant could not answer right now. Please try again.' }, { status: 500 })
  }
}
