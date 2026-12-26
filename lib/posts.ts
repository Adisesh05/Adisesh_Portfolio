import { getEntries, getEntry } from '@/lib/content'

export async function getPosts() {
  const entries = await getEntries('blog')
  return entries
    .filter((entry) => entry.data.status === 'published')
    .sort((a, b) => (b.data.date ?? '').localeCompare(a.data.date ?? ''))
}

export async function getPost(slug: string) {
  const entry = await getEntry('blog', slug)
  if (!entry || entry.data.status !== 'published') return null
  return entry
}
