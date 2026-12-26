import { Parallax } from '@/components/parallax'
import { Reveal } from '@/components/reveal'
import { profile } from '@/lib/profile'

export function QuoteBand() {
  return (
    <section aria-label="A note to keep in mind" className="relative overflow-hidden border-t border-border/60">
      <Parallax speed={0.12} className="absolute left-1/2 top-[10%] -translate-x-1/2">
        <div className="size-80 rounded-full bg-primary/6 blur-3xl" />
      </Parallax>
      <div className="relative mx-auto max-w-5xl px-6 py-12 text-center md:py-16">
        <Reveal>
          <span
            aria-hidden
            className="block select-none font-serif text-[5rem] leading-[0.5] text-primary/30 sm:text-[6rem]"
          >
            &ldquo;
          </span>
          <blockquote className="mx-auto -mt-1 max-w-[42rem] text-balance font-serif text-[1.7rem] leading-[1.35] tracking-[-0.01em] text-muted-foreground sm:text-[2rem] md:text-[2.4rem]">
            <p>
              {profile.quote.lead}{' '}
              <span className="italic text-primary">{profile.quote.emphasis}</span> {profile.quote.close}
            </p>
            <footer className="mt-8 flex items-center justify-center gap-3 font-sans text-sm tracking-normal text-foreground/80">
              <span aria-hidden className="h-px w-8 bg-primary/60" />
              <cite className="not-italic">Adisesh Rao</cite>
              <span aria-hidden className="h-px w-8 bg-primary/60" />
            </footer>
          </blockquote>
        </Reveal>
      </div>
    </section>
  )
}
