import { z } from 'zod'
import { db } from '@/lib/db'
import { messages } from '@/lib/db/schema'
import { sendEmail, ownerEmail } from '@/lib/email/send'
import { contactAckEmail, contactOwnerEmail, localizeEmail } from '@/lib/email/templates'
import { languageOf } from '@/lib/translate'
import { guardJson } from '@/lib/security'
import { emailField, fieldErrorsFrom, singleLine } from '@/lib/validation'

const contactSchema = z.object({
  name: singleLine(2, 80, 'Add your name'),
  email: emailField,
  subject: singleLine(2, 120, 'Add a subject'),
  message: z.string().trim().min(10, 'Add a little more detail (10 characters minimum)').max(2000),
})

export const maxDuration = 30

export async function POST(request: Request) {
  const gate = await guardJson(request, { name: 'contact', perClient: 5, global: 40, windowMs: 60 * 60_000, maxBytes: 8_000 })
  if (!gate.ok) return gate.response

  const payload = (gate.body ?? {}) as Record<string, unknown>

  // Honeypot: real visitors never see or fill this field.
  if (typeof payload.website === 'string' && payload.website.trim() !== '') {
    return Response.json({ ok: true })
  }

  const parsed = contactSchema.safeParse(payload)
  if (!parsed.success) {
    return Response.json({ error: 'Please check the highlighted fields.', fieldErrors: fieldErrorsFrom(parsed.error) }, { status: 400 })
  }

  const { name, email, subject, message } = parsed.data
  const sender = { name, email: email.toLowerCase(), subject, message }

  try {
    await db.insert(messages).values({
      name: sender.name,
      email: sender.email,
      subject: sender.subject,
      message: sender.message,
    })
  } catch (error) {
    console.log('[portfolio] Contact insert failed:', error instanceof Error ? error.message : error)
    return Response.json({ error: 'Could not save your message right now. Please try again shortly.' }, { status: 500 })
  }

  const lang = await languageOf(sender.subject, sender.message)
  const [ownerResult, visitorResult] = await Promise.all([
    sendEmail({ to: ownerEmail(), content: contactOwnerEmail(sender), replyTo: sender.email }),
    sendEmail({ to: sender.email, content: await localizeEmail(contactAckEmail(sender), lang), replyTo: ownerEmail() }),
  ])

  return Response.json({
    ok: true,
    notified: ownerResult.sent,
    acknowledged: visitorResult.sent,
  })
}
