import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { AddToCart } from '@/components/AddToCart'
import { ProductGallery } from '@/components/ProductGallery'
import { getShopInventory, salePriceOf } from '@/lib/inventory'
import { SHIPPING_FLAT_RATE, SIZES, baseName, formatPrice, getProduct, getVariants } from '@/lib/products'

// Stock and prices change with every sale, so this page is built on each visit.
export const dynamic = 'force-dynamic'

export function generateMetadata({ params }: { params: { id: string } }) {
  const product = getProduct(params.id)
  return product ? { title: `${product.name} - Anchor's Mill`, description: product.description } : {}
}

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'

export default async function ProductPage({ params }: { params: { id: string } }) {
  const product = getProduct(params.id)
  if (!product) notFound()

  const inventory = await getShopInventory()
  // Only items listed in the Shop can be viewed and bought here.
  if (!inventory.listed.has(product.id)) notFound()

  const stock = inventory.stock.get(product.id) ?? {}
  const soldOut = SIZES[product.sizes].every((s) => (stock[s] ?? 0) <= 0)
  const sale = salePriceOf(inventory, product)
  const colors = getVariants(product).filter((v) => v.color && inventory.listed.has(v.id))

  return (
    <main className="min-h-screen bg-white">
      <Header />

      <section className="px-6 lg:px-10 pt-10 pb-28">
        <div className="max-w-6xl mx-auto">
          <a href="/shop" className={`${label} inline-flex items-center gap-2 text-charcoal hover:text-cobalt transition-colors`}>
            <span aria-hidden="true">&larr;</span> Back to shop
          </a>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
            <ProductGallery
              images={[product.image, ...(product.backImage ? [product.backImage] : [])]}
              alt={product.name}
              badge={
                soldOut ? (
                  <span className={`${label} absolute left-4 top-4 bg-charcoal px-3 py-1 text-white`}>Sold out</span>
                ) : sale ? (
                  <span className={`${label} absolute left-4 top-4 bg-red-700 px-3 py-1 text-white`}>Sale</span>
                ) : null
              }
            />

            <div>
              <h1 className="text-3xl md:text-4xl leading-tight">{baseName(product)}</h1>
              <p className="mt-4 text-xl">
                {sale ? (
                  <>
                    <span className="font-medium text-red-700">{formatPrice(sale)}</span>{' '}
                    <s className="text-charcoal/50" aria-label={`was ${formatPrice(product.price)}`}>{formatPrice(product.price)}</s>
                  </>
                ) : (
                  formatPrice(product.price)
                )}
              </p>

              {product.color && (
                <div className="mt-8">
                  <p className={`${label} text-charcoal`}>
                    Color: <span className="normal-case tracking-normal text-sm font-normal">{product.color.name}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {colors.map((v) => {
                      const vSoldOut = SIZES[v.sizes].every((s) => (inventory.stock.get(v.id)?.[s] ?? 0) <= 0)
                      return (
                        <a
                          key={v.id}
                          href={`/shop/${v.id}`}
                          title={`${v.color!.name}${vSoldOut ? ' (sold out)' : ''}`}
                          aria-label={`${v.color!.name}${vSoldOut ? ', sold out' : ''}`}
                          aria-current={v.id === product.id ? 'true' : undefined}
                          className={`relative h-9 w-9 rounded-full border ${v.id === product.id ? 'ring-2 ring-charcoal ring-offset-2' : 'hover:ring-2 hover:ring-charcoal/30 hover:ring-offset-2'} border-charcoal/20 ${vSoldOut ? 'opacity-40' : ''}`}
                          style={{ background: v.color!.hex }}
                        />
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="mt-8 max-w-sm">
                <AddToCart product={product} stock={stock} />
              </div>
              <p className="text-sm text-charcoal/60">{formatPrice(SHIPPING_FLAT_RATE)} flat-rate shipping within the US.</p>

              {product.fit?.length ? (
                <Details title="Fit guide">
                  <ul className="space-y-1">{product.fit.map((line) => <li key={line}>{line}</li>)}</ul>
                </Details>
              ) : null}
              {product.description && (
                <Details title="Description">
                  <p className="leading-relaxed">{product.description}</p>
                </Details>
              )}
              {product.features?.length ? (
                <Details title="Key features">
                  <ul className="list-disc pl-5 space-y-1">{product.features.map((f) => <li key={f}>{f}</li>)}</ul>
                </Details>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}

function Details({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details open className="group mt-8 border-t border-charcoal/15 pt-6">
      <summary className={`${label} flex cursor-pointer list-none items-center justify-between text-charcoal`}>
        {title}
        <span aria-hidden="true" className="text-lg leading-none group-open:rotate-45 transition-transform">+</span>
      </summary>
      <div className="mt-4 text-charcoal/80">{children}</div>
    </details>
  )
}
