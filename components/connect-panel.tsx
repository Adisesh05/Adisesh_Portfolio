'use client'

import { CalendarCheck, Check, ChevronLeft, ChevronRight, CircleAlert, LoaderCircle, PenLine } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ContactForm } from '@/components/contact-form'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { SocialIcon } from '@/components/social-icon'
import { profile } from '@/lib/profile'
import { scheduling, slotDateKey, type Slot } from '@/lib/scheduling'
import { cn } from '@/lib/utils'

// Groups a day's times into Morning, Afternoon and Evening so a long list is easy to scan.
function groupSlots(slots: Slot[]) {
  const groups = [
    { label: 'Morning', slots: [] as Slot[] },
    { label: 'Afternoon', slots: [] as Slot[] },
    { label: 'Evening', slots: [] as Slot[] },
  ]
  for (const slot of slots) {
    const match = /^(\d{1,2}):\d{2}\s*(AM|PM)/i.exec(slot.clockLabel)
    const hour24 = match ? (Number(match[1]) % 12) + (match[2].toUpperCase() === 'PM' ? 12 : 0) : 12
    groups[hour24 < 12 ? 0 : hour24 < 17 ? 1 : 2].slots.push(slot)
  }
  return groups.filter((group) => group.slots.length > 0)
}

const order = ['Email', 'Phone', 'LinkedIn', 'GitHub']

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

const dayLabelFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})
const shortDayFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const monthLabelFormatter = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

const pad = (value: number) => String(value).padStart(2, '0')

function parseKey(key: string) {
  const [year, month, day] = key.split('-').map(Number)
  return { year, month, day }
}

function dayLabel(key: string, short = false) {
  const { year, month, day } = parseKey(key)
  const date = new Date(Date.UTC(year, month - 1, day, 12))
  return short ? shortDayFormatter.format(date) : dayLabelFormatter.format(date)
}

function monthLabel(key: string) {
  const { year, month } = parseKey(key)
  return monthLabelFormatter.format(new Date(Date.UTC(year, month - 1, 1, 12)))
}

function minutesLabel(totalMinutes: number) {
  const hours24 = Math.floor(totalMinutes / 60)
  const suffix = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = ((hours24 + 11) % 12) + 1
  return `${hours12}:${pad(totalMinutes % 60)} ${suffix}`
}

const windowSummary = scheduling.windows.map((w) => `${minutesLabel(w.start)} to ${minutesLabel(w.end)}`).join(' & ')

function localTimeHint(iso: string) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (!zone || zone === scheduling.timezone) return null
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(iso))
}

const inputClass =
  'w-full rounded-none border-0 border-b border-input bg-transparent px-0 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none transition-colors focus:border-primary aria-invalid:border-destructive'

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

type FieldName = 'name' | 'email' | 'topic' | 'notes' | 'startIso'

type Confirmation = {
  startIso: string
  dateLabel: string
  timeLabel: string
  fullDateLabel: string
  timezoneLabel: string
  durationMinutes: number
  visitorEmail: 'sent' | 'failed' | 'not_configured'
  localHint: string | null
}

type Mode = 'call' | 'message'

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-muted-foreground">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1.5 text-xs text-destructive">
          <CircleAlert aria-hidden className="size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

export function ConnectPanel({
  slots,
  todayKey,
  calendarUnavailable,
}: {
  slots: Slot[]
  todayKey: string
  calendarUnavailable: boolean
}) {
  const router = useRouter()

  const [mode, setMode] = useState<Mode>('call')
  const [dayKey, setDayKey] = useState<string | null>(null)
  const [slot, setSlot] = useState<Slot | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const confirmationRef = useRef<HTMLDivElement>(null)

  // Confirming swaps the tall calendar for a short panel; bring it back into view on small screens.
  useEffect(() => {
    if (!confirmation) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    confirmationRef.current?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  }, [confirmation])

  function clearErrorFor(event: FormEvent<HTMLFormElement>) {
    const field = (event.target as HTMLInputElement).name as FieldName
    setFormError(null)
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const slotsByDay = useMemo(() => {
    const map = new Map<string, Slot[]>()
    for (const option of slots) {
      const key = slotDateKey(option.iso)
      map.set(key, [...(map.get(key) ?? []), option])
    }
    return map
  }, [slots])

  const months = useMemo(() => {
    const keys = [...slotsByDay.keys()].sort()
    if (keys.length === 0) return []
    const start = parseKey(keys[0])
    const end = parseKey(keys[keys.length - 1])
    const list: string[] = []
    let year = start.year
    let month = start.month
    while (year < end.year || (year === end.year && month <= end.month)) {
      list.push(`${year}-${pad(month)}`)
      month += 1
      if (month > 12) {
        month = 1
        year += 1
      }
    }
    return list
  }, [slotsByDay])

  const [viewMonth, setViewMonth] = useState(months[0] ?? '')
  const activeMonth = months.includes(viewMonth) ? viewMonth : (months[0] ?? '')
  const monthIndex = months.indexOf(activeMonth)
  const daySlots = dayKey ? (slotsByDay.get(dayKey) ?? []) : []

  function buildWeeks(monthKey: string) {
    const { year, month } = parseKey(monthKey)
    const firstWeekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
    const cells: (number | null)[] = Array.from({ length: firstWeekday }, () => null)
    for (let day = 1; day <= daysInMonth; day++) cells.push(day)
    while (cells.length % 7 !== 0) cells.push(null)

    const weeks: (number | null)[][] = []
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
    return { year, month, weeks }
  }

  const { year: viewYear, month: viewMonthNumber, weeks } = buildWeeks(activeMonth)

  function pickDay(nextKey: string) {
    setDayKey(nextKey)
    setSlot(null)
    setHint(null)
    setFormError(null)
    setFieldErrors((current) => ({ ...current, startIso: undefined }))
  }

  function pickSlot(next: Slot) {
    setSlot(next)
    setHint(localTimeHint(next.iso))
    setFormError(null)
    setFieldErrors((current) => ({ ...current, startIso: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    if (!slot) {
      setFormError('Pick a time slot first.')
      return
    }

    const data = new FormData(event.currentTarget)
    const payload = {
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      topic: String(data.get('topic') ?? ''),
      notes: String(data.get('notes') ?? ''),
      startIso: slot.iso,
      website: String(data.get('website') ?? ''),
    }

    setSending(true)
    setFormError(null)
    setFieldErrors({})

    try {
      const response = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean
        error?: string
        code?: string
        fieldErrors?: Partial<Record<FieldName, string>>
        booking?: Omit<Confirmation, 'localHint'>
      }

      if (!response.ok) {
        setFieldErrors(result.fieldErrors ?? {})
        setFormError(result.error ?? 'Something went wrong while booking. Please try again.')
        setSending(false)
        if (result.code === 'slot_taken' || result.code === 'invalid_slot') {
          setSlot(null)
          setHint(null)
          router.refresh()
        }
        return
      }

      const booking = result.booking
      setConfirmation(
        booking
          ? { ...booking, localHint: localTimeHint(booking.startIso) }
          : {
              startIso: slot.iso,
              dateLabel: slot.dateLabel,
              timeLabel: slot.timeLabel,
              fullDateLabel: dayLabel(slotDateKey(slot.iso)),
              timezoneLabel: scheduling.timezoneLabel,
              durationMinutes: scheduling.slotMinutes,
              visitorEmail: 'failed',
              localHint: hint,
            },
      )
      setSending(false)
      router.refresh()
    } catch {
      setFormError('Network error. Check your connection and try again.')
      setSending(false)
    }
  }

  function bookAnother() {
    setConfirmation(null)
    setDayKey(null)
    setSlot(null)
    setHint(null)
    setFormError(null)
    setFieldErrors({})
    router.refresh()
  }

  const tabClass = (active: boolean) =>
    cn(
      'inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[0.8125rem] transition-colors sm:px-4 sm:text-sm',
      focusRing,
      active
        ? 'bg-primary font-medium text-primary-foreground'
        : 'text-muted-foreground hover:text-foreground',
    )

  return (
    <section id="contact" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-9 md:py-12">
        <Reveal>
          <SectionLabel>Contact</SectionLabel>
        </Reveal>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
          <div>
            <Reveal>
              <h2 className="text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
                Have a system that needs to <em>behave reliably</em>?
              </h2>
            </Reveal>

            <Reveal delay={80}>
              <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-muted-foreground">
                Book a {scheduling.slotMinutes}-minute intro call, or send a note about the role or the problem. I reply within two business days.
              </p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Calls run any day of the week, {windowSummary} {scheduling.timezoneLabel}.
              </p>

              <ul className="mt-8 grid min-w-0 gap-1">
                {[...profile.socials]
                  .sort((x, y) => order.indexOf(x.label) - order.indexOf(y.label))
                  .map((social) => (
                    <li key={social.label}>
                      <a
                        href={social.href}
                        {...(social.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
                        className="group -mx-2 flex min-h-12 items-center gap-3.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-card/60"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card/60 text-primary transition-colors group-hover:border-primary/40 group-hover:bg-primary/10">
                          <SocialIcon label={social.label} className="size-[18px]" />
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block text-[0.6875rem] uppercase tracking-[0.14em] text-muted-foreground">
                            {social.label === 'Phone' ? 'Call' : social.label}
                          </span>
                          <span className="mt-0.5 block text-[0.9375rem] [overflow-wrap:anywhere] text-foreground transition-colors group-hover:text-primary">
                            {social.handle}
                          </span>
                        </span>
                      </a>
                    </li>
                  ))}
              </ul>
            </Reveal>

            {mode === 'call' && !confirmation && (
              <Reveal delay={130}>
                <div aria-live="polite" className="mt-8 rounded-2xl border border-border/70 bg-card/40 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Your tentative slot</p>
                    {slot && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[0.6875rem] font-medium text-primary">
                        <span aria-hidden className="size-1.5 animate-pulse-dot rounded-full bg-primary" />
                        Tentative
                      </span>
                    )}
                  </div>

                  {slot ? (
                    <>
                      <p className="mt-2 font-serif text-xl leading-tight text-foreground">{slot.dateLabel}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {slot.clockLabel} {scheduling.timezoneLabel} · {scheduling.slotMinutes} min
                      </p>
                      {hint && <p className="mt-1 text-xs text-muted-foreground/80">{hint} your time</p>}
                    </>
                  ) : (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      Nothing selected yet. Pick a day and a time. It stays tentative until you confirm.
                    </p>
                  )}
                </div>
              </Reveal>
            )}

            {confirmation && (
              <Reveal delay={130}>
                <div aria-live="polite" className="mt-8 rounded-2xl border border-primary/25 bg-card/40 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Your slot</p>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[0.6875rem] font-medium text-primary">
                      <Check aria-hidden className="size-3" />
                      Confirmed
                    </span>
                  </div>
                  <p className="mt-2 font-serif text-xl leading-tight text-foreground">{confirmation.fullDateLabel}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {confirmation.timeLabel} · {confirmation.durationMinutes} min
                  </p>
                  {confirmation.localHint && (
                    <p className="mt-1 text-xs text-muted-foreground/80">{confirmation.localHint} your time</p>
                  )}
                </div>
              </Reveal>
            )}
          </div>

          <Reveal delay={120}>
            <div className="rounded-2xl border border-border/80 bg-card/50">
              <div className="border-b border-border/70 p-3">
                <div
                  role="group"
                  aria-label="How would you like to get in touch?"
                  className="flex gap-1 rounded-full border border-border/70 bg-background/50 p-1"
                >
                  <button type="button" aria-pressed={mode === 'call'} onClick={() => setMode('call')} className={tabClass(mode === 'call')}>
                    <CalendarCheck aria-hidden className="size-4" />
                    Book a call
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === 'message'}
                    onClick={() => setMode('message')}
                    className={tabClass(mode === 'message')}
                  >
                    <PenLine aria-hidden className="size-4" />
                    Send a message
                  </button>
                </div>
              </div>

              {mode === 'message' ? (
                <div className="p-5 sm:p-6">
                  <ContactForm embedded />
                </div>
              ) : confirmation ? (
                <div ref={confirmationRef} className="p-5 sm:p-6">
                  <span className="flex size-10 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
                    <Check aria-hidden className="size-5" />
                  </span>
                  <h3 className="mt-5 font-serif text-2xl tracking-[-0.01em] text-foreground">
                    You&apos;re on the calendar
                  </h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
                    Confirmed for <span className="text-foreground">{confirmation.fullDateLabel}</span> at{' '}
                    <span className="text-foreground">{confirmation.timeLabel}</span>
                    {confirmation.localHint && ` (${confirmation.localHint} your time)`}.
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {confirmation.visitorEmail === 'sent'
                      ? 'A calendar invite is on its way to your inbox. Need to move it? Just reply to that email.'
                      : 'The slot is booked, but the confirmation email did not go out. I will send the invite myself, so keep an eye on your inbox.'}
                  </p>
                  <button
                    type="button"
                    onClick={bookAnother}
                    className={cn(
                      'mt-6 inline-flex h-10 items-center justify-center rounded-full border border-border px-5 text-sm text-foreground transition-colors hover:border-primary/40 hover:text-primary',
                      focusRing,
                    )}
                  >
                    Book another time
                  </button>
                </div>
              ) : calendarUnavailable || slots.length === 0 ? (
                <div className="p-5 sm:p-6">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {calendarUnavailable
                      ? 'The calendar can’t load right now. Send a message instead and I will propose a few times directly.'
                      : 'No open slots in the next few weeks. Send a message with a couple of times that suit you and I will make one work.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setMode('message')}
                    className={cn(
                      'mt-4 inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90',
                      focusRing,
                    )}
                  >
                    Send a message
                  </button>
                </div>
              ) : (
                <div className="p-4 sm:p-5">
                  <div className="grid items-start gap-5 sm:grid-cols-[auto_1fr]">
                    <div className="rounded-xl border border-border/70 bg-background/40 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          aria-label="Previous month"
                          onClick={() => setViewMonth(months[monthIndex - 1] ?? activeMonth)}
                          disabled={monthIndex <= 0}
                          className={cn(
                            'flex size-9 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-30',
                            focusRing,
                          )}
                        >
                          <ChevronLeft aria-hidden className="size-3.5" />
                        </button>
                        <p className="font-serif text-base tracking-[-0.01em] text-foreground">{monthLabel(activeMonth)}</p>
                        <button
                          type="button"
                          aria-label="Next month"
                          onClick={() => setViewMonth(months[monthIndex + 1] ?? activeMonth)}
                          disabled={monthIndex < 0 || monthIndex >= months.length - 1}
                          className={cn(
                            'flex size-9 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-30',
                            focusRing,
                          )}
                        >
                          <ChevronRight aria-hidden className="size-3.5" />
                        </button>
                      </div>

                      <div role="grid" aria-label={`${monthLabel(activeMonth)} availability`} className="mt-2 w-[13.5rem]">
                        <div role="row" className="grid grid-cols-7">
                          {WEEKDAYS.map((weekday) => (
                            <abbr
                              key={weekday}
                              role="columnheader"
                              title={weekday}
                              className="pb-1 text-center text-[0.625rem] font-medium uppercase tracking-[0.08em] text-muted-foreground no-underline"
                            >
                              {weekday}
                            </abbr>
                          ))}
                        </div>

                        {weeks.map((week, weekIndex) => (
                          <div key={weekIndex} role="row" className="grid grid-cols-7">
                            {week.map((day, dayIndex) => {
                              if (day === null) {
                                return <div key={`empty-${dayIndex}`} role="gridcell" aria-hidden className="h-8" />
                              }
                              const key = `${viewYear}-${pad(viewMonthNumber)}-${pad(day)}`
                              const openCount = slotsByDay.get(key)?.length ?? 0
                              const isSelected = dayKey === key
                              const isToday = todayKey === key
                              const fullLabel = dayLabel(key)

                              return (
                                <div key={key} role="gridcell" className="flex h-8 items-center justify-center">
                                  <button
                                    type="button"
                                    onClick={() => pickDay(key)}
                                    disabled={openCount === 0}
                                    aria-pressed={isSelected}
                                    aria-current={isToday ? 'date' : undefined}
                                    aria-label={
                                      openCount > 0
                                        ? `${fullLabel}, ${openCount} open ${openCount === 1 ? 'time' : 'times'}`
                                        : `${fullLabel}, no open times`
                                    }
                                    className={cn(
                                      'relative flex size-8 items-center justify-center rounded-full border text-[0.8125rem] transition-colors',
                                      focusRing,
                                      openCount === 0
                                        ? 'cursor-not-allowed border-transparent text-muted-foreground/30'
                                        : isSelected
                                          ? 'border-primary bg-primary font-medium text-primary-foreground'
                                          : 'border-transparent text-foreground hover:border-primary/50 hover:text-primary',
                                      isToday && !isSelected && 'ring-1 ring-primary/40',
                                    )}
                                  >
                                    {day}
                                    {openCount > 0 && (
                                      <span
                                        aria-hidden
                                        className={cn(
                                          'absolute bottom-[2px] size-[3px] rounded-full',
                                          isSelected ? 'bg-primary-foreground' : 'bg-primary',
                                        )}
                                      />
                                    )}
                                  </button>
                                </div>
                              )
                            })}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm text-foreground">
                        {dayKey ? dayLabel(dayKey, true) : 'Pick a day'}
                        <span className="text-muted-foreground">
                          {' '}
                          · {scheduling.timezoneLabel} · {scheduling.slotMinutes} min
                        </span>
                      </p>

                      {dayKey ? (
                        daySlots.length > 0 ? (
                          <div className="mt-3 space-y-3.5">
                            {groupSlots(daySlots).map((group) => (
                              <div key={group.label}>
                                <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-muted-foreground">{group.label}</p>
                                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                                  {group.slots.map((option) => {
                                    const isSelected = slot?.iso === option.iso
                                    return (
                                      <button
                                        key={option.iso}
                                        type="button"
                                        onClick={() => pickSlot(option)}
                                        aria-pressed={isSelected}
                                        aria-label={`${option.dateLabel}, ${option.timeLabel}`}
                                        className={cn(
                                          'h-9 rounded-lg border px-1 text-xs tabular-nums transition-colors',
                                          focusRing,
                                          isSelected
                                            ? 'border-primary bg-primary font-medium text-primary-foreground'
                                            : 'border-border/70 bg-background/40 text-foreground hover:border-primary/50 hover:text-primary',
                                        )}
                                      >
                                        {option.clockLabel}
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                            That day filled up, so pick another one.
                          </p>
                        )
                      ) : (
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                          Choose a day to see open times. Nothing is booked until you confirm.
                        </p>
                      )}

                      {fieldErrors.startIso && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-destructive">
                          <CircleAlert aria-hidden className="size-3.5 shrink-0" />
                          {fieldErrors.startIso}
                        </p>
                      )}
                    </div>
                  </div>

                  <form
                    onSubmit={handleSubmit}
                    onInput={clearErrorFor}
                    noValidate
                    className="mt-4 border-t border-border/70 pt-4"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field id="sched-name" label="Name" error={fieldErrors.name}>
                        <input
                          id="sched-name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          placeholder="Your name"
                          className={inputClass}
                          aria-invalid={fieldErrors.name ? true : undefined}
                          aria-describedby={fieldErrors.name ? 'sched-name-error' : undefined}
                        />
                      </Field>

                      <Field id="sched-email" label="Email" error={fieldErrors.email}>
                        <input
                          id="sched-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="you@company.com"
                          className={inputClass}
                          aria-invalid={fieldErrors.email ? true : undefined}
                          aria-describedby={fieldErrors.email ? 'sched-email-error' : undefined}
                        />
                      </Field>
                    </div>

                    <div className="mt-4">
                      <Field id="sched-topic" label="Topic" error={fieldErrors.topic}>
                        <input
                          id="sched-topic"
                          name="topic"
                          type="text"
                          placeholder="Role, project, or question"
                          className={inputClass}
                          aria-invalid={fieldErrors.topic ? true : undefined}
                          aria-describedby={fieldErrors.topic ? 'sched-topic-error' : undefined}
                        />
                      </Field>
                    </div>

                    <div className="hidden" aria-hidden="true">
                      <label htmlFor="sched-website">Website</label>
                      <input id="sched-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                    </div>

                    {formError && (
                      <p
                        role="alert"
                        className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive"
                      >
                        <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
                        {formError}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={sending || !slot}
                        className={cn(
                          'btn-sheen inline-flex h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50',
                          focusRing,
                        )}
                      >
                        {sending ? (
                          <LoaderCircle aria-hidden className="size-4 animate-spin" />
                        ) : (
                          <CalendarCheck aria-hidden className="size-4" />
                        )}
                        {sending ? 'Booking…' : slot ? 'Confirm this time' : 'Pick a time to continue'}
                      </button>
                      <p className="text-xs text-muted-foreground">
                        {slot ? 'Free to reschedule, just reply to the invite.' : 'Tentative until you confirm.'}
                      </p>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
