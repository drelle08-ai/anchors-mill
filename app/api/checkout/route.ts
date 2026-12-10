import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { getStripe } from '@/lib/stripe'
import { getShopItems } from '@/lib/blankShop'
import { SHIPPING_FLAT_RATE } from '@/lib/products'
import { SHOP_SIZES, blankTitle, itemPrice } from '@/lib/shop'

export const runtime = 'nodejs'

const MAX_LINES = 20
const MAX_QUANTITY = 10

type IncomingItem = { productId?: unknown; size?: unknown; quantity?: unknown }

function siteOrigin(request: Request) {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || new URL(request.url).origin
}

export async function POST(request: Request) {
  let body: { items?: IncomingItem[] }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const items = Array.isArray(body.items) ? body.items : []
  if (items.length === 0) return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 })
  if (items.length > MAX_LINES) return NextResponse.json({ error: 'Too many items in your cart.' }, { status: 400 })

  let blanks
  try {
    blanks = await getShopItems()
  } catch (error) {
    console.error('Stock unavailable at checkout:', error)
    return NextResponse.json({ error: 'Checkout is unavailable right now. Please try again later.' }, { status: 503 })
  }
  const byId = new Map(blanks.map((b) => [b.id, b]))

  const origin = siteOrigin(request)
  // Units requested per blank + size across all cart lines.
  const requested = new Map<string, number>()
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = []

  // Prices always come from lib/shop.ts on the server, never from the browser.
  for (const item of items) {
    const blank = typeof item.productId === 'string' ? byId.get(item.productId) : undefined
    const size = typeof item.size === 'string' ? item.size : ''
    const quantity = Number(item.quantity)
    if (!blank || !SHOP_SIZES.includes(size) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return NextResponse.json({ error: 'Something in your cart is no longer available. Please remove it and try again.' }, { status: 409 })
    }

    const key = `${blank.id}@@${blank.key}@@${size}`
    const wanted = (requested.get(key) ?? 0) + quantity
    const onHand = blank.stock[size] ?? 0
    if (wanted > onHand) {
      const msg = onHand === 0
        ? `${blank.designName} on ${blankTitle(blank.brand, blank.color)} in size ${size} just sold out. Please remove it from your cart.`
        : `Only ${onHand} left of ${blank.designName} on ${blankTitle(blank.brand, blank.color)} in size ${size}. Please lower the quantity.`
      return NextResponse.json({ error: msg }, { status: 409 })
    }
    requested.set(key, wanted)

    const imageUrl = blank.image
    lineItems.push({
      quantity,
      price_data: {
        currency: 'usd',
        unit_amount: itemPrice(blank.price, blank.salePrice, size), // sale price when on sale, plus the 2XL and 3XL upcharge
        product_data: {
          name: `${blank.designName} (${size}), ${blankTitle(blank.brand, blank.color)}`,
          // Stripe can only show images it can reach over HTTPS.
          ...(imageUrl.startsWith('https://') ? { images: [imageUrl] } : { images: [`${origin}${imageUrl}`] }),
          metadata: { product_id: blank.id, size, blank: blank.key },
        },
      },
    })
  }

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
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
      // Lets shoppers enter a promotion code (coupon) created in the Stripe Dashboard.
      allow_promotion_codes: true,
      // What to subtract from printed stock once paid: "itemId@@blankKey@@size@@qty" per item + size.
      metadata: Object.fromEntries([...requested].map(([key, qty], i) => [`stock_${i}`, `${key}@@${qty}`])),
      success_url: `${origin}/shop/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cart`,
      integration_identifier: 'anchors-mill-shop-kqvhtmrz',
    })
    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Stripe checkout session failed:', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'Checkout is unavailable right now. Please try again later.' }, { status: 500 })
  }
}
