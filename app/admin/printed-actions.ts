'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { SHOP_DESIGN, SHOP_SIZES, blankTitle, shopItemId } from '@/lib/shop'

const MAX_UNITS = 9999

/** Back to the Blank stock section with a message. */
function done(kind: 'ok' | 'error', message: string): never {
  redirect(`/admin?blank${kind === 'ok' ? 'Ok' : 'Error'}=${encodeURIComponent(message)}#blanks`)
}

class NotEnough extends Error {}

/**
 * Sets or clears the sale price of one printed item (a design on one blank).
 * Enter the sale price in dollars; leave it empty to end the sale.
 */
export async function setShopSale(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const key = String(formData.get('key') ?? '')
  const text = String(formData.get('salePrice') ?? '').trim()
  const productId = shopItemId(key)
  if (!key) done('error', 'That item wasn’t found.')

  let cents: number | null = null
  if (text) {
    const dollars = Number(text.replace(/^\$/, ''))
    cents = Math.round(dollars * 100)
    if (!Number.isFinite(dollars) || dollars <= 0) done('error', 'Enter the sale price in dollars, like 20 or 19.99.')
    if (cents >= SHOP_DESIGN.price) done('error', `The sale price must be less than the regular price of $${SHOP_DESIGN.price / 100}.`)
  }

  await prisma.shopListing.upsert({
    where: { productId },
    create: { productId, listed: false, salePrice: cents },
    update: { salePrice: cents },
  })
  revalidatePath('/admin')
  revalidatePath('/shop')
  revalidatePath('/cart')
  done('ok', cents ? `On sale for $${(cents / 100).toFixed(2)} (regular price $${SHOP_DESIGN.price / 100}).` : 'Sale ended: back to the regular price.')
}

/**
 * Moves printed pieces that haven't sold back to blank stock, in the same size.
 */
export async function returnToBlank(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const key = String(formData.get('key') ?? '')
  const size = String(formData.get('size') ?? '')
  const n = Number(formData.get('quantity'))
  const quantity = Number.isInteger(n) && n > 0 && n <= MAX_UNITS ? n : null
  if (!key || !SHOP_SIZES.includes(size)) done('error', 'Choose the item and size to move back.')
  if (!quantity) done('error', 'Enter how many to move back (a whole number).')

  const productId = shopItemId(key)
  const name = await prisma.blankStock.findFirst({ where: { key }, select: { garment: true, brand: true, color: true } })
  if (!name) done('error', 'That blank wasn’t found.')

  try {
    await prisma.$transaction(async (tx) => {
      const taken = await tx.stockLevel.updateMany({
        where: { productId, size, quantity: { gte: quantity } },
        data: { quantity: { decrement: quantity } },
      })
      if (taken.count !== 1) throw new NotEnough()
      await tx.blankStock.upsert({
        where: { key_size: { key, size } },
        create: { key, garment: name.garment, brand: name.brand, color: name.color, size, quantity },
        update: { quantity: { increment: quantity } },
      })
      await tx.blankMovement.create({
        data: { kind: 'RETURNED', garment: name.garment, brand: name.brand, color: name.color, size, quantity, productId },
      })
    })
  } catch (e) {
    if (e instanceof NotEnough) done('error', `Not enough printed pieces in size ${size} to move back ${quantity}.`)
    throw e
  }

  revalidatePath('/admin')
  revalidatePath('/shop')
  done('ok', `Moved ${quantity} × ${size} ${blankTitle(name.brand, name.color)} back to blank stock.`)
}
