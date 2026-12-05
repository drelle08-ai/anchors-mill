import 'server-only'
import { getStripe } from '@/lib/stripe'

export type InvoiceLine = { description: string; quantity: number; unitCents: number; productId?: string; size?: string }

/**
 * Creates a Stripe invoice for the customer, adds each line and shipping, finalizes it and emails it.
 * Returns the Stripe invoice id and the page where the customer can pay.
 */
export async function sendStripeInvoice(input: {
  name: string
  email: string
  phone?: string
  lines: InvoiceLine[]
  shippingCents: number
  terms: 'due_on_receipt' | 'net_15'
}) {
  const stripe = getStripe()
  const customer = await stripe.customers.create({
    name: input.name,
    email: input.email,
    ...(input.phone ? { phone: input.phone } : {}),
  })
  const invoice = await stripe.invoices.create({
    customer: customer.id,
    collection_method: 'send_invoice',
    days_until_due: input.terms === 'net_15' ? 15 : 0,
    auto_advance: false,
  })
  for (const line of input.lines) {
    await stripe.invoiceItems.create({
      customer: customer.id,
      invoice: invoice.id,
      currency: 'usd',
      amount: line.unitCents * line.quantity,
      description: line.quantity > 1 ? `${line.quantity} × ${line.description}` : line.description,
    })
  }
  if (input.shippingCents > 0) {
    await stripe.invoiceItems.create({ customer: customer.id, invoice: invoice.id, currency: 'usd', amount: input.shippingCents, description: 'Shipping' })
  }
  const finalized = await stripe.invoices.finalizeInvoice(invoice.id)
  await stripe.invoices.sendInvoice(invoice.id)
  return { id: finalized.id, hostedUrl: finalized.hosted_invoice_url ?? null }
}
