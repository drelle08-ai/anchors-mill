import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { DesignCard } from '@/components/DesignCard'
import { CATEGORIES, getCategory } from '@/lib/products'

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }))
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const category = getCategory(params.slug)
  return category ? { title: `${category.name} - Anchor's Mill`, description: category.intro } : {}
}

export default function CollectionPage({ params }: { params: { slug: string } }) {
  const category = getCategory(params.slug)
  if (!category) notFound()

  return (
    <main className="min-h-screen bg-white">
      <Header />

      <section className="px-6 lg:px-10 pt-16 pb-12">
        <div className="max-w-7xl mx-auto">
          <a href="/#collections" className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:text-cobalt transition-colors">
            <span aria-hidden="true">&larr;</span> All custom apparel
          </a>
          <p className="mt-12 text-[11px] font-medium uppercase tracking-[0.3em] text-cobalt mb-6">Custom Apparel</p>
          <h1>{category.name}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-charcoal/75">{category.intro}</p>
          <p className="mt-4 max-w-2xl text-charcoal/75">
            These are ideas and past work we print to order. See something you like, or have your own idea? Request a quote and
            we&rsquo;ll get back to you. Looking for something ready to ship? <a href="/shop" className="text-cobalt underline underline-offset-4">Shop what&rsquo;s in stock</a>.
          </p>
        </div>
      </section>

      <section className="px-6 lg:px-10 pb-28">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
          {category.products.filter((p) => !p.shopOnly).map((product) => <DesignCard key={product.id} product={product} />)}
        </div>
      </section>

      <Footer />
    </main>
  )
}
