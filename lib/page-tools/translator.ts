// Translates the visible page text in the browser by asking /api/translate, and can put the English back.
import { LANGUAGES } from '@/lib/languages'
import { SKIP, findGroups } from '@/lib/page-tools/blocks'
import { setState } from '@/lib/page-tools/state'

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const
const BATCH_ITEMS = 30
const BATCH_CHARS = 6000

type Part = { node: Text; lead: string; trail: string }
type Item =
  | { kind: 'text'; node: Text; lead: string; core: string; trail: string }
  | { kind: 'attr'; el: Element; attr: string; core: string }
  // A sentence split across inline elements, translated as one piece and handed back part by part.
  | { kind: 'group'; parts: Part[]; core: string; plain: Item[] }

let active: string | null = null
let runId = 0
let observer: MutationObserver | null = null
let timer = 0
let pending = new Set<Node>()

const originals = new Map<Text, string>() // text node -> English text
const written = new Map<Text, string>() // text node -> what we last wrote into it
const attrOriginals = new Map<Element, Record<string, string>>()
const swappedImages = new Map<HTMLImageElement, string>() // diagram image -> its English src
const memory = new Map<string, Map<string, string>>() // lang -> english core -> translated core

// The blog diagrams are images with English labels inside, so they are swapped for a translated copy of the same drawing.
function swapDiagrams(root: ParentNode, lang: string) {
  const images = root instanceof HTMLImageElement ? [root] : Array.from(root.querySelectorAll('img'))
  for (const img of images) {
    const src = swappedImages.get(img) ?? img.getAttribute('src') ?? ''
    const match = /^\/images\/blog\/([a-z0-9-]+)\.svg$/.exec(src)
    if (!match) continue
    swappedImages.set(img, src)
    img.setAttribute('src', `/api/diagram?name=${match[1]}&lang=${encodeURIComponent(lang)}`)
  }
}

function worthTranslating(text: string) {
  const t = text.trim()
  return t.length > 1 && /\p{L}/u.test(t) && !/^[\w.+-]+@[\w.-]+$/.test(t) && !/^https?:\/\//.test(t)
}

function collect(root: Node, lang: string): Item[] {
  const items: Item[] = []
  const grouped = new Set<Text>()
  for (const group of findGroups(root)) {
    if (group.nodes.some((node) => written.get(node) === node.data)) {
      group.nodes.forEach((node) => grouped.add(node))
      continue
    }
    const parts: Part[] = []
    const plain: Item[] = []
    for (const node of group.nodes) {
      const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(node.data)!
      originals.set(node, node.data)
      parts.push({ node, lead: match[1], trail: match[3] })
      plain.push({ kind: 'text', node, lead: match[1], core: match[2], trail: match[3] })
      grouped.add(node)
    }
    items.push({ kind: 'group', parts, core: group.key, plain })
  }
  const walker = document.createTreeWalker(root.nodeType === Node.TEXT_NODE ? root.parentNode! : root, NodeFilter.SHOW_TEXT)
  const consider = (node: Text) => {
    const parent = node.parentElement
    if (!parent || parent.closest(SKIP)) return
    if (grouped.has(node) || written.get(node) === node.data) return // already translated by us
    if (!worthTranslating(node.data)) return
    const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(node.data)!
    originals.set(node, node.data)
    items.push({ kind: 'text', node, lead: match[1], core: match[2], trail: match[3] })
  }
  if (root.nodeType === Node.TEXT_NODE) consider(root as Text)
  else {
    let current = walker.nextNode()
    while (current) {
      consider(current as Text)
      current = walker.nextNode()
    }
  }
  const scope = root.nodeType === Node.TEXT_NODE ? root.parentElement : (root as Element)
  if (scope && 'querySelectorAll' in scope) {
    const selector = ATTRS.map((a) => `[${a}]`).join(',')
    const elements = [scope, ...Array.from(scope.querySelectorAll(selector))]
    for (const el of elements) {
      if (el.closest(SKIP)) continue
      for (const attr of ATTRS) {
        const value = el.getAttribute(attr)
        if (!value || !worthTranslating(value)) continue
        const saved = attrOriginals.get(el) ?? {}
        if (saved[attr] && memory.get(lang)?.get(saved[attr]) === value) continue
        saved[attr] = value
        attrOriginals.set(el, saved)
        items.push({ kind: 'attr', el, attr, core: value })
      }
    }
  }
  return items
}

async function fetchBatch(lang: string, texts: string[], shippedOnly = false): Promise<{ translations: string[]; missed: Set<number> } | null> {
  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(shippedOnly ? { lang, texts, shippedOnly: true } : { lang, texts }),
    })
    if (!response.ok) return null
    const data = (await response.json()) as { translations?: string[]; missed?: number[] }
    return Array.isArray(data.translations) && data.translations.length === texts.length
      ? { translations: data.translations, missed: new Set(Array.isArray(data.missed) ? data.missed : []) }
      : null
  } catch {
    return null
  }
}

function inViewFirst(items: Item[]) {
  const top = (item: Item) => (item.kind === 'text' ? item.node.parentElement : item.kind === 'group' ? item.parts[0].node.parentElement : item.el)?.getBoundingClientRect().top ?? 0
  const height = window.innerHeight
  const rank = (item: Item) => {
    const t = top(item)
    return t > -80 && t < height + 80 ? 0 : 1
  }
  return items.map((item, i) => ({ item, i, r: rank(item) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.item)
}

// "{0}first part{/0} {1}second part{/1}" back into the pieces, or null when the markers did not survive.
// A space in the translation between two pieces is kept; no space means the piece attaches (a full stop, a suffix).
function splitGroup(translated: string, count: number): { text: string; spaceBefore: boolean }[] | null {
  const found = new Map<number, { text: string; spaceBefore: boolean }>()
  let previousEnd = 0
  for (const match of translated.matchAll(/\{(\d+)\}([\s\S]*?)\{\/\1\}/g)) {
    found.set(Number(match[1]), { text: match[2].trim(), spaceBefore: match.index > previousEnd })
    previousEnd = match.index + match[0].length
  }
  if (found.size !== count) return null
  const out: { text: string; spaceBefore: boolean }[] = []
  for (let i = 0; i < count; i++) {
    const part = found.get(i)
    if (!part || !part.text) return null
    out.push(part)
  }
  return out
}

function apply(item: Item, translated: string) {
  if (item.kind === 'group') {
    const pieces = splitGroup(translated, item.parts.length)
    if (!pieces) return false
    item.parts.forEach((part, i) => {
      if (!part.node.isConnected) return
      const last = i === item.parts.length - 1
      const value = (i === 0 ? part.lead : pieces[i].spaceBefore ? ' ' : '') + pieces[i].text + (last ? part.trail : '')
      written.set(part.node, value)
      part.node.data = value
    })
    return true
  }
  if (item.kind === 'text') {
    if (!item.node.isConnected) return
    const value = item.lead + translated + item.trail
    written.set(item.node, value)
    item.node.data = value
  } else if (item.el.isConnected) {
    item.el.setAttribute(item.attr, translated)
  }
}

// Whole sentences come only from the reviewed tables. Any sentence without a reviewed version falls back to piece-by-piece.
async function runGroups(groups: Item[], cache: Map<string, string>, lang: string, id: number): Promise<Item[]> {
  const fallback: Item[] = []
  const keys = [...new Set(groups.map((group) => group.core).filter((key) => !cache.has(key)))]
  const unresolved = new Set<string>()
  for (let i = 0; i < keys.length; i += BATCH_ITEMS) {
    const batch = keys.slice(i, i + BATCH_ITEMS)
    const result = await fetchBatch(lang, batch, true)
    if (id !== runId) return []
    batch.forEach((key, k) => {
      if (!result || result.missed.has(k)) unresolved.add(key)
      else cache.set(key, result.translations[k])
    })
  }
  for (const group of groups) {
    const done = cache.get(group.core)
    if (done && group.kind === 'group' && apply(group, done) === true) continue
    if (group.kind === 'group') fallback.push(...group.plain)
  }
  return fallback
}

async function run(all: Item[], lang: string, id: number) {
  if (all.length === 0) return
  const cache = memory.get(lang) ?? new Map<string, string>()
  memory.set(lang, cache)
  let items: Item[] = all.filter((item) => item.kind !== 'group')
  const groups = all.filter((item) => item.kind === 'group')
  if (groups.length) items = [...items, ...(await runGroups(groups, cache, lang, id))]
  if (id !== runId || items.length === 0) return

  // Reviewed translations first: one quick pass over everything on the page. Only the lines that have no reviewed
  // version go on to the slower live service, so they cannot hold up the rest.
  const unseen = [...new Set(items.map((item) => item.core).filter((core) => !cache.has(core)))]
  const shippedChunks: string[][] = []
  for (let i = 0; i < unseen.length; i += BATCH_ITEMS) shippedChunks.push(unseen.slice(i, i + BATCH_ITEMS).map((text) => (text.length > 4000 ? text.slice(0, 4000) : text)))
  await Promise.all(
    shippedChunks.map(async (chunk) => {
      const result = await fetchBatch(lang, chunk, true)
      if (!result) return
      chunk.forEach((source, i) => {
        if (!result.missed.has(i)) cache.set(source, result.translations[i])
      })
      if (id === runId) for (const item of items) {
        const done = cache.get(item.core.length > 4000 ? item.core.slice(0, 4000) : item.core)
        if (done) apply(item, done)
      }
    }),
  )
  if (id !== runId) return

  let needed = [...new Set(items.map((item) => item.core).filter((core) => !cache.has(core)))]
  let batches: string[][] = []
  const buildBatches = () => {
  batches = []
  let current: string[] = []
  let chars = 0
  for (const text of needed) {
    const clipped = text.length > 4000 ? text.slice(0, 4000) : text
    // The first batch is small so the part of the page on screen changes within a couple of seconds.
    const firstBatch = batches.length === 0
    if (current.length > 0 && (current.length >= (firstBatch ? 8 : BATCH_ITEMS) || chars + clipped.length > (firstBatch ? 1200 : BATCH_CHARS))) {
      batches.push(current)
      current = []
      chars = 0
    }
    current.push(clipped)
    chars += clipped.length
  }
  if (current.length) batches.push(current)
  }
  buildBatches()

  // Apply cached text immediately, then fill in the rest as each batch returns.
  const flush = () => {
    for (const item of items) {
      const done = cache.get(item.core.length > 4000 ? item.core.slice(0, 4000) : item.core)
      if (done) apply(item, done)
    }
  }
  flush()

  // The free translation service rate-limits now and then. Lines it could not do are tried again after a pause.
  let left: string[] = []
  for (let round = 0; round < 2 && id === runId; round++) {
    if (round > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, 6000))
      if (id !== runId) return
      needed = left
      buildBatches()
    }
    left = []
    let next = 0
    const worker = async () => {
      while (next < batches.length && id === runId) {
        const batch = batches[next++]
        const result = await fetchBatch(lang, batch)
        if (id !== runId) return
        if (!result) {
          left.push(...batch)
          continue
        }
        batch.forEach((source, i) => {
          if (result.missed.has(i)) left.push(source)
          else cache.set(source, result.translations[i])
        })
        flush()
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()])
    if (left.length === 0) break
  }
  if (id === runId && left.length > 0) setState({ translateFailed: true })
}

function schedule(nodes: Node[]) {
  nodes.forEach((node) => pending.add(node))
  window.clearTimeout(timer)
  timer = window.setTimeout(async () => {
    const lang = active
    if (!lang) return
    const roots = [...pending].filter((node) => node.isConnected)
    pending = new Set()
    const id = runId
    for (const node of roots) if (node.nodeType === Node.ELEMENT_NODE) swapDiagrams(node as Element, lang)
    const items = roots.flatMap((node) => collect(node, lang))
    if (items.length === 0) return
    await run(inViewFirst(items), lang, id)
  }, 250)
}

function startObserver() {
  observer?.disconnect()
  observer = new MutationObserver((mutations) => {
    const nodes: Node[] = []
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') nodes.push(mutation.target)
      else mutation.addedNodes.forEach((node) => nodes.push(node))
    }
    const fresh = nodes.filter((node) => !(node.nodeType === Node.TEXT_NODE && written.get(node as Text) === (node as Text).data))
    if (fresh.length) schedule(fresh)
  })
  observer.observe(document.body, { childList: true, subtree: true, characterData: true })
}

export function restoreEnglish() {
  runId++
  active = null
  observer?.disconnect()
  observer = null
  window.clearTimeout(timer)
  pending = new Set()
  for (const [node, original] of originals) {
    if (node.isConnected && written.get(node) === node.data) node.data = original
  }
  for (const [el, saved] of attrOriginals) {
    if (!el.isConnected) continue
    for (const [attr, value] of Object.entries(saved)) el.setAttribute(attr, value)
  }
  for (const [img, src] of swappedImages) img.setAttribute('src', src)
  swappedImages.clear()
  originals.clear()
  written.clear()
  attrOriginals.clear()
  document.documentElement.lang = 'en'
  setState({ translating: false, translateFailed: false })
}

export async function translatePage(lang: string) {
  restoreEnglish()
  if (lang === 'en') return
  active = lang
  const id = ++runId
  document.documentElement.lang = LANGUAGES.find((item) => item.code === lang)?.htmlLang ?? lang
  setState({ translating: true, translateFailed: false })
  startObserver()
  swapDiagrams(document.body, lang)
  try {
    const items = inViewFirst(collect(document.body, lang))
    await run(items, lang, id)
  } finally {
    if (id === runId) setState({ translating: false })
  }
}
