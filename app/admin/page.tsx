import { Logo } from '@/components/Logo'
import { prisma } from '@/lib/db'
import { adminConfigured, isAdmin } from '@/lib/admin-auth'
import { getProduct } from '@/lib/products'
import { login, logout, setRequestStatus } from './actions'
import { BlankStockSection } from './BlankStock'

export const dynamic = 'force-dynamic'
export const metadata = { title: "Admin - Anchor's Mill", robots: { index: false, follow: false } }

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} bg-cobalt border border-cobalt px-4 py-2 text-white hover:bg-cobalt-dark transition-colors`
const pill = `${label} border-2 border-charcoal bg-white px-4 py-2 text-charcoal hover:bg-cobalt hover:border-cobalt hover:text-white transition-colors`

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

  const requests = await prisma.quoteRequest.findMany({ orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], take: 100 })
  const newCount = requests.filter((r) => r.status === 'NEW').length

  return (
    <Shell signOut>
      <nav className="mb-12 flex flex-wrap gap-3">
        <a href="#blanks" className={pill}>Blank stock</a>
        <a href="/admin/invoices" className={pill}>Invoices</a>
        <a href="/admin/prices" className={pill}>Blank prices</a>
        <a href="/admin/clients" className={pill}>Client pages</a>
        <a href="#requests" className={pill}>Quote requests{newCount ? ` (${newCount} new)` : ''}</a>
      </nav>

      <BlankStockSection ok={searchParams.blankOk} error={searchParams.blankError} />

      <section id="requests" className="mt-20 scroll-mt-8">
        <h2 className="text-3xl">Quote requests</h2>
        {requests.length === 0 ? (
          <p className="mt-4 text-charcoal/75">No requests yet.</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {requests.map((r) => (
              <li key={r.id} className={`border-2 bg-white p-5 ${r.status === 'NEW' ? 'border-cobalt' : 'border-charcoal/15 opacity-70'}`}>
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

function Shell({ children, signOut }: { children: React.ReactNode; signOut?: boolean }) {
  return (
    <main className="min-h-screen bg-mist">
      <header className="bg-cobalt text-white">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 flex items-center justify-between gap-6">
          <a href="/" aria-label="Anchor's Mill home" className="text-white"><Logo tone="light" /></a>
          {signOut && (
            <form action={logout}><button className={`${label} border border-white/70 px-4 py-2 text-white hover:bg-white hover:text-cobalt transition-colors`}>Sign out</button></form>
          )}
        </div>
      </header>
      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-12">
        {children}
      </div>
    </main>
  )
}
