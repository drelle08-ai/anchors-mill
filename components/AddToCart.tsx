'use client'

import { useId, useState } from 'react'
import { useCart } from './CartProvider'
import { PERSONALIZATION_PATTERN, SIZES, type Product } from '@/lib/products'

/** Low-stock note appears at this many units or fewer. */
const LOW_STOCK = 3

export function AddToCart({ product, stock }: { product: Product; stock: Record<string, number> }) {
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
    <div className="mt-4 space-y-3">
      <label htmlFor={`${id}-size`} className="sr-only">Size for {product.name}</label>
      <select
        id={`${id}-size`}
        value={size}
        onChange={(e) => { setSize(e.target.value); setError('') }}
        className="w-full border border-charcoal/30 bg-white px-3 py-3 text-sm text-charcoal focus:border-charcoal"
      >
        <option value="">{soldOut ? 'Sold out' : 'Select size'}</option>
        {sizes.map((s) => (
          <option key={s} value={s} disabled={onHand(s) === 0}>{onHand(s) === 0 ? `${s} (sold out)` : s}</option>
        ))}
      </select>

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
        className="w-full disabled:cursor-not-allowed disabled:border-charcoal/30 disabled:text-charcoal/45 disabled:hover:bg-transparent border border-charcoal px-4 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:bg-charcoal hover:text-white transition-colors"
      >
        {soldOut ? 'Sold out' : added ? 'Added to cart ✓' : 'Add to cart'}
      </button>

      <p role="status" aria-live="polite" className="min-h-[1.25rem] text-xs">
        {error ? <span className="text-red-700">{error}</span> : added ? <a href="/cart" className="text-cobalt underline underline-offset-4">View cart</a> : null}
      </p>
    </div>
  )
}
