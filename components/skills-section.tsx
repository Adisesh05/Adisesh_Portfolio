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
}

const meta: Record<string, GroupMeta> = {
  Languages: { icon: Braces },
  'AI/ML': { icon: BrainCircuit },
  Development: { icon: Layers },
  'Cloud/DevOps/Databases': { icon: CloudCog },
  'Testing & Tools': { icon: FlaskConical },
}

const fallbackMeta: GroupMeta = { icon: Layers }

// Same order as the résumé.
const order = ['Languages', 'AI/ML', 'Development', 'Cloud/DevOps/Databases', 'Testing & Tools']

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
      <div className="mx-auto max-w-5xl px-6 py-9 md:py-12">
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
              Languages, frameworks, and infrastructure behind the work.
            </p>
          </Reveal>
        </div>

        <Reveal delay={60}>
          <ul className="mt-10 divide-y divide-border/60 border-y border-border/60">
            {groups.map((group) => {
              const { icon: Icon } = meta[group.label] ?? fallbackMeta
              return (
                <li key={group.label} className="grid gap-4 py-6 md:grid-cols-[17rem_1fr] md:gap-10">
                  <div className="flex items-center gap-3.5 self-start">
                    <span
                      aria-hidden
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary"
                    >
                      <Icon className="size-5" strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[0.6875rem] uppercase tracking-[0.16em] text-foreground">{group.label}</h3>
                    </div>
                  </div>

                  <ul className="flex flex-wrap content-start gap-2 md:pt-[5px]">
                    {group.items.map((item) => (
                      <li key={item}>
                        <span className="inline-flex items-center rounded-lg border border-border/70 bg-card/40 px-2.5 py-1.5 font-mono text-[0.75rem] leading-none text-foreground/85 transition-colors duration-300 hover:border-primary/50 hover:bg-primary/15 hover:text-primary">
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
