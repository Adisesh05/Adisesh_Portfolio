'use client'

import Link from 'next/link'
import {
  ArrowUp,
  ArrowUpRight,
  Briefcase,
  CalendarCheck,
  ChevronDown,
  CircleAlert,
  Download,
  FileDown,
  FolderGit2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'
import { flushSync } from 'react-dom'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { AnswerText } from '@/components/chat/answer-text'
import { MiniCalendar } from '@/components/chat/mini-calendar'
import { JarvisOrb } from '@/components/chat/jarvis-orb'
import { OPEN_ASSISTANT_EVENT, type OpenAssistantDetail } from '@/components/open-assistant-button'
import type { AssistantLink } from '@/lib/assistant'
import { profile } from '@/lib/profile'
import { cn } from '@/lib/utils'

const suggestions = [
  { text: `Show me ${profile.name}'s projects`, icon: FolderGit2 },
  { text: `What's ${profile.name}'s experience?`, icon: Briefcase },
  { text: `Book a call with ${profile.name}`, icon: CalendarCheck },
  { text: `Download ${profile.name}'s résumé as a PDF`, icon: FileDown },
]

const VISIBLE_LINKS = 4

type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  text: string
  links?: AssistantLink[]
  download?: AssistantLink
  choices?: string[]
  days?: string[]
  failed?: boolean
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function isExternal(href: string) {
  return href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')
}

function LinkCard({ link, onNavigate }: { link: AssistantLink; onNavigate: () => void }) {
  const external = link.external || isExternal(link.href)
  const className =
    'group/link flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/45 px-3 py-2 text-left transition-all duration-300 hover:border-primary/45 hover:bg-background'
  const body = (
    <>
      <span className="min-w-0">
        <span className="block truncate text-xs font-medium leading-snug text-foreground transition-colors duration-300 group-hover/link:text-primary">
          {link.label}
        </span>
        {link.hint && (
          <span className="mt-0.5 block text-[0.6875rem] leading-snug text-muted-foreground">{link.hint}</span>
        )}
      </span>
      <ArrowUpRight
        aria-hidden
        className="size-3.5 shrink-0 text-muted-foreground transition-all duration-300 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5 group-hover/link:text-primary"
      />
    </>
  )

  if (external) {
    return (
      <a href={link.href} target="_blank" rel="noreferrer" className={className}>
        {body}
      </a>
    )
  }

  if (link.href.startsWith('#')) {
    return (
      <a href={link.href} onClick={onNavigate} className={className}>
        {body}
      </a>
    )
  }

  return (
    <Link href={link.href} onClick={onNavigate} className={className}>
      {body}
    </Link>
  )
}

function LinkList({ links, onNavigate }: { links: AssistantLink[]; onNavigate: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const hidden = links.length - VISIBLE_LINKS
  const visible = expanded || hidden <= 0 ? links : links.slice(0, VISIBLE_LINKS)

  return (
    <div className="flex flex-col gap-1.5">
      {visible.map((link, index) => (
        <LinkCard key={`${link.href}-${index}`} link={link} onNavigate={onNavigate} />
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 self-start rounded-full py-0.5 text-[0.6875rem] font-medium text-primary transition-colors hover:text-foreground"
        >
          {expanded ? 'Show fewer' : `Show ${hidden} more ${hidden === 1 ? 'link' : 'links'}`}
          <ChevronDown
            aria-hidden
            className={cn('size-3 transition-transform duration-300', expanded && 'rotate-180')}
          />
        </button>
      )}
    </div>
  )
}

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pending, setPending] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [failedMessage, setFailedMessage] = useState<string | null>(null)
  const [showHint, setShowHint] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const hintShown = useRef(false)
  const speakingTimer = useRef<number | undefined>(undefined)
  // Where a booking conversation has got to. Opaque to the browser; the server validates it every turn.
  const bookingRef = useRef<unknown>(null)
  // The language the visitor last wrote in, so button taps keep the conversation in that language.
  const chatLangRef = useRef<string | null>(null)

  const sendRef = useRef<(text: string) => void>(() => {})
  const pendingRef = useRef(pending)

  async function send(rawText: string) {
    const text = rawText.trim()
    if (!text || pendingRef.current) return
    setFailedMessage(null)
    setInput('')
    setSpeaking(false)
    setMessages((prev) => [...prev, { id: newId(), role: 'user', text }])
    setPending(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages
            .filter((message) => !message.failed)
            .slice(-6)
            .map((message) => ({ role: message.role, text: message.text.slice(0, 600) })),
          booking: bookingRef.current,
          chatLang: chatLangRef.current,
        }),
      })
      const data = (await response.json().catch(() => null)) as
        | { text?: string; links?: AssistantLink[]; download?: AssistantLink; choices?: string[]; days?: string[]; booking?: unknown; lang?: string | null; error?: string }
        | null
      if (!response.ok || !data?.text) throw new Error(data?.error ?? 'unavailable')
      bookingRef.current = data.booking ?? null
      chatLangRef.current = data.lang ?? null

      setMessages((prev) => [
        ...prev,
        { id: newId(), role: 'assistant', text: data.text!, links: data.links, download: data.download, choices: data.choices, days: data.days },
      ])
      setSpeaking(true)
      window.clearTimeout(speakingTimer.current)
      speakingTimer.current = window.setTimeout(() => setSpeaking(false), 1600)
    } catch (error) {
      const reason = error instanceof Error && error.message !== 'unavailable' ? error.message : null
      setFailedMessage(reason ? null : text)
      setMessages((prev) => [
        ...prev,
        { id: newId(), role: 'assistant', text: reason ?? 'The assistant could not answer just now.', failed: true },
      ])
    } finally {
      setPending(false)
    }
  }

  useEffect(() => {
    pendingRef.current = pending
    sendRef.current = (text: string) => {
      void send(text)
    }
  })

  useEffect(() => () => window.clearTimeout(speakingTimer.current), [])

  // Opening has to focus the box inside the same tap, or phones will not raise the keyboard.
  function openChat() {
    flushSync(() => setOpen(true))
    inputRef.current?.focus({ preventScroll: true })
  }
  const openChatRef = useRef(openChat)
  useEffect(() => {
    openChatRef.current = openChat
  })

  useEffect(() => {
    function handleOpen(event: Event) {
      const detail = (event as CustomEvent<OpenAssistantDetail>).detail
      const prompt = detail?.prompt?.trim()
      if (!prompt) {
        openChatRef.current()
        return
      }
      setOpen(true)
      if (pendingRef.current) setInput(prompt)
      else sendRef.current(prompt)
    }
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((value) => !value)
      } else if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    window.addEventListener(OPEN_ASSISTANT_EVENT, handleOpen)
    window.addEventListener('keydown', handleShortcut)
    return () => {
      window.removeEventListener(OPEN_ASSISTANT_EVENT, handleOpen)
      window.removeEventListener('keydown', handleShortcut)
    }
  }, [])

  useEffect(() => {
    if (open) {
      setShowHint(false)
      return
    }
    if (hintShown.current) return
    const id = window.setTimeout(() => {
      hintShown.current = true
      setShowHint(true)
    }, 2800)
    return () => window.clearTimeout(id)
  }, [open])

  useEffect(() => {
    if (!showHint) return
    const id = window.setTimeout(() => setShowHint(false), 9500)
    return () => window.clearTimeout(id)
  }, [showHint])

  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60)
    return () => window.clearTimeout(id)
  }, [open])

  // On a phone the chat fills the screen and follows the visible area, so the keyboard never covers the box.
  useEffect(() => {
    if (!open) return
    const vv = window.visualViewport
    const root = document.documentElement
    const small = window.matchMedia('(max-width: 639px), (max-height: 500px)')
    function fit() {
      if (!vv || !small.matches) {
        root.style.removeProperty('--vvh')
        root.style.removeProperty('--vvt')
        return
      }
      root.style.setProperty('--vvh', `${vv.height}px`)
      root.style.setProperty('--vvt', `${vv.offsetTop}px`)
    }
    fit()
    vv?.addEventListener('resize', fit)
    vv?.addEventListener('scroll', fit)
    small.addEventListener('change', fit)
    const body = document.body
    const previous = body.style.overflow
    if (small.matches) body.style.overflow = 'hidden'
    return () => {
      vv?.removeEventListener('resize', fit)
      vv?.removeEventListener('scroll', fit)
      small.removeEventListener('change', fit)
      root.style.removeProperty('--vvh')
      root.style.removeProperty('--vvt')
      body.style.overflow = previous
    }
  }, [open])

  const lastMessage = messages[messages.length - 1]
  const lastMessageId = lastMessage?.id
  const lastRole = lastMessage?.role
  const lastFailed = lastMessage?.failed ?? false

  // A new question scrolls to the bottom; a new answer scrolls to its own opening line so the
  // reader starts at the top of a long reply instead of at the link cards under it.
  useEffect(() => {
    const el = scrollRef.current
    if (!el || !open) return
    if (pending) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
      return
    }
    if (!lastMessageId) {
      el.scrollTo({ top: 0, behavior: 'auto' })
      return
    }
    if (lastRole === 'assistant' && !lastFailed) {
      const node = el.querySelector<HTMLElement>(`[data-message-id="${lastMessageId}"]`)
      if (node) {
        el.scrollTo({ top: Math.max(0, node.offsetTop - 10), behavior: 'smooth' })
        return
      }
    }
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [open, pending, lastMessageId, lastRole, lastFailed])

  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`
  }, [input, open])

  function submit() {
    if (pending || !input.trim()) return
    void send(input)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey) return
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submit()
  }

  const orbState = 'idle'
  const statusLabel = pending ? 'Thinking…' : "My master's assistant"

  return (
    <div
      data-no-read
      className={cn(
        'fixed bottom-4 right-4 flex flex-col items-end gap-3 sm:bottom-5 sm:right-5',
        // While closed the launcher stays under the sticky header (z-40) so the open mobile menu covers it.
        open ? 'z-50' : 'z-30',
      )}
    >
      {open && (
        <section
          role="dialog"
          aria-label={`Orby, the assistant for ${profile.name}`}
          className="animate-rise relative flex h-[min(40rem,calc(100vh-6.5rem))] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border max-sm:fixed max-sm:inset-x-0 max-sm:top-[var(--vvt,0px)] max-sm:h-[var(--vvh,100dvh)] max-sm:w-full max-sm:rounded-none max-sm:border-0 [@media(max-height:500px)]:fixed [@media(max-height:500px)]:inset-x-0 [@media(max-height:500px)]:top-[var(--vvt,0px)] [@media(max-height:500px)]:h-[var(--vvh,100dvh)] [@media(max-height:500px)]:w-full [@media(max-height:500px)]:rounded-none [@media(max-height:500px)]:border-0 border-primary/25 bg-card/95 shadow-[0_0_70px_-24px_var(--primary),0_30px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl"
        >
          <div
            aria-hidden
            className="hud-surface pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]"
          />

          <span aria-hidden className="pointer-events-none absolute left-2 top-2 z-20 size-4 rounded-tl-lg border-l border-t border-primary/50" />
          <span aria-hidden className="pointer-events-none absolute right-2 top-2 z-20 size-4 rounded-tr-lg border-r border-t border-primary/50" />
          <span aria-hidden className="pointer-events-none absolute bottom-2 left-2 z-20 size-4 rounded-bl-lg border-b border-l border-primary/50" />
          <span aria-hidden className="pointer-events-none absolute bottom-2 right-2 z-20 size-4 rounded-br-lg border-b border-r border-primary/50" />

          <div className="relative z-10 flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
            <div className="flex items-center gap-3">
              <JarvisOrb state={orbState} size={48} />
              <div>
                <p className="text-sm font-medium leading-none text-foreground">Orby</p>
                <p aria-live="polite" className="mt-1.5 flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
                  <span aria-hidden className="size-1.5 animate-pulse-dot rounded-full bg-primary" />
                  {statusLabel}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([])
                    bookingRef.current = null
                    chatLangRef.current = null
                    setFailedMessage(null)
                    setSpeaking(false)
                  }}
                  aria-label="Start a new conversation"
                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <RotateCcw aria-hidden className="size-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
          </div>

          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            className="relative z-10 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 text-sm leading-relaxed"
          >
            {messages.length === 0 && (
              <div className="flex flex-col items-center px-2 pb-2 pt-5 text-center">
                <JarvisOrb state="idle" size={96} />
                <p className="mt-5 font-serif text-xl text-foreground">Hi, I&apos;m Orby.</p>
                <p className="mt-2 max-w-[17rem] text-xs leading-relaxed text-muted-foreground">
                  I will be telling you about my master {profile.name}: his projects, experience and writing. I can pull up links, the résumé PDF, or book you a call with him.
                </p>
                <div className="mt-5 flex w-full flex-col gap-2">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={suggestion.text}
                      type="button"
                      disabled={pending}
                      onClick={() => void send(suggestion.text)}
                      style={{ animationDelay: `${120 + index * 70}ms` }}
                      className="animate-rise group flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/50 px-3.5 py-2.5 text-left text-xs text-muted-foreground transition-all duration-300 hover:border-primary/45 hover:bg-background hover:text-foreground disabled:opacity-50"
                    >
                      <span className="flex items-center gap-2.5">
                        <suggestion.icon aria-hidden className="size-3.5 text-primary" />
                        {suggestion.text}
                      </span>
                      <ArrowUp
                        aria-hidden
                        className="size-3.5 -rotate-45 text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) =>
              message.role === 'user' ? (
                <div
                  key={message.id}
                  data-message-id={message.id}
                  data-no-translate
                  className="animate-rise ml-10 rounded-2xl rounded-br-md border border-border/70 bg-secondary px-3.5 py-2.5 text-foreground shadow-[0_10px_24px_-18px_rgba(0,0,0,0.9)]"
                >
                  <p className="whitespace-pre-wrap">{message.text}</p>
                </div>
              ) : (
                <div
                  key={message.id}
                  data-message-id={message.id}
                  data-no-translate
                  className="animate-rise flex items-start gap-2.5"
                >
                  <JarvisOrb state="idle" size={24} className="mt-0.5" />
                  <div className="min-w-0 flex-1 space-y-2.5">
                    {message.failed ? (
                      <p
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 px-3 py-2.5 text-xs leading-relaxed text-destructive"
                      >
                        <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                        <span>
                          {message.text}
                          {failedMessage && (
                            <button
                              type="button"
                              onClick={() => void send(failedMessage)}
                              className="ml-1 font-medium underline underline-offset-2 hover:text-foreground"
                            >
                              Try again
                            </button>
                          )}
                        </span>
                      </p>
                    ) : (
                      <AnswerText text={message.text} />
                    )}

                    {message.links && message.links.length > 0 && (
                      <LinkList links={message.links} onNavigate={() => setOpen(false)} />
                    )}

                    {message.days && message.days.length > 0 && message.id === messages[messages.length - 1]?.id && !pending && (
                      <MiniCalendar days={message.days} onPick={(label) => void send(label)} />
                    )}

                    {message.choices && message.choices.length > 0 && message.id === messages[messages.length - 1]?.id && !pending && (
                      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick replies">
                        {message.choices.map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => void send(choice)}
                            className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
                          >
                            {choice}
                          </button>
                        ))}
                      </div>
                    )}

                    {message.download && (
                      <a
                        href={message.download.href}
                        download
                        className="btn-sheen inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-[0_0_26px_-12px_var(--primary)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary/90"
                      >
                        <Download aria-hidden className="size-3.5" />
                        {message.download.label}
                        {message.download.hint && (
                          <span className="font-normal text-primary-foreground/70">· {message.download.hint}</span>
                        )}
                      </a>
                    )}
                  </div>
                </div>
              ),
            )}

            {pending && (
              <div className="animate-rise flex items-center gap-2.5 px-1" role="status">
                <JarvisOrb state="thinking" size={24} className="mt-0.5" />
                <span className="sr-only">Orby is thinking</span>
                <span aria-hidden className="flex items-center gap-1.5 rounded-2xl border border-border/60 bg-background/50 px-3.5 py-2.5">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="size-1.5 animate-bounce rounded-full bg-primary/80"
                      style={{ animationDelay: `${dot * 140}ms`, animationDuration: '1s' }}
                    />
                  ))}
                </span>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="relative z-10 border-t border-border/70 bg-background/40 px-4 py-3.5 backdrop-blur">
            <label htmlFor="assistant-input" className="sr-only">
              Message Orby
            </label>
            <div className="flex items-end gap-2 rounded-2xl border border-input bg-background/80 px-3 py-2 transition-all duration-300 focus-within:border-primary/60 focus-within:shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_35%,transparent),0_0_24px_-10px_var(--primary)]">
              <textarea
                id="assistant-input"
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Orby anything, or book a call…"
                className="max-h-24 min-h-5 flex-1 resize-none bg-transparent py-1 text-base text-foreground sm:text-sm outline-none placeholder:text-muted-foreground/60"
              />
              <button
                type="submit"
                disabled={pending || input.trim().length === 0}
                aria-label="Send message"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_18px_-4px_var(--primary)] transition-all duration-300 hover:scale-105 hover:bg-primary/90 disabled:scale-100 disabled:bg-secondary disabled:text-muted-foreground disabled:shadow-none"
              >
                <ArrowUp aria-hidden className="size-4" />
              </button>
            </div>
          </form>
        </section>
      )}

      {!open && (
        <div className="flex items-end gap-2.5">
          {showHint && (
            <div role="complementary" aria-label="Assistant hint" className="animate-rise mb-1 hidden items-center gap-2 rounded-2xl rounded-br-sm border border-primary/25 bg-card/95 px-3.5 py-2.5 text-xs text-foreground shadow-xl backdrop-blur md:flex">
              <Sparkles aria-hidden className="size-3.5 shrink-0 text-primary" />
              <span>Ask about projects or book a call</span>
              <button
                type="button"
                onClick={() => setShowHint(false)}
                aria-label="Dismiss assistant hint"
                className="ml-1 flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X aria-hidden className="size-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={openChat}
            aria-haspopup="dialog"
            data-launcher
            className="group relative inline-flex h-14 items-center justify-center gap-3 rounded-full border border-primary/35 bg-card/95 p-1.5 shadow-[0_0_40px_-14px_var(--primary),0_18px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/60 sm:justify-start sm:pr-4"
          >
            <JarvisOrb state="idle" size={48} />
            <span className="sr-only sm:hidden">Ask Orby</span>
            {/* On phones the label would cover a third of the screen, so the launcher is just the orb. */}
            <span className="hidden flex-col items-start pr-1 text-left leading-none sm:flex">
              <span className="text-sm font-medium text-foreground">Ask Orby</span>
              <span className="mt-1 flex items-center gap-1.5 text-[0.625rem] uppercase tracking-[0.16em] text-muted-foreground">
                <Sparkles aria-hidden className="size-2.5 text-primary" />
                AI assistant
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
