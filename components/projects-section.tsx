import { ProjectsRail } from '@/components/projects-rail'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'

export function ProjectsSection() {
  return (
    <section id="work" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-14 md:py-20">
        <Reveal>
          <SectionLabel>Projects</SectionLabel>
        </Reveal>

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.05fr] md:items-end">
          <Reveal>
            <h2 className="text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
              Things I&apos;ve <em>actually built</em>.
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:justify-self-end">
              Two live platforms and two national-hackathon builds that I designed and shipped.
            </p>
          </Reveal>
        </div>

        <ProjectsRail />
      </div>
    </section>
  )
}
