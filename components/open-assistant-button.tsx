'use client'

import type { ReactNode } from 'react'

export const OPEN_ASSISTANT_EVENT = 'portfolio:open-assistant'

export type OpenAssistantDetail = { prompt?: string }

export function OpenAssistantButton({
  children,
  className,
  ariaLabel,
  prompt,
}: {
  children: ReactNode
  className?: string
  ariaLabel?: string
  prompt?: string
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={className}
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent<OpenAssistantDetail>(OPEN_ASSISTANT_EVENT, { detail: prompt ? { prompt } : {} }),
        )
      }
    >
      {children}
    </button>
  )
}
