'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { ImagePlaceholder } from '@/components/image-placeholder'
import { Reveal } from '@/components/reveal'
import { SpotlightCard } from '@/components/spotlight-card'
import { profile, type Project } from '@/lib/profile'
import { cn } from '@/lib/utils'

function cardStep(track: HTMLUListElement) {
  const first = track.firstElementChild as HTMLElement | null
  if (!first) return 0
  const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0
  return first.offsetWidth + gap
}

function ProjectCard({ project }: { project: Project }) {
  const href = project.href
  const card = (
    <SpotlightCard className="group h-full rounded-2xl">
      <article className="flex h-full flex-col">
        <div className="overflow-hidden rounded-xl border border-border/80 bg-card transition-all duration-500 group-hover:border-primary/40 group-hover:shadow-[0_0_44px_-20px_var(--primary)]">
          <ImagePlaceholder
            label={project.imageLabel}
            src={project.image}
            alt={`${project.title} preview`}
            sizes="(min-width: 1024px) 45vw, 86vw"
            className="aspect-[16/10] w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        </div>

        <div className="mt-5 flex items-start justify-between gap-3">
          <h3 className="font-serif text-2xl leading-tight tracking-[-0.01em] text-foreground transition-colors duration-300 group-hover:text-primary">
            {project.title}
          </h3>
          {href ? (
            <ArrowUpRight
              aria-hidden
              className="mt-1.5 size-4 shrink-0 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
            />
          ) : (
            <span className="mt-1.5 shrink-0 rounded-full border border-border/80 px-2 py-0.5 text-[0.625rem] uppercase tracking-[0.14em] text-muted-foreground">
              Hackathon
            </span>
          )}
        </div>

        <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-muted-foreground">{project.summary}</p>

        <p className="mt-3.5 flex gap-2.5 text-sm leading-relaxed text-foreground/85">
          <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
          <span>{project.outcome}</span>
        </p>

        <p className="mt-4 flex flex-wrap gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
          {project.tags.map((tag, index) => (
            <span key={tag} className="inline-flex items-center gap-1.5">
              {tag}
              {index < project.tags.length - 1 && (
                <span aria-hidden className="text-muted-foreground/50">
                  ·
                </span>
              )}
            </span>
          ))}
        </p>
      </article>
    </SpotlightCard>
  )

  if (!href) return card

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      draggable={false}
      aria-label={`${project.title} - opens in a new tab`}
      className="block h-full rounded-2xl outline-offset-4"
    >
      {card}
    </a>
  )
}

export function ProjectsRail() {
  const items = profile.projects
  const trackRef = useRef<HTMLUListElement>(null)
  const dragRef = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const [index, setIndex] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [bounds, setBounds] = useState({ start: true, end: false })
  const [overflow, setOverflow] = useState(false)

  const sync = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const step = cardStep(track)
    const max = track.scrollWidth - track.clientWidth
    setIndex(step > 0 ? Math.max(0, Math.min(items.length - 1, Math.round(track.scrollLeft / step))) : 0)
    setBounds({ start: track.scrollLeft <= 2, end: max <= 2 || track.scrollLeft >= max - 2 })
    setOverflow(max > 2)
  }, [items.length])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(track)
    track.addEventListener('scroll', sync, { passive: true })
    return () => {
      observer.disconnect()
      track.removeEventListener('scroll', sync)
    }
  }, [sync])

  function stepBy(direction: 1 | -1) {
    const track = trackRef.current
    if (!track) return
    const step = cardStep(track)
    if (!step) return
    track.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  function handlePointerDown(event: PointerEvent<HTMLUListElement>) {
    const track = trackRef.current
    if (!track || event.pointerType !== 'mouse' || event.button !== 0) return

    dragRef.current = { x: event.clientX, left: track.scrollLeft, moved: false }

    function handleMove(moveEvent: globalThis.PointerEvent) {
      const drag = dragRef.current
      const el = trackRef.current
      if (!drag || !el) return
      const delta = moveEvent.clientX - drag.x
      if (!drag.moved && Math.abs(delta) > 4) {
        drag.moved = true
        setDragging(true)
      }
      if (drag.moved) el.scrollLeft = drag.left - delta
    }

    function swallowClick(clickEvent: MouseEvent) {
      clickEvent.preventDefault()
      clickEvent.stopPropagation()
    }

    function handleUp() {
      const moved = dragRef.current?.moved ?? false
      dragRef.current = null
      setDragging(false)
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      if (moved) {
        // A drag should slide the rail, not follow the card's link.
        window.addEventListener('click', swallowClick, { capture: true, once: true })
        window.setTimeout(() => window.removeEventListener('click', swallowClick, { capture: true }), 0)
      }
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
  }

  return (
    <Reveal delay={120} className="mt-10">
      {overflow && (
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">Swipe, scroll, or use the arrows.</p>
          <div className="flex items-center gap-4">
            <span className="text-xs tabular-nums text-muted-foreground">
              {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => stepBy(-1)}
                disabled={bounds.start}
                aria-label="Previous projects"
                className="inline-flex size-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-border disabled:hover:text-foreground"
              >
                <ChevronLeft aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => stepBy(1)}
                disabled={bounds.end}
                aria-label="Next projects"
                className="inline-flex size-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-border disabled:hover:text-foreground"
              >
                <ChevronRight aria-hidden className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ul
        ref={trackRef}
        aria-label="Selected projects"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        className={cn(
          'no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto pb-2',
          overflow && 'mt-4',
          dragging && 'cursor-grabbing select-none',
        )}
      >
        {items.map((project, i) => (
          <li
            key={project.title}
            style={{ '--stagger': `${i * 80}ms` } as CSSProperties}
            className="stagger-item w-[86%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)]"
          >
            <ProjectCard project={project} />
          </li>
        ))}
      </ul>
    </Reveal>
  )
}
