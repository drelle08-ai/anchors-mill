'use client'

import { useEffect, useState } from 'react'

/** A mockup photo on a client page. Click it to view it larger; Escape or a click closes the view. */
export function ClientPhoto({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`View larger: ${alt}`} className="block w-full cursor-zoom-in">
        <img src={src} alt={alt} className={className} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/90 p-4 cursor-zoom-out"
        >
          <img src={src} alt={alt} className="max-h-full max-w-full object-contain" />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute top-4 right-4 bg-white px-3 py-1 text-sm text-charcoal"
          >
            Close
          </button>
        </div>
      )}
    </>
  )
}
