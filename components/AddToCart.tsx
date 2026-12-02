'use client'

import { useId, useState } from 'react'
import { useCart } from './CartProvider'
import { PERSONALIZATION_PATTERN, SIZES, SIZE_UPCHARGE, formatPrice, sizeUpcharge, type Product } from '@/lib/products'

/** Low-stock note appears at this many units or fewer. */
const LOW_STOCK = 3
const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'

/**
 * Product-page buy box: price (updates with the chosen size, since 2XL and up cost more),
 * the color picker passed in as `children`, size buttons, and Add to cart.
 */
export function AddToCart({ product, stock, salePrice, children }: {
  product: Product
  stock: Record<string, number>
  salePrice?: number
  children?: React.ReactNode
}) {
  const { addItem, items } = useCart()
  const id = useId()
  const sizes = SIZES[product.sizes]
  const [size, setSize] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [added, setAdded] = useState(false)
  const onHand = (s: string) => Math.max(0, stock[s] ?? 0)
  const soldOut = sizes.every((s) => onHand(s) === 0)
  const left = size ? onHand(size) : 0

  const extra = sizeUpcharge(size)
  const regular = product.price + extra
  const now = salePrice != null ? salePrice + extra : regular
  // Sizes on this item that cost more, e.g. "2XL and up add $2".
  const largeSizes = sizes.filter((s) => SIZE_UPCHARGE[s])
  const upchargeNote = largeSizes.length ? `${largeSizes[0]} and up add ${formatPrice(SIZE_UPCHARGE[largeSizes[0]])}` : ''

  function choose(s: string) {
    setSize(s)
    setError('')
  }

  function handleAdd() {
    if (!size) return setError('Choose a size.')
    const personalization = name.trim().replace(/\s+/g, ' ')
    if (product.personalize && !PERSONALIZATION_PATTERN.test(personalization)) {
      return setError('Enter a name (letters only, up to 20 characters).')
    }
    const inCart = items.filter((i) => i.productId === product.id && i.size === size).reduce((n, i) => n + i.quantity, 0)
    if (inCart + 1 > onHand(size)) return setError(`Only ${onHand(size)} in size ${size}, and they're in your cart.`)
    setError('')
    addItem({ productId: product.id, size, ...(product.personalize ? { personalization } : {}) })
    setAdded(true)
    setTimeout(() => setAdded(false), 2500)
  }

  return (
    <div>
      <p className="mt-4 text-xl" aria-live="polite">
        {now < regular ? (
          <>
            <span className="font-medium text-red-700">{formatPrice(now)}</span>{' '}
            <s className="text-charcoal/50" aria-label={`was ${formatPrice(regular)}`}>{formatPrice(regular)}</s>
          </>
        ) : (
          formatPrice(now)
        )}
        {size && extra > 0 && <span className="ml-2 text-sm text-charcoal/60">for {size}</span>}
      </p>

      {children}

      <fieldset className="mt-8 max-w-md">
        <legend className={`${label} text-charcoal`}>
          Size{size && <>: <span className="normal-case tracking-normal text-sm font-normal">{size}</span></>}
        </legend>
        <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
          {sizes.map((s) => {
            const out = onHand(s) === 0
            const plus = sizeUpcharge(s)
            return (
              <button
                key={s}
                type="button"
                onClick={() => choose(s)}
                disabled={out}
                aria-pressed={size === s}
                aria-label={`${s}${plus ? `, adds ${formatPrice(plus)}` : ''}${out ? ', sold out' : ''}`}
                className={`relative flex h-14 flex-col items-center justify-center border text-sm transition-colors ${
                  size === s
                    ? 'border-charcoal bg-charcoal text-white'
                    : out
                      ? 'cursor-not-allowed border-charcoal/15 text-charcoal/35 line-through'
                      : 'border-charcoal/30 text-charcoal hover:border-charcoal'
                }`}
              >
                <span className="font-medium">{s}</span>
                {plus > 0 && !out && <span className={`text-[10px] ${size === s ? 'text-white/80' : 'text-charcoal/55'}`}>+{formatPrice(plus)}</span>}
              </button>
            )
          })}
        </div>
        {upchargeNote && <p className="mt-3 text-xs text-charcoal/60">{upchargeNote}.</p>}
      </fieldset>

      <div className="mt-6 max-w-md space-y-3">
        {product.personalize && (
          <>
            <label htmlFor={`${id}-name`} className="sr-only">Name to print on {product.name}</label>
            <input
              id={`${id}-name`}
              type="text"
              value={name}
              maxLength={20}
              onChange={(e) => { setName(e.target.value); setError('') }}
              placeholder="Name to print"
              autoComplete="off"
              className="w-full border border-charcoal/30 px-3 py-3 text-sm text-charcoal placeholder:text-charcoal/45 focus:border-charcoal"
            />
          </>
        )}

        {size && left > 0 && left <= LOW_STOCK && <p className="text-xs font-medium text-cobalt">Only {left} left in {size}</p>}

        <button
          type="button"
          onClick={handleAdd}
          disabled={soldOut}
          className="w-full disabled:cursor-not-allowed disabled:border-charcoal/30 disabled:bg-transparent disabled:text-charcoal/45 border border-charcoal bg-charcoal px-4 py-4 text-[11px] font-medium uppercase tracking-[0.22em] text-white hover:bg-cobalt hover:border-cobalt transition-colors"
        >
          {soldOut ? 'Sold out' : added ? 'Added to cart ✓' : size ? `Add to cart · ${formatPrice(now)}` : 'Add to cart'}
        </button>

        <p role="status" aria-live="polite" className="min-h-[1.25rem] text-xs">
          {error ? <span className="text-red-700">{error}</span> : added ? <a href="/cart" className="text-cobalt underline underline-offset-4">View cart</a> : null}
        </p>
      </div>
    </div>
  )
}
