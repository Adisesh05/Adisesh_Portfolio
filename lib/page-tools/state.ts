// Small shared store for the language, text size and read-aloud controls.

// 87.5% of the browser's size is the default: it is what the design was tuned for and reads comfortably on most screens.
export const TEXT_SCALES = [0.75, 0.875, 1, 1.125, 1.25, 1.5] as const
export const DEFAULT_SCALE_INDEX = 1

export type ReaderStatus = 'idle' | 'reading' | 'stopped'

export type ToolsState = {
  lang: string
  scaleIndex: number
  translating: boolean
  translateFailed: boolean
  reader: ReaderStatus
  readerNote: string | null
  readerSupported: boolean
}

let state: ToolsState = {
  lang: 'en',
  scaleIndex: DEFAULT_SCALE_INDEX,
  translating: false,
  translateFailed: false,
  reader: 'idle',
  readerNote: null,
  readerSupported: true,
}

const listeners = new Set<() => void>()

export const getState = () => state
export const getServerState = () => state

export function setState(patch: Partial<ToolsState>) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Every visit starts the same way: English, default text size, nothing being read. Choices last until the page is reloaded. */
export function loadSaved() {
  try {
    // Older versions remembered these choices; clear them so nothing is carried over.
    localStorage.removeItem('pt-scale-v2')
    localStorage.removeItem('pt-lang')
  } catch {
    // Storage can be blocked; there is nothing to clear then.
  }
  return { lang: 'en', scaleIndex: DEFAULT_SCALE_INDEX }
}

export function applyScale(index: number) {
  document.documentElement.style.fontSize = `${TEXT_SCALES[index] * 100}%`
}

export function setScale(index: number) {
  const next = Math.min(TEXT_SCALES.length - 1, Math.max(0, index))
  applyScale(next)
  setState({ scaleIndex: next })
}
