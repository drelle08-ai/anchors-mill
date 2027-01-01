'use client'

import { useEffect, useState } from 'react'

export type ClientPhotoItem = { src: string; alt: string }

/**
 * The photos for one mockup on a client page. Each photo opens a full-screen view.
 * In that view: Left/Right arrow keys (or the on-screen arrows) step through this mockup's
 * photos, Escape or a click on the backdrop closes it.
 */
export function ClientGallery({
  photos,
  className,
  thumbClassName = 'w-full aspect-square object-contain bg-mist',
  firstFullWidth = false,
}: {
  photos: ClientPhotoItem[]
  className?: string
  /** Classes for each thumbnail image. */
  thumbClassName?: string
  /** Show the first photo across the full width of a two-column grid. */
  firstFullWidth?: boolean
}) {
  const [index, setIndex] = useState<number | null>(null)
  const open = index !== null
  const count = photos.length
  const current = index !== null ? photos[index] : null

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIndex(null)
      if (e.key === 'ArrowLeft') setIndex((i) => (i === null ? i : Math.max(0, i - 1)))
      if (e.key === 'ArrowRight') setIndex((i) => (i === null ? i : Math.min(count - 1, i + 1)))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, count])

  const arrowClass =
    'bg-white px-3 py-2 text-sm text-charcoal disabled:opacity-30 disabled:cursor-default'

  return (
    <>
      <div className={className}>
        {photos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`View larger: ${p.alt}`}
            className={`block w-full cursor-zoom-in${firstFullWidth && i === 0 ? ' col-span-2' : ''}`}
          >
            <img src={p.src} alt={p.alt} className={thumbClassName} />
          </button>
        ))}
      </div>
      {open && current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.alt}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIndex(null)
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-charcoal/90 p-4"
        >
          <img
            src={current.src}
            alt={current.alt}
            className="max-h-[80vh] max-w-full object-contain cursor-zoom-out"
            onClick={() => setIndex(null)}
          />
          <div className="flex items-center gap-3 text-white">
            {count > 1 && (
              <button
                type="button"
                onClick={() => setIndex((i) => (i === null ? i : Math.max(0, i - 1)))}
                disabled={index === 0}
                aria-label="Previous photo"
                className={arrowClass}
              >
                ← Prev
              </button>
            )}
            {count > 1 && <span className="text-sm">{index + 1} of {count}</span>}
            {count > 1 && (
              <button
                type="button"
                onClick={() => setIndex((i) => (i === null ? i : Math.min(count - 1, i + 1)))}
                disabled={index === count - 1}
                aria-label="Next photo"
                className={arrowClass}
              >
                Next →
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIndex(null)}
            className="absolute top-4 right-4 bg-white px-3 py-1 text-sm text-charcoal"
          >
            Close
          </button>
        </div>
      )}
    </>
  )
}
