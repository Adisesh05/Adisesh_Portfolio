import { promises as fs } from 'node:fs'
import path from 'node:path'
import { marked } from 'marked'
import { parse as parseYaml } from 'yaml'

const CONTENT_DIR = path.join(process.cwd(), 'content')

export type Entry = {
  slug: string
  title: string
  body: string
  data: {
    title?: string
    description?: string
    date?: string
    status?: string
    image?: string
    tags: string[]
  }
}

function isValidName(name: string) {
  return /^[a-z0-9][a-z0-9-_]*$/i.test(name)
}

function parseEntry(slug: string, source: string): Entry {
  const match = source.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  const raw = (match ? parseYaml(match[1]) : {}) as Record<string, unknown> | null
  const body = (match ? match[2] : source).trim()
  const meta = raw ?? {}
  const date = meta.date instanceof Date ? meta.date.toISOString().slice(0, 10) : (meta.date as string | undefined)
  const data = {
    title: typeof meta.title === 'string' ? meta.title : undefined,
    description: typeof meta.description === 'string' ? meta.description : undefined,
    date: date ? String(date) : undefined,
    status: typeof meta.status === 'string' ? meta.status : undefined,
    image: typeof meta.image === 'string' ? meta.image : undefined,
    tags: Array.isArray(meta.tags) ? meta.tags.map(String) : [],
  }
  return { slug, title: data.title ?? slug, body, data }
}

export async function getEntry(collection: string, slug: string): Promise<Entry | null> {
  if (!isValidName(collection) || !isValidName(slug)) return null
  try {
    const source = await fs.readFile(path.join(CONTENT_DIR, collection, `${slug}.md`), 'utf8')
    return parseEntry(slug, source)
  } catch {
    return null
  }
}

export async function getEntries(collection: string): Promise<Entry[]> {
  if (!isValidName(collection)) return []
  let files: string[]
  try {
    files = await fs.readdir(path.join(CONTENT_DIR, collection))
  } catch {
    return []
  }
  const slugs = files.filter((file) => file.endsWith('.md')).map((file) => file.slice(0, -3))
  const entries = await Promise.all(slugs.map((slug) => getEntry(collection, slug)))
  return entries.filter((entry): entry is Entry => entry !== null)
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// ```mermaid blocks become <pre class="mermaid-src">; <MermaidRunner /> draws them in the browser.
marked.use({
  renderer: {
    code({ text, lang }) {
      if (lang?.trim() === 'mermaid') {
        return `<figure class="mermaid-figure"><pre class="mermaid-src">${escapeHtml(text)}</pre></figure>\n`
      }
      return false
    },
  },
})

export function renderMarkdown(markdown: string) {
  return marked.parse(markdown, { gfm: true, async: false }) as string
}

/** Formats a `YYYY-MM-DD` (or ISO) date like "November 18, 2026". */
export function formatDate(date: string, locale = 'en-US') {
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00` : date)
  if (Number.isNaN(d.getTime())) return date
  return d.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })
}
