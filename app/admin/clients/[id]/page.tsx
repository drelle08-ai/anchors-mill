import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Logo } from '@/components/Logo'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { CLIENT_LINK_DAYS } from '@/lib/clientPages'
import { formatPrice } from '@/lib/products'
import { blankBrandsFor } from '@/lib/clientBrands'
import {
  addItemAction,
  changePasswordAction,
  deleteItemAction,
  deleteImageAction,
  deletePageAction,
  emailClientAction,
  extendPageAction,
  saveOptionsAction,
  replyAction,
  updateItemAction,
  updatePageAction,
} from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: "Client page - Anchor's Mill", robots: { index: false, follow: false } }

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} bg-cobalt border border-cobalt px-4 py-2 text-white hover:bg-cobalt-dark transition-colors`
const pill = `${label} border-2 border-charcoal bg-white px-4 py-2 text-charcoal hover:bg-cobalt hover:border-cobalt hover:text-white transition-colors`
const field = 'w-full border border-charcoal/30 bg-white px-3 py-2'
const box = 'bg-white border border-charcoal/15 p-6'

export default async function ClientPageAdmin({
  params,
  searchParams,
}: {
  params: { id: string }
  searchParams: { ok?: string; error?: string }
}) {
  if (!isAdmin()) redirect('/admin')

  const page = await prisma.clientPage.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      slug: true,
      title: true,
      clientName: true,
      clientEmail: true,
      intro: true,
      expiresAt: true,
      items: {
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true, name: true, garment: true, brand: true, color: true, description: true, priceCents: true,
          images: { orderBy: { sortOrder: 'asc' }, select: { id: true } },
          options: { orderBy: { sortOrder: 'asc' }, select: { brand: true, priceCents: true } },
        },
      },
      messages: {
        orderBy: { createdAt: 'asc' },
        select: { id: true, fromClient: true, body: true, imageType: true, createdAt: true },
      },
    },
  })
  if (!page) notFound()
  const brandOffers = await Promise.all(page.items.map((i) => blankBrandsFor(i.garment, i.color ?? '')))

  const expired = page.expiresAt.getTime() <= Date.now()

  return (
    <main className="min-h-screen bg-mist">
      <header className="bg-cobalt text-white">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 flex items-center justify-between gap-6">
          <Logo tone="light" />
          <Link href="/admin/clients" className={`${label} text-white/80 hover:text-white`}>All client pages</Link>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-12 space-y-10">
        <section>
          <h1 className="text-3xl">{page.title}</h1>
          <p className="mt-2 text-charcoal/75">
            For {page.clientName}. {expired ? 'The link has expired.' : `Open until ${page.expiresAt.toLocaleDateString('en-US')}.`}{' '}
            Client link: <a className="text-cobalt underline" href={`/client/${page.slug}`} target="_blank" rel="noreferrer">/client/{page.slug}</a>
          </p>
          {searchParams.ok && <p role="status" className="mt-4 text-sm text-green-800">{searchParams.ok}</p>}
          {searchParams.error && <p role="alert" className="mt-4 text-sm text-red-700">{searchParams.error}</p>}
        </section>

        {/* Mockups */}
        <section className="space-y-6">
          <h2 className="text-2xl">Mockups</h2>
          {page.items.length === 0 && <p className="text-charcoal/70">No mockups yet. Add the first one below.</p>}
          {page.items.map((item) => (
            <form key={item.id} action={updateItemAction} encType="multipart/form-data" className={`${box} grid gap-4 md:grid-cols-[180px_1fr]`}>
              <input type="hidden" name="pageId" value={page.id} />
              <input type="hidden" name="itemId" value={item.id} />
              <div className="grid grid-cols-2 gap-2 content-start">
                {item.images.map((img) => (
                  <img key={img.id} src={`/admin/clients/file/image/${img.id}`} alt={item.name} className="w-full aspect-square object-contain bg-mist" />
                ))}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="block md:col-span-2">
                  <span className={`block mb-1 ${label}`}>Name</span>
                  <input name="name" required defaultValue={item.name} className={field} />
                </label>
                <label className="block">
                  <span className={`block mb-1 ${label}`}>Garment</span>
                  <input name="garment" required defaultValue={item.garment} className={field} />
                </label>
                <label className="block">
                  <span className={`block mb-1 ${label}`}>Brand</span>
                  <input name="brand" defaultValue={item.brand ?? ''} className={field} />
                </label>
                <label className="block">
                  <span className={`block mb-1 ${label}`}>Color</span>
                  <input name="color" defaultValue={item.color ?? ''} className={field} />
                </label>
                <label className="block">
                  <span className={`block mb-1 ${label}`}>Price per piece (dollars)</span>
                  <input name="price" required defaultValue={(item.priceCents / 100).toString()} className={field} />
                </label>
                <label className="block md:col-span-2">
                  <span className={`block mb-1 ${label}`}>Description (optional)</span>
                  <textarea name="description" rows={2} defaultValue={item.description ?? ''} className={field} />
                </label>
                <label className="block md:col-span-2">
                  <span className={`block mb-1 ${label}`}>Add photos (up to {5 - item.images.length} more; the client is emailed)</span>
                  <input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" className="text-sm" />
                </label>
                <div className="md:col-span-2 flex flex-wrap items-center gap-3">
                  <button className={button}>Save mockup</button>
                </div>
              </div>
            </form>
          ))}
          {page.items.map((item) => (
            <div key={`photos-${item.id}`} className="flex flex-wrap gap-3 -mt-4">
              {item.images.map((img) => (
                <form key={img.id} action={deleteImageAction}>
                  <input type="hidden" name="pageId" value={page.id} />
                  <input type="hidden" name="imageId" value={img.id} />
                  <button className="text-xs text-red-700 underline">Remove a photo of &ldquo;{item.name}&rdquo;</button>
                </form>
              ))}
            </div>
          ))}
          {page.items.map((item) => (
            <form key={`delete-${item.id}`} action={deleteItemAction} className="text-right -mt-4">
              <input type="hidden" name="pageId" value={page.id} />
              <input type="hidden" name="itemId" value={item.id} />
              <button className="text-xs text-red-700 underline">Remove &ldquo;{item.name}&rdquo; ({formatPrice(item.priceCents)})</button>
            </form>
          ))}

          <h2 className="text-2xl">Brand options</h2>
          {page.items.map((item, i) => {
            const offers = brandOffers[i]
            return (
              <form key={`options-${item.id}`} action={saveOptionsAction} className={`${box} space-y-3`}>
                <h3 className="text-xl">Brands for &ldquo;{item.name}&rdquo;</h3>
                <p className="text-sm text-charcoal/70">
                  Tick the brands the client can choose. They come from blank stock for {item.garment}
                  {item.color ? `, ${item.color}` : ''}, in stock or not. Prices start from the Blank prices list.
                </p>
                <input type="hidden" name="pageId" value={page.id} />
                <input type="hidden" name="itemId" value={item.id} />
                {!item.color ? (
                  <p className="text-sm text-charcoal/70">Add a color to this mockup to see its brands.</p>
                ) : offers.length === 0 ? (
                  <p className="text-sm text-charcoal/70">No brands in blank stock for this garment and color.</p>
                ) : (
                  offers.map((o) => {
                    const saved = item.options.find((x) => x.brand === o.brand)
                    const cents = saved ? saved.priceCents : o.priceCents
                    return (
                      <div key={o.brand} className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 min-w-[220px]">
                          <input type="checkbox" name="brands" value={o.brand} defaultChecked={!!saved} />
                          {o.brand}
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                          Price $
                          <input
                            name={`price:${o.brand}`}
                            defaultValue={cents ? (cents / 100).toString() : ''}
                            className="w-28 border border-charcoal/30 bg-white px-2 py-1"
                          />
                        </label>
                      </div>
                    )
                  })
                )}
                <div><button className={button}>Save brand options</button></div>
              </form>
            )
          })}

          <form action={addItemAction} encType="multipart/form-data" className={`${box} grid gap-3 md:grid-cols-2`}>
            <h3 className="md:col-span-2 text-xl">Add a mockup</h3>
            <input type="hidden" name="pageId" value={page.id} />
            <label className="block md:col-span-2">
              <span className={`block mb-1 ${label}`}>Name</span>
              <input name="name" required placeholder="Heather gray long sleeve, Strength design" className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Garment</span>
              <input name="garment" required placeholder="Long sleeve" className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Brand</span>
              <input name="brand" placeholder="Shaka Wear" className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Color</span>
              <input name="color" placeholder="Heather gray" className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Price per piece (dollars)</span>
              <input name="price" required placeholder="30" className={field} />
            </label>
            <label className="block md:col-span-2">
              <span className={`block mb-1 ${label}`}>Description (optional)</span>
              <textarea name="description" rows={2} className={field} />
            </label>
            <label className="block md:col-span-2">
              <span className={`block mb-1 ${label}`}>Mockup photos (1 to 5; JPG, PNG or WebP, under 4 MB each)</span>
              <input name="images" type="file" multiple required accept="image/jpeg,image/png,image/webp" className="text-sm" />
            </label>
            <div className="md:col-span-2"><button className={button}>Add mockup</button></div>
          </form>
        </section>

        {/* Messages */}
        <section id="messages" className="space-y-6">
          <h2 className="text-2xl">Messages</h2>
          <div className={`${box} space-y-4`}>
            {page.messages.length === 0 && <p className="text-charcoal/70">No messages yet.</p>}
            {page.messages.map((m) => (
              <div key={m.id} className={`p-4 ${m.fromClient ? 'bg-mist' : 'bg-white border border-charcoal/10'}`}>
                <p className={`${label} text-charcoal/60`}>
                  {m.fromClient ? page.clientName : "Anchor's Mill"} · {m.createdAt.toLocaleString('en-US')}
                </p>
                <p className="mt-2 whitespace-pre-wrap">{m.body}</p>
                {m.imageType && <img src={`/admin/clients/file/message/${m.id}`} alt="Attached picture" className="mt-3 max-h-64 object-contain" />}
              </div>
            ))}
          </div>
          <form action={emailClientAction} className={`${box} grid gap-3`}>
            <h3 className="text-xl">Email the client</h3>
            <p className="text-sm text-charcoal/70">Sends to {page.clientEmail} with a link to this page. Replies go to your owners&rsquo; address. The email is also saved in the messages above.</p>
            <input type="hidden" name="pageId" value={page.id} />
            <label className="block">
              <span className={`block mb-1 ${label}`}>Subject</span>
              <input name="subject" required maxLength={150} className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Message</span>
              <textarea name="body" required rows={5} maxLength={5000} className={field} />
            </label>
            <div><button className={button}>Send email</button></div>
          </form>

          <form action={replyAction} encType="multipart/form-data" className={`${box} grid gap-3`}>
            <input type="hidden" name="pageId" value={page.id} />
            <label className="block">
              <span className={`block mb-1 ${label}`}>Reply (the client is emailed)</span>
              <textarea name="body" rows={3} maxLength={2000} className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Picture (optional)</span>
              <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" />
            </label>
            <div><button className={button}>Send reply</button></div>
          </form>
        </section>

        {/* Page settings */}
        <section className="grid gap-6 md:grid-cols-2">
          <form action={updatePageAction} className={`${box} grid gap-3`}>
            <h2 className="text-xl">Page details</h2>
            <input type="hidden" name="pageId" value={page.id} />
            <label className="block">
              <span className={`block mb-1 ${label}`}>Page title</span>
              <input name="title" required defaultValue={page.title} className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Client name</span>
              <input name="clientName" required defaultValue={page.clientName} className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Client email (not shown on the page)</span>
              <input name="clientEmail" type="email" required defaultValue={page.clientEmail} className={field} />
            </label>
            <label className="block">
              <span className={`block mb-1 ${label}`}>Note for the client</span>
              <textarea name="intro" rows={3} defaultValue={page.intro ?? ''} className={field} />
            </label>
            <div><button className={button}>Save details</button></div>
          </form>

          <div className="space-y-6">
            <form action={changePasswordAction} className={`${box} grid gap-3`}>
              <h2 className="text-xl">Change password</h2>
              <p className="text-sm text-charcoal/70">This signs the client out. Send them the new password yourself.</p>
              <input type="hidden" name="pageId" value={page.id} />
              <input name="password" type="text" minLength={8} required className={field} placeholder="At least 8 characters" />
              <div><button className={pill}>Change password</button></div>
            </form>

            <form action={extendPageAction} className={`${box} grid gap-3`}>
              <h2 className="text-xl">Link time</h2>
              <p className="text-sm text-charcoal/70">Extend the page to {CLIENT_LINK_DAYS} days from today.</p>
              <input type="hidden" name="pageId" value={page.id} />
              <div><button className={pill}>Extend {CLIENT_LINK_DAYS} days</button></div>
            </form>

            <form action={deletePageAction} className={`${box} grid gap-3`}>
              <h2 className="text-xl">Delete page</h2>
              <p className="text-sm text-charcoal/70">Removes the page with its mockups and messages. This cannot be undone.</p>
              <input type="hidden" name="pageId" value={page.id} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="confirm" value="yes" /> Yes, delete this page
              </label>
              <div><button className={pill}>Delete page</button></div>
            </form>
          </div>
        </section>
      </div>
    </main>
  )
}
