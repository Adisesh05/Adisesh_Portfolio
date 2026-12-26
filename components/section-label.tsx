import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'flex items-center gap-2.5 text-xs uppercase tracking-[0.18em] text-muted-foreground',
        className,
      )}
    >
      <span aria-hidden className="size-1 rounded-full bg-primary" />
      {children}
      <span aria-hidden className="section-rule h-px w-12 bg-border" />
    </p>
  )
}
