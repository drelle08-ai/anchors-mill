import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db'
import { BLANK_SIZES, compareBlanks } from '@/lib/blanks'
import { correctBlankCounts, moveBlanksToShop, uploadBlankInventory, useBlankForCustom } from './blank-actions'
import { moveBackToBlank, setShopSales } from './printed-actions'
import { getShopItems } from '@/lib/blankShop'
import { SHOP_DESIGNS, SHOP_SIZES, blankTitle } from '@/lib/shop'

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} bg-cobalt border border-cobalt px-4 py-2 text-white hover:bg-cobalt-dark transition-colors disabled:opacity-50`
const field = 'w-full border border-charcoal/30 px-3 py-2 text-sm bg-white focus:border-cobalt focus:outline-none'

type Blank = { key: string; garment: string; brand: string; color: string; counts: Record<string, number>; total: number }

async function loadBlanks() {
  try {
    const [rows, history] = await Promise.all([
      prisma.blankStock.findMany(),
      prisma.blankMovement.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    ])
    return { rows, history }
  } catch (e) {
    // The blank stock tables haven't been added to the database yet.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2021') return null
    throw e
  }
}

export async function BlankStockSection({ ok, error }: { ok?: string; error?: string }) {
  const data = await loadBlanks()
  if (!data) {
    return (
      <Section>
        <p className="mt-3 text-charcoal/75">Blank stock is almost ready: the site&rsquo;s database needs a one-time update first. Ask in your Claude chat.</p>
      </Section>
    )
  }

  const byKey = new Map<string, Blank>()
  for (const r of data.rows) {
    const b = byKey.get(r.key) ?? { key: r.key, garment: r.garment, brand: r.brand, color: r.color, counts: {}, total: 0 }
    b.counts[r.size] = r.quantity
    b.total += r.quantity
    byKey.set(r.key, b)
  }
  const blanks = [...byKey.values()].sort(compareBlanks)
  // Printing: one section per garment + brand, with a row per color and a column per size.
  const rowId = new Map<string, number>()
  for (const r of data.rows) rowId.set(`${r.key}|${r.size}`, r.id)
  const printGroups = new Map<string, { id: string; garment: string; brand: string; colors: Blank[] }>()
  for (const b of blanks) {
    const id = `${b.garment}|${b.brand}`
    const g = printGroups.get(id) ?? { id, garment: b.garment, brand: b.brand, colors: [] }
    g.colors.push(b)
    printGroups.set(id, g)
  }

  // Garment order for the printing section, then brands within each garment.
  const GARMENT_ORDER = ['T-shirt', 'Long sleeve', 'Sweatshirt', 'Hoodie']
  const byGarment = new Map<string, { id: string; garment: string; brand: string; colors: Blank[] }[]>()
  for (const g of printGroups.values()) byGarment.set(g.garment, [...(byGarment.get(g.garment) ?? []), g])
  const garmentKeys = [...byGarment.keys()].sort((a, b) => (GARMENT_ORDER.indexOf(a) < 0 ? 99 : GARMENT_ORDER.indexOf(a)) - (GARMENT_ORDER.indexOf(b) < 0 ? 99 : GARMENT_ORDER.indexOf(b)) || a.localeCompare(b))
  const sortedByGarment = new Map(garmentKeys.map((k) => [k, byGarment.get(k)!]))

  // Printed pieces the Shop sells (read-only here; moved in and out by the forms below).
  let printed: Awaited<ReturnType<typeof getShopItems>> = []
  try {
    printed = await getShopItems()
  } catch (e) {
    console.error('Printed stock unavailable:', e)
  }
  const inStock = blanks.filter((b) => b.total > 0)
  const totalPieces = inStock.reduce((n, b) => n + b.total, 0)
  const garments = [...new Set(blanks.map((b) => b.garment))]

  // Inventory: garment (in a fixed order), then brand, then the colors inside each brand.
  const INVENTORY_GARMENT_ORDER = ['T-shirt', 'Long sleeve', 'Sweatshirt', 'Hoodie']
  const inventoryByGarment = new Map<string, { id: string; brand: string; colors: Blank[]; total: number }[]>()
  for (const g of [...new Set(garments)].sort((a, b) => (INVENTORY_GARMENT_ORDER.indexOf(a) < 0 ? 99 : INVENTORY_GARMENT_ORDER.indexOf(a)) - (INVENTORY_GARMENT_ORDER.indexOf(b) < 0 ? 99 : INVENTORY_GARMENT_ORDER.indexOf(b)) || a.localeCompare(b))) {
    const brandMap = new Map<string, { id: string; brand: string; colors: Blank[]; total: number }>()
    for (const b of blanks.filter((x) => x.garment === g)) {
      const entry = brandMap.get(b.brand) ?? { id: `${g}|${b.brand}`, brand: b.brand, colors: [], total: 0 }
      entry.colors.push(b)
      entry.total += b.total
      brandMap.set(b.brand, entry)
    }
    inventoryByGarment.set(g, [...brandMap.values()].sort((a, b) => a.brand.localeCompare(b.brand)))
  }

  // Choices for "which blank and size": only sizes with stock, grouped by garment.
  const stockOptions = garments.map((garment) => ({
    garment,
    options: data.rows
      .filter((r) => r.garment === garment && r.quantity > 0)
      .sort((a, b) => compareBlanks(a, b) || BLANK_SIZES.indexOf(a.size) - BLANK_SIZES.indexOf(b.size))
      .map((r) => ({ id: r.id, text: `${r.brand} · ${r.color} · ${r.size} (${r.quantity} on hand)` })),
  })).filter((g) => g.options.length)

  return (
    <Section>
      <p className="mt-3 max-w-2xl text-charcoal/75">
        Unprinted garments on hand. Upload your inventory spreadsheet to <strong>add</strong> a delivery, then move blanks into the Shop
        when you print them, or use them for a custom order. Every change is saved in the history below.
      </p>

      {ok && <p role="status" className="mt-6 border border-cobalt/40 bg-cobalt/5 px-4 py-3 text-sm">{ok}</p>}
      {error && <p role="alert" className="mt-6 border border-red-700/40 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
        <p className="font-display text-2xl">{totalPieces} <span className="text-base font-sans text-charcoal/60">pieces across {inStock.length} blanks</span></p>
        <a href="/admin/blanks/download" className={button}>Download spreadsheet</a>
      </div>

      <section className="mt-10">
        <h3 className="font-display text-xl">Print blanks for the Shop</h3>
        <p className="mt-2 max-w-2xl text-sm text-charcoal/70">
          Pick a design, then enter how many to print in each color and size. Leave a box empty or 0 to skip it. The number on hand
          shows in each box, and you can print several sizes and colors in one move.
        </p>
        {[...sortedByGarment.entries()].map(([garment, brands]) => (
          <details key={garment} className="mt-4 border-2 border-charcoal/20 bg-white p-4">
            <summary className="cursor-pointer font-display text-xl">
              {garment} <span className="text-sm font-sans font-normal text-charcoal/60">({brands.length} {brands.length === 1 ? 'brand' : 'brands'})</span>
            </summary>
            <div className="mt-4 space-y-3">
              {brands.map((g) => (
          <details key={g.id} className="mt-4 border border-charcoal/15 p-4">
            <summary className="cursor-pointer font-medium">
              {g.garment} · {g.brand} <span className="text-sm font-normal text-charcoal/60">({g.colors.length} {g.colors.length === 1 ? 'color' : 'colors'})</span>
            </summary>
            <form action={moveBlanksToShop} className="mt-4 space-y-4">
              <label className="block text-sm max-w-xs">
                <span className="block mb-1 text-charcoal/70">Design</span>
                <select name="designSlug" required className={field} defaultValue="">
                  <option value="" disabled>Choose a design…</option>
                  {SHOP_DESIGNS.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
                </select>
              </label>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-charcoal/70">
                      <th className="py-2 pr-3 font-normal">Color</th>
                      {BLANK_SIZES.map((s) => <th key={s} className="px-1 py-2 text-center font-normal">{s}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {g.colors.map((c) => (
                      <tr key={c.key} className="border-t border-charcoal/10">
                        <td className="py-2 pr-3 whitespace-nowrap">{c.color}</td>
                        {BLANK_SIZES.map((s) => {
                          const id = rowId.get(`${c.key}|${s}`)
                          const onHand = c.counts[s] ?? 0
                          return (
                            <td key={s} className="px-1 py-2 text-center">
                              {id && onHand > 0 ? (
                                <input type="number" name={`qty_${id}`} min={0} max={onHand} placeholder={`${onHand}`} aria-label={`${c.color} ${s}, ${onHand} on hand`} className="w-16 border border-charcoal/30 px-1 py-1 text-center" />
                              ) : (
                                <span className="text-charcoal/30">–</span>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button className={button}>Move to Shop</button>
            </form>
          </details>
              ))}
            </div>
          </details>
        ))}
      </section>

      <div className="mt-8 border border-charcoal/15 p-5">
        <h3 className="font-display text-lg">Printed and for sale in the Shop</h3>
        {printed.length === 0 ? (
          <p className="mt-2 text-sm text-charcoal/70">Nothing printed yet. Move blanks in with the form below.</p>
        ) : (
          // One form for the whole list: check items for a sale change, type quantities to move back, then pick the button.
          <form className="mt-3 space-y-5">
            {/* Keeps Enter from submitting the form with a sale action by accident. */}
            <button type="submit" disabled aria-hidden="true" tabIndex={-1} className="hidden" />

            <div className="flex flex-wrap items-end gap-4 border border-charcoal/15 bg-mist p-4">
              <label className="text-xs text-charcoal/70">
                Sale price for checked items $
                <input type="text" inputMode="decimal" name="salePrice" placeholder="e.g. 20" className="mt-1 block w-32 border border-charcoal/30 bg-white px-2 py-2 text-sm" />
              </label>
              <button formAction={setShopSales} className={button}>Save sale on checked</button>
              <p className="basis-full text-xs text-charcoal/70">Leave the price empty and click Save sale on checked to end the sale on those items.</p>
            </div>

            <ul className="divide-y divide-charcoal/10 text-sm">
              {printed.map((b) => {
                const sizes = SHOP_SIZES.filter((s) => b.stock[s])
                return (
                  <li key={b.id} className="space-y-3 py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <label className="flex items-center gap-3 font-medium">
                        <input type="checkbox" name="productId" value={b.id} className="h-4 w-4" />
                        <span>
                          {b.designName} · {blankTitle(b.brand, b.color)}
                          {b.salePrice != null && <span className="ml-2 text-xs font-medium text-red-700">On sale: ${(b.salePrice / 100).toFixed(2)}</span>}
                        </span>
                      </label>
                      <span className="text-charcoal/70">{sizes.map((s) => `${s} ${b.stock[s]}`).join(' · ')}</span>
                    </div>

                    <div className="flex flex-wrap gap-4 pl-7">
                      {sizes.map((s) => (
                        <label key={s} className="text-xs text-charcoal/70">
                          Move back {s} (on hand {b.stock[s]})
                          <input type="number" name={`back:${b.id}:${s}`} min={0} max={b.stock[s]} placeholder="0" className="mt-1 block w-24 border border-charcoal/30 bg-white px-2 py-2 text-sm" />
                        </label>
                      ))}
                    </div>
                    <input type="hidden" name={`key:${b.id}`} value={b.key} />
                  </li>
                )
              })}
            </ul>

            <div className="flex justify-end">
              <button formAction={moveBackToBlank} className={button}>Move back to blank</button>
            </div>
          </form>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Upload */}
        <form action={uploadBlankInventory} className="border border-charcoal/15 p-5 space-y-3">
          <h3 className="font-display text-lg">Upload a delivery</h3>
          <p className="text-sm text-charcoal/70">The counts in the file are added to what&rsquo;s here. Rows with the same garment, brand and color are combined.</p>
          <input type="file" name="file" required accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="block w-full text-sm" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="again" className="h-4 w-4" /> Upload anyway, even if this exact file was uploaded before
          </label>
          <button className={button}>Upload</button>
        </form>

        {/* Custom order */}
        <form action={useBlankForCustom} className="border border-charcoal/15 p-5 space-y-3">
          <h3 className="font-display text-lg">Used for a custom order</h3>
          <BlankChoice groups={stockOptions} />
          <Quantity />
          <label className="block text-sm">
            <span className="block mb-1 text-charcoal/70">Note</span>
            <input type="text" name="note" required maxLength={200} placeholder="e.g. Smith family reunion" className={field} />
          </label>
          <button className={button} disabled={!stockOptions.length}>Subtract</button>
        </form>
      </div>

      {/* Counts */}
      {blanks.length === 0 ? (
        <p className="mt-10 text-charcoal/75">No blanks yet. Upload your inventory spreadsheet to get started.</p>
      ) : (
        <div className="mt-10 space-y-4">
          <p className="text-sm text-charcoal/60">To fix a count, change the number and click Save. The change is recorded in the history.</p>
          {[...inventoryByGarment.entries()].map(([garment, brands]) => (
            <details key={garment} className="border-2 border-charcoal/20 bg-white p-4">
              <summary className="cursor-pointer font-display text-xl">
                {garment} <span className="text-sm font-sans font-normal text-charcoal/60">({brands.length} {brands.length === 1 ? 'brand' : 'brands'} · {brands.reduce((n, br) => n + br.total, 0)} on hand)</span>
              </summary>
              <div className="mt-4 space-y-3">
                {brands.map((brand) => (
                  <details key={brand.id} className="border border-charcoal/15 p-4">
                    <summary className="cursor-pointer font-medium">
                      {brand.brand} <span className="text-sm font-normal text-charcoal/60">({brand.colors.length} {brand.colors.length === 1 ? 'color' : 'colors'} · {brand.total} on hand)</span>
                    </summary>
                    <div className="mt-4 space-y-2">
                      {brand.colors.map((b) => (
                        <form key={b.key} action={correctBlankCounts} className={`border border-charcoal/15 p-3 flex flex-col md:flex-row md:items-center gap-3 ${b.total ? '' : 'opacity-60'}`}>
                          <input type="hidden" name="key" value={b.key} />
                          <div className="md:w-64 shrink-0">
                            <p className="font-medium leading-snug">{b.color}</p>
                            <p className="text-sm text-charcoal/60">{b.total} on hand</p>
                          </div>
                          <div className="flex flex-wrap gap-2 grow">
                            {BLANK_SIZES.map((size) => (
                              <label key={size} className="text-xs text-charcoal/70">
                                <span className="block mb-1">{size}</span>
                                <input type="number" name={`qty:${size}`} min={0} max={9999} defaultValue={b.counts[size] ?? 0} className="w-16 border border-charcoal/30 px-2 py-1.5 text-sm text-charcoal" />
                              </label>
                            ))}
                          </div>
                          <button className={button}>Save</button>
                        </form>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}

      {/* History */}
      <h3 className="mt-14 text-xl border-t border-charcoal/15 pt-6">History</h3>
      {data.history.length === 0 ? (
        <p className="mt-3 text-charcoal/75">Nothing yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-charcoal/10 text-sm">
          {data.history.map((m) => (
            <li key={m.id} className="py-2 flex flex-col sm:flex-row sm:gap-6">
              <span className="text-charcoal/60 sm:w-44 shrink-0">{m.createdAt.toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' })}</span>
              <span>{describe(m)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-charcoal/60">Shows the latest 50 changes.</p>
    </Section>
  )
}

function describe(m: { kind: string; garment: string | null; brand: string | null; color: string | null; size: string | null; quantity: number; productId: string | null; note: string | null }) {
  const what = `${m.size} ${m.brand} ${m.color} ${m.garment?.toLowerCase()}`
  switch (m.kind) {
    case 'UPLOAD':
      return `Uploaded ${m.quantity} pieces (${m.note})`
    case 'TO_SHOP':
      return `Printed ${m.quantity} × ${what} for the Shop`
    case 'RETURNED':
      return `Moved ${m.quantity} × ${what} back to blank stock`
    case 'SOLD':
      return `Sold ${m.quantity} × ${what} in the Shop${m.note ? ` (${m.note})` : ''}`
    case 'CUSTOM':
      return `Used ${m.quantity} × ${what} for custom order: ${m.note}`
    case 'ADJUST':
      return `Corrected ${what} by ${m.quantity > 0 ? '+' : ''}${m.quantity}`
    default:
      return `${m.kind} ${m.quantity}`
  }
}

function BlankChoice({ groups }: { groups: { garment: string; options: { id: number; text: string }[] }[] }) {
  return (
    <label className="block text-sm">
      <span className="block mb-1 text-charcoal/70">Blank and size</span>
      <select name="stockId" required className={field} defaultValue="">
        <option value="" disabled>{groups.length ? 'Choose a blank…' : 'No blanks on hand'}</option>
        {groups.map((g) => (
          <optgroup key={g.garment} label={g.garment}>
            {g.options.map((o) => <option key={o.id} value={o.id}>{o.text}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  )
}

function Quantity() {
  return (
    <label className="block text-sm">
      <span className="block mb-1 text-charcoal/70">How many</span>
      <input type="number" name="quantity" required min={1} max={9999} className="w-28 border border-charcoal/30 px-3 py-2 text-sm" />
    </label>
  )
}

function Section({ children }: { children: React.ReactNode }) {
  return (
    <section id="blanks" className="mt-20 scroll-mt-8">
      <h2 className="text-3xl">Blank stock</h2>
      {children}
    </section>
  )
}
