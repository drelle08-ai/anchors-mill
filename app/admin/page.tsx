import { Logo } from '@/components/Logo'
import { prisma } from '@/lib/db'
import { adminConfigured, isAdmin } from '@/lib/admin-auth'
import { getShopInventory, salePriceOf, unitsOnHand, type ShopInventory } from '@/lib/inventory'
import { CATEGORIES, SIZES, baseName, formatPrice, getProduct, type Product } from '@/lib/products'
import { login, logout, saveProductStock, setRequestStatus } from './actions'
import { BlankStockSection } from './BlankStock'

export const dynamic = 'force-dynamic'
export const metadata = { title: "Admin - Anchor's Mill", robots: { index: false, follow: false } }

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} border border-charcoal px-4 py-2 text-charcoal hover:bg-charcoal hover:text-white transition-colors`

export default async function AdminPage({ searchParams }: { searchParams: { error?: string; saved?: string; blankOk?: string; blankError?: string } }) {
  if (!adminConfigured()) {
    return <Shell><p className="text-charcoal/75">The admin page isn&rsquo;t set up yet: add ADMIN_PASSWORD to the site&rsquo;s environment variables.</p></Shell>
  }

  if (!isAdmin()) {
    return (
      <Shell>
        <form action={login} className="max-w-sm space-y-4">
          <h1 className="text-3xl">Owner sign in</h1>
          <label htmlFor="password" className={`block ${label}`}>Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="w-full border border-charcoal/30 px-3 py-3" />
          {searchParams.error && <p role="alert" className="text-sm text-red-700">That password didn&rsquo;t match.</p>}
          <button className={button}>Sign in</button>
        </form>
      </Shell>
    )
  }

  const [inventory, requests] = await Promise.all([
    getShopInventory(),
    prisma.quoteRequest.findMany({ orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], take: 100 }),
  ])
  const newCount = requests.filter((r) => r.status === 'NEW').length

  return (
    <Shell signOut>
      <nav className="mb-10 flex flex-wrap gap-x-8 gap-y-3">
        <a href="#inventory" className={`${label} hover:text-cobalt`}>Shop inventory</a>
        <a href="#blanks" className={`${label} hover:text-cobalt`}>Blank stock</a>
        <a href="#requests" className={`${label} hover:text-cobalt`}>Quote requests{newCount ? ` (${newCount} new)` : ''}</a>
      </nav>

      <section id="inventory" className="scroll-mt-8">
        <h1 className="text-3xl">Shop inventory</h1>
        <p className="mt-3 max-w-2xl text-charcoal/75">
          Enter how many of each size you have and click <strong>Save</strong>: the item appears in the Shop right away. Paid orders
          subtract automatically; a size at 0 shows as sold out. Tick <strong>Hide from Shop</strong> to take an item down. To put an item on sale, type the lower price in <strong>Sale price</strong>;
          clear it to end the sale.
        </p>

        {CATEGORIES.map((category) => (
          <div key={category.slug} className="mt-10">
            <h2 className="text-xl border-t border-charcoal/15 pt-6">{category.name}</h2>
            <div className="mt-4 space-y-4">
              {groupsFor(category.products, inventory).map((group) =>
                group.length === 1 ? (
                  <ProductForm key={group[0].id} product={group[0]} inventory={inventory} saved={searchParams.saved} />
                ) : (
                  <div key={group[0].style} className="border border-charcoal/25 p-4">
                    <p className="font-display text-lg">
                      {baseName(group[0])} <span className="text-sm font-sans text-charcoal/60">· {group.length} colors</span>
                    </p>
                    <div className="mt-3 space-y-3">
                      {group.map((product) => (
                        <ProductForm key={product.id} product={product} inventory={inventory} saved={searchParams.saved} colorOnly />
                      ))}
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        ))}
        <p className="mt-8 text-sm text-charcoal/60">To add a new item or photo, ask in your Claude chat; new items show up here automatically.</p>
      </section>

      <BlankStockSection ok={searchParams.blankOk} error={searchParams.blankError} />

      <section id="requests" className="mt-20 scroll-mt-8">
        <h2 className="text-3xl">Quote requests</h2>
        {requests.length === 0 ? (
          <p className="mt-4 text-charcoal/75">No requests yet.</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {requests.map((r) => (
              <li key={r.id} className={`border p-5 ${r.status === 'NEW' ? 'border-cobalt' : 'border-charcoal/15 opacity-70'}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <p className="font-medium">
                    {r.name} {r.status === 'NEW' && <span className={`${label} ml-2 text-cobalt`}>New</span>}
                    {r.callBack && <span className={`${label} ml-2 text-charcoal`}>Call back</span>}
                  </p>
                  <p className="text-sm text-charcoal/60">{r.createdAt.toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
                <p className="mt-1 text-sm">
                  <a href={`mailto:${r.email}`} className="text-cobalt underline underline-offset-4">{r.email}</a>
                  {r.phone && <> · <a href={`tel:${r.phone}`} className="text-cobalt underline underline-offset-4">{r.phone}</a></>}
                </p>
                <dl className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-charcoal/60">Design</dt><dd>{(r.design && getProduct(r.design)?.name) || r.design || 'Something new'}</dd></div>
                  <div><dt className="text-charcoal/60">Quantity</dt><dd>{r.quantity || '—'}</dd></div>
                  <div><dt className="text-charcoal/60">Needed by</dt><dd>{r.neededBy || '—'}</dd></div>
                </dl>
                <p className="mt-3 whitespace-pre-wrap text-sm">{r.message}</p>
                <form action={setRequestStatus} className="mt-4">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value={r.status === 'NEW' ? 'DONE' : 'NEW'} />
                  <button className={button}>{r.status === 'NEW' ? 'Mark done' : 'Mark as new'}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Shell>
  )
}

/** Units on hand across all sizes. */
function totalOnHand(inventory: ShopInventory, product: Product) {
  return SIZES[product.sizes].reduce((n, s) => n + unitsOnHand(inventory, product.id, s), 0)
}

/** 1 when the item is in the Shop with at least one unit on hand, else 0 (for sorting). */
function inStockRank(inventory: ShopInventory, product: Product) {
  return inventory.listed.has(product.id) && totalOnHand(inventory, product) > 0 ? 1 : 0
}

/**
 * Items for one category: colors of the same item (same `style`) kept together, and
 * anything in the Shop with stock moved to the top, both for groups and for the colors
 * inside a group. Otherwise the order in lib/products.ts is kept (sort is stable).
 */
function groupsFor(products: Product[], inventory: ShopInventory) {
  const groups = new Map<string, Product[]>()
  for (const p of products) {
    const key = p.style ?? p.id
    groups.set(key, [...(groups.get(key) ?? []), p])
  }
  const sorted = [...groups.values()].map((g) => [...g].sort((a, b) => inStockRank(inventory, b) - inStockRank(inventory, a)))
  return sorted.sort((a, b) => Math.max(...b.map((p) => inStockRank(inventory, p))) - Math.max(...a.map((p) => inStockRank(inventory, p))))
}

/** One item's stock form. `colorOnly` labels it by color, for items shown inside their color group. */
function ProductForm({ product, inventory, saved, colorOnly }: { product: Product; inventory: ShopInventory; saved?: string; colorOnly?: boolean }) {
  const listed = inventory.listed.has(product.id)
  const total = totalOnHand(inventory, product)
  const sale = salePriceOf(inventory, product)
  return (
    <form id={product.id} action={saveProductStock} className="scroll-mt-8 border border-charcoal/15 p-4 flex flex-col lg:flex-row lg:items-center gap-4 bg-white">
      <input type="hidden" name="productId" value={product.id} />
      <img src={product.image} alt="" className="w-16 h-20 object-cover bg-mist shrink-0" />
      <div className="lg:w-64 shrink-0">
        <p className="font-medium leading-snug">
          {colorOnly && product.color ? (
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border border-charcoal/25" style={{ background: product.color.hex }} />
              {product.color.name}
            </span>
          ) : (
            product.name
          )}
        </p>
        <p className="text-sm text-charcoal/60">
          {sale ? <><s>{formatPrice(product.price)}</s> <span className="font-medium text-red-700">{formatPrice(sale)} on sale</span></> : formatPrice(product.price)} · {total} on hand
        </p>
        <p className={`mt-1 text-xs font-medium ${listed ? 'text-cobalt' : 'text-charcoal/50'}`}>
          {listed ? (total > 0 ? 'In the Shop' : 'In the Shop, sold out') : total > 0 ? 'Hidden from the Shop' : 'Not in the Shop: add stock to list it'}
        </p>
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input type="checkbox" name="hide" defaultChecked={!listed && total > 0} className="h-4 w-4" /> Hide from Shop
        </label>
        <label className="mt-2 flex items-center gap-2 text-sm">
          Sale price $
          <input type="text" inputMode="decimal" name="salePrice" defaultValue={sale ? String(sale / 100) : ''} placeholder="none" className="w-20 border border-charcoal/30 px-2 py-1 text-sm" />
        </label>
      </div>
      <div className="flex flex-wrap gap-3 grow">
        {SIZES[product.sizes].map((size) => (
          <label key={size} className="text-xs text-charcoal/70">
            <span className="block mb-1">{size}</span>
            <input type="number" name={`qty:${size}`} min={0} max={9999} defaultValue={unitsOnHand(inventory, product.id, size)} className="w-20 border border-charcoal/30 px-2 py-2 text-sm text-charcoal" />
          </label>
        ))}
      </div>
      <div className="flex items-center gap-3">
        {saved === product.id && <span role="status" className="text-sm text-cobalt">Saved ✓</span>}
        <button className={button}>Save</button>
      </div>
    </form>
  )
}

function Shell({ children, signOut }: { children: React.ReactNode; signOut?: boolean }) {
  return (
    <main className="min-h-screen bg-white px-6 lg:px-10 py-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-12">
          <a href="/" aria-label="Anchor's Mill home"><Logo /></a>
          {signOut && (
            <form action={logout}><button className={button}>Sign out</button></form>
          )}
        </div>
        {children}
      </div>
    </main>
  )
}
