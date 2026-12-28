'use client'

import Link from 'next/link'
import { useState } from 'react'
import { CalendarCheck, CalendarX2, Loader2 } from 'lucide-react'

type Props = {
  token: string
  booking: { name: string; topic: string; fullDateLabel: string; timeLabel: string }
}

type Phase = 'confirm' | 'working' | 'cancelled' | 'kept' | 'error'

export function CancelPanel({ token, booking }: Props) {
  const [phase, setPhase] = useState<Phase>('confirm')
  const [message, setMessage] = useState('')

  async function cancel() {
    setPhase('working')
    try {
      const response = await fetch('/api/cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (response.ok && data?.ok) {
        setPhase('cancelled')
        return
      }
      setMessage(data?.error ?? 'The call could not be cancelled. Please try again.')
      setPhase(data?.error?.includes('already') ? 'cancelled' : 'error')
    } catch {
      setMessage('The call could not be cancelled. Check your connection and try again.')
      setPhase('error')
    }
  }

  if (phase === 'cancelled') {
    return (
      <div role="status" className="flex flex-col items-center">
        <span className="flex size-12 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
          <CalendarX2 aria-hidden className="size-5" />
        </span>
        <h1 className="mt-6 text-balance font-serif text-3xl leading-tight text-foreground">Your call is cancelled</h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
          The time is free again. A confirmation email is on its way to you, and I have been told too.
        </p>
        <Link
          href="/#contact"
          className="mt-8 inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Book another time
        </Link>
      </div>
    )
  }

  if (phase === 'kept') {
    return (
      <div role="status" className="flex flex-col items-center">
        <span className="flex size-12 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
          <CalendarCheck aria-hidden className="size-5" />
        </span>
        <h1 className="mt-6 text-balance font-serif text-3xl leading-tight text-foreground">Your call stays booked</h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
          Nothing was changed. See you on {booking.fullDateLabel} at {booking.timeLabel}.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-11 items-center rounded-full border border-border px-5 text-sm text-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          Back to the site
        </Link>
      </div>
    )
  }

  const working = phase === 'working'

  return (
    <div className="flex w-full flex-col items-center">
      <span className="flex size-12 items-center justify-center rounded-full border border-border text-muted-foreground">
        <CalendarX2 aria-hidden className="size-5" />
      </span>
      <h1 className="mt-6 text-balance font-serif text-3xl leading-tight text-foreground">Cancel this call?</h1>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
        Hi {booking.name.split(' ')[0]}, this will free up the time. You can book another any time.
      </p>

      <dl className="mt-7 w-full rounded-2xl border border-border/70 bg-card/40 text-left text-sm">
        {[
          ['When', `${booking.fullDateLabel}, ${booking.timeLabel}`],
          ['Topic', booking.topic],
        ].map(([label, value], index) => (
          <div key={label} className={`flex gap-4 px-5 py-3.5 ${index === 0 ? 'border-b border-border/60' : ''}`}>
            <dt className="w-14 shrink-0 text-xs uppercase tracking-[0.14em] text-muted-foreground">{label}</dt>
            <dd className="text-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      {phase === 'error' && (
        <p role="alert" className="mt-5 text-sm text-destructive">
          {message}
        </p>
      )}

      <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          disabled={working}
          onClick={() => setPhase('kept')}
          className="inline-flex h-11 items-center justify-center rounded-full border border-border px-6 text-sm text-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
        >
          Keep my booking
        </button>
        <button
          type="button"
          disabled={working}
          onClick={() => void cancel()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          {working && <Loader2 aria-hidden className="size-4 animate-spin" />}
          {working ? 'Cancelling…' : 'Yes, cancel the call'}
        </button>
      </div>
    </div>
  )
}
