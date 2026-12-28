import { translatableCodes, translateTexts } from '@/lib/translate'

export const maxDuration = 60

const NAME = /^[a-z0-9-]{1,60}$/
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'" }
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|apos|#39);/g, (m) => ENTITIES[m] ?? m)
const encode = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Rough width of a line of text in em. Letters take their usual room; vowel signs that sit beside a letter take some; the rest take none.
function widthEm(text: string) {
  let total = 0
  for (const ch of text) {
    if (/\p{Mn}/u.test(ch)) continue
    if (/\p{Mc}/u.test(ch)) {
      total += 0.35
      continue
    }
    const code = ch.codePointAt(0)!
    if (code >= 0x0b80 && code <= 0x0bff) total += 0.72
    else if (code >= 0x0c00 && code <= 0x0cff) total += 0.7
    else if (code >= 0x0900 && code <= 0x0dff) total += 0.62
    else total += 0.52
  }
  return total
}

// The blog diagrams are SVG images with English labels baked in. This returns the same drawing with the labels translated.
export async function GET(request: Request) {
  const url = new URL(request.url)
  const name = url.searchParams.get('name') ?? ''
  const lang = url.searchParams.get('lang') ?? ''
  if (!NAME.test(name) || !translatableCodes.has(lang)) return new Response('Not found', { status: 404 })

  const original = await fetch(new URL(`/images/blog/${name}.svg`, url.origin))
  if (!original.ok) return new Response('Not found', { status: 404 })
  const svg = await original.text()

  const texts = new Set<string>()
  for (const match of svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)) texts.add(decode(match[1]).trim())
  const list = [...texts].filter(Boolean)
  const missed = new Set<number>()
  const done = list.length ? await translateTexts(lang, list, { missed }) : []
  const map = new Map<string, string>()
  list.forEach((text, i) => {
    if (!missed.has(i) && done[i]) map.set(text, done[i])
  })

  const boxes = [...svg.matchAll(/<rect\b([^>]*)>/g)].flatMap((m) => {
    const get = (key: string) => Number(new RegExp(`\\b${key}="([\\d.]+)"`).exec(m[1])?.[1])
    const box = { x: get('x') || 0, y: get('y') || 0, w: get('width'), h: get('height') }
    return box.w > 0 && box.h > 0 ? [box] : []
  })

  const out = svg.replace(/<text\b([^>]*)>([^<]*)<\/text>/g, (whole, attrs: string, inner: string) => {
    const english = decode(inner).trim()
    const translated = map.get(english)
    if (!translated || translated === english) return whole
    const size = Number(/font-size="([\d.]+)"/.exec(attrs)?.[1] ?? 14)
    const anchor = /text-anchor="(\w+)"/.exec(attrs)?.[1] ?? 'start'
    const x = Number(/\bx="([\d.]+)"/.exec(attrs)?.[1] ?? 0)
    const y = Number(/\by="([\d.]+)"/.exec(attrs)?.[1] ?? 0)
    const natural = widthEm(english) * size
    const bold = /font-weight="(600|700|bold)"/.test(attrs) ? 1.12 : 1
    const have = widthEm(translated) * size * bold
    // The room is whatever the smallest box around the label allows; the English text is the fallback.
    const box = boxes.filter((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h).sort((p, q) => p.w * p.h - q.w * q.h)[0]
    const room = box
      ? anchor === 'start'
        ? box.x + box.w - x - 24
        : Math.min(x - box.x, box.x + box.w - x) * 2 - 22
      : natural * 1.15
    if (have <= room) return `<text${attrs}>${encode(translated)}</text>`
    // Too wide for its box: shrink the type a little first, then squeeze what is left.
    const shrink = Math.max(0.7, room / have)
    const resized = attrs.replace(/font-size="([\d.]+)"/, (_m, n) => `font-size="${(Number(n) * shrink).toFixed(1)}"`)
    const squeeze = have * shrink > room ? ` textLength="${Math.round(room)}" lengthAdjust="spacingAndGlyphs"` : ''
    return `<text${resized}${squeeze}>${encode(translated)}</text>`
  })

  return new Response(out, {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': missed.size ? 'no-store' : 'public, max-age=3600' },
  })
}
