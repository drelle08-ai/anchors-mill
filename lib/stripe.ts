import 'server-only'
import Stripe from 'stripe'

let client: Stripe | null = null

/**
 * Server-side Stripe client. Uses STRIPE_SECRET_KEY, which should be a
 * restricted key (rk_test_... while testing) stored in .env.local or Vercel,
 * never in code.
 */
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('STRIPE_SECRET_KEY is not set')
  if (!client) client = new Stripe(key)
  return client
}
