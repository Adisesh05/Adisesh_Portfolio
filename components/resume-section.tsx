import Image from 'next/image'
import { blurFor } from '@/lib/blur-data'
import { Download, ExternalLink } from 'lucide-react'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { profile } from '@/lib/profile'

export function ResumeSection() {
  return (
    <section id="resume" data-no-translate className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-9 md:py-12">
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
                className="hidden h-[30rem] w-full lg:block"
                loading="lazy"
              />
              {/* Phones and tablets cannot show a PDF inside a page, so they get the first page as an image. */}
              <div
                tabIndex={0}
                role="region"
                aria-label={`${profile.resume.title} preview, scrollable`}
                className="h-[26rem] overflow-y-auto bg-white sm:h-[30rem] lg:hidden"
              >
                <Image
                  src="/resumes/resume-preview.jpg"
                  alt={`${profile.resume.title}, page 1`}
                  width={1430}
                  height={2022}
                  sizes="(min-width: 1024px) 0px, 100vw"
                  placeholder={blurFor("/resumes/resume-preview.jpg") ? 'blur' : 'empty'}
                  blurDataURL={blurFor("/resumes/resume-preview.jpg")}
                  className="h-auto w-full"
                />
              </div>
            </div>
            <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>Scroll inside the preview to read the full page.</span>
              <a
                href={profile.resume.file}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-9 items-center gap-1 text-foreground/85 underline decoration-border underline-offset-4 transition-colors hover:text-primary"
              >
                Open full PDF
                <ExternalLink aria-hidden className="size-3" />
              </a>
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
