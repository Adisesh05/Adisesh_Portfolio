// Translates the labels inside a Mermaid diagram's source so the diagram is drawn (and sized) in the chosen language.
const hasLetters = (text: string) => /\p{L}/u.test(text)

function transform(source: string, fn: (text: string) => string): string {
  const safe = (text: string) => fn(text).replace(/["\n;#]/g, ' ').replace(/\s+/g, ' ').trim()
  return source
    .split('\n')
    .map((line) => {
      let out = line
      out = out.replace(/(--\s+)([^<>|"[\]{}]+?)(\s+-->)/, (m, a, t, b) => (hasLetters(t) ? `${a}${safe(t)}${b}` : m))
      out = out.replace(/([[{])([^[\]{}"]+)([\]}])/g, (m, a, t, b) => (hasLetters(t) ? `${a}"${safe(t)}"${b}` : m))
      out = out.replace(/^(\s*participant\s+\w+\s+as\s+)(.+)$/, (_m, a, t) => `${a}${safe(t.trim())}`)
      out = out.replace(/^(\s*\w+\s*-{1,2}>{1,2}\s*\w+\s*:\s*)(.+)$/, (_m, a, t) => `${a}${safe(t.trim())}`)
      return out
    })
    .join('\n')
}

// State diagrams name their states with identifiers (AskDay); these are the readable labels shown instead.
const STATE_LABELS: Record<string, string> = {
  AskDay: 'Ask day',
  AskTime: 'Ask time',
  AskEmail: 'Ask email',
  Confirm: 'Confirm the call',
  Booked: 'Booked in',
}

export async function translateDiagram(source: string, lang: string): Promise<string> {
  if (lang === 'en') return source
  const stateIds = /^\s*stateDiagram/m.test(source) ? Object.keys(STATE_LABELS).filter((id) => new RegExp(`\\b${id}\\b`).test(source)) : []
  const labels = new Set<string>(stateIds.map((id) => STATE_LABELS[id]))
  transform(source, (t) => {
    labels.add(t.trim())
    return t
  })
  const texts = [...labels]
  if (texts.length === 0) return source
  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang, texts }),
    })
    if (!response.ok) return source
    const data = (await response.json()) as { translations?: string[]; missed?: number[] }
    if (!Array.isArray(data.translations) || data.translations.length !== texts.length) return source
    const missed = new Set(data.missed ?? [])
    const map = new Map<string, string>()
    texts.forEach((text, i) => {
      if (!missed.has(i) && data.translations![i]) map.set(text, data.translations![i])
    })
    const body = transform(source, (t) => map.get(t.trim()) ?? t)
    const names = stateIds.filter((id) => map.has(STATE_LABELS[id])).map((id) => `    state "${map.get(STATE_LABELS[id])!.replace(/"/g, '')}" as ${id}`)
    if (names.length === 0) return body
    const lines = body.split('\n')
    lines.splice(1, 0, ...names)
    return lines.join('\n')
  } catch {
    return source
  }
}
