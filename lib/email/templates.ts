import { profile } from '@/lib/profile'
import { scheduling } from '@/lib/scheduling'
import { LANGUAGES } from '@/lib/languages'

export type BookingEmailData = {
  id: string
  name: string
  email: string
  topic: string
  notes: string | null
  dateLabel: string
  timeLabel: string
  fullDateLabel: string
  cancelUrl?: string
  meetUrl?: string | null
  source?: string
}

export type ContactEmailData = {
  name: string
  email: string
  subject: string
  message: string
}

export type EmailContent = {
  subject: string
  html: string
  text: string
  /** What the email was built from, so a visitor's copy can be re-rendered in their language. */
  parts?: { options: LayoutOptions; subject: string }
}

// Light card on a soft background: dark-mode inversion in mail apps mangles dark designs,
// while this one reads the same everywhere. The dark header and sage accent echo the site.
const palette = {
  page: '#EDEFE8',
  card: '#FFFFFF',
  header: '#121210',
  headerText: '#F1EFE8',
  headerMuted: '#A3A096',
  accent: '#2F6B43',
  accentSoft: '#A9CFA4',
  text: '#1F201C',
  body: '#44463F',
  muted: '#7A7C72',
  line: '#E3E5DC',
  inset: '#F5F6F1',
}

const serif = "Georgia, 'Times New Roman', serif"
const sans = "'Segoe UI', -apple-system, Helvetica, Arial, sans-serif"

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function oneLine(value: string) {
  return value.replace(/\s+/g, ' ').trim()
}

function firstName(name: string) {
  return oneLine(name).split(' ')[0] || 'there'
}

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') || null
}

type Button = { label: string; href: string
  showUrl?: boolean
}

type LayoutOptions = {
  /** Language of the words the template adds itself (HTML lang attribute and fixed phrases). */
  lang?: string
  talkSoon?: string
  copyLink?: string
  copyLinkPlain?: string
  eyebrow: string
  title: string
  intro: string
  rows?: { label: string; value: string }[]
  block?: { label: string; text: string }
  button?: Button
  link?: Button
  outro: string
  signoff?: boolean
}

function layout({ lang = 'en', talkSoon = 'Talk soon,', copyLink = 'Button not working? Copy this link into your browser:', eyebrow, title, intro, rows = [], block, button, link, outro, signoff = false }: LayoutOptions) {
  const rowsHtml = rows.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;background-color:${palette.inset};border-radius:10px;">
${rows
  .map(
    (row, index) => `<tr>
  <td width="104" valign="top" style="padding:13px 8px 13px 18px;${index === rows.length - 1 ? '' : `border-bottom:1px solid ${palette.line};`}font-family:${sans};font-size:12px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;color:${palette.muted};">${escapeHtml(row.label)}</td>
  <td valign="top" style="padding:13px 18px 13px 8px;${index === rows.length - 1 ? '' : `border-bottom:1px solid ${palette.line};`}font-family:${sans};font-size:15px;line-height:1.5;color:${palette.text};">${escapeHtml(row.value)}</td>
</tr>`,
  )
  .join('\n')}
</table>`
    : ''

  const blockHtml = block
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;">
<tr><td style="border-left:3px solid ${palette.accentSoft};background-color:${palette.inset};padding:16px 20px;border-radius:0 10px 10px 0;">
  <div style="font-family:${sans};font-size:12px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;color:${palette.muted};margin-bottom:8px;">${escapeHtml(block.label)}</div>
  <div style="font-family:${sans};font-size:15px;line-height:1.65;color:${palette.text};white-space:pre-wrap;">${escapeHtml(block.text)}</div>
</td></tr>
</table>`
    : ''

  const buttonHtml = button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 ${button.showUrl ? '12px' : '26px'};">
<tr><td style="border-radius:999px;background-color:${palette.accent};">
  <a href="${escapeHtml(button.href)}" style="display:inline-block;padding:12px 24px;font-family:${sans};font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">${escapeHtml(button.label)}</a>
</td></tr>
</table>${button.showUrl ? `
<p style="margin:0 0 26px;font-family:${sans};font-size:13px;line-height:1.6;color:${palette.muted};">${escapeHtml(copyLink)}<br><a href="${escapeHtml(button.href)}" style="color:${palette.accent};word-break:break-all;">${escapeHtml(button.href)}</a></p>` : ''}`
    : ''

  const linkHtml = link
    ? `<p style="margin:18px 0 0;font-family:${sans};font-size:13px;line-height:1.6;color:${palette.muted};">${escapeHtml(link.label.split('|')[0])} <a href="${escapeHtml(link.href)}" style="color:${palette.accent};text-decoration:underline;">${escapeHtml(link.label.split('|')[1])}</a></p>`
    : ''

  const signoffHtml = signoff
    ? `<p style="margin:22px 0 0;font-family:${sans};font-size:15px;line-height:1.6;color:${palette.body};">${escapeHtml(talkSoon)}<br /><span style="font-family:${serif};font-size:19px;font-style:italic;color:${palette.text};">${escapeHtml(profile.name)}</span></p>`
    : ''

  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8" />
<meta name="color-scheme" content="light" />
<meta name="supported-color-schemes" content="light" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:${palette.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(intro)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${palette.page};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:${palette.card};border-radius:14px;overflow:hidden;">
    <tr><td style="background-color:${palette.header};padding:20px 28px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td width="${68}" valign="middle">
          <img src="cid:orby" width="72" height="72" alt="Orby" bgcolor="${palette.header}" style="display:block;width:72px;height:72px;border:0;border-radius:36px;background-color:${palette.header};color:${palette.headerText};font-family:${serif};font-size:14px;">
        </td>
        <td valign="middle" style="padding-left:12px;font-family:${serif};font-size:19px;color:${palette.headerText};">${escapeHtml(profile.name)}<span style="color:${palette.accentSoft};">.</span></td>
        <td align="right" valign="middle" style="font-family:${sans};font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:${palette.headerMuted};">${escapeHtml(eyebrow)}</td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:32px 28px 30px;">
      <h1 style="margin:0 0 14px;font-family:${serif};font-size:28px;line-height:1.2;font-weight:400;color:${palette.text};">${escapeHtml(title)}</h1>
      <p style="margin:0 0 24px;font-family:${sans};font-size:15px;line-height:1.65;color:${palette.body};">${escapeHtml(intro)}</p>
      ${rowsHtml}
      ${blockHtml}
      ${buttonHtml}
      <p style="margin:0;font-family:${sans};font-size:15px;line-height:1.65;color:${palette.body};">${escapeHtml(outro)}</p>
      ${signoffHtml}
      ${linkHtml}
    </td></tr>
    <tr><td style="padding:18px 28px;background-color:${palette.inset};border-top:1px solid ${palette.line};font-family:${sans};font-size:12px;line-height:1.7;color:${palette.muted};">
      ${escapeHtml(profile.fullName)} &middot; ${escapeHtml(profile.role)}<br />
      <a href="mailto:${escapeHtml(profile.email)}" style="color:${palette.accent};text-decoration:underline;">${escapeHtml(profile.email)}</a>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`
}

function plainText(parts: {
  talkSoon?: string
  copyLinkPlain?: string
  title: string
  intro: string
  rows?: { label: string; value: string }[]
  block?: { label: string; text: string }
  button?: Button
  link?: Button
  outro: string
  signoff?: boolean
}) {
  return [
    parts.title,
    '',
    parts.intro,
    '',
    ...(parts.rows?.length ? [...parts.rows.map((r) => `${r.label}: ${r.value}`), ''] : []),
    ...(parts.block ? [`${parts.block.label}:`, parts.block.text, ''] : []),
    ...(parts.button ? [parts.button.showUrl ? `${parts.button.label}. ${parts.copyLinkPlain ?? 'Or copy this link into your browser:'} ${parts.button.href}` : `${parts.button.label}: ${parts.button.href}`, ''] : []),
    parts.outro,
    ...(parts.signoff ? ['', parts.talkSoon ?? 'Talk soon,', profile.name] : []),
    ...(parts.link ? ['', `${parts.link.label.replace('|', ' ')}: ${parts.link.href}`] : []),
    '',
    '--',
    `${profile.fullName}, ${profile.role}`,
    profile.email,
  ].join('\n')
}

function build(options: LayoutOptions, subject: string): EmailContent {
  return { subject: oneLine(subject), html: layout(options), text: plainText(options), parts: { options, subject } }
}

function replyButton(name: string, email: string, subject: string): Button {
  return { label: `Reply to ${firstName(name)}`, href: `mailto:${email}?subject=${encodeURIComponent(`Re: ${oneLine(subject)}`)}` }
}

// Guest-facing emails are written as Adisesh to the guest; owner-facing ones are short notifications to Adisesh about what a guest did.

function bookedVia(source?: string) {
  return source === 'chatbot' ? 'the chat assistant' : 'the booking calendar'
}

export function bookingVisitorEmail(data: BookingEmailData): EmailContent {
  return build(
    {
      eyebrow: 'Call confirmed',
      title: 'Your call is booked',
      intro: `Hi ${firstName(data.name)}, your intro call with ${profile.name} is confirmed.${data.meetUrl ? ' Use the button below to join. No sign-in or approval is needed.' : ' The attached invite will add it to your calendar.'}`,
      rows: [
        { label: 'When', value: `${data.fullDateLabel}, ${data.timeLabel}` },
        { label: 'Length', value: `${scheduling.slotMinutes} minutes` },
        { label: 'Topic', value: oneLine(data.topic) },
        { label: 'Reference', value: data.id.slice(0, 8).toUpperCase() },
      ],
      button: data.meetUrl ? { label: 'Join Google Meet', href: data.meetUrl, showUrl: true } : undefined,
      outro: data.meetUrl
        ? "You'll get a reminder 15 minutes before, and a Google Calendar invite is on its way. If the time stops working, just reply to this email."
        : "I'll send the video link before we meet. If the time stops working, reply to this email and we'll sort out another one.",
      link: data.cancelUrl ? { label: "Can't make it?|Cancel this call", href: data.cancelUrl } : undefined,
      signoff: true,
    },
    `You're booked: ${data.dateLabel} at ${data.timeLabel}`,
  )
}

export function bookingOwnerEmail(data: BookingEmailData): EmailContent {
  const rows = [
    { label: 'Who', value: `${oneLine(data.name)} (${data.email})` },
    { label: 'When', value: `${data.fullDateLabel}, ${data.timeLabel}` },
    { label: 'Length', value: `${scheduling.slotMinutes} minutes` },
    { label: 'Topic', value: oneLine(data.topic) },
    { label: 'Booked via', value: bookedVia(data.source) },
  ]
  if (data.notes) rows.push({ label: 'Notes', value: data.notes })

  return build(
    {
      eyebrow: 'New booking',
      title: `${firstName(data.name)} booked a call`,
      intro: `${oneLine(data.name)} booked an intro call. ${data.meetUrl ? 'It is on your calendar with a Google Meet link.' : 'The invite is attached.'}`,
      rows,
      button: data.meetUrl ? { label: 'Join Google Meet', href: data.meetUrl, showUrl: true } : replyButton(data.name, data.email, data.topic),
      link: data.meetUrl ? { label: 'Need to reach them?|Reply to ' + firstName(data.name), href: replyButton(data.name, data.email, data.topic).href } : undefined,
      outro: 'They have the same link. Reply to this email to reach them.',
    },
    `New call: ${oneLine(data.name)}, ${data.dateLabel} at ${data.timeLabel}`,
  )
}

export function reminderEmail(data: BookingEmailData, audience: 'visitor' | 'owner'): EmailContent {
  const who = audience === 'visitor' ? profile.name : oneLine(data.name)
  return build(
    {
      eyebrow: 'Starting soon',
      title: 'Your call starts in 15 minutes',
      intro: `${audience === 'visitor' ? `Hi ${firstName(data.name)}, your` : 'Your'} intro call with ${who} starts at ${data.timeLabel}. Use the button below to join. No approval is needed.`,
      rows: [
        { label: 'When', value: `${data.fullDateLabel}, ${data.timeLabel}` },
        { label: 'Topic', value: oneLine(data.topic) },
      ],
      button: data.meetUrl ? { label: 'Join Google Meet', href: data.meetUrl, showUrl: true } : undefined,
      outro: 'See you there.',
    },
    `Starting soon: call at ${data.timeLabel}`,
  )
}

export function cancelVisitorEmail(data: BookingEmailData): EmailContent {
  return build(
    {
      eyebrow: 'Call cancelled',
      title: 'Your call is cancelled',
      intro: `Hi ${firstName(data.name)}, your intro call with ${profile.name} has been cancelled. It will be removed from your calendar.`,
      rows: [
        { label: 'Was', value: `${data.fullDateLabel}, ${data.timeLabel}` },
        { label: 'Topic', value: oneLine(data.topic) },
        { label: 'Reference', value: data.id.slice(0, 8).toUpperCase() },
      ],
      button: siteUrl() ? { label: 'Book another time', href: `${siteUrl()}/#contact` } : undefined,
      outro: "If you cancelled by mistake, book a new time on my site or reply to this email and I'll help.",
      signoff: true,
    },
    `Call cancelled: ${data.dateLabel} at ${data.timeLabel}`,
  )
}

export function cancelOwnerEmail(data: BookingEmailData): EmailContent {
  return build(
    {
      eyebrow: 'Call cancelled',
      title: `${firstName(data.name)}'s call was cancelled`,
      intro: `The booking with ${oneLine(data.name)} was cancelled using its cancel link. The time is free on your calendar again.`,
      rows: [
        { label: 'Who', value: `${oneLine(data.name)} (${data.email})` },
        { label: 'Was', value: `${data.fullDateLabel}, ${data.timeLabel}` },
        { label: 'Topic', value: oneLine(data.topic) },
      ],
      button: replyButton(data.name, data.email, data.topic),
      outro: 'They have been sent a cancellation email as well.',
    },
    `Cancelled: ${oneLine(data.name)}, ${data.dateLabel} at ${data.timeLabel}`,
  )
}

export function contactAckEmail(data: ContactEmailData): EmailContent {
  const base = siteUrl()
  return build(
    {
      eyebrow: 'Message received',
      title: 'Thanks for reaching out',
      intro: `Hi ${firstName(data.name)}, your message about "${oneLine(data.subject).slice(0, 80)}" has reached me. I read everything that comes in and will reply as soon as I can.`,
      button: base ? { label: 'Book a quick call instead', href: `${base}/#contact` } : undefined,
      outro: base
        ? "If it's urgent, grab a time on my calendar and we can talk it through."
        : "If it's urgent, you can also book a 30-minute call from the Contact section on my site.",
      signoff: true,
    },
    `Got your message, ${firstName(data.name)}`,
  )
}

export function contactOwnerEmail(data: ContactEmailData): EmailContent {
  return build(
    {
      eyebrow: 'New message',
      title: `${firstName(data.name)} sent you a message`,
      intro: `${oneLine(data.name)} wrote to you through the contact form on your site. They have already received an acknowledgement.`,
      rows: [
        { label: 'From', value: `${oneLine(data.name)} (${data.email})` },
        { label: 'Subject', value: oneLine(data.subject) },
      ],
      block: { label: 'Message', text: data.message },
      button: replyButton(data.name, data.email, data.subject),
      outro: 'Replying to this email goes straight to them.',
    },
    `New message from ${oneLine(data.name)}: ${oneLine(data.subject)}`,
  )
}

/**
 * Re-renders a guest-facing email in the language the guest wrote in. Fixed phrases go through the shared
 * translation cache; the sentences that carry the guest's name or topic are translated without being stored.
 * If translation is unavailable the English email is returned unchanged.
 */
export async function localizeEmail(content: EmailContent, lang?: string | null): Promise<EmailContent> {
  if (!lang || lang === 'en' || !content.parts) return content
  const { translateTexts, translatableCodes } = await import('@/lib/translate')
  if (!translatableCodes.has(lang)) return content
  const { options, subject } = content.parts
  const language = LANGUAGES.find((item) => item.code === lang)
  if (!language) return content

  const rowsIn = options.rows ?? []
  const isLength = (value: string) => /^\d+ minutes$/.test(value)
  const fixed: string[] = [
    options.eyebrow,
    options.title,
    options.outro,
    'Talk soon,',
    'Button not working? Copy this link into your browser:',
    'Or copy this link into your browser:',
    ...rowsIn.map((row) => row.label),
    ...rowsIn.filter((row) => isLength(row.value)).map((row) => row.value),
    ...(options.button ? [options.button.label] : []),
    ...(options.link ? options.link.label.split('|') : []),
  ]

  try {
    const [done, mine] = await Promise.all([translateTexts(lang, fixed), translateTexts(lang, [subject, options.intro], { cache: false })])
    let n = 0
    const next = () => done[n++]
    const eyebrow = next()
    const title = next()
    const outro = next()
    const talkSoon = next()
    const copyLink = next()
    const copyLinkPlain = next()
    const labels = rowsIn.map(() => next())
    const rows = rowsIn.map((row, i) => ({ label: labels[i], value: isLength(row.value) ? '' : row.value }))
    rowsIn.forEach((row, i) => {
      if (isLength(row.value)) rows[i].value = next()
    })
    const button = options.button ? { ...options.button, label: next() } : undefined
    const link = options.link ? { ...options.link, label: [next(), next()].join('|') } : undefined

    const localized: LayoutOptions = {
      ...options,
      lang: language.htmlLang,
      talkSoon,
      copyLink,
      copyLinkPlain,
      eyebrow,
      title,
      intro: mine[1],
      outro,
      rows: options.rows ? rows : undefined,
      button,
      link,
    }
    return { subject: oneLine(mine[0]), html: layout(localized), text: plainText(localized), parts: { options: localized, subject: mine[0] } }
  } catch {
    return content
  }
}
