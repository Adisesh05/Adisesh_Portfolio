'use client'

import { useEffect } from 'react'

// Images below the fold are lazy, which means they only start downloading once you scroll to them.
// After the page has loaded, this quietly fetches them one by one so they are ready by then.
export function ImageWarmup() {
  useEffect(() => {
    let cancelled = false
    let timer = 0

    function warm() {
      // Skip images that are not shown on this screen (for example the phone-only résumé preview on desktop).
      const queue = Array.from(document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')).filter(
        (img) => img.getClientRects().length > 0,
      )
      const next = () => {
        if (cancelled) return
        const img = queue.shift()
        if (!img) return
        img.loading = 'eager'
        if (img.complete) timer = window.setTimeout(next, 0)
        else {
          const done = () => (timer = window.setTimeout(next, 60))
          img.addEventListener('load', done, { once: true })
          img.addEventListener('error', done, { once: true })
        }
      }
      next()
    }

    const start = () => {
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
      if (idle) idle(warm, { timeout: 2500 })
      else timer = window.setTimeout(warm, 1200)
    }
    if (document.readyState === 'complete') start()
    else window.addEventListener('load', start, { once: true })

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      window.removeEventListener('load', start)
    }
  }, [])
  return null
}
