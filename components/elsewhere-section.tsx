import type { CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { SocialIcon } from '@/components/social-icon'
import { profile } from '@/lib/profile'

export function ElsewhereSection() {
  return (
    <section id="elsewhere" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-9 md:py-12">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div>
            <Reveal>
              <SectionLabel>Elsewhere</SectionLabel>
            </Reveal>
            <Reveal delay={60}>
              <h2 className="mt-6 text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
                Links, code, and <em>everything else</em>.
              </h2>
            </Reveal>
            <Reveal delay={120}>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                My code and the quickest ways to reach me.
              </p>
            </Reveal>
          </div>

          <Reveal delay={80}>
            <ul className="divide-y divide-border/70 border-y border-border/70">
              {profile.socials.map((social, index) => (
                <li
                  key={social.label}
                  style={{ '--stagger': `${index * 60}ms` } as CSSProperties}
                  className="stagger-item"
                >
                  <a
                    href={social.href}
                    {...(social.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
                    className="group relative -mx-2 flex items-center justify-between gap-4 overflow-hidden rounded-lg px-2 py-4"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-0 -translate-x-full bg-gradient-to-r from-primary/10 via-primary/[0.04] to-transparent transition-transform duration-500 ease-out group-hover:translate-x-0"
                    />
                    <span className="relative flex items-center gap-3.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-card/60 text-primary">
                        <SocialIcon label={social.label} className="size-4" />
                      </span>
                      <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <span className="text-[0.9375rem] font-medium text-foreground transition-colors duration-300 group-hover:text-primary">
                        {social.label}
                      </span>
                      <span className="text-sm text-muted-foreground transition-colors duration-300 group-hover:text-foreground/80">
                        {social.handle}
                      </span>
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden
                      className="relative size-4 shrink-0 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
