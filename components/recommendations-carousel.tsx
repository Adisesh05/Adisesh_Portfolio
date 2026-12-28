'use client'

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export function RecommendationsCarousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const slides = Children.toArray(children)
  const [current, setCurrent] = useState(0)
  const [atEnd, setAtEnd] = useState(false)
  const currentRef = useRef(0)

  const update = useCallback(() => {
    const el = track.current
    if (!el) return
    const items = Array.from(el.children) as HTMLElement[]
    let best = 0
    let bestDistance = Infinity
    items.forEach((item, i) => {
      const distance = Math.abs(item.offsetLeft - el.offsetLeft - el.scrollLeft)
      if (distance < bestDistance) {
        best = i
        bestDistance = distance
      }
    })
    currentRef.current = best
    setCurrent(best)
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [update])

  // Slow autoplay: moves on every 9 seconds, loops back to the start, and stays still while the visitor
  // is pointing at it, touching it, has focus inside it, has the tab hidden, or prefers reduced motion.
  const paused = useRef(false)
  useEffect(() => {
    if (slides.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      if (paused.current || document.hidden) return
      const el = track.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) return // off screen
      const atLast = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
      const items = Array.from(el.children) as HTMLElement[]
      const target = atLast ? items[0] : items[Math.min(items.length - 1, currentRef.current + 1)]
      el.scrollTo({ left: target.offsetLeft - el.offsetLeft, behavior: 'smooth' })
    }, 9000)
    return () => window.clearInterval(timer)
  }, [slides.length])

  function goTo(index: number) {
    const el = track.current
    if (!el) return
    const item = el.children[Math.max(0, Math.min(slides.length - 1, index))] as HTMLElement | undefined
    if (item) el.scrollTo({ left: item.offsetLeft - el.offsetLeft, behavior: 'smooth' })
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="Recommendations"
      onPointerEnter={() => (paused.current = true)}
      onPointerLeave={() => (paused.current = false)}
      onTouchStart={() => (paused.current = true)}
      onTouchEnd={() => window.setTimeout(() => (paused.current = false), 6000)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
    >
      <div
        ref={track}
        tabIndex={0}
        role="region"
        aria-label="Recommendations, scroll sideways to read more"
        onScroll={update}
        className="-mx-2 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-2 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            className="w-full shrink-0 snap-start md:w-[calc(50%-0.75rem)]"
          >
            {slide}
          </div>
        ))}
      </div>

      <div data-no-translate className="mt-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show recommendation ${i + 1} of ${slides.length}`}
              aria-current={i === current ? 'true' : undefined}
              className={cn(
                'relative h-1.5 rounded-full transition-all duration-300 before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[""]',
                i === current ? 'w-6 bg-primary' : 'w-1.5 bg-muted-foreground/50 hover:bg-muted-foreground',
              )}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(current - 1)}
            disabled={current === 0}
            aria-label="Previous recommendation"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border/80 bg-background/80 text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:pointer-events-none disabled:opacity-35"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => goTo(current + 1)}
            disabled={atEnd}
            aria-label="Next recommendation"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border/80 bg-background/80 text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:pointer-events-none disabled:opacity-35"
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
