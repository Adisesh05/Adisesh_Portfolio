<div align="center">

# Adisesh R. Rao

**AI engineer portfolio, with an assistant that answers questions and books calls.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=fff)](https://tailwindcss.com)
[![Postgres](https://img.shields.io/badge/Postgres-Neon-4169E1?logo=postgresql&logoColor=fff)](https://neon.tech)

<br />

<img src="docs/preview.png" alt="Portfolio home page" width="860" />

</div>

<br />

## What is in it

- **Single-page portfolio.** Profile, skills, projects, experience, education, certifications, achievements, writing, contact and résumé, all driven from one data file.
- **Ask AI assistant.** A chat widget that answers only from the site's own facts. It is rule-based first, with a Groq model as a fallback, and it refuses anything off topic or any attempt to change its instructions.
- **Booking by text.** The assistant books a 30-minute call in conversation. It understands "tmr 10am" or "Dec 30", asks for the time when only a date is given, offers a calendar inside the chat, and remembers your name and email for the rest of the chat.
- **Booking by calendar.** The Contact section has a month view with live availability.
- **Cancel from the email.** Every booking email has a cancel link that opens a confirmation page. Confirming frees the slot and emails both sides. A chat can only cancel calls it booked itself, so one visitor never sees another's.
- **Role-aware emails.** Separate templates for the guest and for the owner, for bookings, cancellations and contact messages, with a calendar invite attached.
- **Blog.** Markdown essays and notes with images and diagrams, no CMS needed.
- **Careful by default.** Same-origin checks, body limits, rate limits, honeypots, input validation, safe email templates and prompt-injection screening.

## Tech

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Styling | Tailwind CSS 4, shadcn-style primitives, Lucide icons |
| Database | PostgreSQL through Drizzle ORM and `pg` (Neon in production) |
| Email | Nodemailer over SMTP |
| Assistant | Rule-based answers plus Groq (`openai/gpt-oss-20b`) as a fallback |
| Content | Markdown with front matter, rendered with `marked` |

## Run it locally

You need Node 20 or newer and pnpm.

```bash
# 1. Install
pnpm install

# 2. Configure
cp .env.example .env.local        # then fill in DATABASE_URL and, optionally, SMTP and Groq

# 3. Create the tables (works on a fresh or an older database)
node --env-file=.env.local scripts/db-setup.mjs

# 4. Start
pnpm dev
```

Open <http://localhost:3000>.

No database handy? A throwaway Postgres in Docker works:

```bash
docker run -d --name portfolio-pg -e POSTGRES_PASSWORD=portfolio -e POSTGRES_DB=adisesh_portfolio -p 5433:5432 postgres:16-alpine
```

then use `DATABASE_URL=postgresql://postgres:portfolio@localhost:5433/adisesh_portfolio`.

### Environment variables

| Variable | Needed | What it does |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string (bookings and contact messages) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | for email | Sends confirmations, cancellations and notifications. Leave empty to skip email; messages still save |
| `SMTP_FROM`, `OWNER_EMAIL` | optional | Sender address, and where owner notifications go |
| `GROQ_API_KEY` | optional | Lets the assistant answer free-form questions. Without it the assistant stays rule-based |
| `NEXT_PUBLIC_SITE_URL` | in production | Your live address, for example `https://your-domain.com`. Cancel links in emails and social cards use it, so set it on your host as well |
| `TRUST_PROXY` | in production | Set to `true` behind a trusted proxy so rate limits work per visitor |

Secrets live in `.env.local`, which is git-ignored. Only `.env.example` is tracked.

## Project layout

```
app/            Routes: home, blog, cancel page, and the API (chat, schedule, contact, cancel)
components/     Sections, chat widget, calendar, UI primitives
content/blog/   Essays and notes as Markdown
lib/profile.ts  All site copy and facts. The assistant reads from it too
lib/booking-chat.ts   The conversational booking state machine
lib/assistant.ts      Rule-based answers      lib/llm.ts   Model fallback and intent check
lib/email/      Email templates and calendar invites
lib/scheduling.ts     Call windows, slot length, notice period
db/schema.sql   Tables (safe to re-run)        scripts/db-setup.mjs   Applies it and self-checks
public/         Images and the résumé PDF
```

## Making it yours

- Edit `lib/profile.ts` for text, experience, projects and achievements.
- Add essays as `content/blog/your-title.md` with `title`, `description`, `date`, `status`, `tags` and an optional `image`.
- Change call hours and length in `lib/scheduling.ts`.
- Swap `public/resumes/resume.pdf` and `public/images/portrait.jpg`.

## Deploy

1. Create a Postgres database (Neon works well) and run `node --env-file=.env.local scripts/db-setup.mjs`.
2. Import the repository into your host, for example Vercel.
3. Set `DATABASE_URL`, the SMTP variables, `GROQ_API_KEY`, `NEXT_PUBLIC_SITE_URL` and `TRUST_PROXY=true`.
4. Deploy, then make one test booking and cancel it from the email link.

## Scripts

| Command | Does |
| --- | --- |
| `pnpm dev` | Dev server |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |

## License

© 2027 Adisesh R. Rao. All rights reserved.

This is a proprietary license, not an open-source one. The code, copy, images, photographs, essays, designs and the Orby character in this repository may not be copied, modified, redistributed, hosted, scraped, or used to train AI models without written permission. See [LICENSE](LICENSE) for the full terms.
