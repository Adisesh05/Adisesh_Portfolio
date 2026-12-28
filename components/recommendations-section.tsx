import Image from 'next/image'
import { Quote } from 'lucide-react'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { RecommendationsCarousel } from '@/components/recommendations-carousel'
import { SpotlightCard } from '@/components/spotlight-card'

type Recommendation = {
  name: string
  role: string
  date: string
  relation: string
  photo: string
  paragraphs: string[]
}

// Ordered by designation: direct manager, IT manager, then a fellow intern.
// Recommendations as written on LinkedIn. The English wording is kept exactly as the
// authors wrote it; the translated versions are reviewed ones from the translation tables.
const recommendations: Recommendation[] = [
  {
    name: 'Kamlesh Satose',
    role: 'Manager',
    date: 'July 7, 2026',
    relation: 'Kamlesh managed Adisesh directly',
    photo: '/images/people/kamlesh-satose.jpg',
    paragraphs: [
      'Adisesh is a dedicated and highly motivated engineer who consistently demonstrates a strong willingness to learn and take on new challenges. During our time on an automation project, he quickly understood complex requirements and contributed effectively to the development of automation workflows.',
      'He approaches problems with a structured and analytical mindset, pays close attention to detail, and is always eager to improve both his technical skills and the quality of his work. His interest in AI and automation, combined with his ability to adapt to new technologies, allowed him to make meaningful contributions to the project.',
      'What stands out most about Adisesh is his proactive attitude, ownership of responsibilities, and openness to feedback. He collaborates well with the team, communicates effectively, and consistently strives to deliver reliable solutions.',
      'I am confident that Adisesh has a bright future ahead and will be a valuable addition to any engineering team. I highly recommend him and wish him continued success in his career.',
    ],
  },
  {
    name: 'Suraj Khatawkar',
    role: 'Information Technology Manager ~ Business Analysts',
    date: 'July 9, 2026',
    relation: 'Suraj was Adisesh’s mentor',
    photo: '/images/people/suraj-khatawkar.jpg',
    paragraphs: [
      'During Adisesh’s internship, I had the opportunity to mentor him across multiple aspects of the project, including the insurance domain, system integrations, Agile practices, JIRA workflows, and the business perspective behind our development process.',
      'He is a fast and curious learner who quickly connected technical concepts with business requirements. Whether it was understanding project workflows, collaborating with developers and project managers, or contributing to the automation initiative, he consistently demonstrated initiative, adaptability, and a strong willingness to learn.',
      'Adisesh is a dependable professional with great potential, and I’m confident he will continue to make meaningful contributions throughout his career.',
    ],
  },
  {
    name: 'Krisha Shah',
    role: 'Attending Dwarkadas J. Sanghvi College of Engineering',
    date: 'July 8, 2026',
    relation: 'Krisha worked with Adisesh on the same team',
    photo: '/images/people/krisha-shah.jpg',
    paragraphs: [
      'I had the opportunity to work alongside Adisesh during our internship at Zurich Kotak General Insurance, and he was a great teammate to work with. He was always eager to learn, quick to adapt, and willing to take on new challenges.',
      'From manual testing to contributing to our automation project, Adisesh consistently demonstrated dedication and a strong problem-solving mindset. Before completing his internship, he also conducted a clear knowledge transfer session, ensuring a smooth handover of the project and its key learnings.',
      'He’s a dependable, collaborative, and hardworking professional, and I’m confident he’ll continue to excel in his career.',
    ],
  },
]

function RecommendationCard({ rec }: { rec: Recommendation }) {
  return (
    <SpotlightCard tilt={false} className="h-full rounded-2xl">
      <article className="group grid h-full overflow-hidden rounded-2xl border border-border/70 bg-card/40 transition-all duration-300 hover:border-primary/35 hover:bg-card/70 hover:shadow-[0_28px_56px_-34px_var(--primary)] md:grid-cols-[17rem_1fr]">
        <footer className="order-2 flex items-center gap-4 border-t border-border/60 p-6 md:order-1 md:flex-col md:justify-center md:gap-5 md:border-r md:border-t-0 md:bg-card/50 md:p-8 md:text-center">
          <Image
            src={rec.photo}
            alt={rec.name}
            data-no-translate
            width={480}
            height={480}
            sizes="(min-width: 768px) 112px, 56px"
            className="size-14 shrink-0 rounded-full border border-border/70 object-cover md:size-28"
          />
          <div className="min-w-0">
            <h3 className="font-serif text-xl leading-tight text-foreground md:text-2xl" data-no-translate>
              {rec.name}
            </h3>
            <p className="mt-1 text-xs leading-snug text-muted-foreground md:text-sm" data-no-translate lang="en">
              {rec.role}
            </p>
            <p className="mt-2 text-[0.6875rem] uppercase tracking-[0.12em] text-primary/80">
              {rec.relation}
              <span aria-hidden> · </span>
              <span data-no-translate>{rec.date}</span>
            </p>
          </div>
        </footer>

        <div className="order-1 p-6 sm:p-8 md:order-2 md:p-10">
          <Quote aria-hidden className="size-7 text-primary/70" strokeWidth={1.5} />
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-foreground/85 md:text-[0.9375rem]">
            {rec.paragraphs.map((text) => (
              <p key={text.slice(0, 32)}>{text}</p>
            ))}
          </div>
        </div>
      </article>
    </SpotlightCard>
  )
}

export function RecommendationsSection() {
  return (
    <section id="recommendations" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-9 md:py-12">
        <Reveal>
          <SectionLabel>Recommendations</SectionLabel>
        </Reveal>

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.05fr] md:items-end">
          <Reveal>
            <h2 className="text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
              Kind words from people I’ve worked with.
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:justify-self-end">
              What my mentor, manager and teammate wrote about working with me, as posted on LinkedIn.
            </p>
          </Reveal>
        </div>

        <div className="mt-10">
          <Reveal>
            <RecommendationsCarousel>
              {recommendations.map((rec) => (
                <RecommendationCard key={rec.name} rec={rec} />
              ))}
            </RecommendationsCarousel>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
