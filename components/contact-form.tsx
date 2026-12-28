'use client'

import { Check, CircleAlert, LoaderCircle, Send } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type FieldName = 'name' | 'email' | 'subject' | 'message'

const inputClass =
  'w-full rounded-none border-0 border-b border-input bg-transparent px-0 py-2.5 text-[0.9375rem] text-foreground placeholder:text-muted-foreground/50 outline-none transition-colors focus:border-primary aria-invalid:border-destructive'

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs text-muted-foreground">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 flex items-center gap-1.5 text-xs text-destructive">
          <CircleAlert aria-hidden className="size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

export function ContactForm({ embedded = false }: { embedded?: boolean }) {
  const [sending, setSending] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<{ name: string; email: string } | null>(null)
  const sentRef = useRef<HTMLDivElement>(null)

  // The form collapses into a shorter confirmation, so the browser's scroll position would
  // otherwise leave the reader partway down the panel.
  useEffect(() => {
    if (!sentTo) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    sentRef.current?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  }, [sentTo])

  function handleFieldInput(event: FormEvent<HTMLFormElement>) {
    const field = (event.target as HTMLInputElement).name as FieldName
    setFormError(null)
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return

    const form = event.currentTarget
    const data = new FormData(form)
    const payload = {
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      subject: String(data.get('subject') ?? ''),
      message: String(data.get('message') ?? ''),
      website: String(data.get('website') ?? ''),
    }

    setSending(true)
    setFormError(null)
    setFieldErrors({})

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = (await response.json().catch(() => ({}))) as {
        error?: string
        fieldErrors?: Partial<Record<FieldName, string>>
      }

      if (!response.ok) {
        setFieldErrors(result.fieldErrors ?? {})
        setFormError(result.error ?? 'Something went wrong while sending. Please try again.')
        setSending(false)
        return
      }

      setSentTo({ name: payload.name.trim(), email: payload.email.trim() })
      setSending(false)
      form.reset()
    } catch {
      setFormError('Network error. Check your connection and try again.')
      setSending(false)
    }
  }

  const cardClass = embedded ? '' : 'rounded-2xl border border-border/80 bg-card/50 p-6 sm:p-8'

  if (sentTo) {
    return (
      <div
        ref={sentRef}
        className={cn(
          'flex flex-col justify-center',
          embedded ? 'min-h-[20rem] px-1' : 'min-h-[22rem] rounded-2xl border border-primary/25 bg-card/60 p-8',
        )}
      >
        <span className="flex size-11 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary">
          <Check aria-hidden className="size-5" />
        </span>
        <h3 className="mt-6 font-serif text-2xl tracking-[-0.01em] text-foreground">Message sent</h3>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
          Thanks {sentTo.name.split(' ')[0]}. Your note is saved and I&apos;ll reply to{' '}
          <span className="text-foreground">{sentTo.email}</span> within two business days.
        </p>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="mt-8 inline-flex h-10 w-fit items-center justify-center rounded-full border border-border px-5 text-sm text-foreground transition-colors hover:border-primary/40 hover:text-primary"
        >
          Send another
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} onInput={handleFieldInput} noValidate className={cardClass}>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="name" label="Name" error={fieldErrors.name}>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            className={inputClass}
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={fieldErrors.name ? 'name-error' : undefined}
          />
        </Field>

        <Field id="email" label="Email" error={fieldErrors.email}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            className={inputClass}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? 'email-error' : undefined}
          />
        </Field>
      </div>

      <div className="mt-6">
        <Field id="subject" label="Subject" error={fieldErrors.subject}>
          <input
            id="subject"
            name="subject"
            type="text"
            placeholder="Role, project, or question"
            className={inputClass}
            aria-invalid={fieldErrors.subject ? true : undefined}
            aria-describedby={fieldErrors.subject ? 'subject-error' : undefined}
          />
        </Field>
      </div>

      <div className="mt-6">
        <Field id="message" label="Message" error={fieldErrors.message}>
          <textarea
            id="message"
            name="message"
            rows={5}
            placeholder="A little context about what you need…"
            className={`${inputClass} resize-y leading-relaxed`}
            aria-invalid={fieldErrors.message ? true : undefined}
            aria-describedby={fieldErrors.message ? 'message-error' : undefined}
          />
        </Field>
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {formError && (
        <p
          role="alert"
          className="mt-6 flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 px-3.5 py-3 text-sm leading-relaxed text-destructive"
        >
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {formError}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={sending}
          className="btn-sheen inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending ? (
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
          ) : (
            <Send aria-hidden className="size-4" />
          )}
          {sending ? 'Sending…' : 'Send message'}
        </button>
        <p className="text-xs text-muted-foreground">Replies within two business days</p>
      </div>
    </form>
  )
}
