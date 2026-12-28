import { guardJson } from '@/lib/security'
import { shippedTranslations, translatableCodes, translateTexts } from '@/lib/translate'

export const maxDuration = 60

const MAX_ITEMS = 40
const MAX_ITEM_CHARS = 4000
const MAX_TOTAL_CHARS = 14000

export async function POST(request: Request) {
  const gate = await guardJson(request, { name: 'translate', perClient: Number(process.env.TRANSLATE_PER_HOUR) || 400, global: Number(process.env.TRANSLATE_GLOBAL_PER_HOUR) || 4000, windowMs: 60 * 60_000, maxBytes: 64_000 })
  if (!gate.ok) return gate.response

  const body = (gate.body ?? {}) as { lang?: unknown; texts?: unknown; shippedOnly?: unknown }
  const lang = typeof body.lang === 'string' ? body.lang : ''
  if (!translatableCodes.has(lang)) return Response.json({ error: 'Unsupported language.' }, { status: 400 })

  if (!Array.isArray(body.texts) || body.texts.length === 0 || body.texts.length > MAX_ITEMS) {
    return Response.json({ error: 'Send between 1 and 40 strings.' }, { status: 400 })
  }
  const texts: string[] = []
  let total = 0
  for (const item of body.texts) {
    if (typeof item !== 'string' || item.length > MAX_ITEM_CHARS) return Response.json({ error: 'Invalid text.' }, { status: 400 })
    total += item.length
    texts.push(item)
  }
  if (total > MAX_TOTAL_CHARS) return Response.json({ error: 'Too much text.' }, { status: 413 })

  const missed = new Set<number>()
  if (body.shippedOnly === true) {
    const translations = await shippedTranslations(lang, texts, missed)
    return Response.json({ translations, missed: [...missed] })
  }
  const translations = await translateTexts(lang, texts, { missed })
  return Response.json({ translations, missed: [...missed] })
}
