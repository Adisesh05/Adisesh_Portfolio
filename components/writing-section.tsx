import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { formatDate } from '@/lib/content'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { getPosts } from '@/lib/posts'

export async function WritingSection() {
  const posts = (await getPosts()).slice(0, 3)

  return (
    <section id="writing" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-14 md:py-20">
        <Reveal>
          <SectionLabel>Writing</SectionLabel>
        </Reveal>

        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.05fr] md:items-end">
          <Reveal>
            <h2 className="text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl">
              Notes from <em>building</em>, not from the launch.
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground md:justify-self-end">
              Essays on evals and retrieval, and notes from internships, hackathons, and events.
            </p>
          </Reveal>
        </div>

        {posts.length > 0 && (
          <div className="mt-10 divide-y divide-border/60 border-y border-border/60">
            {posts.map((post, index) => (
              <Reveal key={post.slug} delay={index * 70}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group flex items-start justify-between gap-6 rounded-sm py-6 outline-offset-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-8">
                    <time
                      dateTime={post.data.date}
                      className="shrink-0 font-serif text-lg italic leading-none text-muted-foreground transition-colors duration-300 group-hover:text-primary sm:w-44"
                    >
                      {post.data.date ? formatDate(post.data.date) : ''}
                    </time>
                    <div>
                      <h3 className="text-balance font-serif text-xl leading-snug tracking-[-0.01em] text-foreground transition-colors duration-300 group-hover:text-primary sm:text-2xl">
                        {post.title}
                      </h3>
                      {post.data.description && (
                        <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                          {post.data.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <ArrowUpRight
                    aria-hidden
                    className="mt-1 size-4 shrink-0 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                  />
                </Link>
              </Reveal>
            ))}
          </div>
        )}

        <Reveal delay={120}>
          <Link
            href="/blog"
            className="group mt-8 inline-flex items-center gap-2 text-sm text-primary transition-colors hover:text-foreground"
          >
            Read all writing
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
