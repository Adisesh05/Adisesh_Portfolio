import { Sparkles } from 'lucide-react'
import { JarvisOrb } from '@/components/chat/jarvis-orb'
import { OpenAssistantButton } from '@/components/open-assistant-button'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { profile } from '@/lib/profile'

const prompts = [
  `What does ${profile.name} work on?`,
  'Book a call with Adisesh',
  'Show me a recent project',
  'Download the résumé as a PDF',
]

const telemetry = ['Answers from this site', 'Books calls with me', 'Project links + résumé PDF']

export function AiConcierge() {
  return (
    <section id="ask" className="relative scroll-mt-16 overflow-hidden border-t border-border/60">
      <div
        aria-hidden
        className="hud-surface pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]"
      />
      <div aria-hidden className="hud-scan opacity-70" />

      <div className="relative mx-auto grid max-w-5xl items-center gap-8 px-6 py-9 md:py-11 lg:grid-cols-[auto_1fr] lg:gap-14 lg:py-12">
        <Reveal className="mx-auto">
          <div className="relative flex flex-col items-center gap-6">
            <div className="animate-float">
              <JarvisOrb state="idle" size={236} />
            </div>
            <div className="flex items-center gap-2 rounded-full border border-primary/30 bg-background/70 px-3.5 py-1.5 text-[0.6875rem] uppercase tracking-[0.18em] text-primary backdrop-blur">
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
              AI concierge
            </div>
            <ul className="flex flex-wrap justify-center gap-2">
              {telemetry.map((item) => (
                <li
                  key={item}
                  className="rounded-full border border-border/80 bg-card/60 px-2.5 py-1 text-[0.6875rem] text-muted-foreground"
                >
                  {item}
                </li>
              ))}
            </ul>
            <p className="text-[0.6875rem] text-muted-foreground/80">
              Click the orb to see it play.
            </p>
          </div>
        </Reveal>

        <div>
          <Reveal>
            <SectionLabel>Ask AI</SectionLabel>
          </Reveal>
          <Reveal delay={60}>
            <h2 className="mt-6 max-w-xl text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
              Questions about my work? <em className="text-primary">Ask Orby.</em>
            </h2>
          </Reveal>
          <Reveal delay={120}>
            <p className="mt-5 max-w-lg text-[0.9375rem] leading-relaxed text-muted-foreground">
              Orby answers from this page and my essays, and it can book a call with me right in the chat. Pick a day and time and you get a Google Meet link by email.
            </p>
          </Reveal>

          <Reveal delay={180}>
            <div className="mt-8 flex flex-wrap gap-2.5">
              {prompts.map((prompt) => (
                <OpenAssistantButton
                  key={prompt}
                  prompt={prompt}
                  ariaLabel={`Ask the assistant: ${prompt}`}
                  className="group inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-2 text-xs text-muted-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/45 hover:text-foreground"
                >
                  <Sparkles aria-hidden className="size-3.5 text-primary transition-transform duration-300 group-hover:scale-110" />
                  {prompt}
                </OpenAssistantButton>
              ))}
            </div>
          </Reveal>

          <Reveal delay={240}>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <OpenAssistantButton
                ariaLabel="Open the AI assistant"
                className="btn-sheen group inline-flex h-12 items-center gap-2.5 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-[0_0_36px_-12px_var(--primary)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary/90"
              >
                <Sparkles aria-hidden className="size-4 transition-transform duration-300 group-hover:scale-110" />
                Open the assistant
              </OpenAssistantButton>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
