'use client'

import { useRef, useState, type PointerEvent } from 'react'
import Image from 'next/image'
import { blurFor } from '@/lib/blur-data'
import { ChevronLeft, ChevronRight, Image as ImageGlyph } from 'lucide-react'
import { cn } from '@/lib/utils'

type CarouselImage = {
  src: string
  alt: string
}

type Props = {
  images: CarouselImage[]
  label: string
  sizes?: string
  aspect?: string
}

export function CardCarousel({ images, label, sizes = '(min-width: 1024px) 30vw, 100vw', aspect = 'aspect-[4/3]' }: Props) {
  const [index, setIndex] = useState(0)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const dragX = useRef<number | null>(null)

  const count = images.length
  const current = count > 0 ? index % count : 0
  const active = count > 0 ? images[current] : null
  const showImage = active !== null && failedSrc !== active.src

  function go(delta: number) {
    if (count < 2) return
    setIndex((value) => (value + delta + count) % count)
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    dragX.current = event.clientX
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (dragX.current === null) return
    const delta = event.clientX - dragX.current
    dragX.current = null
    if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1)
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`${label} images`}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragX.current = null
      }}
      className={cn(
        'relative w-full touch-pan-y',
        aspect,
        ' overflow-hidden bg-secondary/40',
        count > 1 && 'cursor-grab active:cursor-grabbing',
      )}
    >
      {showImage ? (
        <span key={active.src} className="animate-image-in absolute inset-0 block">
          <Image
            src={active.src}
            alt={active.alt}
            fill
            sizes={sizes}
            placeholder={blurFor(active.src) ? 'blur' : 'empty'}
            blurDataURL={blurFor(active.src)}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            onError={() => setFailedSrc(active?.src ?? null)}
          />
        </span>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center text-muted-foreground">
          <ImageGlyph aria-hidden className="size-5" strokeWidth={1.5} />
          <span className="text-xs">{label}: image unavailable</span>
        </div>
      )}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={`Previous photo of ${label}`}
            className="absolute left-3 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-background/80 text-foreground backdrop-blur transition-colors hover:border-primary/50 hover:text-primary"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={`Next photo of ${label}`}
            className="absolute right-3 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-background/80 text-foreground backdrop-blur transition-colors hover:border-primary/50 hover:text-primary"
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>

          <span className="absolute right-3 top-3 rounded-full border border-border/70 bg-background/80 px-2 py-0.5 text-[0.625rem] tabular-nums text-muted-foreground backdrop-blur">
            {current + 1} / {count}
          </span>

          <div className="absolute inset-x-0 bottom-3 flex justify-center">
            <div className="flex items-center gap-1.5 rounded-full border border-border/70 bg-background/80 px-2 py-1.5 backdrop-blur">
              {images.map((image, i) => (
                <button
                  key={image.src}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Show photo ${i + 1} of ${count} for ${label}`}
                  aria-current={i === current ? 'true' : undefined}
                  className={cn(
                    'relative h-1.5 rounded-full transition-all duration-300 before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[""]',
                    i === current ? 'w-5 bg-primary' : 'w-1.5 bg-muted-foreground/50 hover:bg-muted-foreground',
                  )}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
