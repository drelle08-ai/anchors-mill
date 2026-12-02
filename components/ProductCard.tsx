import { formatPrice, type Product } from '@/lib/products'

export type ColorOption = { id: string; name: string; hex: string; soldOut: boolean }

/**
 * Shop grid card for an item on hand. The whole card opens the product page, where the
 * shopper picks a color and size. `colors` lists every color in the Shop (empty for single-color items).
 */
export function ProductCard({ product, name, soldOut, salePrice, colors }: {
  product: Product
  name: string
  soldOut: boolean
  salePrice?: number
  colors: ColorOption[]
}) {
  return (
    <article className="group relative flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden bg-mist">
        <img src={product.image} alt={product.name} loading="lazy" className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${soldOut ? 'opacity-60' : ''}`} />
        {product.backImage && (
          <img src={product.backImage} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        )}
        {soldOut ? (
          <span className="absolute left-3 top-3 z-10 bg-charcoal px-3 py-1 text-[11px] font-medium uppercase tracking-[0.22em] text-white">Sold out</span>
        ) : salePrice ? (
          <span className="absolute left-3 top-3 z-10 bg-red-700 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.22em] text-white">Sale</span>
        ) : null}
      </div>
      <h3 className="mt-4 font-display text-lg leading-snug">
        {/* Stretched link: the whole card is clickable. */}
        <a href={`/shop/${product.id}`} className="after:absolute after:inset-0 hover:text-cobalt transition-colors">{name}</a>
      </h3>
      {salePrice ? (
        <p className="mt-1 text-sm">
          <span className="font-medium text-red-700">{formatPrice(salePrice)}</span>{' '}
          <s className="text-charcoal/50" aria-label={`was ${formatPrice(product.price)}`}>{formatPrice(product.price)}</s>
        </p>
      ) : (
        <p className="mt-1 text-sm text-charcoal/75">{formatPrice(product.price)}</p>
      )}
      {colors.length > 1 && (
        <div className="mt-3 flex items-center gap-2">
          {colors.map((c) => (
            <span key={c.id} title={c.name} className={`h-4 w-4 rounded-full border border-charcoal/20 ${c.soldOut ? 'opacity-40' : ''}`} style={{ background: c.hex }} />
          ))}
          <span className="text-xs text-charcoal/60">{colors.length} colors</span>
        </div>
      )}
      <span aria-hidden="true" className="mt-4 block border border-charcoal px-4 py-3 text-center text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal group-hover:bg-charcoal group-hover:text-white transition-colors">
        {soldOut ? 'View details' : 'Choose options'}
      </span>
    </article>
  )
}
