import type { ComponentPropsWithoutRef } from 'react'
import { renderMarkdown } from '@/lib/content'
import { MermaidRunner } from '@/components/mermaid-runner'

type Props = Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'dangerouslySetInnerHTML'> & {
  markdown: string
}

// Renders trusted, repo-authored Markdown (content/blog) as HTML.
export function MarkdownContent({ markdown, className, ...props }: Props) {
  return (
    <>
      <div
        {...props}
        className={className ? `markdown-content ${className}` : 'markdown-content'}
        dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }}
      />
      {markdown.includes('```mermaid') ? <MermaidRunner /> : null}
    </>
  )
}
