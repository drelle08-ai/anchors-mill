'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'

/** Back to the blank prices page with a message. */
function backToPrices(kind: 'ok' | 'error', message: string): never {
  redirect(`/admin/prices?${kind === 'ok' ? 'ok' : 'error'}=${encodeURIComponent(message)}`)
}

function revalidatePrices() {
  revalidatePath('/admin')
  revalidatePath('/admin/prices')
  revalidatePath('/shop')
  revalidatePath('/cart')
}

/** Parses a price typed in dollars ("35", "$27.50") into cents, or null when it isn't a price. */
function dollarsToCents(text: string): number | null {
  const dollars = Number(text.replace(/^\$/, ''))
  const cents = Math.round(dollars * 100)
  return Number.isFinite(dollars) && cents > 0 ? cents : null
}

/** Sets the regular price for one blank (garment + brand + color). Empty clears it back to the design's price. */
export async function setBlankPrice(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const key = String(formData.get('key') ?? '')
  const text = String(formData.get('price') ?? '').trim()
  if (!key) backToPrices('error', 'That blank wasn’t found.')

  if (!text) {
    await prisma.blankPrice.deleteMany({ where: { key } })
    revalidatePrices()
    backToPrices('ok', 'Price cleared: this blank uses each design’s regular price.')
  }

  const cents = dollarsToCents(text)
  if (cents === null) backToPrices('error', 'Enter the price in dollars, like 25 or 27.50.')
  await prisma.blankPrice.upsert({ where: { key }, create: { key, priceCents: cents }, update: { priceCents: cents } })
  revalidatePrices()
  backToPrices('ok', `Price set to $${(cents / 100).toFixed(2)}.`)
}

/**
 * Sets the regular price for every blank of one garment, or of one brand within it, in dollars.
 * Blanks added later keep their own price until it is set.
 */
export async function setGroupPrice(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const garment = String(formData.get('garment') ?? '')
  const brand = String(formData.get('brand') ?? '')
  const cents = dollarsToCents(String(formData.get('price') ?? '').trim())
  if (!garment) backToPrices('error', 'Choose a garment.')
  if (cents === null) backToPrices('error', 'Enter the price in dollars, like 35 or 27.50.')

  const keys = await prisma.blankStock.findMany({
    where: { garment, ...(brand ? { brand } : {}) },
    distinct: ['key'],
    select: { key: true },
  })
  if (keys.length === 0) backToPrices('error', `No ${brand ? `${brand} ` : ''}${garment} blanks were found.`)

  await prisma.$transaction(
    keys.map(({ key }) => prisma.blankPrice.upsert({ where: { key }, create: { key, priceCents: cents }, update: { priceCents: cents } })),
  )
  revalidatePrices()
  const what = `${brand ? `${brand} ` : ''}${garment}`
  backToPrices('ok', `Set $${(cents / 100).toFixed(2)} on ${keys.length} ${what} blank${keys.length === 1 ? '' : 's'}.`)
}
