import { after } from 'next/server'
import { and, count, eq, gte, lte } from 'drizzle-orm'
import { db } from '@/lib/db'
import { bookings } from '@/lib/db/schema'
import { profile } from '@/lib/profile'
import { createMeeting, deleteMeeting, googleConfigured } from '@/lib/google-meet'
import { buildCancellation, buildInvite } from '@/lib/email/ics'
import { emailsConfigured, ownerEmail, sendEmail } from '@/lib/email/send'
import { bookingOwnerEmail, bookingVisitorEmail, cancelOwnerEmail, cancelVisitorEmail, localizeEmail } from '@/lib/email/templates'
import {
  formatFullDate,
  formatShortDate,
  formatTime,
  isOfferedSlot,
  offeredSlots,
  scheduling,
  type Slot,
} from '@/lib/scheduling'

const DAY_MS = 86_400_000
const MAX_UPCOMING_PER_EMAIL = 2

// Runs slow follow-up work once the response has been sent; outside a request it just runs inline.
async function runAfterReply(task: () => Promise<void>) {
  const safe = () => task().catch((error) => console.log('[portfolio] Follow-up after booking failed:', error instanceof Error ? error.message : error))
  try {
    after(safe)
  } catch {
    await safe()
  }
}

type EmailState = 'sent' | 'failed' | 'not_configured'

export async function getAvailableSlots(days?: number): Promise<Slot[]> {
  const calendarDays = Math.min(Math.max(Math.round(days ?? 4), 1), scheduling.searchDays)
  const now = Date.now()
  const slots = offeredSlots(Math.min(calendarDays, scheduling.searchDays), now)
  if (slots.length === 0) return []

  const from = new Date(now)
  const to = new Date(now + (scheduling.searchDays + 2) * DAY_MS)
  const taken = await db
    .select({ startAt: bookings.startAt })
    .from(bookings)
    .where(and(gte(bookings.startAt, from), lte(bookings.startAt, to), eq(bookings.status, 'confirmed')))

  const takenAt = new Set(taken.map((row) => row.startAt.getTime()))
  return slots.filter((slot) => !takenAt.has(Date.parse(slot.iso)))
}

export type CreateBookingInput = {
  name: string
  email: string
  topic: string
  notes?: string | null
  startIso: string
  source?: 'chatbot' | 'contact' | 'web'
  /** Language code the visitor wrote in; their emails are sent in it. Owner emails stay English. */
  lang?: string | null
}

export type BookingOutcome =
  | {
      ok: true
      id: string
      startIso: string
      endIso: string
      dateLabel: string
      timeLabel: string
      fullDateLabel: string
      timezoneLabel: string
      durationMinutes: number
      visitorEmail: EmailState
      ownerEmail: EmailState
      cancelToken: string
    }
  | {
      ok: false
      error: 'invalid_slot' | 'slot_taken' | 'unavailable' | 'too_many'
      message: string
    }

export async function createBooking(input: CreateBookingInput): Promise<BookingOutcome> {
  const startMs = Date.parse(input.startIso)
  const now = Date.now()

  if (!isOfferedSlot(startMs, now)) {
    return {
      ok: false,
      error: 'invalid_slot',
      message: 'That time is not an offered slot. Call checkAvailability and choose one of the returned ISO times.',
    }
  }

  const endMs = startMs + scheduling.slotMinutes * 60_000
  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  const topic = input.topic.trim()
  const notes = input.notes?.trim() || null

  // One person can't hold the whole calendar: cap upcoming confirmed calls per email address.
  try {
    const [{ total }] = await db
      .select({ total: count() })
      .from(bookings)
      .where(and(eq(bookings.email, email), eq(bookings.status, 'confirmed'), gte(bookings.startAt, new Date(now))))
    if (total >= MAX_UPCOMING_PER_EMAIL) {
      return { ok: false, error: 'too_many', message: 'This person already has the maximum number of upcoming calls.' }
    }
  } catch (error) {
    console.log('[portfolio] Booking limit check failed:', error instanceof Error ? error.message : error)
    return { ok: false, error: 'unavailable', message: 'The calendar can’t load right now. Ask the visitor to try again shortly.' }
  }

  let inserted: { id: string; cancelToken: string }[]
  try {
    inserted = await db
      .insert(bookings)
      .values({
        name,
        email,
        topic,
        notes,
        startAt: new Date(startMs),
        endAt: new Date(endMs),
        status: 'confirmed',
        source: input.source ?? 'chatbot',
        lang: input.lang && input.lang !== 'en' ? input.lang : null,
      })
      .onConflictDoNothing()
      .returning({ id: bookings.id, cancelToken: bookings.cancelToken })
  } catch (error) {
    console.log('[portfolio] Booking insert failed:', error instanceof Error ? error.message : error)
    return { ok: false, error: 'unavailable', message: 'The calendar can’t load right now. Ask the visitor to try again shortly.' }
  }

  if (inserted.length === 0) {
    return {
      ok: false,
      error: 'slot_taken',
      message: 'That slot was just booked by someone else. Call checkAvailability and offer the next open times.',
    }
  }

  const id = inserted[0].id
  const dateLabel = formatShortDate(startMs)
  const timeLabel = formatTime(startMs)
  const fullDateLabel = formatFullDate(startMs)
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') || 'http://localhost:3000'
  const cancelUrl = `${base}/cancel/${inserted[0].cancelToken}`
  // The Meet link, calendar event and emails take a few seconds, so they run right after the reply goes out.
  const finish = async () => {
    // Open Google Meet link plus a calendar event for both people. Failure just means no link.
    const meeting = await createMeeting({
      title: `Intro call: ${name} and ${profile.name}`,
      description: `Topic: ${topic}\nBooked through ${profile.name}'s portfolio site.`,
      start: new Date(startMs),
      end: new Date(endMs),
      attendees: [email, ownerEmail()],
    })
    if (!meeting && (await googleConfigured())) {
      // Google is set up but failed (expired token, disabled API): tell the owner so it gets fixed quickly.
      const text = `A booking from ${name} (${dateLabel} at ${timeLabel}) was saved without a Google Meet link, so no link was sent. Check the Google credentials: the refresh token may have expired or the Meet or Calendar API may be disabled. Re-run scripts/google-auth.mjs if needed.`
      await sendEmail({
        to: ownerEmail(),
        content: { subject: 'Meet link could not be created', text, html: `<p>${text}</p>` },
      })
    }
    if (meeting) {
      try {
        await db.update(bookings).set({ meetUrl: meeting.meetUrl, gcalEventId: meeting.eventId }).where(eq(bookings.id, id))
      } catch (error) {
        console.log('[portfolio] Could not store the meet link:', error instanceof Error ? error.message : error)
      }
    }
    const meetUrl = meeting?.meetUrl ?? null
    const emailData = { id, name, email, topic, notes, dateLabel, timeLabel, fullDateLabel, cancelUrl, meetUrl, source: input.source ?? 'chatbot' }

    const invite = buildInvite({
      id,
      start: new Date(startMs),
      end: new Date(endMs),
      attendeeName: name,
      attendeeEmail: email,
      topic,
      location: meetUrl ?? undefined,
    })
    // Google already sends its own calendar invite when a meeting exists, so skip the duplicate .ics.
    const attachments = meeting ? [] : [
      {
        filename: 'intro-call.ics',
        content: Buffer.from(invite, 'utf8').toString('base64'),
        contentType: 'text/calendar; charset=utf-8; method=REQUEST',
      },
    ]

    await Promise.all([
      sendEmail({
        to: email,
        content: await localizeEmail(bookingVisitorEmail(emailData), input.lang),
        replyTo: ownerEmail(),
        attachments,
      }),
      sendEmail({
        to: ownerEmail(),
        content: bookingOwnerEmail(emailData),
        replyTo: email,
        attachments,
      }),
    ])
  }
  await runAfterReply(finish)

  return {
    ok: true,
    id,
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
    dateLabel,
    timeLabel,
    fullDateLabel,
    timezoneLabel: scheduling.timezoneLabel,
    durationMinutes: scheduling.slotMinutes,
    visitorEmail: emailsConfigured() ? 'sent' : 'not_configured',
    ownerEmail: emailsConfigured() ? 'sent' : 'not_configured',
    cancelToken: inserted[0].cancelToken,
  }
}

const TOKEN = /^[a-f0-9]{48}$/

export type BookingView = {
  id: string
  name: string
  email: string
  topic: string
  startIso: string
  dateLabel: string
  timeLabel: string
  fullDateLabel: string
  status: 'confirmed' | 'cancelled' | 'past'
}

/** Look a booking up by the secret from its email. Returns null for anything that is not a valid token. */
export async function getBookingByToken(token: string): Promise<BookingView | null> {
  if (!TOKEN.test(token)) return null
  const [row] = await db.select().from(bookings).where(eq(bookings.cancelToken, token)).limit(1)
  if (!row) return null
  const startMs = row.startAt.getTime()
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    topic: row.topic,
    startIso: row.startAt.toISOString(),
    dateLabel: formatShortDate(startMs),
    timeLabel: formatTime(startMs),
    fullDateLabel: formatFullDate(startMs),
    status: row.status !== 'confirmed' ? 'cancelled' : startMs <= Date.now() ? 'past' : 'confirmed',
  }
}

export type CancelOutcome =
  | { ok: true; booking: BookingView; visitorEmail: EmailState; ownerEmail: EmailState }
  | { ok: false; error: 'not_found' | 'already_cancelled' | 'past' | 'unavailable' }

export async function cancelBooking(token: string): Promise<CancelOutcome> {
  try {
    const existing = await getBookingByToken(token)
    if (!existing) return { ok: false, error: 'not_found' }
    if (existing.status === 'cancelled') return { ok: false, error: 'already_cancelled' }
    if (existing.status === 'past') return { ok: false, error: 'past' }

    // The status check in the WHERE clause makes this safe against a double click or two tabs.
    const updated = await db
      .update(bookings)
      .set({ status: 'cancelled', cancelledAt: new Date() })
      .where(and(eq(bookings.cancelToken, token), eq(bookings.status, 'confirmed')))
      .returning({ id: bookings.id })
    if (updated.length === 0) return { ok: false, error: 'already_cancelled' }

    // Removing the Google event and sending the emails takes a few seconds, so it runs right after the reply.
    const eventRow = await db.select({ eventId: bookings.gcalEventId, lang: bookings.lang }).from(bookings).where(eq(bookings.id, existing.id)).limit(1)
    const eventId = eventRow[0]?.eventId ?? null
    await runAfterReply(async () => {
      const removedFromGoogle = eventId ? await deleteMeeting(eventId) : false
      const start = new Date(existing.startIso)
      const end = new Date(start.getTime() + scheduling.slotMinutes * 60_000)
      const data = {
        id: existing.id,
        name: existing.name,
        email: existing.email,
        topic: existing.topic,
        notes: null,
        dateLabel: existing.dateLabel,
        timeLabel: existing.timeLabel,
        fullDateLabel: existing.fullDateLabel,
      }
      const attachments = removedFromGoogle ? [] : [
        {
          filename: 'cancelled-call.ics',
          content: Buffer.from(
            buildCancellation({ id: existing.id, start, end, attendeeName: existing.name, attendeeEmail: existing.email }),
            'utf8',
          ).toString('base64'),
          contentType: 'text/calendar; charset=utf-8; method=CANCEL',
        },
      ]
      await Promise.all([
        sendEmail({ to: existing.email, content: await localizeEmail(cancelVisitorEmail(data), eventRow[0]?.lang), replyTo: ownerEmail(), attachments }),
        sendEmail({ to: ownerEmail(), content: cancelOwnerEmail(data), replyTo: existing.email, attachments }),
      ])
    })
    return { ok: true, booking: { ...existing, status: 'cancelled' }, visitorEmail: emailsConfigured() ? 'sent' : 'not_configured', ownerEmail: emailsConfigured() ? 'sent' : 'not_configured' }
  } catch (error) {
    console.log('[portfolio] Cancel failed:', error instanceof Error ? error.message : error)
    return { ok: false, error: 'unavailable' }
  }
}

