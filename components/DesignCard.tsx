import type { Product } from '@/lib/products'

/** Custom Apparel card: a design idea or past work, with a quote request instead of a cart. */
export function DesignCard({ product }: { product: Product }) {
  return (
    <article className="group flex flex-col">
      <div className="aspect-[4/5] overflow-hidden bg-mist">
        <img src={product.image} alt={product.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
      </div>
      <h3 className="mt-4 font-display text-lg leading-snug">{product.name}</h3>
      <a
        href={`/quote?design=${encodeURIComponent(product.id)}`}
        className="mt-4 block w-full border border-charcoal px-4 py-3 text-center text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:bg-charcoal hover:text-white transition-colors"
      >
        Request a quote
      </a>
    </article>
  )
}
