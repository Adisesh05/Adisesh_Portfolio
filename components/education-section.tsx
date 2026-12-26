import { BadgeCheck, GraduationCap } from 'lucide-react'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { SpotlightCard } from '@/components/spotlight-card'
import { profile, type Certification, type Education } from '@/lib/profile'

function EducationCard({ entry }: { entry: Education }) {
  return (
    <SpotlightCard tilt={false} className="h-full rounded-2xl">
      <article className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card/40 p-6 transition-all duration-300 hover:border-primary/35 hover:bg-card/70 hover:shadow-[0_28px_56px_-34px_var(--primary)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
              <GraduationCap aria-hidden className="size-5" strokeWidth={1.6} />
            </span>
            <div>
              <h3 className="font-serif text-2xl leading-tight tracking-[-0.01em] text-foreground transition-colors duration-300 group-hover:text-primary sm:text-3xl">
                {entry.degree}
              </h3>
              <p className="mt-1.5 text-sm font-medium text-foreground/85">{entry.field}</p>
              <p className="mt-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                {entry.institution}
              </p>
            </div>
          </div>
          <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{entry.period}</span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-border/60 pt-5">
          {entry.note ? (
            <p className="min-w-0 flex-1 basis-80 text-sm leading-relaxed text-muted-foreground">{entry.note}</p>
          ) : (
            <span aria-hidden />
          )}
          <p className="flex shrink-0 items-baseline gap-2 text-muted-foreground">
            <span className="text-xs uppercase tracking-[0.16em]">CGPA</span>
            <span className="font-serif text-4xl leading-none text-primary">{entry.cgpa}</span>
            <span className="text-base">/ {entry.cgpaMax}</span>
          </p>
        </div>
      </article>
    </SpotlightCard>
  )
}

function CertificationCard({ cert, index }: { cert: Certification; index: number }) {
  return (
    <Reveal delay={index * 50} className="h-full">
      <article className="group flex h-full items-center gap-3 rounded-xl border border-border/70 bg-card/40 px-4 py-3 transition-colors duration-300 hover:border-primary/35 hover:bg-card/70">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
          <BadgeCheck aria-hidden className="size-4" strokeWidth={1.6} />
        </span>
        <div className="min-w-0">
          <h4 className="text-balance text-[13px] font-medium leading-snug text-foreground">{cert.name}</h4>
          {cert.issuer && <p className="mt-0.5 text-xs text-muted-foreground">{cert.issuer}</p>}
        </div>
      </article>
    </Reveal>
  )
}

export function EducationSection() {
  return (
    <section id="education" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-14 md:py-20">
        <Reveal>
          <SectionLabel>Education</SectionLabel>
        </Reveal>

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.05fr] md:items-end">
          <Reveal>
            <h2 className="text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
              The <em>basics</em> I build on.
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:justify-self-end">
              A CS degree with an AI &amp; ML specialisation, and the certifications I picked up along the way.
            </p>
          </Reveal>
        </div>

        <div className="mt-10">
          {profile.education.map((entry, index) => (
            <Reveal key={`${entry.degree}-${entry.institution}`} delay={index * 90}>
              <EducationCard entry={entry} />
            </Reveal>
          ))}
        </div>

        <div className="mt-10 flex items-end justify-between gap-4">
          <Reveal>
            <h3 className="font-serif text-2xl leading-tight tracking-[-0.01em] text-foreground">
              Certifications
            </h3>
          </Reveal>
          <Reveal delay={60}>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              {profile.certifications.length} credentials
            </p>
          </Reveal>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {profile.certifications.map((cert, index) => (
            <CertificationCard key={cert.name} cert={cert} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
