import Image from 'next/image'
import { blurFor } from '@/lib/blur-data'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, PenLine } from 'lucide-react'
import { formatDate } from '@/lib/content'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { SpotlightCard } from '@/components/spotlight-card'
import { getPosts } from '@/lib/posts'

export async function WritingSection() {
  const posts = (await getPosts()).slice(0, 3)

  return (
    <section id="writing" className="scroll-mt-16 border-t border-border/60">
      <div className="mx-auto max-w-5xl px-6 py-9 md:py-12">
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
              Essays on evals and retrieval, plus notes from internships and events.
            </p>
          </Reveal>
        </div>

        {posts.length > 0 && (
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {posts.map((post, index) => {
              const image = post.data.image
              const isDiagram = image?.endsWith('.svg')
              return (
                <li key={post.slug} className="h-full">
                  <Reveal delay={index * 70} className="h-full">
                    <SpotlightCard tilt={false} className="group h-full rounded-2xl">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card/40 outline-offset-4 transition-all duration-300 group-hover:border-primary/35 group-hover:bg-card/70 group-hover:shadow-[0_28px_56px_-34px_var(--primary)]"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border/60 bg-secondary/40">
                          {image ? (
                            <Image
                              src={image}
                              alt=""
                              fill
                              sizes="(min-width: 768px) 30vw, 100vw"
                              placeholder={blurFor(image) ? 'blur' : 'empty'}
                              blurDataURL={blurFor(image)}
                              className={
                                isDiagram
                                  ? 'object-contain p-2 transition-transform duration-700 ease-out group-hover:scale-[1.03]'
                                  : 'object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]'
                              }
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-primary/70">
                              <PenLine aria-hidden className="size-8" strokeWidth={1.3} />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col p-5">
                          <div className="flex items-center justify-between gap-3">
                            <time
                              dateTime={post.data.date}
                              className="font-serif text-base italic leading-none text-muted-foreground transition-colors duration-300 group-hover:text-primary"
                            >
                              {post.data.date ? formatDate(post.data.date) : ''}
                            </time>
                            <ArrowUpRight
                              aria-hidden
                              className="size-4 shrink-0 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                            />
                          </div>
                          <h3 className="mt-3 text-balance font-serif text-xl leading-snug tracking-[-0.01em] text-foreground transition-colors duration-300 group-hover:text-primary">
                            {post.title}
                          </h3>
                          {post.data.description && (
                            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                              {post.data.description}
                            </p>
                          )}
                        </div>
                      </Link>
                    </SpotlightCard>
                  </Reveal>
                </li>
              )
            })}
          </ul>
        )}

        <Reveal delay={120}>
          <Link
            href="/blog"
            className="group mt-6 inline-flex min-h-10 items-center gap-2 text-sm text-primary transition-colors hover:text-foreground"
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
