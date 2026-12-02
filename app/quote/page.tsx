import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { QuoteForm } from '@/components/QuoteForm'
import { CATEGORIES, getProduct } from '@/lib/products'

export const metadata = {
  title: "Request a quote - Anchor's Mill",
  description: 'Custom shirts, hoodies and more for events, teams, churches and families. Tell us what you need.',
}

export default function QuotePage({ searchParams }: { searchParams: { design?: string } }) {
  const designs = CATEGORIES.flatMap((c) => c.products.filter((p) => !p.shopOnly).map((p) => ({ id: p.id, name: p.name, group: c.name })))
  const initialDesign = searchParams.design && getProduct(searchParams.design) ? searchParams.design : undefined

  return (
    <main className="min-h-screen bg-white">
      <Header />
      <section className="px-6 lg:px-10 pt-16 pb-28">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-cobalt mb-6">Custom apparel</p>
          <h1>Request a quote</h1>
          <p className="mt-6 text-lg leading-relaxed text-charcoal/75">
            Tell us what you have in mind, whether it&rsquo;s one of our designs or your own idea. We&rsquo;ll reply by email, or
            call you back if you&rsquo;d like.
          </p>
          <div className="mt-12">
            <QuoteForm designs={designs} initialDesign={initialDesign} />
          </div>
        </div>
      </section>
      <Footer />
    </main>
  )
}
