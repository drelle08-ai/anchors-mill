import { AddToCart } from './AddToCart'
import { formatPrice, type Product } from '@/lib/products'

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group flex flex-col">
      <div className="aspect-[4/5] overflow-hidden bg-mist">
        <img src={product.image} alt={product.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
      </div>
      <h3 className="mt-4 font-display text-lg leading-snug">{product.name}</h3>
      <p className="mt-1 text-sm text-charcoal/75">{formatPrice(product.price)}</p>
      <AddToCart product={product} />
    </article>
  )
}
