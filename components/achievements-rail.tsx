'use client'

import { useEffect, useRef } from 'react'
import { BadgeCheck, BookOpen, Mic, Terminal, Trophy, type LucideIcon } from 'lucide-react'
import { Reveal } from '@/components/reveal'
import { SpotlightCard } from '@/components/spotlight-card'
import { profile } from '@/lib/profile'
import { cn } from '@/lib/utils'

const kindStyles: Record<string, { icon: LucideIcon; badge: string }> = {
  Award: { icon: Trophy, badge: 'border-accent/50 text-accent' },
  Publication: { icon: BookOpen, badge: 'border-primary/45 text-primary' },
  Certification: { icon: BadgeCheck, badge: 'border-border text-foreground/80' },
  Talk: { icon: Mic, badge: 'border-primary/30 text-primary/90' },
  Milestone: { icon: Terminal, badge: 'border-primary/35 text-primary/90' },
}

const fallbackStyle = { icon: Trophy, badge: 'border-border text-muted-foreground' }

type Item = (typeof profile.achievements)[number]

function AchievementCard({ item }: { item: Item }) {
  const style = kindStyles[item.kind] ?? fallbackStyle
  const Icon = style.icon
  return (
    <li className="w-[18.5rem] shrink-0 sm:w-[21rem]">
      <SpotlightCard tilt={false} className="group h-full rounded-2xl">
        <article className="flex h-full flex-col rounded-2xl border border-border/70 bg-card/40 p-6 transition-all duration-300 group-hover:border-primary/35 group-hover:bg-card/70 group-hover:shadow-[0_28px_56px_-34px_var(--primary)]">
          <div className="flex items-start justify-between gap-4">
            <span className="flex size-10 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
              <Icon aria-hidden className="size-5" strokeWidth={1.6} />
            </span>
            <span className={cn('rounded-full border px-2.5 py-0.5 text-[0.6875rem]', style.badge)}>{item.kind}</span>
          </div>
          <span className="mt-6 font-serif text-2xl italic text-muted-foreground transition-colors duration-300 group-hover:text-primary">
            {item.year}
          </span>
          <h3 className="mt-2 text-balance text-base font-medium leading-snug tracking-[-0.01em] text-foreground">
            {item.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground transition-colors duration-300 group-hover:text-foreground/80">
            {item.detail}
          </p>
        </article>
      </SpotlightCard>
    </li>
  )
}

const AUTO_SPEED = 150 // pixels per second

export function AchievementsRail() {
  const items = profile.achievements
  const viewportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const node: HTMLDivElement = el
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let pos = node.scrollLeft
    let last = 0
    let frame = 0
    let visible = false
    let hovering = false
    let touching = false
    let dragging = false
    let resumeAt = 0
    let dragX = 0

    const firstList = node.querySelector('ol')
    const half = () => (reduce || !firstList ? 0 : firstList.offsetWidth)
    const wrap = () => {
      const h = half()
      if (!h) return
      if (pos >= h) pos -= h
      else if (pos < 0) pos += h
    }
    const paused = () => hovering || touching || dragging || performance.now() < resumeAt
    const hold = (ms: number) => {
      resumeAt = performance.now() + ms
    }

    function tick(now: number) {
      frame = 0
      const dt = Math.min(now - (last || now), 64)
      last = now
      if (!paused() && !reduce) {
        pos += (AUTO_SPEED * dt) / 1000
        wrap()
        node.scrollLeft = pos
      }
      if (visible && !reduce) frame = requestAnimationFrame(tick)
    }

    function start() {
      if (!frame && visible && !reduce) {
        last = 0
        frame = requestAnimationFrame(tick)
      }
    }

    // Manual scrolling (wheel, trackpad, swipe, keys) keeps the loop seamless and holds the drift for a moment.
    function onScroll() {
      if (node.scrollLeft < 2 && half()) {
        pos = half() + node.scrollLeft
        node.scrollLeft = pos
        hold(2200)
        return
      }
      if (Math.abs(node.scrollLeft - pos) > 1.5) {
        pos = node.scrollLeft
        wrap()
        if (Math.abs(node.scrollLeft - pos) > 1) node.scrollLeft = pos
        hold(2200)
      }
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) start()
      },
      { threshold: 0.05 },
    )
    io.observe(node)

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') hovering = true
    }
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        hovering = false
        hold(600)
      }
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        if (e.button !== 0) return
        dragging = true
        dragX = e.clientX
        node.classList.add('is-dragging')
        node.setPointerCapture(e.pointerId)
      } else {
        touching = true
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      node.scrollLeft -= e.clientX - dragX
      dragX = e.clientX
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        dragging = false
        node.classList.remove('is-dragging')
      } else {
        touching = false
      }
      hold(2200)
    }

    node.addEventListener('scroll', onScroll, { passive: true })
    node.addEventListener('pointerenter', onEnter)
    node.addEventListener('pointerleave', onLeave)
    node.addEventListener('pointerdown', onDown)
    node.addEventListener('pointermove', onMove)
    node.addEventListener('pointerup', onUp)
    node.addEventListener('pointercancel', onUp)
    node.addEventListener('wheel', () => hold(2200), { passive: true })
    node.addEventListener('focusin', () => hold(4000))

    return () => {
      io.disconnect()
      if (frame) cancelAnimationFrame(frame)
      node.removeEventListener('scroll', onScroll)
      node.removeEventListener('pointerenter', onEnter)
      node.removeEventListener('pointerleave', onLeave)
      node.removeEventListener('pointerdown', onDown)
      node.removeEventListener('pointermove', onMove)
      node.removeEventListener('pointerup', onUp)
      node.removeEventListener('pointercancel', onUp)
    }
  }, [])

  return (
    <Reveal delay={120} className="mt-10">
      <div
        ref={viewportRef}
        tabIndex={0}
        role="region"
        aria-label="Achievements, scroll sideways to browse"
        className="marquee-viewport -mx-4 px-4 [mask-image:linear-gradient(to_right,transparent,#000_4%,#000_96%,transparent)]"
      >
        <div className="marquee-track">
          <ol aria-label="Achievements" className="flex shrink-0 gap-6 pr-6">
            {items.map((item) => (
              <AchievementCard key={`${item.year}-${item.title}`} item={item} />
            ))}
          </ol>
          <ol aria-hidden className="marquee-dup flex shrink-0 gap-6 pr-6">
            {items.map((item) => (
              <AchievementCard key={`dup-${item.year}-${item.title}`} item={item} />
            ))}
          </ol>
        </div>
      </div>
    </Reveal>
  )
}
