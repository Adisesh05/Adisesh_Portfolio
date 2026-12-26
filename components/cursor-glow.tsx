'use client'

import { useEffect, useRef } from 'react'

export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = glowRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let targetX = window.innerWidth * 0.5
    let targetY = window.innerHeight * 0.3
    let x = targetX
    let y = targetY
    let frame = 0
    let visible = false

    function place(nextX: number, nextY: number) {
      el!.style.transform = `translate3d(${nextX}px, ${nextY}px, 0) translate(-50%, -50%)`
    }

    function render() {
      frame = 0
      x += (targetX - x) * 0.16
      y += (targetY - y) * 0.16
      place(x, y)
      if (Math.abs(targetX - x) > 0.4 || Math.abs(targetY - y) > 0.4) {
        frame = window.requestAnimationFrame(render)
      }
    }

    function handleMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      targetX = event.clientX
      targetY = event.clientY
      if (!visible) {
        visible = true
        x = targetX
        y = targetY
        place(x, y)
        el!.style.opacity = '1'
      }
      if (!frame) frame = window.requestAnimationFrame(render)
    }

    function handleLeave() {
      visible = false
      el!.style.opacity = '0'
    }

    window.addEventListener('pointermove', handleMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', handleLeave)
    window.addEventListener('blur', handleLeave)

    return () => {
      window.removeEventListener('pointermove', handleMove)
      document.documentElement.removeEventListener('pointerleave', handleLeave)
      window.removeEventListener('blur', handleLeave)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div
      ref={glowRef}
      aria-hidden
      className="cursor-glow pointer-events-none fixed left-0 top-0 z-0 size-[46rem] rounded-full opacity-0"
      style={{
        background:
          'radial-gradient(circle, color-mix(in oklab, var(--primary) 10%, transparent) 0%, transparent 62%)',
      }}
    />
  )
}
