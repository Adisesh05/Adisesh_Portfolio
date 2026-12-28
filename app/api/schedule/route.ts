import { z } from 'zod'
import { createBooking } from '@/lib/bookings'
import { languageOf } from '@/lib/translate'
import { guardJson } from '@/lib/security'
import { emailField, fieldErrorsFrom, singleLine } from '@/lib/validation'

const scheduleSchema = z.object({
  name: singleLine(2, 80, 'Add your name'),
  email: emailField,
  topic: singleLine(2, 120, 'Add a short topic for the call'),
  notes: z.string().trim().max(500).optional(),
  startIso: z
    .string()
    .trim()
    .min(1, 'Pick a time slot')
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Pick a time slot'),
})

export const maxDuration = 30

export async function POST(request: Request) {
  const gate = await guardJson(request, { name: 'schedule', perClient: 6, global: 40, windowMs: 60 * 60_000, maxBytes: 8_000 })
  if (!gate.ok) return gate.response

  const payload = (gate.body ?? {}) as Record<string, unknown>

  // Honeypot: real visitors never see or fill this field.
  if (typeof payload.website === 'string' && payload.website.trim() !== '') {
    return Response.json({ ok: true })
  }

  const parsed = scheduleSchema.safeParse(payload)
  if (!parsed.success) {
    return Response.json({ error: 'Please check the highlighted fields.', fieldErrors: fieldErrorsFrom(parsed.error) }, { status: 400 })
  }

  const { name, email, topic, notes, startIso } = parsed.data

  const outcome = await createBooking({
    name,
    email,
    topic,
    notes: notes || null,
    startIso,
    source: 'web',
    lang: await languageOf(topic, notes),
  })

  if (!outcome.ok) {
    if (outcome.error === 'slot_taken') {
      return Response.json(
        {
          error: 'That time was just booked by someone else. Pick another slot.',
          code: 'slot_taken',
          fieldErrors: { startIso: 'Just taken, pick another time.' },
        },
        { status: 409 },
      )
    }
    if (outcome.error === 'too_many') {
      return Response.json(
        { error: 'You already have two upcoming calls booked. Reply to one of the confirmation emails to change it.', code: 'too_many' },
        { status: 429 },
      )
    }
    if (outcome.error === 'invalid_slot') {
      return Response.json(
        {
          error: 'That time is no longer on offer. Pick another slot.',
          code: 'invalid_slot',
          fieldErrors: { startIso: 'That time is not on offer, pick another time.' },
        },
        { status: 400 },
      )
    }
    return Response.json(
      { error: 'The calendar can’t load right now. Please try again shortly or send a message instead.' },
      { status: 503 },
    )
  }

  return Response.json({
    ok: true,
    booking: {
      startIso: outcome.startIso,
      endIso: outcome.endIso,
      dateLabel: outcome.dateLabel,
      timeLabel: outcome.timeLabel,
      fullDateLabel: outcome.fullDateLabel,
      timezoneLabel: outcome.timezoneLabel,
      durationMinutes: outcome.durationMinutes,
      visitorEmail: outcome.visitorEmail,
    },
  })
}
