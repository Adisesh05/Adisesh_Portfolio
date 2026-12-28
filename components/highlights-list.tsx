'use client'

import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

// Shows the first few highlights and tucks the rest behind a toggle, so three cards side by side stay a sensible height.
export function HighlightsList({ items, visible = 2 }: { items: string[]; visible?: number }) {
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  const hidden = items.length - visible

  return (
    <div className="mt-5 border-t border-border/60 pt-5">
      <ul id={id} className="flex flex-col gap-2.5">
        {items.map((item, index) => (
          <li
            key={item}
            hidden={!expanded && index >= visible}
            className="flex gap-2.5 text-[0.8125rem] leading-relaxed text-muted-foreground"
          >
            <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-primary/70" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={id}
          className="mt-1 inline-flex min-h-9 items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary/80"
        >
          {expanded ? 'Show less' : `Show ${hidden} more`}
          <ChevronDown aria-hidden className={cn('size-3.5 transition-transform duration-300', expanded && 'rotate-180')} />
        </button>
      )}
    </div>
  )
}
