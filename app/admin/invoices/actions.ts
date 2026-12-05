'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { getShopItems } from '@/lib/blankShop'
import { sendStripeInvoice, type InvoiceLine } from '@/lib/invoices'
import { itemPrice, shopItemId, blankTitle, SHOP_SIZES, SHOP_DESIGNS } from '@/lib/shop'

const LINE_COUNT = 5
const MAX_QTY = 500

class InvoiceError extends Error {}

function back(kind: 'ok' | 'error', message: string): never {
  redirect(`/admin/invoices?${kind}=${encodeURIComponent(message)}`)
}

/** Creates a Stripe invoice from the form, emails it, and saves a record. */
export async function createInvoice(formData: FormData) {
  if (!isAdmin()) redirect('/admin')

  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const phone = String(formData.get('phone') ?? '').trim()
  const terms = formData.get('terms') === 'net_15' ? 'net_15' : 'due_on_receipt'
  const moveStock = formData.get('moveStock') === 'on'
  if (!name) back('error', 'Enter the customer’s name.')
  if (!/^\S+@\S+\.\S+$/.test(email)) back('error', 'Enter a valid email address.')

  const shippingDollars = Number(String(formData.get('shipping') ?? '0').replace(/^\$/, '') || 0)
  if (!Number.isFinite(shippingDollars) || shippingDollars < 0) back('error', 'Enter the shipping as a dollar amount, like 7 or 0.')
  const shippingCents = Math.round(shippingDollars * 100)

  let shopItems
  try {
    shopItems = await getShopItems()
  } catch {
    back('error', 'The shop couldn’t be read right now. Please try again.')
  }

  const lines: (InvoiceLine & { shop?: { id: string; size: string } })[] = []
  const wanted = new Map<string, { id: string; size: string; qty: number }>()
  for (let i = 1; i <= LINE_COUNT; i++) {
    const type = String(formData.get(`type_${i}`) ?? '')
    const qtyText = String(formData.get(`qty_${i}`) ?? '').trim()
    if (!type && !qtyText) continue
    const quantity = Number(qtyText || 1)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) back('error', `Line ${i}: enter a whole-number quantity.`)

    if (type === 'shop') {
      const id = String(formData.get(`item_${i}`) ?? '')
      const size = String(formData.get(`size_${i}`) ?? '')
      const item = shopItems!.find((s) => s.id === id)
      if (!item || !SHOP_SIZES.includes(size)) back('error', `Line ${i}: choose a shop item and size.`)
      const key = `${id}|${size}`
      const total = (wanted.get(key)?.qty ?? 0) + quantity
      const onHand = item!.stock[size] ?? 0
      if (total > onHand) back('error', `Line ${i}: only ${onHand} of ${item!.designName} (${blankTitle(item!.brand, item!.color)}) in size ${size} are printed.`)
      wanted.set(key, { id, size, qty: total })
      lines.push({
        description: `${item!.designName} (${size}), ${blankTitle(item!.brand, item!.color)}`,
        quantity,
        unitCents: itemPrice(item!.price, item!.salePrice, size),
        productId: id,
        size,
        shop: { id, size },
      })
    } else if (type === 'custom' || type === 'misc') {
      const description = String(formData.get(`desc_${i}`) ?? '').trim()
      const dollars = Number(String(formData.get(`price_${i}`) ?? '').replace(/^\$/, ''))
      if (!description) back('error', `Line ${i}: describe the item.`)
      if (!Number.isFinite(dollars) || dollars <= 0) back('error', `Line ${i}: enter the price per item in dollars.`)
      lines.push({ description, quantity, unitCents: Math.round(dollars * 100) })
    } else {
      back('error', `Line ${i}: choose a type, or leave the line empty.`)
    }
  }
  if (lines.length === 0) back('error', 'Add at least one item to the invoice.')

  const totalCents = lines.reduce((sum, l) => sum + l.unitCents * l.quantity, 0) + shippingCents
  const plainLines = lines.map(({ shop: _shop, ...rest }) => rest)

  let sent
  try {
    sent = await sendStripeInvoice({ name, email, phone: phone || undefined, lines: plainLines, shippingCents, terms })
  } catch (error) {
    console.error('Invoice failed:', error instanceof Error ? error.message : error)
    back('error', 'The invoice couldn’t be sent. Check the Stripe permissions and try again. Nothing was charged or moved.')
  }

  // Invoice is sent: record it and, if asked, move the shop items out of printed stock.
  try {
    await prisma.$transaction(async (tx) => {
      if (moveStock) {
        for (const { id, size, qty } of wanted.values()) {
          const taken = await tx.stockLevel.updateMany({ where: { productId: id, size, quantity: { gte: qty } }, data: { quantity: { decrement: qty } } })
          if (taken.count !== 1) throw new InvoiceError(`Not enough printed pieces left for size ${size}. The invoice was sent, but stock was not moved; please check it.`)
          await tx.blankMovement.create({ data: { kind: 'SOLD', size, quantity: qty, productId: id, note: `Invoice ${sent!.id}` } })
        }
      }
      await tx.invoice.create({
        data: {
          customerName: name,
          email,
          phone: phone || null,
          lines: plainLines,
          shippingCents,
          totalCents,
          terms,
          stockMoved: moveStock,
          stripeInvoiceId: sent!.id,
          hostedUrl: sent!.hostedUrl,
        },
      })
    })
  } catch (error) {
    if (error instanceof InvoiceError) {
      revalidatePath('/admin/invoices')
      back('error', error.message)
    }
    throw error
  }

  revalidatePath('/admin/invoices')
  revalidatePath('/shop')
  back('ok', `Invoice sent to ${email}.`)
}
