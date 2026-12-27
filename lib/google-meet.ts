// Creates an open Google Meet link plus a Calendar event, on the Google account whose refresh token is set.
// Needs GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN (see README). Without them every
// function quietly returns null and bookings carry on without a video link.

import { createDecipheriv, createHash } from 'node:crypto'
import { getState } from '@/lib/app-state'

const TIMEOUT_MS = 8000

// The newest token lives in the database (written by scripts/google-auth.mjs), so renewing it needs no redeploy.
// GOOGLE_REFRESH_TOKEN in the environment is the fallback.
// Stored as "enc:iv.tag.data" (AES-256-GCM, key derived from the client secret), so the database alone is not enough.
function decrypt(value: string): string | null {
  if (!value.startsWith('enc:')) return value
  try {
    const [iv, tag, data] = value.slice(4).split('.').map((part) => Buffer.from(part, 'base64'))
    const key = createHash('sha256').update(process.env.GOOGLE_CLIENT_SECRET ?? '').digest()
    const decipher = createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
  } catch {
    return null
  }
}

async function refreshToken(): Promise<string | null> {
  try {
    const stored = await getState('google_refresh_token')
    const token = stored?.value ? decrypt(stored.value) : null
    if (token) return token
  } catch {
    // fall back to the environment
  }
  return process.env.GOOGLE_REFRESH_TOKEN?.trim() || null
}

export async function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && (await refreshToken()))
}

/** How old the current sign-in is, in days, or null when unknown. Tokens made in Google's Testing mode last 7 days. */
export async function tokenAgeDays(): Promise<number | null> {
  try {
    const issued = await getState('google_token_issued_at')
    const at = Date.parse(issued?.value ?? process.env.GOOGLE_TOKEN_ISSUED_AT ?? '')
    return Number.isFinite(at) ? (Date.now() - at) / 86_400_000 : null
  } catch {
    return null
  }
}

export async function tokenWorks(): Promise<boolean> {
  try {
    await accessToken()
    return true
  } catch {
    return false
  }
}

async function call(url: string, init: RequestInit & { headers?: Record<string, string> }) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' })
  if (!response.ok) throw new Error(`${new URL(url).host} responded ${response.status}`)
  return response.status === 204 ? null : response.json()
}

async function accessToken(): Promise<string> {
  const data = await call('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: (await refreshToken()) ?? '',
      grant_type: 'refresh_token',
    }),
  })
  return data.access_token as string
}

export type MeetingInput = {
  title: string
  description: string
  start: Date
  end: Date
  attendees: string[]
}

export type Meeting = { meetUrl: string; eventId: string }

export async function createMeeting(input: MeetingInput): Promise<Meeting | null> {
  if (!(await googleConfigured())) return null
  try {
    const token = await accessToken()
    const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }

    // accessType OPEN lets anyone with the link join without being admitted.
    const space = await call('https://meet.googleapis.com/v2/spaces', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ config: { accessType: 'OPEN' } }),
    })
    const meetUrl = space.meetingUri as string

    const event = await call('https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=all', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        summary: input.title,
        description: `${input.description}\n\nJoin: ${meetUrl}`,
        location: meetUrl,
        start: { dateTime: input.start.toISOString() },
        end: { dateTime: input.end.toISOString() },
        attendees: input.attendees.map((email) => ({ email })),
        guestsCanModify: false,
        reminders: { useDefault: false, overrides: [{ method: 'email', minutes: 15 }, { method: 'popup', minutes: 15 }] },
      }),
    })
    return { meetUrl, eventId: event.id as string }
  } catch (error) {
    console.log('[portfolio] Google Meet setup failed:', error instanceof Error ? error.message : error)
    return null
  }
}

export async function deleteMeeting(eventId: string): Promise<boolean> {
  if (!(await googleConfigured()) || !/^[a-z0-9_-]+$/i.test(eventId)) return false
  try {
    const token = await accessToken()
    await call(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}?sendUpdates=all`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    return true
  } catch (error) {
    console.log('[portfolio] Google event delete failed:', error instanceof Error ? error.message : error)
    return false
  }
}
