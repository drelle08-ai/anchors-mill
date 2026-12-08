'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { sendStripeInvoice, type InvoiceLine } from '@/lib/invoices'
import { SHOP_DESIGNS, SHOP_SIZES, blankTitle, designBySlug, itemPrice, shopItemId } from '@/lib/shop'
import { getBlankPrice } from '@/lib/blankShop'

const LINE_COUNT = 5
const MAX_QTY = 500

class InvoiceError extends Error {}

function back(kind: 'ok' | 'error', message: string): never {
  redirect(`/admin/invoices?${kind}=${encodeURIComponent(message)}`)
}

/**
 * Creates a Stripe invoice from the form, emails it, takes the blanks out of stock, and saves a record.
 * Blank lines use any blank in stock (garment, brand, color and size) with the design chosen for that line.
 */
export async function createInvoice(formData: FormData) {
  if (!isAdmin()) redirect('/admin')

  const name = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const phone = String(formData.get('phone') ?? '').trim()
  const terms = formData.get('terms') === 'net_15' ? 'net_15' : 'due_on_receipt'
  if (!name) back('error', 'Enter the customer’s name.')
  if (!/^\S+@\S+\.\S+$/.test(email)) back('error', 'Enter a valid email address.')

  const shippingDollars = Number(String(formData.get('shipping') ?? '0').replace(/^\$/, '') || 0)
  if (!Number.isFinite(shippingDollars) || shippingDollars < 0) back('error', 'Enter the shipping as a dollar amount, like 7 or 0.')
  const shippingCents = Math.round(shippingDollars * 100)

  // Lines, and how many of each blank row are wanted in total.
  const lines: InvoiceLine[] = []
  const lineBlank: (number | null)[] = []
  const wanted = new Map<number, number>()
  const parsed: { blankId: number; size: string; key: string; garment: string; brand: string; color: string; designSlug: string; quantity: number }[] = []
  for (let i = 1; i <= LINE_COUNT; i++) {
    const type = String(formData.get(`type_${i}`) ?? '')
    const qtyText = String(formData.get(`qty_${i}`) ?? '').trim()
    // A line is in use only if something besides its quantity is filled in: the quantity box starts at 1 on every line.
    const used = ['type', 'blank', 'design', 'desc', 'price'].some((f) => String(formData.get(`${f}_${i}`) ?? '').trim() !== '')
    if (!used) continue
    const quantity = Number(qtyText || 1)
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) back('error', `Line ${i}: enter a whole-number quantity.`)

    if (type === 'blank') {
      const blankId = Number(formData.get(`blank_${i}`))
      const design = designBySlug(String(formData.get(`design_${i}`) ?? ''))
      if (!Number.isInteger(blankId) || !design) back('error', `Line ${i}: choose a blank and a design.`)
      const row = await prisma.blankStock.findUnique({ where: { id: blankId } })
      if (!row || !SHOP_SIZES.includes(row.size)) back('error', `Line ${i}: that blank isn’t available.`)
      const total = (wanted.get(blankId) ?? 0) + quantity
      wanted.set(blankId, total)
      if (total > row!.quantity) back('error', `Line ${i}: only ${row!.quantity} ${row!.size} ${blankTitle(row!.brand, row!.color)} on hand.`)
      parsed.push({ blankId, size: row!.size, key: row!.key, garment: row!.garment, brand: row!.brand, color: row!.color, designSlug: design!.slug, quantity })
      lines.push({
        description: `${design!.name} (${row!.size}), ${blankTitle(row!.brand, row!.color)}`,
        quantity,
        unitCents: itemPrice((await getBlankPrice(row!.key)) ?? design!.price, undefined, row!.size),
        productId: shopItemId(design!.slug, row!.key),
        size: row!.size,
      })
      lineBlank.push(blankId)
    } else if (type === 'custom' || type === 'misc') {
      const description = String(formData.get(`desc_${i}`) ?? '').trim()
      const dollars = Number(String(formData.get(`price_${i}`) ?? '').replace(/^\$/, ''))
      if (!description) back('error', `Line ${i}: describe the item.`)
      if (!Number.isFinite(dollars) || dollars <= 0) back('error', `Line ${i}: enter the price per item in dollars.`)
      lines.push({ description, quantity, unitCents: Math.round(dollars * 100) })
      lineBlank.push(null)
    } else {
      back('error', `Line ${i}: choose a type, or leave the line empty.`)
    }
  }
  if (lines.length === 0) back('error', 'Add at least one item to the invoice.')

  const totalCents = lines.reduce((sum, l) => sum + l.unitCents * l.quantity, 0) + shippingCents

  let sent
  try {
    sent = await sendStripeInvoice({ name, email, phone: phone || undefined, lines, shippingCents, terms })
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    console.error('Invoice failed:', reason)
    back('error', `The invoice couldn’t be sent. Stripe said: ${reason}. Nothing was moved out of stock.`)
  }

  // Invoice sent: take the blanks out of stock and record it.
  try {
    await prisma.$transaction(async (tx) => {
      for (const line of parsed) {
        const taken = await tx.blankStock.updateMany({ where: { id: line.blankId, quantity: { gte: line.quantity } }, data: { quantity: { decrement: line.quantity } } })
        if (taken.count !== 1) throw new InvoiceError(`Not enough ${line.size} ${blankTitle(line.brand, line.color)} left to finish the invoice. It was sent, so please check this one by hand.`)
        await tx.blankMovement.create({
          data: {
            kind: 'SOLD',
            garment: line.garment,
            brand: line.brand,
            color: line.color,
            size: line.size,
            quantity: line.quantity,
            productId: shopItemId(line.designSlug, line.key),
            note: `Invoice ${sent!.id}`,
          },
        })
      }
      await tx.invoice.create({
        data: {
          customerName: name,
          email,
          phone: phone || null,
          lines: lines as unknown as object,
          shippingCents,
          totalCents,
          terms,
          stockMoved: parsed.length > 0,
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
  revalidatePath('/admin')
  back('ok', `Invoice sent to ${email}.`)
}
