import { AddToCart } from './AddToCart'
import { SIZES, formatPrice, type Product } from '@/lib/products'

/** Shop card for an item on hand. `stock` is units per size; missing sizes count as 0. */
export function ProductCard({ product, stock }: { product: Product; stock: Record<string, number> }) {
  const soldOut = SIZES[product.sizes].every((s) => (stock[s] ?? 0) <= 0)
  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden bg-mist">
        <img src={product.image} alt={product.name} loading="lazy" className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${soldOut ? 'opacity-60' : ''}`} />
        {product.backImage && (
          <img src={product.backImage} alt={`${product.name}, back`} loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        )}
        {soldOut && <span className="absolute left-3 top-3 bg-charcoal px-3 py-1 text-[11px] font-medium uppercase tracking-[0.22em] text-white">Sold out</span>}
      </div>
      <h3 className="mt-4 font-display text-lg leading-snug">{product.name}</h3>
      <p className="mt-1 text-sm text-charcoal/75">{formatPrice(product.price)}</p>
      <AddToCart product={product} stock={stock} />
    </article>
  )
}
