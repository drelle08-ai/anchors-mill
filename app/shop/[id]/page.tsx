import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { AddToCart } from '@/components/AddToCart'
import { ProductGallery } from '@/components/ProductGallery'
import { getShopBlank, getShopBlanks, type ShopBlank } from '@/lib/blankShop'
import { SHIPPING_FLAT_RATE, formatPrice, type Product } from '@/lib/products'
import { SHOP_DESIGN, blankTitle } from '@/lib/shop'

// Stock changes with every sale, so this page is built on each visit.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: { id: string } }) {
  const blank = await getShopBlank(params.id).catch(() => undefined)
  return blank ? { title: `${SHOP_DESIGN.name} ${blankTitle(blank.brand, blank.color)} - Anchor's Mill` } : {}
}

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'

export default async function ProductPage({ params }: { params: { id: string } }) {
  const blank = await getShopBlank(params.id)
  if (!blank) notFound()
  const others = await getShopBlanks()

  // AddToCart works from a Product; this is the design on this blank.
  const product: Product = {
    id: blank.id,
    name: SHOP_DESIGN.name,
    image: SHOP_DESIGN.image,
    price: SHOP_DESIGN.price,
    sizes: 'adult',
  }
  const stock = blank.stock

  return (
    <main className="min-h-screen bg-white">
      <Header />

      <section className="px-6 lg:px-10 pt-10 pb-28">
        <div className="max-w-6xl mx-auto">
          <Link href="/shop" className={`${label} inline-flex items-center gap-2 text-charcoal hover:text-cobalt transition-colors`}>
            <span aria-hidden="true">&larr;</span> Back to shop
          </Link>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
            <ProductGallery images={[SHOP_DESIGN.image]} alt={SHOP_DESIGN.name} badge={null} />

            <div>
              <h1 className="text-3xl md:text-4xl leading-tight">{SHOP_DESIGN.name}</h1>
              <AddToCart product={product} stock={stock} salePrice={blank.salePrice}>
                <BlankChoice current={blank} options={others} />
              </AddToCart>
              <p className="text-sm text-charcoal/60">{formatPrice(SHIPPING_FLAT_RATE)} flat-rate shipping within the US.</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}

/** Garment and color picker: each in-stock blank is a link to its own page. */
function BlankChoice({ current, options }: { current: ShopBlank; options: ShopBlank[] }) {
  return (
    <div className="mt-8">
      <p className={`${label} text-charcoal`}>
        Garment &amp; color: <span className="normal-case tracking-normal text-sm font-normal">{blankTitle(current.brand, current.color)}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((b) => (
          <Link
            key={b.id}
            href={`/shop/${b.id}`}
            aria-current={b.id === current.id ? 'true' : undefined}
            className={`border px-3 py-2 text-sm transition-colors ${b.id === current.id ? 'border-charcoal bg-charcoal text-white' : 'border-charcoal/30 text-charcoal hover:border-charcoal'}`}
          >
            {blankTitle(b.brand, b.color)}
          </Link>
        ))}
      </div>
    </div>
  )
}
