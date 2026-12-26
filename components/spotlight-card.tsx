'use client'

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function SpotlightCard({
  children,
  className,
  tilt = true,
}: {
  children: ReactNode
  className?: string
  tilt?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const pointRef = useRef({ x: 0, y: 0, tilt: false })

  // One style write per frame: pointermove fires far faster than the compositor can use.
  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    pointRef.current = { x: event.clientX, y: event.clientY, tilt: tilt && event.pointerType !== 'touch' }
    if (frameRef.current) return
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = 0
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const x = (pointRef.current.x - rect.left) / rect.width
      const y = (pointRef.current.y - rect.top) / rect.height
      el.style.setProperty('--mx', `${x * 100}%`)
      el.style.setProperty('--my', `${y * 100}%`)

      if (pointRef.current.tilt) {
        el.style.setProperty('--rx', `${(0.5 - y) * 5}deg`)
        el.style.setProperty('--ry', `${(x - 0.5) * 5}deg`)
      }
    })
  }

  useEffect(() => () => {
    if (frameRef.current) window.cancelAnimationFrame(frameRef.current)
  }, [])

  function handlePointerLeave() {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn('card-spot', tilt && 'tilt-card', className)}
    >
      {children}
      <span aria-hidden className="card-spot-glow" />
    </div>
  )
}
