import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { getStripe } from '@/lib/stripe'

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
 * Fulfillment: for now, record the paid order in the Vercel logs. The full
 * order (items, sizes, names, shipping address) is in the Stripe Dashboard
 * under Payments. Next step: email the owners or save to a database here.
 */
async function fulfillOrder(session: Stripe.Checkout.Session) {
  const lineItems = await getStripe().checkout.sessions.listLineItems(session.id, { limit: 100 })
  const summary = lineItems.data.map((li) => `${li.quantity} × ${li.description}`).join('; ')
  console.log(`PAID ORDER ${session.id}: ${summary} | total ${(session.amount_total ?? 0) / 100} ${session.currency?.toUpperCase()}`)
}
