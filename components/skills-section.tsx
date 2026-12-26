import {
  Braces,
  BrainCircuit,
  CloudCog,
  FlaskConical,
  Layers,
  type LucideIcon,
} from 'lucide-react'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { profile, type SkillGroup } from '@/lib/profile'

type GroupMeta = {
  icon: LucideIcon
  blurb: string
}

const meta: Record<string, GroupMeta> = {
  'AI & ML': {
    icon: BrainCircuit,
    blurb: 'Where most of my work happens: models, agents, and retrieval.',
  },
  'Cloud, DevOps & Data': {
    icon: CloudCog,
    blurb: 'Where the systems run, and where their data lives.',
  },
  Languages: {
    icon: Braces,
    blurb: 'What everything gets written in.',
  },
  Development: {
    icon: Layers,
    blurb: 'APIs, interfaces, and the streams between them.',
  },
  'Testing & Tooling': {
    icon: FlaskConical,
    blurb: 'How the work stays trustworthy once it ships.',
  },
}

const fallbackMeta: GroupMeta = {
  icon: Layers,
  blurb: 'Tools I reach for regularly.',
}

const order = ['AI & ML', 'Cloud, DevOps & Data', 'Languages', 'Development', 'Testing & Tooling']

function orderedGroups(groups: SkillGroup[]) {
  const rank = (label: string) => {
    const index = order.indexOf(label)
    return index === -1 ? order.length : index
  }
  return [...groups].sort((a, b) => rank(a.label) - rank(b.label))
}

export function SkillsSection() {
  const groups = orderedGroups(profile.skills)

  return (
    <section id="skills" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-14 md:py-20">
        <Reveal>
          <SectionLabel>Skills</SectionLabel>
        </Reveal>

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.05fr] md:items-end">
          <Reveal>
            <h2 className="text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
              My stack, grouped the way I <em>use</em> it.
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:justify-self-end">
              From models down to deployment and tooling: the languages, frameworks, and infrastructure
              behind the work on this page.
            </p>
          </Reveal>
        </div>

        <Reveal delay={60}>
          <ul className="mt-10 divide-y divide-border/60 border-y border-border/60">
            {groups.map((group) => {
              const { icon: Icon, blurb } = meta[group.label] ?? fallbackMeta
              return (
                <li key={group.label} className="grid gap-4 py-6 md:grid-cols-[17rem_1fr] md:gap-10">
                  <div className="flex items-start gap-3.5">
                    <span
                      aria-hidden
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary"
                    >
                      <Icon className="size-5" strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[11px] uppercase tracking-[0.16em] text-foreground">{group.label}</h3>
                      <p className="mt-1.5 text-sm leading-snug text-muted-foreground">{blurb}</p>
                    </div>
                  </div>

                  <ul className="flex flex-wrap content-start gap-2 md:pt-0.5">
                    {group.items.map((item) => (
                      <li key={item}>
                        <span className="inline-flex items-center rounded-lg border border-border/70 bg-card/40 px-2.5 py-1.5 font-mono text-[12px] leading-none text-foreground/85 transition-colors duration-300 hover:border-primary/50 hover:bg-primary/15 hover:text-primary">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              )
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
