'use client'

import { useState } from 'react'

/** Main photo with thumbnails (front, back, ...) on the product page. */
export function ProductGallery({ images, alt, badge }: { images: string[]; alt: string; badge?: React.ReactNode }) {
  const [index, setIndex] = useState(0)
  const current = images[Math.min(index, images.length - 1)]

  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden bg-mist">
        <img src={current} alt={index === 0 ? alt : `${alt}, back`} className="w-full h-full object-cover" />
        {badge}
      </div>
      {images.length > 1 && (
        <div className="mt-4 flex gap-3">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={i === 0 ? 'Show front' : 'Show back'}
              aria-pressed={i === index}
              className={`w-20 aspect-[4/5] overflow-hidden bg-mist border-2 ${i === index ? 'border-charcoal' : 'border-transparent hover:border-charcoal/30'}`}
            >
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
