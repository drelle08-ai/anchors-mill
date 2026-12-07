import { redirect } from 'next/navigation'
import { Logo } from '@/components/Logo'
import { prisma } from '@/lib/db'
import { adminConfigured, isAdmin } from '@/lib/admin-auth'
import { BLANK_SIZES } from '@/lib/blanks'
import { SHOP_DESIGNS } from '@/lib/shop'
import { formatPrice } from '@/lib/products'
import { groupBlankPrices } from '@/lib/blankPriceGroups'
import { setGroupPrice } from '../price-actions'
import { PriceList } from '../PriceList'

export const dynamic = 'force-dynamic'
export const metadata = { title: "Prices - Anchor's Mill", robots: { index: false, follow: false } }

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} bg-cobalt border border-cobalt px-5 py-3 text-white hover:bg-cobalt-dark transition-colors`
const field = 'border border-charcoal/30 bg-white px-3 py-2 text-sm focus:border-cobalt focus:outline-none'
const card = 'border-2 border-charcoal bg-white p-6 md:p-8'

export default async function PricesPage({ searchParams }: { searchParams: { ok?: string; error?: string } }) {
  if (!adminConfigured() || !isAdmin()) redirect('/admin')

  const [rows, prices] = await Promise.all([prisma.blankStock.findMany(), prisma.blankPrice.findMany()])
  const priceByKey = new Map(prices.map((p) => [p.key, p.priceCents]))

  // One line per blank (garment + brand + color), with the on-hand total.
  const byKey = new Map<string, { key: string; garment: string; brand: string; color: string; total: number }>()
  for (const r of rows) {
    const b = byKey.get(r.key) ?? { key: r.key, garment: r.garment, brand: r.brand, color: r.color, total: 0 }
    b.total += r.quantity
    byKey.set(r.key, b)
  }
  const groups = groupBlankPrices([...byKey.values()], priceByKey)
  const garments = groups.map((g) => g.garment)
  const defaultPrice = SHOP_DESIGNS[0] ? formatPrice(SHOP_DESIGNS[0].price) : null

  return (
    <main className="min-h-screen bg-mist">
      <header className="bg-cobalt text-white">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 flex items-center justify-between gap-6">
          <a href="/admin" aria-label="Back to admin" className="text-white"><Logo tone="light" /></a>
          <a href="/admin" className={`${label} border border-white/70 px-4 py-2 text-white hover:bg-white hover:text-cobalt transition-colors`}>Back to admin</a>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-12 space-y-10">
        <div>
          <p className={`${label} text-cobalt`}>Prices</p>
          <h1 className="mt-3 text-4xl">Blank prices</h1>
          <p className="mt-3 max-w-2xl text-charcoal/75">
            Every design printed on a blank uses that blank&rsquo;s price, plus the 2XL and 3XL upcharge. Blanks with no price use each
            design&rsquo;s regular price{defaultPrice ? ` (${defaultPrice} for ${SHOP_DESIGNS[0].name})` : ''}.
          </p>
        </div>

        {searchParams.ok && <p role="status" className="border-2 border-cobalt bg-white px-4 py-3 text-sm font-medium text-cobalt">{searchParams.ok}</p>}
        {searchParams.error && <p role="alert" className="border-2 border-red-700 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{searchParams.error}</p>}

        {/* One price for a whole garment, across every brand and color. */}
        <form action={setGroupPrice} className={`${card} flex flex-wrap items-end gap-4`}>
          <label className="text-xs text-charcoal/70">
            Set one price for a whole garment
            <select name="garment" required className={`mt-1 block ${field}`}>
              <option value="">Choose a garment</option>
              {garments.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-charcoal/70">
            Price $
            <input type="text" inputMode="decimal" name="price" required placeholder="e.g. 35" className={`mt-1 block w-28 ${field}`} />
          </label>
          <button className={button}>Set for all of this garment</button>
          <p className="basis-full text-xs text-charcoal/60">Applies to every brand and color of that garment. You can still change any single color below.</p>
        </form>

        <section>
          <h2 className="text-2xl">Garments, brands and colors</h2>
          <p className="mt-2 text-sm text-charcoal/70">Open a garment, then a brand, to set prices. Sizes: {BLANK_SIZES.join(', ')}.</p>
          <div className="mt-6">
            {groups.length === 0 ? (
              <p className="text-charcoal/75">No blanks yet. Upload your inventory spreadsheet on the admin page.</p>
            ) : (
              // Keyed on the render time so the list starts fresh after each save (see PriceList).
              <PriceList key={String(Date.now())} groups={groups} />
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
