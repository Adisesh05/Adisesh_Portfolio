'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** A small month grid. `days` holds the YYYY-MM-DD dates that have open times; the rest are disabled. */
export function MiniCalendar({ days, onPick }: { days: string[]; onPick: (label: string) => void }) {
  const open = new Set(days)
  const first = days[0]
  const [year, setYear] = useState(Number(first.slice(0, 4)))
  const [month, setMonth] = useState(Number(first.slice(5, 7)) - 1)
  const last = days[days.length - 1]
  const atStart = year === Number(first.slice(0, 4)) && month === Number(first.slice(5, 7)) - 1
  const atEnd = year === Number(last.slice(0, 4)) && month === Number(last.slice(5, 7)) - 1

  const lead = new Date(Date.UTC(year, month, 1)).getUTCDay()
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]

  function shift(delta: number) {
    const next = new Date(Date.UTC(year, month + delta, 1))
    setYear(next.getUTCFullYear())
    setMonth(next.getUTCMonth())
  }

  return (
    <div className="w-full max-w-[16.5rem] rounded-xl border border-border/70 bg-background/45 p-3" role="group" aria-label="Pick a date">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shift(-1)}
          disabled={atStart}
          aria-label="Previous month"
          className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-primary disabled:opacity-30"
        >
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        <span className="text-xs font-medium text-foreground">
          {MONTH_NAMES[month]} {year}
        </span>
        <button
          type="button"
          onClick={() => shift(1)}
          disabled={atEnd}
          aria-label="Next month"
          className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-primary disabled:opacity-30"
        >
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[0.625rem] text-muted-foreground">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <span key={`e${i}`} />
          const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const enabled = open.has(iso)
          return (
            <button
              key={iso}
              type="button"
              disabled={!enabled}
              onClick={() => onPick(`${MONTHS[month]} ${day}`)}
              aria-label={`${MONTH_NAMES[month]} ${day}${enabled ? '' : ', not available'}`}
              className={cn(
                'aspect-square rounded-lg text-xs tabular-nums transition-colors',
                enabled
                  ? 'border border-primary/35 bg-primary/10 font-medium text-primary hover:bg-primary/25'
                  : 'cursor-not-allowed text-muted-foreground/35',
              )}
            >
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
