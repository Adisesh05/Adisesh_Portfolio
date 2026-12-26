import { AchievementsRail } from '@/components/achievements-rail'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'

export function AchievementsSection() {
  return (
    <section id="achievements" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-14 md:py-20">
        <Reveal>
          <SectionLabel>Achievements</SectionLabel>
        </Reveal>

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.05fr] md:items-end">
          <Reveal>
            <h2 className="text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
              Hackathon wins, and the <em>practice</em> behind them.
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:justify-self-end">
              Two national-level first prizes, plus the problem-solving practice that sits behind them.
            </p>
          </Reveal>
        </div>

        <AchievementsRail />
      </div>
    </section>
  )
}
