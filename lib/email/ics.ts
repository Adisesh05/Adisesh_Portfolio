import { profile } from '@/lib/profile'

function icsDate(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function icsText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

export function buildInvite({
  id,
  start,
  end,
  attendeeName,
  attendeeEmail,
  topic,
  location,
}: {
  id: string
  start: Date
  end: Date
  attendeeName: string
  attendeeEmail: string
  topic: string
  location?: string
}) {
  const domain = profile.email.split('@')[1] || 'example.com'
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Portfolio//Intro Call//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${id}@${domain}`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(`Intro call - ${attendeeName} × ${profile.name}`)}`,
    `DESCRIPTION:${icsText(`Topic: ${topic}\nBooked through ${profile.name}'s portfolio site.`)}`,
    `LOCATION:${icsText(location ?? 'Video call (link to follow by email)')}`,
    `ORGANIZER;CN="${profile.name}":mailto:${profile.email}`,
    `ATTENDEE;CN="${attendeeName.replace(/["\r\n]/g, '')}";ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED:mailto:${attendeeEmail}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  return lines.join('\r\n') + '\r\n'
}

export function buildCancellation({ id, start, end, attendeeName, attendeeEmail }: { id: string; start: Date; end: Date; attendeeName: string; attendeeEmail: string }) {
  const domain = profile.email.split('@')[1] || 'example.com'
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Portfolio//Intro Call//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:CANCEL',
    'BEGIN:VEVENT',
    `UID:${id}@${domain}`,
    'SEQUENCE:1',
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(`Intro call - ${attendeeName} × ${profile.name}`)}`,
    `ORGANIZER;CN="${profile.name}":mailto:${profile.email}`,
    `ATTENDEE;CN="${attendeeName.replace(/["\r\n]/g, '')}":mailto:${attendeeEmail}`,
    'STATUS:CANCELLED',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.join('\r\n') + '\r\n'
}
