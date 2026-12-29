import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { Prisma } from '@prisma/client'
import { getStripe } from '@/lib/stripe'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'

/**
 * Stripe sends order events here. Set up in Stripe Dashboard → Developers →
 * Webhooks with these events:
 *   checkout.session.completed
 *   checkout.session.async_payment_succeeded
 *   checkout.session.async_payment_failed
 * and put the endpoint's signing secret (whsec_...) in STRIPE_WEBHOOK_SECRET.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const signature = request.headers.get('stripe-signature')
  if (!secret || !signature) return NextResponse.json({ error: 'Webhook not configured' }, { status: 400 })

  let event: Stripe.Event
  try {
    const payload = await request.text()
    event = getStripe().webhooks.constructEvent(payload, signature, secret)
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const session = event.data.object
      // Card payments are paid immediately; delayed methods arrive later as async_payment_succeeded.
      if (session.payment_status !== 'unpaid') await fulfillOrder(session)
      break
    }
    case 'checkout.session.async_payment_failed':
      console.warn(`Order payment failed: ${event.data.object.id}`)
      break
  }

  return NextResponse.json({ received: true })
}

/**
 * Fulfillment: take the sold units out of blank stock (once per order, even if
 * Stripe retries), then record the order in the Vercel logs. The full order
 * (items, sizes, names, shipping address) is in the Stripe Dashboard under Payments.
 */
async function fulfillOrder(session: Stripe.Checkout.Session) {
  await subtractStock(session)
  const lineItems = await getStripe().checkout.sessions.listLineItems(session.id, { limit: 100 })
  const summary = lineItems.data.map((li) => `${li.quantity} × ${li.description}`).join('; ')
  console.log(`PAID ORDER ${session.id}: ${summary} | total ${(session.amount_total ?? 0) / 100} ${session.currency?.toUpperCase()}`)
}

async function subtractStock(session: Stripe.Checkout.Session) {
  // Metadata values look like "itemId@@blankKey@@size@@qty" (see app/api/checkout/route.ts).
  const entries = Object.entries(session.metadata ?? {})
    .filter(([key]) => key.startsWith('stock_'))
    .map(([, value]) => {
      const [productId, key, size, qty] = value.split('@@')
      return { productId, key, size, quantity: Number(qty) }
    })
    .filter((e) => e.productId && e.key && e.size && Number.isInteger(e.quantity) && e.quantity > 0)
  if (entries.length === 0) return

  try {
    await prisma.$transaction(async (tx) => {
      // Throws a unique-constraint error if this order was already counted.
      await tx.processedOrder.create({ data: { sessionId: session.id } })
      for (const { productId, key, size, quantity } of entries) {
        const row = await tx.blankStock.findFirst({ where: { key }, select: { garment: true, brand: true, color: true } })
        // The sold blank comes out of inventory (BlankStock) for this size.
        const updated = await tx.blankStock.updateMany({
          where: { key, size, quantity: { gte: quantity } },
          data: { quantity: { decrement: quantity } },
        })
        if (updated.count === 0) {
          // Two shoppers bought the last pieces at the same time: stop at 0 and flag it.
          await tx.blankStock.updateMany({ where: { key, size }, data: { quantity: 0 } })
          console.warn(`OVERSOLD ${key} ${size} on order ${session.id}: check blank stock before shipping.`)
        }
        await tx.blankMovement.create({
          data: {
            kind: 'SOLD',
            garment: row?.garment ?? null,
            brand: row?.brand ?? null,
            color: row?.color ?? null,
            size,
            quantity,
            productId,
            note: `Order ${session.id}`,
          },
        })
      }
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return // already counted
    throw error // Stripe will retry the webhook
  }
}
