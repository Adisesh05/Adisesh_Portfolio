import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { formatDate } from '@/lib/content'
import { MarkdownContent } from '@/components/markdown-content'
import { getPost, getPosts } from '@/lib/posts'

type Params = Promise<{ slug: string }>

export async function generateStaticParams() {
  const posts = await getPosts()
  return posts.map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const post = await getPost((await params).slug)
  if (!post) return { title: 'Post not found' }

  return {
    title: post.title,
    description: post.data.description,
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.data.description,
      publishedTime: post.data.date,
      tags: post.data.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.data.description,
    },
  }
}

export default async function PostPage({ params }: { params: Params }) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()

  return (
    <main id="main" className="relative z-10">
      <article className="mx-auto max-w-2xl px-6 py-16 md:py-24">
        <Link
          href="/blog"
          className="group inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft
            aria-hidden
            className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5"
          />
          All writing
        </Link>

        <header className="mt-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
            <time dateTime={post.data.date} className="font-serif text-lg italic leading-none">
              {post.data.date ? formatDate(post.data.date) : ''}
            </time>
            {post.data.tags.length > 0 && (
              <>
                <span aria-hidden className="h-3 w-px bg-border" />
                <span>{post.data.tags.join(' · ')}</span>
              </>
            )}
          </div>

          <h1 className="mt-6 text-balance font-serif text-3xl leading-[1.1] tracking-[-0.01em] text-foreground sm:text-4xl md:text-5xl">
            {post.title}
          </h1>

          {post.data.description && (
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{post.data.description}</p>
          )}
        </header>

        <div className="mt-10 border-t border-border/60 pt-10">
          <MarkdownContent markdown={post.body} className="blog-prose" />
        </div>

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-8">
          <Link
            href="/blog"
            className="group inline-flex items-center gap-2 text-sm text-primary transition-colors hover:text-foreground"
          >
            <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
            More writing
          </Link>
          <Link
            href="/#contact"
            className="group inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Work with me
            <ArrowUpRight
              aria-hidden
              className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>
        </footer>
      </article>
    </main>
  )
}
