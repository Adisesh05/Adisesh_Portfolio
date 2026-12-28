import Image from 'next/image'
import { Image as ImageGlyph } from 'lucide-react'
import { blurFor } from '@/lib/blur-data'
import { cn } from '@/lib/utils'

type Props = {
  label: string
  src?: string | null
  alt?: string
  className?: string
  sizes?: string
  priority?: boolean
  rounded?: boolean
}

// Renders the real image when `src` is set; otherwise a quiet placeholder
// that stays out of the way until real artwork is added.
export function ImagePlaceholder({ label, src, alt = '', className, sizes = '100vw', priority, rounded }: Props) {
  if (src) {
    return (
      <div className={cn('relative overflow-hidden bg-secondary/40', rounded && 'rounded-sm', className)}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          placeholder={blurFor(src) ? 'blur' : 'empty'}
          blurDataURL={blurFor(src)}
          className="object-cover"
        />
      </div>
    )
  }

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden bg-secondary/40',
        rounded && 'rounded-sm',
        className,
      )}
    >
      <span className="flex flex-col items-center gap-2 text-muted-foreground">
        <ImageGlyph aria-hidden className="size-5" strokeWidth={1.5} />
        <span className="text-xs">{label}</span>
      </span>
    </div>
  )
}
