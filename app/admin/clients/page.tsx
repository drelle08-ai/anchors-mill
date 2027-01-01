import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Logo } from '@/components/Logo'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { CLIENT_LINK_DAYS } from '@/lib/clientPages'
import { createPageAction } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: "Client pages - Anchor's Mill", robots: { index: false, follow: false } }

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} bg-cobalt border border-cobalt px-4 py-2 text-white hover:bg-cobalt-dark transition-colors`
const field = 'w-full border border-charcoal/30 bg-white px-3 py-2'

export default async function ClientPagesAdmin({ searchParams }: { searchParams: { ok?: string; error?: string } }) {
  if (!isAdmin()) redirect('/admin')

  const pages = await prisma.clientPage.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, slug: true, title: true, clientName: true, expiresAt: true, _count: { select: { items: true, messages: true } } },
  })

  return (
    <main className="min-h-screen bg-mist">
      <header className="bg-cobalt text-white">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 flex items-center justify-between gap-6">
          <Logo tone="light" />
          <Link href="/admin" className={`${label} text-white/80 hover:text-white`}>Owner admin</Link>
        </div>
      </header>
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-12 space-y-12">
        <section>
          <h1 className="text-3xl">Client pages</h1>
          <p className="mt-2 text-charcoal/75">Private pages with mockups for one client. Each is open for {CLIENT_LINK_DAYS} days.</p>
          {searchParams.ok && <p role="status" className="mt-4 text-sm text-green-800">{searchParams.ok}</p>}
          {searchParams.error && <p role="alert" className="mt-4 text-sm text-red-700">{searchParams.error}</p>}
        </section>

        <section className="bg-white border border-charcoal/15 p-6">
          <h2 className="text-xl">Your client pages</h2>
          {pages.length === 0 ? (
            <p className="mt-3 text-charcoal/70">No client pages yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-charcoal/10">
              {pages.map((page) => (
                <li key={page.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <Link href={`/admin/clients/${page.id}`} className="font-medium text-cobalt hover:underline">{page.title}</Link>
                    <p className="text-sm text-charcoal/70">
                      {page.clientName} · {page._count.items} mockups · {page._count.messages} messages · open until {page.expiresAt.toLocaleDateString('en-US')}
                    </p>
                  </div>
                  <code className="text-xs text-charcoal/60">/client/{page.slug}</code>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white border border-charcoal/15 p-6">
          <h2 className="text-xl">New client page</h2>
          <form action={createPageAction} className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="block md:col-span-2">
              <span className={`block mb-1 ${label}`}>Link name (in the web address)</span>
              <input name="slug" required pattern="[a-zA-Z0-9][a-zA-Z0-9-]{2,59}" placeholder="smith-family-tees" className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Page title</span>
              <input name="title" required placeholder="Smith Family Tees" className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Client name</span>
              <input name="clientName" required className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Client email (for update emails only, not shown)</span>
              <input name="clientEmail" type="email" required className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Password (at least 8 characters)</span>
              <input name="password" type="text" minLength={8} required className={field} />
            </label>
            <label className="block md:col-span-2">
              <span className={`block mb-1 ${label}`}>Note for the client (optional)</span>
              <textarea name="intro" rows={3} className={field} />
            </label>
            <div className="md:col-span-2">
              <button className={button}>Create page</button>
            </div>
          </form>
        </section>
      </div>
    </main>
  )
}
