import type { CSSProperties } from 'react'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { profile } from '@/lib/profile'

export function ProfileSection() {
  return (
    <section id="profile" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-9 md:py-12">
        <Reveal>
          <SectionLabel>Profile</SectionLabel>
        </Reveal>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <Reveal>
              <h2 className="text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
                Making model behaviour <em>measurable</em>, then shipping it.
              </h2>
            </Reveal>

            <Reveal delay={80} className="mt-6 space-y-4 text-justify text-[0.9375rem] leading-relaxed text-muted-foreground [hyphens:auto]">
              {profile.bio.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </Reveal>
          </div>

          <Reveal delay={140}>
            <ul className="divide-y divide-border/70 border-y border-border/70">
              {profile.focus.map((item, index) => (
                <li
                  key={item.title}
                  style={{ '--stagger': `${index * 70}ms` } as CSSProperties}
                  className="stagger-item group relative grid gap-1.5 py-5 pl-4 transition-colors duration-300 hover:bg-card/30 sm:grid-cols-[11rem_1fr] sm:gap-6 sm:pl-5"
                >
                  <span
                    aria-hidden
                    className="absolute left-0 top-0 h-full w-0.5 origin-top scale-y-0 bg-primary transition-transform duration-500 ease-out group-hover:scale-y-100"
                  />
                  <h3 className="text-[0.9375rem] font-medium text-foreground transition-colors duration-300 group-hover:text-primary">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground transition-colors duration-300 group-hover:text-foreground/80">
                    {item.description}
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
