'use client'

import { useId, useState } from 'react'
import { useCart } from './CartProvider'
import { PERSONALIZATION_PATTERN, SIZES, type Product } from '@/lib/products'

export function AddToCart({ product }: { product: Product }) {
  const { addItem } = useCart()
  const id = useId()
  const sizes = SIZES[product.sizes]
  const [size, setSize] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [added, setAdded] = useState(false)

  function handleAdd() {
    if (!size) return setError('Choose a size.')
    const personalization = name.trim().replace(/\s+/g, ' ')
    if (product.personalize && !PERSONALIZATION_PATTERN.test(personalization)) {
      return setError('Enter a name (letters only, up to 20 characters).')
    }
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
        <option value="">Select size</option>
        {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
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

      <button
        type="button"
        onClick={handleAdd}
        className="w-full border border-charcoal px-4 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:bg-charcoal hover:text-white transition-colors"
      >
        {added ? 'Added to cart ✓' : 'Add to cart'}
      </button>

      <p role="status" aria-live="polite" className="min-h-[1.25rem] text-xs">
        {error ? <span className="text-red-700">{error}</span> : added ? <a href="/cart" className="text-cobalt underline underline-offset-4">View cart</a> : null}
      </p>
    </div>
  )
}
