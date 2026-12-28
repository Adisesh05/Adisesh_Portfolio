import type { Metadata } from 'next'
import Link from 'next/link'
import { CalendarX2 } from 'lucide-react'
import { CancelPanel } from '@/components/cancel-panel'
import { getBookingByToken, type BookingView } from '@/lib/bookings'

export const dynamic = 'force-dynamic'

// The link is private to whoever got the email, so keep it out of search results.
export const metadata: Metadata = {
  title: 'Cancel your call',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default async function CancelPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  let booking: BookingView | null = null
  let unavailable = false
  try {
    booking = await getBookingByToken(token)
  } catch {
    unavailable = true
  }

  return (
    <main id="main" className="relative z-10">
      <div className="mx-auto flex min-h-[calc(100vh-9rem)] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
        {unavailable ? (
          <Notice title="Something went wrong" text="The booking could not be loaded just now. Please try the link again in a minute." />
        ) : !booking ? (
          <Notice title="This link is not valid" text="The cancel link looks incomplete or has been mistyped. Open the link from your confirmation email again." />
        ) : booking.status === 'cancelled' ? (
          <Notice title="Already cancelled" text="This call was cancelled earlier, so there is nothing more to do." />
        ) : booking.status === 'past' ? (
          <Notice title="This call has already happened" text="It is too late to cancel it." />
        ) : (
          <CancelPanel token={token} booking={{ name: booking.name, topic: booking.topic, fullDateLabel: booking.fullDateLabel, timeLabel: booking.timeLabel }} />
        )}
      </div>
    </main>
  )
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <>
      <span className="flex size-12 items-center justify-center rounded-full border border-border text-muted-foreground">
        <CalendarX2 aria-hidden className="size-5" />
      </span>
      <h1 className="mt-6 text-balance font-serif text-3xl leading-tight text-foreground">{title}</h1>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">{text}</p>
      <Link
        href="/"
        className="mt-8 inline-flex h-11 items-center rounded-full border border-border px-5 text-sm text-foreground transition-colors hover:border-primary/40 hover:text-primary"
      >
        Back to the site
      </Link>
    </>
  )
}
