import { redirect } from 'next/navigation'
import { Logo } from '@/components/Logo'
import { prisma } from '@/lib/db'
import { adminConfigured, isAdmin } from '@/lib/admin-auth'
import { BLANK_SIZES, compareBlanks } from '@/lib/blanks'
import { SHOP_DESIGNS } from '@/lib/shop'
import { formatPrice } from '@/lib/products'
import { setBlankPrice, setGarmentPrice } from '../printed-actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: "Prices - Anchor's Mill", robots: { index: false, follow: false } }

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} border border-charcoal px-4 py-2 text-charcoal hover:bg-charcoal hover:text-white transition-colors`
const field = 'border border-charcoal/30 px-2 py-1 text-sm'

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
  const blanks = [...byKey.values()].sort(compareBlanks)

  return (
    <main className="min-h-screen bg-white px-6 lg:px-10 py-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-12">
          <a href="/admin" aria-label="Back to admin"><Logo /></a>
          <a href="/admin" className={button}>Back to admin</a>
        </div>

        <h1 className="text-3xl">Blank prices</h1>
        <p className="mt-3 max-w-2xl text-charcoal/75">
          Set the regular price for each blank. Every design printed on it uses this price, plus the 2XL and 3XL upcharge. Blanks with no
          price use each design’s regular price{SHOP_DESIGNS[0] ? ` (${formatPrice(SHOP_DESIGNS[0].price)} for ${SHOP_DESIGNS[0].name})` : ''}.
        </p>

        <form action={setGarmentPrice} className="mt-8 flex flex-wrap items-end gap-3 border border-charcoal/15 p-4">
          <label className="text-xs text-charcoal/70">
            Set one price for a whole garment
            <select name="garment" required className={`mt-1 block ${field} bg-white`}>
              <option value="">Choose a garment</option>
              {[...new Set(blanks.map((b) => b.garment))].map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </label>
          <label className="text-xs text-charcoal/70">
            Price $
            <input type="text" inputMode="decimal" name="price" required placeholder="e.g. 35" className={`mt-1 block w-24 ${field}`} />
          </label>
          <button className={button}>Set for all of this garment</button>
          <p className="basis-full text-xs text-charcoal/60">Applies to every brand and color of that garment below. You can still change any single blank in its row.</p>
        </form>

        {searchParams.ok && <p role="status" className="mt-6 border border-cobalt/40 bg-cobalt/5 px-4 py-3 text-sm">{searchParams.ok}</p>}
        {searchParams.error && <p role="alert" className="mt-6 border border-red-700/40 bg-red-50 px-4 py-3 text-sm text-red-800">{searchParams.error}</p>}

        <div className="mt-8 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-charcoal/70">
                <th className="py-2 pr-3 font-normal">Garment</th>
                <th className="py-2 pr-3 font-normal">Brand</th>
                <th className="py-2 pr-3 font-normal">Color</th>
                <th className="py-2 pr-3 font-normal">On hand</th>
                <th className="py-2 pr-3 font-normal">Price</th>
              </tr>
            </thead>
            <tbody>
              {blanks.map((b) => {
                const cents = priceByKey.get(b.key)
                return (
                  <tr key={b.key} className="border-t border-charcoal/10">
                    <td className="py-2 pr-3">{b.garment}</td>
                    <td className="py-2 pr-3">{b.brand}</td>
                    <td className="py-2 pr-3">{b.color}</td>
                    <td className="py-2 pr-3">{b.total}</td>
                    <td className="py-2 pr-3">
                      <form action={setBlankPrice} className="flex items-center gap-2">
                        <input type="hidden" name="key" value={b.key} />
                        <span>$</span>
                        <input type="text" inputMode="decimal" name="price" defaultValue={cents != null ? String(cents / 100) : ''} placeholder="regular" aria-label={`Price for ${b.brand} ${b.color} ${b.garment}`} className={`w-24 ${field}`} />
                        <button className={button}>Save</button>
                      </form>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-xs text-charcoal/60">Sizes: {BLANK_SIZES.join(', ')}. The 2XL and 3XL upcharge is added on top of the price above.</p>
      </div>
    </main>
  )
}
