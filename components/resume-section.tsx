import { Download } from 'lucide-react'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { profile } from '@/lib/profile'

export function ResumeSection() {
  return (
    <section id="resume" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-14 md:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <Reveal>
              <SectionLabel>Résumé</SectionLabel>
            </Reveal>
            <Reveal delay={60}>
              <h2 className="mt-6 text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
                The <em>short version</em>, on one page.
              </h2>
            </Reveal>
            <Reveal delay={120}>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                {profile.resume.description}
              </p>
              <p className="mt-2 text-xs text-muted-foreground/80">{profile.resume.meta}</p>
              <a
                href={profile.resume.file}
                download
                className="btn-sheen mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Download aria-hidden className="size-4" />
                Download PDF
              </a>
            </Reveal>
          </div>

          <Reveal delay={100}>
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              {/* A short, scrollable window onto the PDF: scroll inside it to read the rest. */}
              <iframe
                src={`${profile.resume.file}#view=FitH&toolbar=0&navpanes=0`}
                title={`${profile.resume.title} preview`}
                className="h-[26rem] w-full sm:h-[30rem]"
                loading="lazy"
              />
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">Scroll inside the preview to read the full page.</p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
