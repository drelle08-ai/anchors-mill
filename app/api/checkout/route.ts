import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { getStripe } from '@/lib/stripe'
import { PERSONALIZATION_PATTERN, SHIPPING_FLAT_RATE, SIZES, getProduct } from '@/lib/products'

export const runtime = 'nodejs'

const MAX_LINES = 20
const MAX_QUANTITY = 10

type IncomingItem = { productId?: unknown; size?: unknown; personalization?: unknown; quantity?: unknown }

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

  const origin = siteOrigin(request)
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = []

  // Prices always come from lib/products.ts on the server, never from the browser.
  for (const item of items) {
    const product = typeof item.productId === 'string' ? getProduct(item.productId) : undefined
    const size = typeof item.size === 'string' ? item.size : ''
    const quantity = Number(item.quantity)
    if (!product || !SIZES[product.sizes].includes(size) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return NextResponse.json({ error: 'Something in your cart is no longer available. Please remove it and try again.' }, { status: 400 })
    }

    let personalization = ''
    if (product.personalize) {
      personalization = typeof item.personalization === 'string' ? item.personalization.trim().replace(/\s+/g, ' ') : ''
      if (!PERSONALIZATION_PATTERN.test(personalization)) {
        return NextResponse.json({ error: `Please add a valid name for the ${product.name}.` }, { status: 400 })
      }
    }

    const imageUrl = product.image.startsWith('http') ? product.image : `${origin}${product.image}`
    lineItems.push({
      quantity,
      price_data: {
        currency: 'usd',
        unit_amount: product.price,
        product_data: {
          name: `${product.name} (${size})${personalization ? `: "${personalization}"` : ''}`,
          // Stripe can only show images it can reach over HTTPS.
          ...(imageUrl.startsWith('https://') ? { images: [imageUrl] } : {}),
          metadata: { product_id: product.id, size, ...(personalization ? { personalization } : {}) },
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
