'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { ShopGroup } from '@/lib/shopGroups'
import { blankTitle } from '@/lib/shop'
import { formatPrice } from '@/lib/products'

/**
 * One card per design and garment. Hovering a swatch (or tapping it on a phone) shows that
 * color's photo and brand; tapping the photo or name opens the color that is showing.
 */
export function ShopGroupCard({ group }: { group: ShopGroup }) {
  const [active, setActive] = useState(group.defaultIndex)
  const color = group.colors[active]
  const dimmed = color.soldOut

  const onSale = group.fromCurrent < group.fromRegular

  return (
    <article className="group">
      <Link href={color.href} className="block">
        <div className="relative aspect-[4/5] overflow-hidden bg-mist">
          <img
            src={color.image}
            alt={`${group.designName}, ${blankTitle(color.brand, color.name)}`}
            loading="lazy"
            className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 ${dimmed ? 'opacity-40' : ''}`}
          />
          {dimmed && (
            <span className="absolute bottom-3 left-3 bg-white px-2 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-charcoal">
              Sold out
            </span>
          )}
        </div>
        <p className="mt-4 font-display text-lg leading-snug">{group.designName}</p>
        <p className="text-sm text-charcoal/70">{blankTitle(color.brand, color.name)}</p>
      </Link>

      {group.colors.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Colors">
          {group.colors.map((c, i) => (
            <button
              key={c.id}
              type="button"
              title={c.soldOut ? `${c.name} (sold out)` : c.name}
              aria-label={c.soldOut ? `${c.name}, sold out` : c.name}
              aria-pressed={i === active}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              className={`h-5 w-5 rounded-full border border-charcoal/25 transition-all ${i === active ? 'ring-2 ring-charcoal ring-offset-2' : ''} ${c.soldOut ? 'opacity-40' : ''}`}
              style={{ background: c.hex }}
            />
          ))}
        </div>
      )}

      <p className="mt-2 text-sm font-medium">
        {group.soldOut ? (
          <span className="text-charcoal/50">Sold out</span>
        ) : onSale ? (
          <>
            <span className="text-red-700">From {formatPrice(group.fromCurrent)}</span>{' '}
            <s className="text-charcoal/50">{formatPrice(group.fromRegular)}</s>
          </>
        ) : (
          <>From {formatPrice(group.fromRegular)}</>
        )}
      </p>
    </article>
  )
}
