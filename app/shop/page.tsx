import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { getShopItems, type ShopItem } from '@/lib/blankShop'
import { SHIPPING_FLAT_RATE, formatPrice } from '@/lib/products'
import { blankTitle, itemPrice, regularItemPrice } from '@/lib/shop'

// Stock changes with every sale, so this page is built on each visit.
export const dynamic = 'force-dynamic'

export const metadata = {
  title: "Shop - Anchor's Mill",
  description: "Jesus Over Everything on in-stock blanks, ready to ship.",
}

const GARMENT_LABELS: Record<string, string> = {
  't-shirt': 'T-Shirts',
  'long sleeve': 'Long sleeves',
  sweatshirt: 'Sweatshirts',
  hoodie: 'Hoodies',
  onesie: 'Infants & Babies',
}

/** Garment types in a fixed order, with anything else after them, alphabetically. */
function sections(blanks: ShopItem[]) {
  const groups = new Map<string, ShopItem[]>()
  for (const b of blanks) {
    const name = GARMENT_LABELS[b.garment.toLowerCase()] ?? b.garment
    groups.set(name, [...(groups.get(name) ?? []), b])
  }
  const order = Object.values(GARMENT_LABELS)
  return [...groups.entries()].sort(([a], [b]) => (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b)) || a.localeCompare(b))
}

export default async function ShopPage() {
  let blanks: ShopItem[] | null = null
  try {
    blanks = await getShopItems()
  } catch (error) {
    console.error('Shop unavailable:', error)
  }
  const groups = blanks ? sections(blanks) : []

  return (
    <main className="min-h-screen bg-white">
      <Header />

      <section className="px-6 lg:px-10 pt-16 pb-12">
        <div className="max-w-7xl mx-auto">
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-cobalt mb-6">Shop</p>
          <h1>In stock, ready to ship</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-charcoal/75">
            Choose a design, garment and color, then your size. In-stock pieces are ready to ship.{' '}
            {formatPrice(SHIPPING_FLAT_RATE)} flat-rate shipping within the US.
          </p>
        </div>
      </section>

      {groups.length === 0 ? (
        <section className="px-6 lg:px-10 pb-28">
          <div className="max-w-7xl mx-auto border-t border-charcoal/15 pt-10">
            <p className="text-lg text-charcoal/75">
              {blanks ? 'New pieces are on the way. Check back soon.' : 'The shop is taking a short break. Please check back soon.'}
            </p>
            <a href="/#collections" className="mt-6 inline-flex items-center gap-2 border border-charcoal px-5 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:bg-charcoal hover:text-white transition-colors">
              Want something made? See custom apparel <span aria-hidden="true">&#8599;</span>
            </a>
          </div>
        </section>
      ) : (
        groups.map(([name, items]) => (
          <section key={name} className="px-6 lg:px-10 pb-20">
            <div className="max-w-7xl mx-auto">
              <h2 className="text-2xl md:text-3xl border-t border-charcoal/15 pt-10 mb-8">{name}</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
                {items.map((item) => (
                  <Link key={item.id} href={`/shop/${item.id}`} className="group block">
                    <div className="aspect-[4/5] overflow-hidden bg-mist">
                      <img src={item.image} alt={`${item.designName}, ${blankTitle(item.brand, item.color)}`} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    </div>
                    <p className="mt-4 font-display text-lg leading-snug">{item.designName}</p>
                    <p className="text-sm text-charcoal/70">{blankTitle(item.brand, item.color)}</p>
                    <p className="mt-1 text-sm font-medium">
                      {itemPrice(item.price, item.salePrice, 'S') < regularItemPrice(item.price, 'S') ? (
                        <>
                          <span className="text-red-700">{formatPrice(itemPrice(item.price, item.salePrice, 'S'))}</span>{' '}
                          <s className="text-charcoal/50">{formatPrice(regularItemPrice(item.price, 'S'))}</s>
                        </>
                      ) : (
                        formatPrice(regularItemPrice(item.price, 'S'))
                      )}
                    </p>
                  </Link>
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
