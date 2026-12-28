import { timingSafeEqual } from 'node:crypto'
import { and, eq, gt, isNotNull, isNull, lte } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { bookings } from '@/lib/db/schema'
import { ownerEmail, sendEmail } from '@/lib/email/send'
import { localizeEmail, reminderEmail } from '@/lib/email/templates'
import { getState, setState } from '@/lib/app-state'
import { googleConfigured, tokenAgeDays, tokenWorks } from '@/lib/google-meet'
import { formatFullDate, formatShortDate, formatTime } from '@/lib/scheduling'

export const dynamic = 'force-dynamic'

// Call this every 5 minutes (an external pinger such as cron-job.org, or Vercel Cron on a paid plan).
// It emails both people the open Meet link for calls starting within the next 16 minutes.
const WINDOW_MS = 16 * 60_000

function authorised(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const given = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? ''
  const a = Buffer.from(given)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

// Google tokens made in Testing mode die after 7 days. From day 6, or as soon as the token stops working,
// email the owner (at most once every 20 hours) so it can be renewed with one command.
async function renewalNotice() {
  if (!(await googleConfigured())) return false
  const age = await tokenAgeDays()
  const old = age !== null && age >= 6
  if (!old && !(age !== null && age >= 5 && !(await tokenWorks()))) return false

  const last = await getState('google_renew_notice')
  if (last && Date.now() - last.updatedAt.getTime() < 20 * 3_600_000) return false
  await setState('google_renew_notice', new Date().toISOString())

  const text = `The Google sign-in that creates Meet links ${old ? 'is about to expire' : 'has expired'}. Until it is renewed, new bookings are saved but sent without a Meet link.

To renew, on your computer open the project folder and run:
  node --env-file=.env.local scripts/google-auth.mjs
Then open the link it prints, sign in as the Google account that hosts the calls, and allow access. No redeploy is needed.`
  await sendEmail({
    to: ownerEmail(),
    content: {
      subject: 'Renew the Google sign-in for Meet links',
      text,
      html: `<p>${text.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')}</p>`,
    },
  })
  return true
}

export async function GET(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: 'unauthorised' }, { status: 401 })

  const now = new Date()
  const due = await db
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.status, 'confirmed'),
        isNotNull(bookings.meetUrl),
        isNull(bookings.remindedAt),
        gt(bookings.startAt, now),
        lte(bookings.startAt, new Date(now.getTime() + WINDOW_MS)),
      ),
    )

  let sent = 0
  for (const row of due) {
    // Claim the row first, so two overlapping runs never send twice.
    const claimed = await db
      .update(bookings)
      .set({ remindedAt: now })
      .where(and(eq(bookings.id, row.id), isNull(bookings.remindedAt)))
      .returning({ id: bookings.id })
    if (claimed.length === 0) continue

    const ms = row.startAt.getTime()
    const data = {
      id: row.id,
      name: row.name,
      email: row.email,
      topic: row.topic,
      notes: null,
      dateLabel: formatShortDate(ms),
      timeLabel: formatTime(ms),
      fullDateLabel: formatFullDate(ms),
      meetUrl: row.meetUrl,
    }
    await Promise.all([
      sendEmail({ to: row.email, content: await localizeEmail(reminderEmail(data, 'visitor'), row.lang), replyTo: ownerEmail() }),
      sendEmail({ to: ownerEmail(), content: reminderEmail(data, 'owner'), replyTo: row.email }),
    ])
    sent += 1
  }
  const renewal = await renewalNotice().catch(() => false)
  return NextResponse.json({ checked: due.length, sent, renewal })
}
