'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true)
      return
    }

    function inView() {
      if (!el) return false
      const rect = el.getBoundingClientRect()
      return rect.top < window.innerHeight * 0.94 && rect.bottom > 0
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) reveal()
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.01 },
    )

    // Observer callbacks can be deferred while a tab is hidden; this keeps content from staying hidden.
    function reveal() {
      if (inView()) setVisible(true)
      observer.disconnect()
      window.removeEventListener('scroll', check)
      document.removeEventListener('visibilitychange', check)
    }

    function check() {
      if (inView()) reveal()
    }

    observer.observe(el)
    window.requestAnimationFrame(check)
    window.addEventListener('scroll', check, { passive: true })
    document.addEventListener('visibilitychange', check)

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  return (
    <div
      ref={ref}
      data-visible={visible}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn('reveal', className)}
    >
      {children}
    </div>
  )
}
