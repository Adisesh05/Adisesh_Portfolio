import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { blurFor } from '@/lib/blur-data'
import { formatDate } from '@/lib/content'
import { Reveal } from '@/components/reveal'
import { SectionLabel } from '@/components/section-label'
import { getPosts } from '@/lib/posts'

export const metadata: Metadata = {
  title: 'Writing',
  description:
    'Essays on building AI systems, plus notes from internships, hackathons, and events.',
}

export default async function WritingPage() {
  const posts = await getPosts()

  return (
    <main id="main" className="relative z-10">
      <div className="mx-auto max-w-3xl px-6 py-20 md:py-28">
        <Reveal>
          <SectionLabel>Writing</SectionLabel>
        </Reveal>

        <Reveal delay={60}>
          <h1 className="mt-8 text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl md:text-5xl">
            Notes on AI systems that <em>hold up</em>.
          </h1>
        </Reveal>

        <Reveal delay={120}>
          <p className="mt-5 max-w-xl text-[0.9375rem] leading-relaxed text-muted-foreground">
            Essays on evals, retrieval, and getting language models into real workflows, plus notes from my
            internships, hackathons, and the events I go to.
          </p>
        </Reveal>

        <Reveal delay={160} className="mt-12">
          {posts.length === 0 ? (
            <p className="border-y border-border/60 py-10 text-sm text-muted-foreground">
              Nothing published yet. Check back soon.
            </p>
          ) : (
            <ol className="divide-y divide-border/60 border-y border-border/60">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="group grid gap-2 rounded-sm py-7 outline-offset-4 md:grid-cols-[9.5rem_1fr_auto] md:gap-8"
                  >
                    <time
                      dateTime={post.data.date}
                      className="font-serif text-lg italic leading-none text-muted-foreground transition-colors duration-300 group-hover:text-primary md:pt-1"
                    >
                      {post.data.date ? formatDate(post.data.date) : ''}
                    </time>

                    <div>
                      <h2 className="flex items-start justify-between gap-4 font-serif text-2xl leading-tight tracking-[-0.01em] text-foreground transition-colors duration-300 group-hover:text-primary">
                        <span className="text-balance">{post.title}</span>
                        <ArrowUpRight
                          aria-hidden
                          className="mt-1.5 size-4 shrink-0 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                        />
                      </h2>

                      {post.data.description && (
                        <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{post.data.description}</p>
                      )}

                      {post.data.tags.length > 0 && (
                        <p className="mt-3.5 text-xs text-muted-foreground">
                          {post.data.tags.map((tag, index) => (
                            <span key={tag}>
                              {index > 0 && (
                                <span aria-hidden className="mx-1.5 text-muted-foreground/50">
                                  ·
                                </span>
                              )}
                              {tag}
                            </span>
                          ))}
                        </p>
                      )}
                    </div>

                    {post.data.image && (
                      <Image
                        src={post.data.image}
                        alt=""
                        width={160}
                        height={96}
                        sizes="160px"
                        placeholder={blurFor(post.data.image) ? 'blur' : 'empty'}
                        blurDataURL={blurFor(post.data.image)}
                        className={`hidden h-24 w-40 rounded-lg border border-border/60 md:block ${post.data.image.endsWith('.svg') ? 'bg-card object-contain' : 'object-cover'}`}
                      />
                    )}
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Reveal>
      </div>
    </main>
  )
}
