import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { OpenAssistantButton } from '@/components/open-assistant-button'
import { profile } from '@/lib/profile'

export default function NotFound() {
  return (
    <main id="main" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(560px circle at 50% 0%, color-mix(in oklab, var(--primary) 10%, transparent), transparent 70%)',
        }}
      />

      <div className="relative mx-auto flex min-h-[calc(100vh-9rem)] max-w-lg flex-col items-center justify-center px-6 py-24 text-center">
        <p className="font-serif text-7xl italic leading-none text-primary">404</p>
        <h1 className="mt-8 text-balance font-serif text-3xl leading-tight tracking-[-0.01em] text-foreground sm:text-4xl">
          This page doesn&apos;t exist.
        </h1>
        <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
          The link you followed doesn&apos;t lead anywhere on {profile.name}&apos;s site. Head back to the profile, or ask the
          assistant where to find what you need.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Back to profile
          </Link>
          <OpenAssistantButton className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm text-foreground transition-colors hover:border-primary/40 hover:text-primary">
            Ask the assistant
          </OpenAssistantButton>
        </div>
      </div>
    </main>
  )
}
