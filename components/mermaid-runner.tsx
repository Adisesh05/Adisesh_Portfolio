'use client'

import { useEffect } from 'react'

// Draws every <pre class="mermaid-src"> on the page. The library is loaded only on posts that use it.
export function MermaidRunner() {
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const nodes = Array.from(document.querySelectorAll<HTMLElement>('pre.mermaid-src:not([data-done])'))
      if (!nodes.length) return
      const { default: mermaid } = await import('mermaid')
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        fontFamily: 'Inter, "Segoe UI", Helvetica, Arial, sans-serif',
        themeVariables: {
          darkMode: true,
          background: '#10110e',
          primaryColor: '#171915',
          primaryTextColor: '#e8e6df',
          primaryBorderColor: '#a7cfa1',
          secondaryColor: '#1d2a1d',
          tertiaryColor: '#10110e',
          lineColor: '#a7cfa1',
          textColor: '#e8e6df',
          noteBkgColor: '#1d2a1d',
          noteTextColor: '#e8e6df',
          noteBorderColor: '#a7cfa1',
          actorBkg: '#171915',
          actorBorder: '#a7cfa1',
          actorTextColor: '#e8e6df',
          signalColor: '#a7cfa1',
          signalTextColor: '#e8e6df',
          labelBoxBkgColor: '#1d2a1d',
          labelTextColor: '#e8e6df',
          loopTextColor: '#e8e6df',
          edgeLabelBackground: '#10110e',
          clusterBkg: '#12140f',
          clusterBorder: '#2a2d26',
        },
      })
      for (const [i, node] of nodes.entries()) {
        if (cancelled) return
        try {
          const { svg } = await mermaid.render(`mmd-${Date.now()}-${i}`, node.textContent ?? '')
          node.innerHTML = svg
          node.dataset.done = 'true'
          node.classList.add('is-rendered')
          node.setAttribute('role', 'img')
        } catch {
          node.dataset.done = 'error'
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])
  return null
}
