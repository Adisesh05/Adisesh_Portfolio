// Reads the page aloud with the browser's built-in speech voices.
// Click once to start, again to stop, and a third time to choose between resuming and starting over.
import { setState } from '@/lib/page-tools/state'
import { LANGUAGES } from '@/lib/languages'

const BLOCKS = 'h1,h2,h3,h4,p,li,blockquote,dt,dd,figcaption,summary'
const HIGHLIGHT = 'tts-reading'
const MAX_CHUNK = 200

let blocks: HTMLElement[] = []
let blockIndex = 0
let session = 0
let current: HTMLElement | null = null

export function readerSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
}

function visible(el: HTMLElement) {
  return el.getClientRects().length > 0
}

function collectBlocks() {
  const roots = [document.getElementById('main'), document.querySelector('footer')].filter((r): r is HTMLElement => Boolean(r))
  const found: HTMLElement[] = []
  for (const root of roots) {
    for (const el of Array.from(root.querySelectorAll<HTMLElement>(BLOCKS))) {
      if (el.closest('[data-no-read],[aria-hidden="true"],header,nav,button,[role="dialog"]')) continue
      if (el.querySelector(BLOCKS)) continue // read the inner blocks instead
      if (!visible(el)) continue
      if ((el.innerText || '').trim().length < 2) continue
      found.push(el)
    }
  }
  return found
}

function chunksOf(text: string) {
  const clean = text.replace(/\s+/g, ' ').trim()
  const sentences = clean.match(/[^.!?।]+[.!?।]*\s*/g) ?? [clean]
  const chunks: string[] = []
  let buffer = ''
  for (const sentence of sentences) {
    if ((buffer + sentence).length > MAX_CHUNK && buffer) {
      chunks.push(buffer.trim())
      buffer = ''
    }
    if (sentence.length > MAX_CHUNK) {
      for (let i = 0; i < sentence.length; i += MAX_CHUNK) chunks.push(sentence.slice(i, i + MAX_CHUNK).trim())
    } else {
      buffer += sentence
    }
  }
  if (buffer.trim()) chunks.push(buffer.trim())
  return chunks.filter(Boolean)
}

function voicesReady(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const have = window.speechSynthesis.getVoices()
    if (have.length) return resolve(have)
    const done = () => resolve(window.speechSynthesis.getVoices())
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true })
    window.setTimeout(done, 1200)
  })
}

async function pickVoice(tag: string) {
  const voices = await voicesReady()
  const prefix = tag.split('-')[0].toLowerCase()
  const matches = voices.filter((voice) => voice.lang.toLowerCase().replace('_', '-').startsWith(prefix))
  const exact = matches.find((voice) => voice.lang.toLowerCase().replace('_', '-') === tag.toLowerCase())
  const local = matches.find((voice) => voice.localService)
  return { voice: exact ?? local ?? matches[0] ?? null, hasAny: voices.length > 0 }
}

function mark(el: HTMLElement | null) {
  current?.classList.remove(HIGHLIGHT)
  current = el
  if (!el) return
  el.classList.add(HIGHLIGHT)
  const rect = el.getBoundingClientRect()
  const comfortable = rect.top > 120 && rect.bottom < window.innerHeight - 40
  if (!comfortable) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  }
}

function clearMark() {
  mark(null)
}

async function speakFrom(index: number, lang: string) {
  const mine = ++session
  const code = LANGUAGES.find((item) => item.code === lang)?.speech ?? 'en-US'
  const { voice, hasAny } = await pickVoice(code)
  if (mine !== session) return

  const wanted = LANGUAGES.find((item) => item.code === lang)
  if (!voice && lang !== 'en' && hasAny) {
    const label = wanted?.label ?? lang
    const alt = wanted && !wanted.romanized ? LANGUAGES.find((item) => item.romanized && item.code.startsWith(lang)) : null
    setState({
      reader: 'idle',
      readerNote: `This device has no ${label} voice installed, so it cannot read the page aloud in ${label}.${
        alt ? ` Try "${alt.label}", which any device can read, or add a ${label} voice in your device's language settings.` : ` Add a ${label} voice in your device's language settings, or switch language.`
      }`,
    })
    return
  }

  blocks = collectBlocks()
  if (blocks.length === 0) {
    setState({ reader: 'idle', readerNote: 'There is nothing on this page to read.' })
    return
  }
  blockIndex = Math.min(Math.max(index, 0), blocks.length - 1)
  setState({ reader: 'reading', readerNote: null })

  const speakBlock = () => {
    if (mine !== session) return
    if (blockIndex >= blocks.length) {
      clearMark()
      blockIndex = 0
      setState({ reader: 'idle' })
      return
    }
    const el = blocks[blockIndex]
    if (!el.isConnected) {
      blockIndex++
      speakBlock()
      return
    }
    mark(el)
    const chunks = chunksOf(el.innerText || '')
    let i = 0
    const speakChunk = () => {
      if (mine !== session) return
      if (i >= chunks.length) {
        blockIndex++
        speakBlock()
        return
      }
      const utterance = new SpeechSynthesisUtterance(chunks[i++])
      utterance.lang = voice?.lang ?? code
      if (voice) utterance.voice = voice
      utterance.rate = 1
      utterance.onend = speakChunk
      utterance.onerror = (event) => {
        if (mine !== session) return
        if (event.error === 'canceled' || event.error === 'interrupted') return
        speakChunk()
      }
      window.speechSynthesis.speak(utterance)
    }
    speakChunk()
  }
  window.speechSynthesis.cancel()
  window.setTimeout(speakBlock, 60)
}

export function startReading(lang: string) {
  if (!readerSupported()) return
  void speakFrom(0, lang)
}

export function resumeReading(lang: string) {
  if (!readerSupported()) return
  void speakFrom(blockIndex, lang)
}

/** Stops speaking but remembers the paragraph, so the visitor can resume from it. */
export function stopReading() {
  if (!readerSupported()) return
  session++
  window.speechSynthesis.cancel()
  setState({ reader: blockIndex > 0 || current ? 'stopped' : 'idle' })
}

/** Stops and forgets the position (page change, language change). */
export function resetReading() {
  if (!readerSupported()) return
  session++
  window.speechSynthesis.cancel()
  blockIndex = 0
  blocks = []
  clearMark()
  setState({ reader: 'idle', readerNote: null })
}
