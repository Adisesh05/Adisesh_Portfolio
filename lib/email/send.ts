import { createTransport } from 'nodemailer'
import { profile } from '@/lib/profile'
import { orbyGifBase64 } from '@/lib/email/orby-gif'
import type { EmailContent } from '@/lib/email/templates'

type Attachment = { filename: string; content: string; contentType?: string }

type SendArgs = {
  to: string
  content: EmailContent
  replyTo?: string
  attachments?: Attachment[]
}

export type SendResult = { sent: true } | { sent: false; error: 'not_configured' | 'provider_error' }

export function ownerEmail() {
  return process.env.OWNER_EMAIL?.trim() || smtpConfig()?.user || profile.email
}

type SmtpConfig = { host: string; port: number; secure: boolean; user: string; pass: string; from: string }

// Any SMTP provider works: set SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS (and optionally SMTP_FROM).
// The older GMAIL_USER / GMAIL_APP_PASSWORD pair still works and defaults to Gmail's SMTP server.
function smtpConfig(): SmtpConfig | null {
  const gmailUser = process.env.GMAIL_USER?.trim()
  const user = process.env.SMTP_USER?.trim() || gmailUser
  const pass = (process.env.SMTP_PASS ?? process.env.GMAIL_APP_PASSWORD)?.replace(/\s+/g, '')
  if (!user || !pass) return null

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com'
  const port = Number(process.env.SMTP_PORT) || 465
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465
  const from = process.env.SMTP_FROM?.trim() || user
  return { host, port, secure, user, pass, from }
}

export function emailsConfigured() {
  return smtpConfig() !== null
}

export async function sendEmail({ to, content, replyTo, attachments }: SendArgs): Promise<SendResult> {
  const config = smtpConfig()
  if (!config) {
    console.log('[portfolio] SMTP credentials not set; email skipped for', content.subject)
    return { sent: false, error: 'not_configured' }
  }

  const transport = createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  })

  try {
    await transport.sendMail({
      from: { name: `${profile.name} - ${profile.role}`, address: config.from },
      to,
      replyTo,
      subject: content.subject,
      html: content.html,
      text: content.text,
      attachments: [
        ...(attachments ?? []).map((file) => ({
          filename: file.filename,
          content: Buffer.from(file.content, 'base64'),
          contentType: file.contentType,
        })),
        // Inline image used by the header (cid:orby), so it shows without "display images" or any hosting.
        ...(content.html.includes('cid:orby')
          ? [{ filename: 'orby.gif', content: Buffer.from(orbyGifBase64, 'base64'), contentType: 'image/gif', cid: 'orby', contentDisposition: 'inline' as const }]
          : []),
      ],
    })
    return { sent: true }
  } catch (error) {
    console.log('[portfolio] SMTP send failed:', error instanceof Error ? error.message : error)
    return { sent: false, error: 'provider_error' }
  } finally {
    transport.close()
  }
}
