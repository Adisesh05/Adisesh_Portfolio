// Availability rules for intro calls. Times are local to `timezone`.
// `utcOffsetMinutes` is kept explicit because the slot maths uses a fixed offset (IST has no DST).
// If you change the timezone to one with daylight saving, update the offset handling before relying on it.

export const scheduling = {
  slotMinutes: 30,
  timezone: 'Asia/Kolkata',
  timezoneLabel: 'IST',
  utcOffsetMinutes: 330,
  searchDays: 21,
  minNoticeHours: 12,
  // Minutes from local midnight. [6:00-12:30] and [17:00-23:30]
  windows: [
    { start: 6 * 60, end: 12 * 60 + 30 },
    { start: 17 * 60, end: 23 * 60 + 30 },
  ],
} as const

const DAY_MS = 86_400_000
const MINUTE_MS = 60_000

export type Slot = {
  iso: string
  dateLabel: string
  timeLabel: string
  clockLabel: string
}

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: scheduling.timezone,
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

const fullDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: scheduling.timezone,
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: scheduling.timezone,
  hour: 'numeric',
  minute: '2-digit',
})

export function formatTime(ms: number) {
  return `${timeFormatter.format(new Date(ms))} ${scheduling.timezoneLabel}`
}

export function formatFullDate(ms: number) {
  return fullDateFormatter.format(new Date(ms))
}

export function formatShortDate(ms: number) {
  return dateFormatter.format(new Date(ms))
}

function localParts(utcMs: number) {
  const shifted = new Date(utcMs + scheduling.utcOffsetMinutes * MINUTE_MS)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    weekday: shifted.getUTCDay(),
  }
}

function utcMsFromLocal(year: number, month: number, day: number, minutesFromMidnight: number) {
  return Date.UTC(year, month, day, 0, 0, 0, 0) + minutesFromMidnight * MINUTE_MS - scheduling.utcOffsetMinutes * MINUTE_MS
}

function slotLabel(ms: number): Slot {
  return {
    iso: new Date(ms).toISOString(),
    dateLabel: dateFormatter.format(new Date(ms)),
    timeLabel: formatTime(ms),
    clockLabel: timeFormatter.format(new Date(ms)),
  }
}

// Local (scheduling.timezone) calendar date key, e.g. "2026-12-30".
export function dateKeyFor(utcMs: number) {
  const { year, month, day } = localParts(utcMs)
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function slotDateKey(iso: string) {
  return dateKeyFor(Date.parse(iso))
}

export function isOfferedSlot(startMs: number, now = Date.now()) {
  if (!Number.isFinite(startMs)) return false
  if (startMs <= now + scheduling.minNoticeHours * 60 * MINUTE_MS) return false
  if (startMs > now + (scheduling.searchDays + 2) * DAY_MS) return false

  const { year, month, day } = localParts(startMs)

  const midnightUtc = Date.UTC(year, month, day, 0, 0, 0, 0)
  const localMinutes = Math.round((startMs + scheduling.utcOffsetMinutes * MINUTE_MS - midnightUtc) / MINUTE_MS)

  return scheduling.windows.some(
    (w) =>
      localMinutes >= w.start &&
      localMinutes + scheduling.slotMinutes <= w.end &&
      (localMinutes - w.start) % scheduling.slotMinutes === 0,
  )
}

// Every slot the calendar offers within the next `days` calendar days (local), booked or not.
export function offeredSlots(days: number = scheduling.searchDays, now = Date.now()) {
  const slots: Slot[] = []
  const today = localParts(now)

  for (let offset = 0; offset < days; offset++) {
    const dayAnchor = Date.UTC(today.year, today.month, today.day + offset, 0, 0, 0, 0)
    const { year, month, day } = localParts(dayAnchor - scheduling.utcOffsetMinutes * MINUTE_MS)

    for (const w of scheduling.windows) {
      for (let m = w.start; m + scheduling.slotMinutes <= w.end; m += scheduling.slotMinutes) {
        const ms = utcMsFromLocal(year, month, day, m)
        if (isOfferedSlot(ms, now)) slots.push(slotLabel(ms))
      }
    }
  }

  return slots
}
