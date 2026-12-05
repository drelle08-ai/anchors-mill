'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { SHOP_DESIGNS, SHOP_SIZES, blankTitle } from '@/lib/shop'
import { getShopItems } from '@/lib/blankShop'

const MAX_UNITS = 9999

/** Back to the Blank stock section with a message. */
function done(kind: 'ok' | 'error', message: string): never {
  redirect(`/admin?blank${kind === 'ok' ? 'Ok' : 'Error'}=${encodeURIComponent(message)}#blanks`)
}

class NotEnough extends Error {}

/** The design whose id this Shop item belongs to, or undefined. */
function designOf(productId: string) {
  return SHOP_DESIGNS.find((d) => productId.startsWith(`${d.slug}--`))
}

/**
 * Sets or clears the sale price of one printed item (a design on one blank).
 * Enter the sale price in dollars; leave it empty to end the sale.
 */
export async function setShopSale(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const productId = String(formData.get('productId') ?? '')
  const text = String(formData.get('salePrice') ?? '').trim()
  const design = designOf(productId)
  if (!design) done('error', 'That item wasn’t found.')
  const item = (await getShopItems()).find((i) => i.id === productId)
  const regular = item?.price ?? design.price

  let cents: number | null = null
  if (text) {
    const dollars = Number(text.replace(/^\$/, ''))
    cents = Math.round(dollars * 100)
    if (!Number.isFinite(dollars) || dollars <= 0) done('error', 'Enter the sale price in dollars, like 20 or 19.99.')
    if (cents >= regular) done('error', `The sale price must be less than the regular price of $${regular / 100}.`)
  }

  await prisma.shopListing.upsert({
    where: { productId },
    create: { productId, listed: false, salePrice: cents },
    update: { salePrice: cents },
  })
  revalidatePath('/admin')
  revalidatePath('/shop')
  revalidatePath('/cart')
  done('ok', cents ? `On sale for $${(cents / 100).toFixed(2)} (regular price $${regular / 100}).` : 'Sale ended: back to the regular price.')
}

/**
 * Moves printed pieces that haven't sold back to blank stock, in the same size.
 */
export async function returnToBlank(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const productId = String(formData.get('productId') ?? '')
  const size = String(formData.get('size') ?? '')
  const n = Number(formData.get('quantity'))
  const quantity = Number.isInteger(n) && n > 0 && n <= MAX_UNITS ? n : null
  if (!designOf(productId) || !SHOP_SIZES.includes(size)) done('error', 'Choose the item and size to move back.')
  if (!quantity) done('error', 'Enter how many to move back (a whole number).')

  // The blank behind this item: its key comes from the printed item shown on the page.
  const key = String(formData.get('key') ?? '')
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

/** Sets the regular price for one blank garment (garment + brand + color), in dollars. Empty clears it. */
export async function setBlankPrice(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const key = String(formData.get('key') ?? '')
  const text = String(formData.get('price') ?? '').trim()
  if (!key) done('error', 'That blank wasn’t found.')
  if (!text) {
    await prisma.blankPrice.deleteMany({ where: { key } })
    revalidatePath('/admin')
    revalidatePath('/shop')
    done('ok', 'Price cleared: this blank uses each design’s regular price.')
  }
  const dollars = Number(text.replace(/^\$/, ''))
  const cents = Math.round(dollars * 100)
  if (!Number.isFinite(dollars) || cents <= 0) done('error', 'Enter the price in dollars, like 25 or 27.50.')
  await prisma.blankPrice.upsert({ where: { key }, create: { key, priceCents: cents }, update: { priceCents: cents } })
  revalidatePath('/admin')
  revalidatePath('/shop')
  revalidatePath('/cart')
  done('ok', `Price set to $${(cents / 100).toFixed(2)}.`)
}
