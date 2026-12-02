import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ClearCart } from '@/components/ClearCart'
import { getStripe } from '@/lib/stripe'
import { formatPrice } from '@/lib/products'

export const dynamic = 'force-dynamic'
export const metadata = { title: "Thank you - Anchor's Mill", robots: { index: false } }

async function loadSession(id: string | undefined) {
  if (!id || !id.startsWith('cs_')) return null
  try {
    return await getStripe().checkout.sessions.retrieve(id, { expand: ['line_items'] })
  } catch {
    return null
  }
}

export default async function SuccessPage({ searchParams }: { searchParams: { session_id?: string } }) {
  const session = await loadSession(searchParams.session_id)
  const paid = session && session.payment_status !== 'unpaid'

  return (
    <main className="min-h-screen bg-white">
      <Header />
      <section className="px-6 lg:px-10 pt-16 pb-28">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-cobalt mb-6">Order</p>
          {session ? (
            <>
              {paid && <ClearCart />}
              <h1>{paid ? 'Thank you for your order!' : 'We’re processing your payment'}</h1>
              <p className="mt-6 text-lg leading-relaxed text-charcoal/75">
                {paid
                  ? `A receipt is on its way to ${session.customer_details?.email ?? 'your email'}.`
                  : 'We’ll email you as soon as your payment is confirmed.'}
              </p>
              <ul className="mt-10 divide-y divide-charcoal/15 border-y border-charcoal/15">
                {session.line_items?.data.map((li) => (
                  <li key={li.id} className="flex justify-between gap-6 py-4 text-sm">
                    <span>{li.quantity} &times; {li.description}</span>
                    <span>{formatPrice(li.amount_total)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-right font-medium">Total {formatPrice(session.amount_total ?? 0)}</p>
            </>
          ) : (
            <>
              <h1>Order not found</h1>
              <p className="mt-6 text-lg text-charcoal/75">If you completed a purchase, check your email for the receipt.</p>
            </>
          )}
          <a href="/shop" className="mt-12 inline-flex border border-charcoal px-6 py-3 text-[11px] font-medium uppercase tracking-[0.22em] hover:bg-charcoal hover:text-white transition-colors">
            Continue shopping
          </a>
        </div>
      </section>
      <Footer />
    </main>
  )
}
