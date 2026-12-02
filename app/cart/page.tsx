'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { MAX_QUANTITY, itemKey, useCart } from '@/components/CartProvider'
import { SHIPPING_FLAT_RATE, formatPrice, getProduct, sizeUpcharge } from '@/lib/products'

export default function CartPage() {
  const { items, ready, setQuantity, removeItem } = useCart()
  // Current prices from the server (they include sales); fall back to regular prices until loaded.
  const [prices, setPrices] = useState<Record<string, number> | null>(null)
  useEffect(() => {
    fetch('/api/prices').then((r) => r.json()).then((d) => setPrices(d.prices ?? {})).catch(() => setPrices({}))
  }, [])
  /** Price per piece: current (sale) price plus the 2XL+ upcharge. */
  const priceOf = (productId: string, size: string) => (prices?.[productId] ?? getProduct(productId)?.price ?? 0) + sizeUpcharge(size)
  /** Shows an amount once current prices have loaded, so a sale price never flashes the regular price first. */
  const money = (cents: number) => (prices ? formatPrice(cents) : '…')
  const subtotal = items.reduce((sum, i) => sum + priceOf(i.productId, i.size) * i.quantity, 0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function checkout() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error || 'Checkout is unavailable right now.')
      window.location.assign(data.url)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Checkout is unavailable right now.')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-white">
      <Header />

      <section className="px-6 lg:px-10 pt-16 pb-28">
        <div className="max-w-4xl mx-auto">
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-cobalt mb-6">Cart</p>
          <h1>Your cart</h1>

          {!ready ? null : items.length === 0 ? (
            <div className="mt-12">
              <p className="text-lg text-charcoal/75">Your cart is empty.</p>
              <a href="/shop" className="mt-8 inline-flex border border-charcoal px-6 py-3 text-[11px] font-medium uppercase tracking-[0.22em] hover:bg-charcoal hover:text-white transition-colors">
                Go to the shop
              </a>
            </div>
          ) : (
            <>
              <ul className="mt-12 divide-y divide-charcoal/15 border-y border-charcoal/15">
                {items.map((item) => {
                  const product = getProduct(item.productId)
                  if (!product) return null
                  const key = itemKey(item)
                  const unit = priceOf(product.id, item.size)
                  const regular = product.price + sizeUpcharge(item.size)
                  return (
                    <li key={key} className="flex gap-5 py-6">
                      <img src={product.image} alt="" className="w-24 h-28 object-cover bg-mist flex-none" />
                      <div className="flex-1 min-w-0">
                        <p className="font-display text-lg leading-snug">{product.name}</p>
                        <p className="mt-1 text-sm text-charcoal/70">
                          Size {item.size}
                          {item.personalization ? <> &middot; Name: &ldquo;{item.personalization}&rdquo;</> : null}
                        </p>
                        <div className="mt-4 flex items-center gap-4">
                          <label className="sr-only" htmlFor={`qty-${key}`}>Quantity</label>
                          <select
                            id={`qty-${key}`}
                            value={item.quantity}
                            onChange={(e) => setQuantity(key, Number(e.target.value))}
                            className="border border-charcoal/30 bg-white px-3 py-2 text-sm"
                          >
                            {Array.from({ length: MAX_QUANTITY }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                          </select>
                          <button type="button" onClick={() => removeItem(key)} className="text-xs uppercase tracking-[0.18em] text-charcoal/70 underline underline-offset-4 hover:text-charcoal">
                            Remove
                          </button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-medium ${unit < regular ? 'text-red-700' : ''}`}>{money(unit * item.quantity)}</p>
                        {unit < regular && (
                          <p className="text-xs text-charcoal/50"><s>{formatPrice(regular * item.quantity)}</s> Sale</p>
                        )}
                        {item.quantity > 1 && prices && <p className="text-xs text-charcoal/50">{formatPrice(unit)} each</p>}
                      </div>
                    </li>
                  )
                })}
              </ul>

              <dl className="mt-8 ml-auto max-w-xs space-y-2 text-sm">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
                <div className="flex justify-between text-charcoal/70"><dt>Shipping (US)</dt><dd>{formatPrice(SHIPPING_FLAT_RATE)}</dd></div>
                <div className="flex justify-between border-t border-charcoal/15 pt-2 text-base font-medium"><dt>Total</dt><dd>{money(subtotal + SHIPPING_FLAT_RATE)}</dd></div>
              </dl>

              <div className="mt-8 flex flex-col items-end gap-3">
                <button
                  type="button"
                  onClick={checkout}
                  disabled={loading}
                  className="bg-charcoal px-8 py-4 text-[11px] font-medium uppercase tracking-[0.22em] text-white hover:bg-cobalt transition-colors disabled:opacity-60"
                >
                  {loading ? 'Opening checkout…' : 'Check out'}
                </button>
                <p className="text-xs text-charcoal/60">You&rsquo;ll enter shipping and payment details on Stripe&rsquo;s secure checkout page.</p>
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              </div>
            </>
          )}
        </div>
      </section>

      <Footer />
    </main>
  )
}
