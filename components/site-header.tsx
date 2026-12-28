'use client'

import { ChevronDown, ChevronRight, Menu, Sparkles, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { OPEN_ASSISTANT_EVENT } from '@/components/open-assistant-button'
import { ListenButton, PageToolsBar, PageToolsPanel } from '@/components/page-tools'
import { profile } from '@/lib/profile'
import { cn } from '@/lib/utils'

type NavItem = { id: string; label: string; href?: string }

const navItems: NavItem[] = [
  { id: 'ask', label: 'Ask AI' },
  { id: 'profile', label: 'Profile' },
  { id: 'experience', label: 'Experience' },
  { id: 'work', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'education', label: 'Education' },
  { id: 'writing', label: 'Writing', href: '/blog' },
  { id: 'contact', label: 'Contact' },
  { id: 'elsewhere', label: 'Elsewhere' },
  { id: 'resume', label: 'Résumé' },
]

// The bar keeps the core sections and folds the rest into "More", so the row stays on one
// line even when a browser renders 12px text at a larger minimum font size.
const primaryIds = new Set(['profile', 'skills', 'ask', 'work', 'experience', 'education', 'achievements', 'writing', 'contact'])
// The assistant gets its own button next to "Book a call" instead of sitting among the page links.
const primaryItems = navItems.filter((item) => primaryIds.has(item.id) && item.id !== 'ask')
const moreItems = navItems.filter((item) => !primaryIds.has(item.id))

function DesktopNavLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const isAssistant = item.id === 'ask'
  return (
    <a
      href={item.href ?? `/#${item.id}`}
      aria-current={isActive ? 'location' : undefined}
      className={cn(
        'group relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs transition-colors xl:text-[0.8125rem] 2xl:text-sm',
        isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
        isAssistant && !isActive && 'text-primary/85 hover:text-primary',
      )}
    >
      {isAssistant && <span aria-hidden className="size-1.5 shrink-0 animate-pulse-dot rounded-full bg-primary" />}
      {item.label}
      <span
        aria-hidden
        className={cn(
          'absolute -bottom-1.5 left-0 h-px w-full origin-left bg-primary transition-transform duration-300 ease-out group-hover:scale-x-100',
          isActive ? 'scale-x-100' : 'scale-x-0',
        )}
      />
    </a>
  )
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const pathname = usePathname()
  const activeId = pathname?.startsWith('/blog') ? 'writing' : active
  const [scrolled, setScrolled] = useState(false)
  const progressRef = useRef<HTMLSpanElement>(null)
  const moreRef = useRef<HTMLDivElement>(null)
  const moreActive = moreItems.some((item) => item.id === activeId)

  // The active link is the last section whose top has passed the upper third of the viewport.
  useEffect(() => {
    const sections = navItems
      .map((item) => ({ id: item.id, el: document.getElementById(item.id) }))
      .filter((entry): entry is { id: string; el: HTMLElement } => entry.el !== null)
    if (sections.length === 0) return

    let frame = 0

    function update() {
      frame = 0
      const line = window.innerHeight * 0.35
      let current: string | null = null
      for (const section of sections) {
        if (section.el.getBoundingClientRect().top <= line) current = section.id
      }
      setActive((previous) => (previous === current ? previous : current))
    }

    function onScroll() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    let frame = 0

    function update() {
      frame = 0
      const el = progressRef.current
      if (!el) return
      const max = document.documentElement.scrollHeight - window.innerHeight
      el.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`
      setScrolled(window.scrollY > 12)
    }

    function onScroll() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    if (!moreOpen) return

    function onPointerDown(event: PointerEvent) {
      if (!moreRef.current?.contains(event.target as Node)) setMoreOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMoreOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [moreOpen])

  useEffect(() => {
    if (!menuOpen) return

    const wide = window.matchMedia('(min-width: 64rem)')
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    function onWide() {
      if (wide.matches) setMenuOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    wide.addEventListener('change', onWide)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      wide.removeEventListener('change', onWide)
    }
  }, [menuOpen])

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header
      data-scrolled={scrolled}
      className="@container sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl transition-[background-color,box-shadow] duration-300 data-[scrolled=true]:bg-background/95 data-[scrolled=true]:shadow-[0_18px_34px_-26px_rgba(0,0,0,0.95)]"
    >
      <div className="relative mx-auto flex h-16 max-w-5xl @7xl:max-w-7xl items-center justify-between gap-4 px-6 @7xl:gap-6">
        <a
          href="/"
          aria-label={`${profile.name} - home`}
          className="shrink-0 py-2.5 font-serif text-[1.65rem] leading-none tracking-tight text-foreground transition-colors hover:text-primary"
        >
          {profile.name}
          <span aria-hidden className="text-primary">
            .
          </span>
        </a>

        <nav aria-label="Primary" className="hdr-wide hidden min-w-0 items-center gap-2.5 @7xl:flex @7xl:flex-1 @7xl:justify-center @7xl:gap-4">
          {primaryItems.map((item) => (
            <DesktopNavLink key={item.id} item={item} isActive={activeId === item.id} />
          ))}

          <div ref={moreRef} className="relative flex items-center">
            <button
              type="button"
              onClick={() => setMoreOpen((value) => !value)}
              aria-expanded={moreOpen}
              aria-controls="desktop-more-nav"
              className={cn(
                'inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs transition-colors xl:text-[0.8125rem] 2xl:text-sm',
                moreActive || moreOpen ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              More
              {moreActive && <span aria-hidden className="size-1 shrink-0 rounded-full bg-primary" />}
              <ChevronDown
                aria-hidden
                className={cn('size-3.5 shrink-0 transition-transform duration-300', moreOpen && 'rotate-180')}
              />
            </button>

            {moreOpen && (
              <ul
                id="desktop-more-nav"
                className="animate-rise absolute right-0 top-full z-50 mt-4 w-48 rounded-2xl border border-border/80 bg-popover/95 p-1.5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.95)] backdrop-blur-xl"
              >
                {moreItems.map((item) => {
                  const isActive = activeId === item.id
                  return (
                    <li key={item.id}>
                      <a
                        href={item.href ?? `/#${item.id}`}
                        onClick={() => setMoreOpen(false)}
                        aria-current={isActive ? 'location' : undefined}
                        className={cn(
                          'group flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm transition-colors',
                          isActive
                            ? 'bg-secondary text-foreground'
                            : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
                        )}
                      >
                        {item.label}
                        <ChevronRight
                          aria-hidden
                          className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform duration-300 group-hover:translate-x-0.5"
                        />
                      </a>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </nav>

        <div className="flex shrink-0 items-center justify-self-end gap-2">
          <PageToolsBar className="hdr-wide hidden @7xl:flex" />
          <button
            type="button"
            aria-label="Ask AI assistant"
            onClick={() => window.dispatchEvent(new CustomEvent(OPEN_ASSISTANT_EVENT, { detail: {} }))}
            className="hdr-wide hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/40 px-3 text-sm text-primary transition-colors hover:bg-primary/10 @7xl:inline-flex @7xl:px-3.5"
          >
            <Sparkles aria-hidden className="size-3.5" />
            <span className="hidden @7xl:inline">Ask AI</span>
          </button>
          <a
            href="/#contact"
            className="btn-sheen hidden h-9 items-center whitespace-nowrap rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-[0_0_26px_-10px_var(--primary)] sm:inline-flex"
          >
            Book a call
          </a>
          <ListenButton className="hdr-narrow @7xl:hidden" />
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="hdr-narrow flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground @7xl:hidden"
          >
            {menuOpen ? <X aria-hidden className="size-4" /> : <Menu aria-hidden className="size-4" />}
          </button>
        </div>

        <span
          aria-hidden
          ref={progressRef}
          className="absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-primary"
        />
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="hdr-narrow-block animate-rise max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border/60 bg-background @7xl:hidden"
        >
          <ul className="mx-auto max-w-5xl px-6">
            <li>
              <PageToolsPanel />
            </li>
            {navItems.map((item) => (
              <li key={item.id} className="border-b border-border/60">
                <a
                  href={item.href ?? `/#${item.id}`}
                  onClick={(event) => {
                    setMenuOpen(false)
                    // On a phone the assistant opens straight away, with the keyboard ready.
                    if (item.id === 'ask') {
                      event.preventDefault()
                      window.dispatchEvent(new CustomEvent(OPEN_ASSISTANT_EVENT, { detail: {} }))
                    }
                  }}
                  aria-current={activeId === item.id ? 'location' : undefined}
                  className={cn(
                    'group flex items-center justify-between py-3.5 text-base transition-colors hover:text-foreground',
                    activeId === item.id ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    {item.id === 'ask' && (
                      <span aria-hidden className="size-1.5 animate-pulse-dot rounded-full bg-primary" />
                    )}
                    {item.label}
                  </span>
                  <ChevronRight
                    aria-hidden
                    className="size-4 text-muted-foreground/60 transition-transform duration-300 group-hover:translate-x-0.5"
                  />
                </a>
              </li>
            ))}
            <li className="py-4">
              <a
                href="/#contact"
                onClick={closeMenu}
                className="btn-sheen flex h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground"
              >
                Book a 30-min intro call
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  )
}
