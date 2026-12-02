import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ProductCard, type ColorOption } from '@/components/ProductCard'
import { getShopInventory, salePriceOf, type ShopInventory } from '@/lib/inventory'
import { CATEGORIES, SHIPPING_FLAT_RATE, SIZES, baseName, formatPrice, type Product } from '@/lib/products'

// Stock changes with every sale, so this page is built on each visit.
export const dynamic = 'force-dynamic'

export const metadata = {
  title: "Shop - Anchor's Mill",
  description: "Anchor's Mill apparel in stock and ready to ship.",
}

/** One card per style: shows the first color with stock, plus a swatch for each listed color. */
function cardsFor(products: Product[], inventory: ShopInventory) {
  const isSoldOut = (p: Product) => SIZES[p.sizes].every((s) => (inventory.stock.get(p.id)?.[s] ?? 0) <= 0)
  const groups = new Map<string, Product[]>()
  for (const p of products) {
    const key = p.style ?? p.id
    groups.set(key, [...(groups.get(key) ?? []), p])
  }
  return [...groups.values()].map((variants) => {
    const shown = variants.find((v) => !isSoldOut(v)) ?? variants[0]
    const colors: ColorOption[] = variants.filter((v) => v.color).map((v) => ({ id: v.id, name: v.color!.name, hex: v.color!.hex, soldOut: isSoldOut(v) }))
    return { product: shown, name: baseName(shown), soldOut: variants.every(isSoldOut), salePrice: salePriceOf(inventory, shown), colors }
  })
}

export default async function ShopPage() {
  let inventory: ShopInventory | null = null
  try {
    inventory = await getShopInventory()
  } catch (error) {
    console.error('Shop inventory unavailable:', error)
  }

  const sections = inventory
    ? CATEGORIES.map((c) => ({ ...c, products: c.products.filter((p) => inventory!.listed.has(p.id)) })).filter((c) => c.products.length > 0)
    : []

  return (
    <main className="min-h-screen bg-white">
      <Header />

      <section className="px-6 lg:px-10 pt-16 pb-12">
        <div className="max-w-7xl mx-auto">
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-cobalt mb-6">Shop</p>
          <h1>In stock, ready to ship</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-charcoal/75">
            These pieces are printed and on hand. Choose an item to see its details, colors and sizes, then check out securely with Stripe.{' '}
            {formatPrice(SHIPPING_FLAT_RATE)} flat-rate shipping within the US.
          </p>
          {sections.length > 1 && (
            <nav aria-label="Shop categories" className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
              {sections.map((c) => (
                <a key={c.slug} href={`#${c.slug}`} className="text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:text-cobalt transition-colors">
                  {c.name}
                </a>
              ))}
            </nav>
          )}
        </div>
      </section>

      {sections.length === 0 ? (
        <section className="px-6 lg:px-10 pb-28">
          <div className="max-w-7xl mx-auto border-t border-charcoal/15 pt-10">
            <p className="text-lg text-charcoal/75">
              {inventory ? 'New pieces are on the way. Check back soon.' : 'The shop is taking a short break. Please check back soon.'}
            </p>
            <a href="/#collections" className="mt-6 inline-flex items-center gap-2 border border-charcoal px-5 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:bg-charcoal hover:text-white transition-colors">
              Want something made? See custom apparel <span aria-hidden="true">&#8599;</span>
            </a>
          </div>
        </section>
      ) : (
        sections.map((category) => (
          <section key={category.slug} id={category.slug} className="px-6 lg:px-10 pb-20 scroll-mt-28">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-2xl md:text-3xl border-t border-charcoal/15 pt-10 mb-8">{category.name}</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
                {cardsFor(category.products, inventory!).map((card) => (
                  <ProductCard key={card.product.id} {...card} />
                ))}
              </div>
            </div>
          </section>
        ))
      )}

      <Footer />
    </main>
  )
}
