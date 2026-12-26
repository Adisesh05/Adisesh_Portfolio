'use client'

import { BadgeCheck, BookOpen, Mic, Terminal, Trophy, type LucideIcon } from 'lucide-react'
import { Reveal } from '@/components/reveal'
import { SpotlightCard } from '@/components/spotlight-card'
import { profile } from '@/lib/profile'
import { cn } from '@/lib/utils'

const kindStyles: Record<string, { icon: LucideIcon; badge: string }> = {
  Award: { icon: Trophy, badge: 'border-accent/50 text-accent' },
  Publication: { icon: BookOpen, badge: 'border-primary/45 text-primary' },
  Certification: { icon: BadgeCheck, badge: 'border-border text-foreground/80' },
  Talk: { icon: Mic, badge: 'border-primary/30 text-primary/90' },
  Milestone: { icon: Terminal, badge: 'border-primary/35 text-primary/90' },
}

const fallbackStyle = { icon: Trophy, badge: 'border-border text-muted-foreground' }

type Item = (typeof profile.achievements)[number]

function AchievementCard({ item }: { item: Item }) {
  const style = kindStyles[item.kind] ?? fallbackStyle
  const Icon = style.icon
  return (
    <li className="w-[18.5rem] shrink-0 sm:w-[21rem]">
      <SpotlightCard tilt={false} className="group h-full rounded-2xl">
        <article className="flex h-full flex-col rounded-2xl border border-border/70 bg-card/40 p-6 transition-all duration-300 group-hover:border-primary/35 group-hover:bg-card/70 group-hover:shadow-[0_28px_56px_-34px_var(--primary)]">
          <div className="flex items-start justify-between gap-4">
            <span className="flex size-10 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
              <Icon aria-hidden className="size-5" strokeWidth={1.6} />
            </span>
            <span className={cn('rounded-full border px-2.5 py-0.5 text-[11px]', style.badge)}>{item.kind}</span>
          </div>
          <span className="mt-6 font-serif text-2xl italic text-muted-foreground transition-colors duration-300 group-hover:text-primary">
            {item.year}
          </span>
          <h3 className="mt-2 text-balance text-base font-medium leading-snug tracking-[-0.01em] text-foreground">
            {item.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground transition-colors duration-300 group-hover:text-foreground/80">
            {item.detail}
          </p>
        </article>
      </SpotlightCard>
    </li>
  )
}

export function AchievementsRail() {
  const items = profile.achievements
  return (
    <Reveal delay={120} className="mt-10">
      <div className="marquee-viewport -mx-4 px-4 [mask-image:linear-gradient(to_right,transparent,#000_4%,#000_96%,transparent)]">
        <div className="marquee-track">
          <ol aria-label="Achievements" tabIndex={0} className="flex shrink-0 gap-6 pr-6">
            {items.map((item) => (
              <AchievementCard key={`${item.year}-${item.title}`} item={item} />
            ))}
          </ol>
          <ol aria-hidden className="marquee-dup flex shrink-0 gap-6 pr-6">
            {items.map((item) => (
              <AchievementCard key={`dup-${item.year}-${item.title}`} item={item} />
            ))}
          </ol>
        </div>
      </div>
    </Reveal>
  )
}
