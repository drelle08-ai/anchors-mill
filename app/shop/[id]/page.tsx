import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { AddToCart } from '@/components/AddToCart'
import { getShopItem, getShopItems, type ShopItem } from '@/lib/blankShop'
import { SHIPPING_FLAT_RATE, formatPrice, type Product } from '@/lib/products'
import { blankTitle } from '@/lib/shop'
import { blankDescription } from '@/lib/blankDescriptions'

// Stock changes with every sale, so this page is built on each visit.
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: { id: string } }) {
  const item = await getShopItem(params.id, true).catch(() => undefined)
  return item ? { title: `${item.designName} ${blankTitle(item.brand, item.color)} - Anchor's Mill` } : {}
}

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'

export default async function ProductPage({ params }: { params: { id: string } }) {
  // Sold-out colors still get a page (shown dimmed in the listing), so include them here.
  const item = await getShopItem(params.id, true)
  if (!item) notFound()
  const others = await getShopItems(true)

  // The photo of this exact product (garment, brand and color), not the default design image.
  const photo = item.image

  // AddToCart works from a Product; this is the design on this blank.
  const product: Product = {
    id: item.id,
    name: item.designName,
    image: item.image,
    price: item.price,
    sizes: 'adult',
  }

  const description = blankDescription(item.garment, item.brand)

  return (
    <main className="min-h-screen bg-white">
      <Header />

      <section className="px-6 lg:px-10 pt-10 pb-28">
        <div className="max-w-6xl mx-auto">
          <Link href="/shop" className={`${label} inline-flex items-center gap-2 text-charcoal hover:text-cobalt transition-colors`}>
            <span aria-hidden="true">&larr;</span> Back to shop
          </Link>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
            <div className="self-start space-y-6">
              <div className="bg-mist flex items-center justify-center p-10 aspect-square">
                <img src={photo} alt={item.designName} className="max-w-full max-h-full object-contain" />
              </div>
              {item.models.length > 0 && (
                <div className="grid grid-cols-2 gap-4">
                  {item.models.map((src, i) => (
                    <img key={src} src={src} alt={`${item.designName}, model photo ${i + 1}`} className="w-full bg-mist object-cover" />
                  ))}
                </div>
              )}
            </div>

            <div>
              <h1 className="text-3xl md:text-4xl leading-tight">{item.designName}</h1>
              <AddToCart product={product} stock={item.stock} salePrice={item.salePrice}>
                <ColorChoice current={item} options={others} />
              </AddToCart>
              {description && <p className="mt-8 text-charcoal/80 leading-relaxed">{description}</p>}
              <p className="mt-4 text-sm text-charcoal/60">{formatPrice(SHIPPING_FLAT_RATE)} flat-rate shipping within the US.</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}

/**
 * Colors of this design on this garment: one mockup per color, then the brands that come in it.
 * Each brand links to its own page. The current brand's photo is used when it has that color.
 */
function ColorChoice({ current, options }: { current: ShopItem; options: ShopItem[] }) {
  const sameGarment = options.filter(
    (o) => o.designSlug === current.designSlug && o.garment.toLowerCase() === current.garment.toLowerCase(),
  )

  const byColor = new Map<string, ShopItem[]>()
  for (const o of sameGarment) {
    const k = o.color.toLowerCase()
    byColor.set(k, [...(byColor.get(k) ?? []), o])
  }

  return (
    <div className="mt-8">
      <p className={`${label} text-charcoal`}>Color</p>
      <ul className="mt-4 space-y-5">
        {[...byColor.values()].map((items) => {
          const shown = items.find((i) => i.brand.toLowerCase() === current.brand.toLowerCase()) ?? items[0]
          const selected = items.some((i) => i.id === current.id)
          return (
            <li key={shown.color.toLowerCase()} className="flex gap-4 items-start">
              <Link
                href={`/shop/${shown.id}`}
                aria-label={`${shown.color} mockup`}
                className={`w-24 shrink-0 aspect-[4/5] overflow-hidden bg-mist border-2 ${selected ? 'border-charcoal' : 'border-transparent hover:border-charcoal/30'}`}
              >
                <img src={shown.image} alt="" className="w-full h-full object-cover" />
              </Link>
              <div className="min-w-0">
                <p className="text-sm font-medium text-charcoal">{shown.color}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {items.map((b) => {
                    const isCurrent = b.id === current.id
                    const soldOut = b.total === 0
                    return (
                      <Link
                        key={b.id}
                        href={`/shop/${b.id}`}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={`border px-3 py-1.5 text-sm transition-colors ${isCurrent ? 'border-charcoal bg-charcoal text-white' : 'border-charcoal/30 text-charcoal hover:border-charcoal'} ${soldOut ? 'opacity-50' : ''}`}
                      >
                        {b.brand}
                        {soldOut && <span className="ml-1 text-xs">(sold out)</span>}
                      </Link>
                    )
                  })}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
