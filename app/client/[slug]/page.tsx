import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { findClientPage, hasClientAccess, isExpired } from '@/lib/clientPages'
import { SHIPPING_FLAT_RATE, formatPrice, sizeUpcharge } from '@/lib/products'
import { SHOP_SIZES } from '@/lib/shop'
import { buyAction, sendMessageAction, unlockAction } from './actions'
import { BrandPicker } from '@/components/BrandPicker'
import { blankDescription } from '@/lib/blankDescriptions'
import { ClientPhoto } from '@/components/ClientPhoto'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: "Anchor's Mill",
  robots: { index: false, follow: false, nocache: true },
}

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} bg-cobalt border border-cobalt px-4 py-3 text-white hover:bg-cobalt-dark transition-colors`
const field = 'w-full border border-charcoal/30 bg-white px-3 py-2'

const ERRORS: Record<string, string> = {
  password: 'That password did not match. Please try again.',
  order: 'Choose a size and a quantity (1 to 10).',
  checkout: 'Checkout could not start. Please try again, or message us below.',
  message: 'Please write a message (up to 2,000 characters).',
  image: 'Pictures must be JPG, PNG or WebP and under 4 MB.',
}

export default async function ClientPage({
  params,
  searchParams,
}: {
  params: { slug: string }
  searchParams: { error?: string; sent?: string }
}) {
  const page = await findClientPage(params.slug)
  if (!page) notFound()

  const owner = isAdmin()
  if (isExpired(page) && !owner) {
    return (
      <Frame>
        <h1 className="text-3xl">This page has expired</h1>
        <p className="mt-3 text-charcoal/75">Message us for a new link. We can set up another page for you.</p>
      </Frame>
    )
  }

  if (!owner && !hasClientAccess(page)) {
    return (
      <Frame>
        <h1 className="text-3xl">{page.title}</h1>
        <p className="mt-2 text-charcoal/75">Enter the password we sent you to see your mockups.</p>
        {searchParams.error && <p role="alert" className="mt-4 text-sm text-red-700">{ERRORS.password}</p>}
        <form action={unlockAction} className="mt-6 max-w-sm space-y-4">
          <input type="hidden" name="slug" value={page.slug} />
          <label htmlFor="password" className={`block ${label}`}>Password</label>
          <input id="password" name="password" type="password" required autoComplete="off" className={field} />
          <button className={button}>View my page</button>
        </form>
      </Frame>
    )
  }

  const [items, messages] = await Promise.all([
    prisma.clientItem.findMany({
      where: { pageId: page.id },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true, name: true, garment: true, brand: true, color: true, description: true, priceCents: true,
        images: { orderBy: { sortOrder: 'asc' }, select: { id: true } },
        options: { orderBy: { sortOrder: 'asc' }, select: { id: true, brand: true, priceCents: true } },
      },
    }),
    prisma.clientMessage.findMany({
      where: { pageId: page.id },
      orderBy: { createdAt: 'asc' },
      select: { id: true, fromClient: true, body: true, imageType: true, createdAt: true },
    }),
  ])

  const errorText = searchParams.error ? ERRORS[searchParams.error] : null
  const upcharge = sizeUpcharge('2XL')

  return (
    <Frame>
      {owner && (
        <p className="mb-6 text-sm text-cobalt">You are signed in as the owner. This is the client view.</p>
      )}
      <p className={`${label} text-cobalt`}>Prepared for {page.clientName}</p>
      <h1 className="mt-2 text-3xl md:text-4xl">{page.title}</h1>
      {page.intro && <p className="mt-4 max-w-2xl whitespace-pre-wrap text-charcoal/80">{page.intro}</p>}
      <p className="mt-4 text-sm text-charcoal/70">
        Open until {page.expiresAt.toLocaleDateString('en-US')}. Shipping is {formatPrice(SHIPPING_FLAT_RATE)} per order.
        {upcharge > 0 && ` 2XL and 3XL add ${formatPrice(upcharge)}.`}
      </p>

      {errorText && <p role="alert" className="mt-6 text-sm text-red-700">{errorText}</p>}

      <section className="mt-10 grid gap-8 md:grid-cols-2">
        {items.length === 0 && <p className="text-charcoal/70">Your mockups will appear here soon.</p>}
        {items.map((item) => (
          <article key={item.id} className="bg-white border border-charcoal/15 p-5 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {item.images.map((img, i) => (
                <ClientPhoto
                  key={img.id}
                  src={`/api/client/file/image/${img.id}`}
                  alt={`${item.name}${item.color ? `, ${item.color}` : ''}${i > 0 ? `, view ${i + 1}` : ''}`}
                  className="w-full aspect-square object-contain bg-mist"
                />
              ))}
            </div>
            <div>
              <h2 className="text-xl">{item.name}</h2>
              <p className="text-sm text-charcoal/70">
                {[item.garment, item.options.length ? null : item.brand, item.color].filter(Boolean).join(' · ')}
              </p>
              {item.description && <p className="mt-2 text-sm text-charcoal/80 whitespace-pre-wrap">{item.description}</p>}
              {item.options.length === 0 && <p className="mt-2 font-medium">{formatPrice(item.priceCents)} each</p>}
            </div>
            <form action={buyAction} className="space-y-3">
              <input type="hidden" name="slug" value={page.slug} />
              <input type="hidden" name="itemId" value={item.id} />
              <label className="block">
                <span className={`block mb-1 ${label}`}>Size</span>
                <select name="size" required className={field} defaultValue="M">
                  {SHOP_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}{sizeUpcharge(size) > 0 ? ` (+${formatPrice(sizeUpcharge(size))})` : ''}
                    </option>
                  ))}
                </select>
              </label>
              {item.options.length > 0 && (
                <BrandPicker
                  options={item.options.map((o) => ({
                    id: o.id,
                    brand: o.brand,
                    price: `${formatPrice(o.priceCents)} each`,
                    description: blankDescription(item.garment, o.brand) ?? '',
                  }))}
                />
              )}
              <div className="grid grid-cols-[90px_1fr] gap-3 items-end">
                <label className="block">
                  <span className={`block mb-1 ${label}`}>Qty</span>
                  <input name="quantity" type="number" min={1} max={10} defaultValue={1} required className={field} />
                </label>
                <button className={button}>Buy now</button>
              </div>
            </form>
          </article>
        ))}
      </section>

      <section id="messages" className="mt-16 max-w-3xl">
        <h2 className="text-2xl">Messages</h2>
        <p className="mt-2 text-sm text-charcoal/70">
          Want a change? Write to us here and add a picture if it helps. We will reply on this page and email you.
        </p>
        {searchParams.sent && <p role="status" className="mt-4 text-sm text-green-800">Thanks. We got your message and will reply here.</p>}

        <div className="mt-6 space-y-4">
          {messages.map((m) => (
            <div key={m.id} className={`p-4 ${m.fromClient ? 'bg-white border border-charcoal/15' : 'bg-mist'}`}>
              <p className={`${label} text-charcoal/60`}>
                {m.fromClient ? 'You' : "Anchor's Mill"} · {m.createdAt.toLocaleDateString('en-US')}
              </p>
              <p className="mt-2 whitespace-pre-wrap">{m.body}</p>
              {m.imageType && (
                <img src={`/api/client/file/message/${m.id}`} alt="Picture attached to a message" className="mt-3 max-h-72 object-contain" />
              )}
            </div>
          ))}
        </div>

        <form action={sendMessageAction} encType="multipart/form-data" className="mt-6 space-y-3">
          <input type="hidden" name="slug" value={page.slug} />
          <label className="block">
            <span className={`block mb-1 ${label}`}>Your message</span>
            <textarea name="body" required rows={4} maxLength={2000} className={field} />
          </label>
          <label className="block">
            <span className={`block mb-1 ${label}`}>Picture (optional, JPG, PNG or WebP, under 4 MB)</span>
            <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" />
          </label>
          <button className={button}>Send message</button>
        </form>
      </section>
    </Frame>
  )
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-mist text-charcoal">
      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-16">
        <p className="text-lg">Anchor&rsquo;s Mill</p>
        <div className="mt-10">{children}</div>
      </div>
    </main>
  )
}
