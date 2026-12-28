import type { Metadata } from 'next'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { profile } from '@/lib/profile'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What this site collects when you book a call or send a message, and how it is used.',
}

const sections = [
  {
    title: 'What I collect',
    body: [
      'When you book a call or use the contact form, I collect the name, email address, topic and message you type. When you chat with Orby, your messages are used to answer you and to book a call if you ask for one.',
      'The site also uses privacy-friendly analytics and speed measurements that do not set tracking cookies or identify you personally.',
      'To stop spam, the site counts how often a device sends requests. The count is stored against a scrambled one-way code, never your IP address, and is deleted within a day.',
    ],
  },
  {
    title: 'How it is used',
    body: [
      'Only to reply to you, to schedule and run the call you asked for, and to send you the confirmation, reminder and cancellation emails for it. I do not sell your details or use them for marketing.',
      'To answer questions, Orby sends your chat messages to an AI language model provider (Groq). Please do not put sensitive personal information in the chat.',
    ],
  },
  {
    title: 'Google Meet and Calendar',
    body: [
      'Bookings create a Google Calendar event and a Google Meet link in my own Google account, and your email address is added as a guest so you receive the invite. The site accesses only my account, never your Google account or data.',
    ],
  },
  {
    title: 'Where it is kept',
    body: [
      'Booking and message details are stored in a managed Postgres database (Neon), and emails are sent through Gmail. Cancelled bookings stay on record until I delete them.',
    ],
  },
  {
    title: 'Your choices',
    body: [
      `You can cancel any booking with the link in its email. To ask me to delete your details, email ${profile.email} and I will remove them.`,
    ],
  },
]

export default function PrivacyPage() {
  return (
    <main id="main" className="relative z-10">
      <div className="mx-auto max-w-3xl px-6 py-20 md:py-28">
        <Reveal>
          <SectionLabel>Privacy</SectionLabel>
        </Reveal>
        <Reveal delay={60}>
          <h1 className="mt-8 text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl md:text-5xl">
            Privacy <em>policy</em>.
          </h1>
        </Reveal>
        <Reveal delay={120}>
          <p className="mt-5 max-w-xl text-[0.9375rem] leading-relaxed text-muted-foreground">
            This is the personal portfolio site of {profile.fullName}. It collects as little as it can.
          </p>
        </Reveal>

        <div className="mt-12 space-y-10">
          {sections.map((section, index) => (
            <Reveal key={section.title} delay={index * 40}>
              <section>
                <h2 className="font-serif text-2xl text-foreground">{section.title}</h2>
                <div className="mt-3 space-y-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
                  {section.body.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            </Reveal>
          ))}
        </div>
      </div>
    </main>
  )
}
