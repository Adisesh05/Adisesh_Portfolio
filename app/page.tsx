import { AchievementsSection } from '@/components/achievements-section'
import { AiConcierge } from '@/components/ai-concierge'
import { ConnectSection } from '@/components/connect-section'
import { EducationSection } from '@/components/education-section'
import { ElsewhereSection } from '@/components/elsewhere-section'
import { ExperienceSection } from '@/components/experience-section'
import { Hero } from '@/components/hero'
import { ProfileSection } from '@/components/profile-section'
import { ProjectsSection } from '@/components/projects-section'
import { QuoteBand } from '@/components/quote-band'
import { RecommendationsSection } from '@/components/recommendations-section'
import { ResumeSection } from '@/components/resume-section'
import { SkillsSection } from '@/components/skills-section'
import { WritingSection } from '@/components/writing-section'

export const dynamic = 'force-dynamic'

export default function Page() {
  return (
    <main id="main" className="relative z-10">
      <Hero />
      <QuoteBand />
      <AiConcierge />
      <ProfileSection />
      <ExperienceSection />
      <ProjectsSection />
      <SkillsSection />
      <AchievementsSection />
      <EducationSection />
      <WritingSection />
      <ConnectSection />
      <ElsewhereSection />
      <ResumeSection />
      <RecommendationsSection />
    </main>
  )
}
