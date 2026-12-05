import { redirect } from 'next/navigation'
import { Logo } from '@/components/Logo'
import { prisma } from '@/lib/db'
import { adminConfigured, isAdmin } from '@/lib/admin-auth'
import { SHOP_DESIGNS, blankTitle } from '@/lib/shop'
import { formatPrice } from '@/lib/products'
import { createInvoice } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: "Invoices - Anchor's Mill", robots: { index: false, follow: false } }

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} border border-charcoal px-4 py-2 text-charcoal hover:bg-charcoal hover:text-white transition-colors`
const field = 'w-full border border-charcoal/30 px-3 py-2 text-sm bg-white'

export default async function InvoicesPage({ searchParams }: { searchParams: { ok?: string; error?: string } }) {
  if (!adminConfigured() || !isAdmin()) redirect('/admin')

  const [blanks, invoices] = await Promise.all([
    prisma.blankStock.findMany({ where: { quantity: { gt: 0 } }, orderBy: [{ garment: 'asc' }, { brand: 'asc' }, { color: 'asc' }, { size: 'asc' }] }),
    prisma.invoice.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
  ])

  return (
    <main className="min-h-screen bg-white px-6 lg:px-10 py-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-12">
          <a href="/admin" aria-label="Back to admin"><Logo /></a>
          <a href="/admin" className={button}>Back to admin</a>
        </div>

        <h1 className="text-3xl">Invoices</h1>
        <p className="mt-3 max-w-2xl text-charcoal/75">
          Send an invoice by email from Stripe. Choose shop items, custom work, or anything else, and enter the shipping for this order.
        </p>

        {searchParams.ok && <p role="status" className="mt-6 border border-cobalt/40 bg-cobalt/5 px-4 py-3 text-sm">{searchParams.ok}</p>}
        {searchParams.error && <p role="alert" className="mt-6 border border-red-700/40 bg-red-50 px-4 py-3 text-sm text-red-800">{searchParams.error}</p>}

        <form action={createInvoice} className="mt-10 border border-charcoal/15 p-6 space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <label className="block text-sm"><span className="block mb-1 text-charcoal/70">Customer name</span><input name="name" required className={field} /></label>
            <label className="block text-sm"><span className="block mb-1 text-charcoal/70">Email</span><input name="email" type="email" required className={field} /></label>
            <label className="block text-sm"><span className="block mb-1 text-charcoal/70">Phone (optional)</span><input name="phone" className={field} /></label>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="block text-sm">
              <span className="block mb-1 text-charcoal/70">Payment terms</span>
              <select name="terms" className={field} defaultValue="due_on_receipt">
                <option value="due_on_receipt">Due on receipt</option>
                <option value="net_15">Net 15</option>
              </select>
            </label>
            <label className="block text-sm"><span className="block mb-1 text-charcoal/70">Shipping ($)</span><input name="shipping" inputMode="decimal" placeholder="0" className={field} /></label>
            <p className="flex items-end pb-2 text-xs text-charcoal/60">Blanks are taken out of stock when the invoice is sent.</p>
          </div>

          <div>
            <p className={`${label} text-charcoal mb-3`}>Items</p>
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="grid gap-2 md:grid-cols-12 items-end border-t border-charcoal/10 pt-3">
                  <label className="md:col-span-2 block text-xs text-charcoal/70">
                    Type
                    <select name={`type_${i}`} className={field} defaultValue="">
                      <option value="">—</option>
                      <option value="blank">Blank in stock</option>
                      <option value="custom">Custom work</option>
                      <option value="misc">Miscellaneous</option>
                    </select>
                  </label>
                  <label className="md:col-span-4 block text-xs text-charcoal/70">
                    Blank (color and size)
                    <select name={`blank_${i}`} className={field} defaultValue="">
                      <option value="">—</option>
                      {blanks.map((b) => (
                        <option key={b.id} value={b.id}>{b.garment} · {blankTitle(b.brand, b.color)} · {b.size} ({b.quantity} on hand)</option>
                      ))}
                    </select>
                  </label>
                  <label className="md:col-span-2 block text-xs text-charcoal/70">
                    Design
                    <select name={`design_${i}`} className={field} defaultValue="">
                      <option value="">—</option>
                      {SHOP_DESIGNS.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
                    </select>
                  </label>
                  <label className="md:col-span-2 block text-xs text-charcoal/70">
                    Custom or misc description
                    <input name={`desc_${i}`} className={field} />
                  </label>
                  <label className="md:col-span-1 block text-xs text-charcoal/70">
                    Price $ (each)
                    <input name={`price_${i}`} inputMode="decimal" className={field} />
                  </label>
                  <label className="md:col-span-1 block text-xs text-charcoal/70">
                    Qty
                    <input name={`qty_${i}`} type="number" min={1} defaultValue={1} className="w-20 border border-charcoal/30 px-2 py-2 text-sm" />
                  </label>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-charcoal/60">For a blank, the price comes from the design’s regular price (plus the 2XL and 3XL upcharge). For custom or misc items, enter the price for one.</p>
          </div>

          <button className={button}>Send invoice</button>
        </form>

        <section className="mt-16">
          <h2 className="text-2xl">Sent invoices</h2>
          {invoices.length === 0 ? (
            <p className="mt-4 text-charcoal/75">No invoices yet.</p>
          ) : (
            <ul className="mt-6 divide-y divide-charcoal/10 border-y border-charcoal/10">
              {invoices.map((inv) => (
                <li key={inv.id} className="py-4 grid gap-2 md:grid-cols-12 text-sm items-baseline">
                  <span className="md:col-span-3 font-medium">{inv.customerName}</span>
                  <span className="md:col-span-3 text-charcoal/70">{inv.email}</span>
                  <span className="md:col-span-2">{formatPrice(inv.totalCents)}</span>
                  <span className="md:col-span-2 text-charcoal/70">{inv.terms === 'net_15' ? 'Net 15' : 'Due on receipt'}{inv.stockMoved ? ' · stock moved' : ''}</span>
                  <span className="md:col-span-2 flex flex-wrap gap-3 md:justify-end">
                    <span className="text-charcoal/60">{inv.createdAt.toLocaleDateString('en-US', { timeZone: 'America/New_York' })}</span>
                    {inv.hostedUrl && <a href={inv.hostedUrl} target="_blank" rel="noopener noreferrer" className="text-cobalt underline underline-offset-4">View</a>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
