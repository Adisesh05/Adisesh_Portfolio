'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Parallax({
  children,
  speed = 0.15,
  className,
}: {
  children: ReactNode
  speed?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const node: HTMLDivElement = el
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    function update() {
      frame = 0
      if (reduce.matches) {
        node.style.transform = ''
        return
      }
      const host = node.parentElement ?? node
      const rect = host.getBoundingClientRect()
      if (rect.bottom < -160 || rect.top > window.innerHeight + 160) return
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -speed
      node.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`
    }

    function onScroll() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [speed])

  return (
    <div ref={ref} aria-hidden className={cn('pointer-events-none will-change-transform', className)}>
      {children}
    </div>
  )
}
