import { CardCarousel } from '@/components/card-carousel'
import { HighlightsList } from '@/components/highlights-list'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { SpotlightCard } from '@/components/spotlight-card'
import { profile } from '@/lib/profile'

export function ExperienceSection() {
  return (
    <section id="experience" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-14 md:py-20">
        <Reveal>
          <SectionLabel>Experience</SectionLabel>
        </Reveal>

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.05fr] md:items-end">
          <Reveal>
            <h2 className="text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
              Where I&apos;ve <em>worked</em>.
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:justify-self-end">
              Three internships across applied AI, AI-driven automation, and full-stack products. In each one I owned a
              piece of the work I could measure.
            </p>
          </Reveal>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {profile.experience.map((role, index) => (
            <Reveal key={`${role.company}-${role.role}`} delay={index * 80} className="h-full">
              <SpotlightCard tilt={false} className="group h-full rounded-2xl">
                <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card/40 transition-all duration-300 group-hover:border-primary/35 group-hover:bg-card/70 group-hover:shadow-[0_28px_56px_-34px_var(--primary)]">
                  {role.images.length > 0 ? (
                    <CardCarousel images={role.images} label={role.company} aspect="aspect-[16/10]" />
                  ) : (
                    <div className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-secondary/40">
                      <div aria-hidden className="absolute -left-10 top-1/4 size-56 rounded-full bg-primary/10 blur-3xl" />
                      <span aria-hidden className="relative font-serif text-6xl italic tracking-[-0.02em] text-primary/70">
                        {role.company.split(' ')[0]}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-balance font-serif text-2xl leading-tight tracking-[-0.01em] text-foreground transition-colors duration-300 group-hover:text-primary">
                      {role.company}
                    </h3>
                    <p className="mt-1.5 text-sm font-medium text-foreground/85">{role.role}</p>
                    <p className="mt-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                      {role.period}
                    </p>
                    <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-muted-foreground transition-colors duration-300 group-hover:text-foreground/80">
                      {role.summary}
                    </p>

                    <HighlightsList items={role.highlights} />

                    <ul className="mt-auto flex flex-wrap gap-1.5 pt-6">
                      {role.stack.map((tool) => (
                        <li
                          key={tool}
                          className="rounded-md border border-border/80 px-2 py-1 font-mono text-[11px] leading-none text-muted-foreground transition-colors duration-300 group-hover:border-primary/30 group-hover:text-foreground/80"
                        >
                          {tool}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
