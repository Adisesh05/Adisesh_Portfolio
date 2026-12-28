'use client'

import { Check, Languages, LoaderCircle, Play, RotateCcw, Square, Volume2 } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { readerSupported, resetReading, resumeReading, startReading, stopReading } from '@/lib/page-tools/reader'
import {
  applyScale,
  DEFAULT_SCALE_INDEX,
  getServerState,
  getState,
  loadSaved,
  setScale,
  setState,
  subscribe,
  TEXT_SCALES,
} from '@/lib/page-tools/state'
import { translatePage } from '@/lib/page-tools/translator'
import { LANGUAGES } from '@/lib/languages'
import { cn } from '@/lib/utils'

function useTools() {
  return useSyncExternalStore(subscribe, getState, getServerState)
}

/** Applies the saved language and text size once, and stops reading when the page changes. */
export function PageToolsBoot() {
  const pathname = usePathname()
  const first = useRef(true)

  useEffect(() => {
    const saved = loadSaved()
    applyScale(saved.scaleIndex)
    setState({ scaleIndex: saved.scaleIndex, lang: saved.lang, readerSupported: readerSupported() })
    if (saved.lang !== 'en') {
      const timer = window.setTimeout(() => void translatePage(saved.lang), 500)
      return () => window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    resetReading()
  }, [pathname])

  useEffect(() => {
    const stop = () => resetReading()
    window.addEventListener('pagehide', stop)
    return () => window.removeEventListener('pagehide', stop)
  }, [])

  return null
}

function chooseLanguage(code: string) {
  if (getState().lang === code) return
  resetReading()
  setState({ lang: code })
  void translatePage(code)
}

function usePopover() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        ref.current?.querySelector<HTMLElement>('[data-trigger]')?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return { open, setOpen, ref }
}

const iconButton =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

const panel =
  'animate-rise absolute right-0 top-full z-50 mt-3 rounded-2xl border border-border/80 bg-popover p-2 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.95)]'

function TextSizeControls({ compact }: { compact?: boolean }) {
  const { scaleIndex } = useTools()
  const percent = Math.round((TEXT_SCALES[scaleIndex] / TEXT_SCALES[DEFAULT_SCALE_INDEX]) * 100)
  const step =
    'flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-border px-3 py-2 text-foreground transition-colors hover:border-primary/50 hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-40'
  return (
    <div role="group" aria-label="Text size" className={cn('grid gap-2', compact ? '' : 'max-w-xs')}>
      <div className="flex items-stretch gap-2">
        <button type="button" disabled={scaleIndex === 0} onClick={() => setScale(scaleIndex - 1)} className={step}>
          <span aria-hidden className="font-serif text-lg leading-none">A<span className="align-middle text-sm">−</span></span>
          <span className="text-xs text-muted-foreground">Smaller</span>
        </button>
        <button
          type="button"
          disabled={scaleIndex === TEXT_SCALES.length - 1}
          onClick={() => setScale(scaleIndex + 1)}
          className={step}
        >
          <span aria-hidden className="font-serif text-2xl leading-none">A<span className="align-middle text-sm">+</span></span>
          <span className="text-xs text-muted-foreground">Larger</span>
        </button>
      </div>
      <div className="flex items-center justify-between gap-2 px-1">
        <span aria-live="polite" className="text-sm tabular-nums text-foreground">
          {percent}%
        </span>
        <button
          type="button"
          disabled={scaleIndex === DEFAULT_SCALE_INDEX}
          onClick={() => setScale(DEFAULT_SCALE_INDEX)}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline disabled:pointer-events-none disabled:opacity-40"
        >
          <RotateCcw aria-hidden className="size-3.5" />
          Reset to default
        </button>
      </div>
    </div>
  )
}

function TextSizeMenu() {
  const { open, setOpen, ref } = usePopover()
  return (
    <div ref={ref} className="relative" data-no-read>
      <button
        type="button"
        data-trigger
        aria-label="Text size"
        aria-expanded={open}
        title="Text size"
        onClick={() => setOpen(!open)}
        className={iconButton}
      >
        <span aria-hidden className="flex items-baseline font-serif leading-none text-foreground">
          <span className="text-[0.7rem]">A</span>
          <span className="text-base">A</span>
        </span>
      </button>
      {open && (
        <div className={cn(panel, 'w-60 p-3')}>
          <p className="mb-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">Text size</p>
          <TextSizeControls compact />
        </div>
      )}
    </div>
  )
}

function LanguageList({ onPick }: { onPick?: () => void }) {
  const { lang } = useTools()
  return (
    <ul role="menu" aria-label="Language" className="grid gap-0.5">
      {LANGUAGES.map((item) => (
        <li key={item.code} role="none">
          <button
            type="button"
            role="menuitemradio"
            aria-checked={lang === item.code}
            onClick={() => {
              chooseLanguage(item.code)
              onPick?.()
            }}
            className={cn(
              'flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3 py-1.5 text-left text-sm transition-colors',
              lang === item.code ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
            )}
          >
            <span translate="no">
              <span className="text-foreground">{item.native}</span>
              {item.code !== 'en' && <span className="ml-2 text-xs text-muted-foreground">{item.label}</span>}
            </span>
            {lang === item.code && <Check aria-hidden className="size-4 text-primary" />}
          </button>
        </li>
      ))}
    </ul>
  )
}

function TranslationNote() {
  const { lang, translating, translateFailed } = useTools()
  if (lang === 'en') return null
  return (
    <p role="status" className="px-3 pb-1 pt-2 text-xs leading-relaxed text-muted-foreground">
      {translateFailed
        ? 'Some parts could not be translated right now and are shown in English. Please try again in a little while.'
        : translating
          ? 'Translating the page…'
          : 'Translated automatically, so some wording may not be perfect.'}
    </p>
  )
}

function LanguageMenu() {
  const { open, setOpen, ref } = usePopover()
  const { lang, translating } = useTools()
  const current = LANGUAGES.find((item) => item.code === lang)
  return (
    <div ref={ref} className="relative" data-no-read>
      <button
        type="button"
        data-trigger
        aria-label={`Language: ${current?.label ?? 'English'}. Change language`}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Language"
        onClick={() => setOpen(!open)}
        className={cn(iconButton, lang !== 'en' && 'border-primary/50 text-primary')}
      >
        {translating ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Languages aria-hidden className="size-4" />}
      </button>
      {open && (
        <div className={cn(panel, 'max-h-[min(26rem,calc(100dvh-6rem))] w-64 overflow-y-auto')}>
          <LanguageList onPick={() => setOpen(false)} />
          <TranslationNote />
        </div>
      )}
    </div>
  )
}

/** One-button read aloud: start, stop, then choose between resuming and starting over. */
export function ListenButton({ className }: { className?: string }) {
  const { reader, readerNote, readerSupported: supported } = useTools()
  const { open, setOpen, ref } = usePopover()

  useEffect(() => {
    if (reader !== 'stopped') setOpen(false)
  }, [reader, setOpen])

  if (!supported) return null

  const label =
    reader === 'reading'
      ? 'Stop reading aloud'
      : reader === 'stopped'
        ? 'Reading stopped. Choose how to continue'
        : 'Read this page aloud'

  function onClick() {
    const lang = getState().lang
    if (reader === 'idle') startReading(lang)
    else if (reader === 'reading') stopReading()
    else setOpen(!open)
  }

  return (
    <div ref={ref} className={cn('relative', className)} data-no-read>
      <button
        type="button"
        data-trigger
        aria-label={label}
        aria-expanded={reader === 'stopped' ? open : undefined}
        title={label}
        onClick={onClick}
        className={cn(iconButton, reader !== 'idle' && 'border-primary/60 bg-primary/10 text-primary')}
      >
        {reader === 'reading' ? <Square aria-hidden className="size-3.5 fill-current" /> : <Volume2 aria-hidden className="size-4" />}
      </button>
      <span role="status" className="sr-only">
        {reader === 'reading' ? 'Reading the page aloud.' : reader === 'stopped' ? 'Reading stopped.' : ''}
      </span>
      {open && reader === 'stopped' && (
        <div className={cn(panel, 'w-64 p-2')}>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              resumeReading(getState().lang)
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-foreground transition-colors hover:bg-secondary/70"
          >
            <Play aria-hidden className="size-4 text-primary" />
            Continue where I stopped
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              startReading(getState().lang)
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-foreground transition-colors hover:bg-secondary/70"
          >
            <RotateCcw aria-hidden className="size-4 text-primary" />
            Start from the beginning
          </button>
        </div>
      )}
      {readerNote && reader === 'idle' && (
        <div role="alert" className={cn(panel, 'w-72 p-3 text-xs leading-relaxed text-muted-foreground')}>
          {readerNote}
          <button type="button" onClick={() => setState({ readerNote: null })} className="mt-2 block text-primary underline underline-offset-4">
            Got it
          </button>
        </div>
      )}
    </div>
  )
}

/** The three controls for the desktop bar. */
export function PageToolsBar({ className }: { className?: string }) {
  return (
    <div className={cn('items-center gap-1.5', className)}>
      <LanguageMenu />
      <TextSizeMenu />
      <ListenButton />
    </div>
  )
}

/** Full-width version for the mobile menu. */
export function PageToolsPanel({ children }: { children?: ReactNode }) {
  const { lang } = useTools()
  return (
    <div className="border-b border-border/60 py-4" data-no-read>
      <p className="mb-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">Language</p>
      <label className="sr-only" htmlFor="mobile-language">
        Language
      </label>
      <select
        id="mobile-language"
        value={lang}
        onChange={(event) => chooseLanguage(event.target.value)}
        className="h-11 w-full rounded-xl border border-border bg-card px-3 text-base text-foreground"
      >
        {LANGUAGES.map((item) => (
          <option key={item.code} value={item.code} translate="no">
            {item.native}
            {item.code !== 'en' ? ` (${item.label})` : ''}
          </option>
        ))}
      </select>
      <TranslationNote />
      <p className="mb-2 mt-5 text-xs uppercase tracking-[0.14em] text-muted-foreground">Text size</p>
      <TextSizeControls />
      {children}
    </div>
  )
}
