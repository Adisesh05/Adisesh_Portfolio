'use client'

import { ArrowDown, CalendarClock } from 'lucide-react'
import { useEffect, useRef, type PointerEvent } from 'react'
import { ImagePlaceholder } from '@/components/image-placeholder'
import { Reveal } from '@/components/reveal'
import { SpotlightCard } from '@/components/spotlight-card'
import { profile } from '@/lib/profile'

export function Hero() {
  const spotlightRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const pointRef = useRef({ x: 0, y: 0 })

  useEffect(
    () => () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current)
    },
    [],
  )

  // Repainting a full-section radial gradient per pointer event stutters; one update per frame is plenty.
  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch') return
    pointRef.current = { x: event.clientX, y: event.clientY }
    if (frameRef.current) return
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = 0
      const el = spotlightRef.current
      const host = spotlightRef.current?.parentElement
      if (!el || !host) return
      const rect = host.getBoundingClientRect()
      el.style.setProperty('--spot-x', `${((pointRef.current.x - rect.left) / rect.width) * 100}%`)
      el.style.setProperty('--spot-y', `${((pointRef.current.y - rect.top) / rect.height) * 100}%`)
    })
  }

  return (
    <section id="top" onPointerMove={handlePointerMove} className="relative overflow-hidden">
      <div
        aria-hidden
        className="hud-surface pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_top,black,transparent_74%)]"
      />
      <div
        aria-hidden
        ref={spotlightRef}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(600px circle at var(--spot-x, 76%) var(--spot-y, 22%), color-mix(in oklab, var(--primary) 10%, transparent), transparent 68%)',
        }}
      />

      <div className="relative mx-auto grid max-w-5xl items-center gap-14 px-6 pb-14 pt-12 md:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:pb-20">
        <div>
          <Reveal>
            <p className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">
              <span aria-hidden className="h-px w-6 bg-primary" />
              {profile.role}
            </p>
          </Reveal>

          <Reveal delay={70}>
            <h1 className="mt-6 text-balance font-serif text-5xl leading-[1.02] tracking-[-0.01em] text-foreground sm:text-6xl lg:text-[4.5rem]">
              {profile.headline[0]} <em className="text-primary">{profile.headline[1]}</em>
            </h1>
          </Reveal>

          <Reveal delay={115}>
            <p className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1 font-sans text-xs uppercase tracking-[0.14em] text-primary">
              Focus
              <span className="normal-case tracking-[0.04em] text-muted-foreground">
                {profile.focusLine}
              </span>
            </p>
          </Reveal>

          <Reveal delay={140}>
            <p className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-[17px]">
              {profile.intro}
            </p>
          </Reveal>

          <Reveal delay={200}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a
                href="#contact"
                className="btn-sheen inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-[0_0_32px_-12px_var(--primary)]"
              >
                <CalendarClock aria-hidden className="size-4" />
                Book an intro call
              </a>
              <a
                href="#work"
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-full border border-foreground/25 bg-card/60 px-6 text-sm text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/60 hover:bg-primary/10"
              >
                View projects
                <ArrowDown
                  aria-hidden
                  className="size-4 transition-transform duration-300 group-hover:translate-y-0.5"
                />
              </a>
            </div>
          </Reveal>

        </div>

        <Reveal delay={140} className="mx-auto w-full max-w-[21rem] lg:max-w-none">
          <SpotlightCard className="group rounded-2xl">
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card transition-all duration-500 group-hover:border-primary/35 group-hover:shadow-[0_0_50px_-24px_var(--primary)]">
              <ImagePlaceholder
                label={profile.portraitLabel}
                src={profile.portrait}
                alt={`Portrait of ${profile.name}`}
                priority
                sizes="(min-width: 1024px) 360px, 80vw"
                className="aspect-[4/5] w-full transition-transform duration-700 ease-out group-hover:scale-[1.02]"
              />
            </div>
          </SpotlightCard>
        </Reveal>
      </div>
    </section>
  )
}
