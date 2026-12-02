import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ProductCard } from '@/components/ProductCard'
import { CATEGORIES, SHIPPING_FLAT_RATE, formatPrice } from '@/lib/products'

export const metadata = {
  title: "Shop - Anchor's Mill",
  description: "Shop Anchor's Mill T-shirts, hoodies, sweatshirts and baby clothes.",
}

export default function ShopPage() {
  return (
    <main className="min-h-screen bg-white">
      <Header />

      <section className="px-6 lg:px-10 pt-16 pb-12">
        <div className="max-w-7xl mx-auto">
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-cobalt mb-6">Shop</p>
          <h1>Shop Anchor&rsquo;s Mill</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-charcoal/75">
            Pick a size, add to your cart and check out securely with Stripe. {formatPrice(SHIPPING_FLAT_RATE)} flat-rate shipping
            within the US.
          </p>
          <nav aria-label="Shop categories" className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
            {CATEGORIES.map((c) => (
              <a key={c.slug} href={`#${c.slug}`} className="text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:text-cobalt transition-colors">
                {c.name}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {CATEGORIES.map((category) => (
        <section key={category.slug} id={category.slug} className="px-6 lg:px-10 pb-20 scroll-mt-28">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-2xl md:text-3xl border-t border-charcoal/15 pt-10 mb-8">{category.name}</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
              {category.products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </div>
        </section>
      ))}

      <Footer />
    </main>
  )
}
