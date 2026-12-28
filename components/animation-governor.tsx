'use client'

import { useEffect } from 'react'

// Looping animations only run while their section is on screen. Offscreen sections are
// marked so CSS can pause them, which keeps scrolling smooth on phones.
export function AnimationGovernor() {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.toggleAttribute('data-offscreen', !entry.isIntersecting)
        }
      },
      { rootMargin: '120px 0px' },
    )
    const watch = () =>
      document.querySelectorAll('section, [data-pause-offscreen]').forEach((el) => observer.observe(el))
    watch()

    // While a finger is scrolling, decorative animations stand still so every frame goes to scrolling.
    let timer = 0
    const root = document.documentElement
    const onScroll = () => {
      root.setAttribute('data-scrolling', '')
      window.clearTimeout(timer)
      timer = window.setTimeout(() => root.removeAttribute('data-scrolling'), 140)
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    const mutations = new MutationObserver(watch)
    mutations.observe(document.body, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      mutations.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.clearTimeout(timer)
    }
  }, [])
  return null
}
