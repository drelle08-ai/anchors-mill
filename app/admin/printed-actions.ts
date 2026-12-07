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
 * Sets or ends the sale on every checked printed item at once.
 * Enter the sale price in dollars; leave it empty to end the sale on the checked items.
 * Nothing changes if any checked item has a sale price at or above its regular price.
 */
export async function setShopSales(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const ids = [...new Set(formData.getAll('productId').map(String))]
  if (ids.length === 0) done('error', 'Check at least one item to put on sale or end its sale.')

  // Include sold-out items so their regular price is still known.
  const items = await getShopItems(true)
  const rows = ids.map((id) => {
    const design = designOf(id)
    if (!design) done('error', 'An item wasn’t found. Nothing was changed.')
    return { id, regular: items.find((i) => i.id === id)?.price ?? design.price }
  })

  const text = String(formData.get('salePrice') ?? '').trim()
  let cents: number | null = null
  if (text) {
    const dollars = Number(text.replace(/^\$/, ''))
    if (!Number.isFinite(dollars) || dollars <= 0) done('error', 'Enter the sale price in dollars, like 20 or 19.99.')
    cents = Math.round(dollars * 100)
    const tooHigh = rows.find((r) => cents! >= r.regular)
    if (tooHigh) done('error', `The sale price must be less than the regular price of $${tooHigh.regular / 100}. Nothing was changed.`)
  }

  await prisma.$transaction(
    rows.map((r) =>
      prisma.shopListing.upsert({
        where: { productId: r.id },
        create: { productId: r.id, listed: false, salePrice: cents },
        update: { salePrice: cents },
      }),
    ),
  )
  revalidatePath('/admin')
  revalidatePath('/shop')
  revalidatePath('/cart')
  done(
    'ok',
    cents
      ? `On sale for $${(cents / 100).toFixed(2)} on ${rows.length} item${rows.length === 1 ? '' : 's'}.`
      : `Sale ended on ${rows.length} item${rows.length === 1 ? '' : 's'}: back to the regular price.`,
  )
}

/**
 * Moves printed pieces that haven't sold back to blank stock, for every size entered at once.
 * Fields are named back:<productId>:<size>, with the blank's key in key:<productId>.
 * Nothing moves if any one line isn't available.
 */
export async function moveBackToBlank(formData: FormData) {
  if (!isAdmin()) redirect('/admin')

  const moves: { productId: string; size: string; quantity: number; key: string }[] = []
  for (const [name, value] of formData.entries()) {
    if (!name.startsWith('back:')) continue
    const [, productId, size] = name.split(':')
    const text = String(value).trim()
    if (!text || text === '0') continue
    const quantity = Number(text)
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_UNITS) done('error', `Enter whole numbers to move back. Nothing was moved.`)
    if (!designOf(productId) || !SHOP_SIZES.includes(size)) done('error', 'An item or size wasn’t found. Nothing was moved.')
    moves.push({ productId, size, quantity, key: String(formData.get(`key:${productId}`) ?? '') })
  }
  if (moves.length === 0) done('error', 'Enter how many to move back in at least one size.')

  // The blank behind each line, looked up once per blank.
  const names = new Map<string, { garment: string; brand: string; color: string }>()
  for (const m of moves) {
    if (names.has(m.key)) continue
    const name = await prisma.blankStock.findFirst({ where: { key: m.key }, select: { garment: true, brand: true, color: true } })
    if (!name) done('error', 'A blank wasn’t found. Nothing was moved.')
    names.set(m.key, name)
  }

  try {
    await prisma.$transaction(async (tx) => {
      for (const m of moves) {
        const name = names.get(m.key)!
        const taken = await tx.stockLevel.updateMany({
          where: { productId: m.productId, size: m.size, quantity: { gte: m.quantity } },
          data: { quantity: { decrement: m.quantity } },
        })
        if (taken.count !== 1) throw new NotEnough(`${m.quantity} × ${m.size} ${blankTitle(name.brand, name.color)}`)
        await tx.blankStock.upsert({
          where: { key_size: { key: m.key, size: m.size } },
          create: { key: m.key, garment: name.garment, brand: name.brand, color: name.color, size: m.size, quantity: m.quantity },
          update: { quantity: { increment: m.quantity } },
        })
        await tx.blankMovement.create({
          data: { kind: 'RETURNED', garment: name.garment, brand: name.brand, color: name.color, size: m.size, quantity: m.quantity, productId: m.productId },
        })
      }
    })
  } catch (e) {
    if (e instanceof NotEnough) done('error', `Not enough printed pieces for ${e.message}. Nothing was moved.`)
    throw e
  }

  revalidatePath('/admin')
  revalidatePath('/shop')
  const total = moves.reduce((sum, m) => sum + m.quantity, 0)
  done('ok', `Moved ${total} piece${total === 1 ? '' : 's'} back to blank stock.`)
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

/**
 * Sets the regular price for every blank of one garment (all brands and colors), in dollars.
 * Blanks of that garment added later keep their own price until it is set.
 */
export async function setGarmentPrice(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const garment = String(formData.get('garment') ?? '')
  const text = String(formData.get('price') ?? '').trim()
  const dollars = Number(text.replace(/^\$/, ''))
  const cents = Math.round(dollars * 100)
  if (!garment) done('error', 'Choose a garment.')
  if (!Number.isFinite(dollars) || cents <= 0) done('error', 'Enter the price in dollars, like 35 or 27.50.')

  const keys = await prisma.blankStock.findMany({ where: { garment }, distinct: ['key'], select: { key: true } })
  if (keys.length === 0) done('error', `No ${garment} blanks were found.`)
  await prisma.$transaction(
    keys.map(({ key }) => prisma.blankPrice.upsert({ where: { key }, create: { key, priceCents: cents }, update: { priceCents: cents } })),
  )
  revalidatePath('/admin')
  revalidatePath('/shop')
  revalidatePath('/cart')
  done('ok', `Set $${(cents / 100).toFixed(2)} on ${keys.length} ${garment} blank${keys.length === 1 ? '' : 's'}.`)
}
