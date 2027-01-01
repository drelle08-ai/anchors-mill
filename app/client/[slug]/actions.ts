'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { getStripe } from '@/lib/stripe'
import { SHIPPING_FLAT_RATE, sizeUpcharge } from '@/lib/products'
import { SHOP_SIZES } from '@/lib/shop'
import { IMAGE_TYPES, MAX_UPLOAD_BYTES, findClientPage, hasClientAccess, isExpired, unlockClientPage } from '@/lib/clientPages'
import { notifyOwners } from '@/lib/email'

const LIVE_ORIGIN = 'https://www.anchorsmillclothing.com'

function originFrom(h: Headers) {
  return h.get('origin') || process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || LIVE_ORIGIN
}

function text(form: FormData, name: string) {
  const value = form.get(name)
  return typeof value === 'string' ? value : ''
}

/** Password form on a client page. */
export async function unlockAction(formData: FormData) {
  const slug = text(formData, 'slug')
  const page = await findClientPage(slug)
  if (!page || !unlockClientPage(page, text(formData, 'password'))) redirect(`/client/${slug}?error=password`)
  redirect(`/client/${slug}`)
}

/** Buy one mockup in a size, at the price we set for it. Not taken from blank stock. */
export async function buyAction(formData: FormData) {
  const slug = text(formData, 'slug')
  const page = await findClientPage(slug)
  if (!page || !hasClientAccess(page)) redirect(`/client/${slug}?error=password`)

  const size = text(formData, 'size')
  const quantity = Number(text(formData, 'quantity'))
  const item = await prisma.clientItem.findFirst({ where: { id: text(formData, 'itemId'), pageId: page.id } })
  if (!item || !SHOP_SIZES.includes(size) || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    redirect(`/client/${slug}?error=order`)
  }

  // A mockup with brand options needs one of them chosen; its price is the option's price.
  const optionId = text(formData, 'optionId')
  const option = optionId ? await prisma.clientItemOption.findFirst({ where: { id: optionId, itemId: item.id } }) : null
  const hasOptions = (await prisma.clientItemOption.count({ where: { itemId: item.id } })) > 0
  if (hasOptions && !option) redirect(`/client/${slug}?error=order`)
  const unitCents = option ? option.priceCents : item.priceCents

  const origin = originFrom(headers())
  let url: string | null = null
  try {
    const session = await getStripe().checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          quantity,
          price_data: {
            currency: 'usd',
            unit_amount: unitCents + sizeUpcharge(size),
            product_data: {
              name: `${item.name}${option ? ` · ${option.brand}` : ''} (${size})`,
              description: [item.garment, option ? option.brand : item.brand, item.color].filter(Boolean).join(' · '),
            },
          },
        },
      ],
      shipping_address_collection: { allowed_countries: ['US'] },
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            display_name: 'Standard shipping',
            fixed_amount: { amount: SHIPPING_FLAT_RATE, currency: 'usd' },
            delivery_estimate: { minimum: { unit: 'business_day', value: 5 }, maximum: { unit: 'business_day', value: 10 } },
          },
        },
      ],
      phone_number_collection: { enabled: true },
      allow_promotion_codes: true,
      // Custom orders are not taken from blank stock, so the stock metadata is left out on purpose.
      metadata: { client_page: page.slug, client_item: item.id, client_option: option?.id ?? '', size },
      success_url: `${origin}/shop/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/client/${slug}`,
      integration_identifier: 'anchors-mill-shop-kqvhtmrz',
    })
    url = session.url
  } catch (error) {
    console.error('Client checkout failed:', error instanceof Error ? error.message : error)
  }
  if (!url) redirect(`/client/${slug}?error=checkout`)
  redirect(url)
}

/** A message from the client, with an optional picture. Emails the owners. */
export async function sendMessageAction(formData: FormData) {
  const slug = text(formData, 'slug')
  const page = await findClientPage(slug)
  if (!page || !hasClientAccess(page) || isExpired(page)) redirect(`/client/${slug}?error=password`)

  const body = text(formData, 'body').trim()
  if (body.length < 1 || body.length > 2000) redirect(`/client/${slug}?error=message#messages`)

  const file = formData.get('image')
  let imageType: string | null = null
  let imageData: Buffer | null = null
  if (file instanceof File && file.size > 0) {
    if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES) redirect(`/client/${slug}?error=image#messages`)
    imageType = file.type
    imageData = Buffer.from(await file.arrayBuffer())
  }

  await prisma.clientMessage.create({
    data: { pageId: page.id, fromClient: true, body, imageType, imageData },
  })
  const origin = originFrom(headers())
  await notifyOwners({
    subject: `New message: ${page.title} (${page.clientName})`,
    text: `${page.clientName} wrote on "${page.title}":\n\n${body}${imageData ? '\n\n(A picture is attached on the page.)' : ''}\n\nReply in the admin: ${origin}/admin/clients/${page.id}`,
  })
  redirect(`/client/${slug}?sent=1#messages`)
}

