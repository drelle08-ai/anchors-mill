'use server'

import { createHash } from 'crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { BLANK_SIZES, blankKey, parseInventoryFile, type ParseResult } from '@/lib/blanks'
import { SIZES } from '@/lib/products'
import { SHOP_SIZES, blankTitle, designBySlug, shopItemId } from '@/lib/shop'

const MAX_UNITS = 9999
const MAX_FILE_BYTES = 1024 * 1024 // well above a normal inventory sheet (a few KB)
const MAX_NOTE = 200

/** Back to the Blank stock section with a message (shown once, then gone on reload). */
function done(kind: 'ok' | 'error', message: string): never {
  redirect(`/admin?blank${kind === 'ok' ? 'Ok' : 'Error'}=${encodeURIComponent(message)}#blanks`)
}

function units(value: FormDataEntryValue | null) {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 && n <= MAX_UNITS ? n : null
}

/**
 * Adds the counts in an uploaded inventory spreadsheet to blank stock (new deliveries).
 * Uploading the exact same file twice is refused unless "upload anyway" is ticked.
 */
export async function uploadBlankInventory(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const file = formData.get('file')
  if (!(file instanceof File) || file.size === 0) done('error', 'Choose a spreadsheet file first.')
  if (file.size > MAX_FILE_BYTES) done('error', 'That file is too big for an inventory sheet (over 1 MB).')

  const data = await file.arrayBuffer()
  const fileHash = createHash('sha256').update(Buffer.from(data)).digest('hex')
  if (formData.get('again') !== 'on') {
    const before = await prisma.blankMovement.findFirst({ where: { fileHash }, orderBy: { createdAt: 'desc' } })
    if (before) {
      const when = before.createdAt.toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' })
      done('error', `This exact file was already uploaded on ${when}, so nothing was added. If it really is a new delivery, tick “Upload anyway”.`)
    }
  }

  let parsed: ParseResult
  try {
    parsed = await parseInventoryFile(data)
  } catch (e) {
    done('error', e instanceof Error ? e.message : 'That file couldn’t be read.')
  }
  if (!parsed.blanks.length) done('error', ['Nothing to add: no blank rows with counts were found.', ...parsed.skipped].join(' '))

  await prisma.$transaction([
    ...parsed.blanks.flatMap((b) =>
      Object.entries(b.counts).map(([size, quantity]) =>
        prisma.blankStock.upsert({
          where: { key_size: { key: blankKey(b.garment, b.brand, b.color), size } },
          create: { key: blankKey(b.garment, b.brand, b.color), garment: b.garment, brand: b.brand, color: b.color, size, quantity },
          update: { quantity: { increment: quantity } },
        }),
      ),
    ),
    prisma.blankMovement.create({
      data: { kind: 'UPLOAD', quantity: parsed.total, note: `${file.name}: ${parsed.blanks.length} blanks`, fileHash },
    }),
  ])

  revalidatePath('/admin')
  done('ok', [`Added ${parsed.total} pieces across ${parsed.blanks.length} blanks from ${file.name}.`, ...parsed.skipped].join(' '))
}

/** A printing problem to show the owner as-is. */
class PrintError extends Error {}

/**
 * Printing: moves blanks from blank stock into printed pieces the Shop sells, for one design.
 * Each field is "qty_<blank row id>" with the number to print in that color and size.
 * Nothing moves unless every line can be printed.
 */
export async function moveBlanksToShop(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const design = designBySlug(String(formData.get('designSlug') ?? ''))
  if (!design) done('error', 'Choose the design you printed.')

  const lines: { id: number; quantity: number }[] = []
  for (const [name, value] of formData.entries()) {
    if (!name.startsWith('qty_')) continue
    const text = String(value).trim()
    if (!text) continue
    const quantity = Number(text)
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_UNITS) done('error', `Enter whole numbers only (“${text}” isn’t one).`)
    if (quantity > 0) lines.push({ id: Number(name.slice(4)), quantity })
  }
  if (lines.length === 0) done('error', 'Enter how many to print for at least one color and size.')

  const blanks = await prisma.blankStock.findMany({ where: { id: { in: lines.map((l) => l.id) } } })
  let total = 0
  try {
    await prisma.$transaction(async (tx) => {
      for (const { id, quantity } of lines) {
        const blank = blanks.find((b) => b.id === id)
        if (!blank) throw new PrintError('A blank in your list wasn’t found. Please try again.')
        if (!SHOP_SIZES.includes(blank.size)) throw new PrintError(`The Shop doesn’t sell size ${blank.size}.`)
        const name = `${blank.size} ${blankTitle(blank.brand, blank.color)}`

        // Only move pieces if there are enough blanks on hand right now.
        const taken = await tx.blankStock.updateMany({ where: { id: blank.id, quantity: { gte: quantity } }, data: { quantity: { decrement: quantity } } })
        if (taken.count !== 1) throw new PrintError(`Not enough on hand: ${name} has ${blank.quantity}, you asked for ${quantity}. Nothing was printed.`)

        const productId = shopItemId(design!.slug, blank.key)
        await tx.stockLevel.upsert({
          where: { productId_size: { productId, size: blank.size } },
          create: { productId, size: blank.size, quantity },
          update: { quantity: { increment: quantity } },
        })
        await tx.blankMovement.create({
          data: { kind: 'TO_SHOP', garment: blank.garment, brand: blank.brand, color: blank.color, size: blank.size, quantity, productId },
        })
        total += quantity
      }
    })
  } catch (e) {
    if (e instanceof PrintError) done('error', e.message)
    throw e
  }

  revalidatePath('/admin')
  revalidatePath('/shop')
  done('ok', `Printed ${total} piece${total === 1 ? '' : 's'} as ${design!.name} for sale.`)
}

/** Takes blanks out of stock for a custom order and records a short note. */
export async function useBlankForCustom(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const stockId = Number(formData.get('stockId'))
  const quantity = units(formData.get('quantity'))
  const note = String(formData.get('note') ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NOTE)
  if (!Number.isInteger(stockId)) done('error', 'Choose which blank and size you used.')
  if (!quantity) done('error', 'Enter how many you used (a whole number).')
  if (!note) done('error', 'Add a short note about the order, such as the customer or event.')

  const blank = await prisma.blankStock.findUnique({ where: { id: stockId } })
  if (!blank) done('error', 'That blank wasn’t found. Please try again.')

  try {
    await prisma.$transaction(async (tx) => {
      const taken = await tx.blankStock.updateMany({ where: { id: blank.id, quantity: { gte: quantity } }, data: { quantity: { decrement: quantity } } })
      if (taken.count !== 1) throw new NotEnough()
      await tx.blankMovement.create({
        data: { kind: 'CUSTOM', garment: blank.garment, brand: blank.brand, color: blank.color, size: blank.size, quantity, note },
      })
    })
  } catch (e) {
    if (e instanceof NotEnough) done('error', `Not enough on hand: ${blank.brand} ${blank.color} ${blank.size} has ${blank.quantity}.`)
    throw e
  }

  revalidatePath('/admin')
  done('ok', `Used ${quantity} × ${blank.size} ${blank.brand} ${blank.color} for “${note}”.`)
}

/** Sets the counts of one blank by hand (to fix mistakes); each change is recorded. */
export async function correctBlankCounts(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const key = String(formData.get('key') ?? '')
  const rows = await prisma.blankStock.findMany({ where: { key } })
  if (!rows.length) done('error', 'That blank wasn’t found. Please try again.')
  const { garment, brand, color } = rows[0]

  const changes: { size: string; quantity: number; diff: number }[] = []
  for (const size of BLANK_SIZES) {
    const raw = String(formData.get(`qty:${size}`) ?? '').trim()
    const n = raw === '' ? 0 : Number(raw)
    if (!Number.isInteger(n) || n < 0 || n > MAX_UNITS) done('error', `Size ${size}: enter a whole number from 0 to ${MAX_UNITS}.`)
    const current = rows.find((r) => r.size === size)?.quantity ?? 0
    if (n !== current) changes.push({ size, quantity: n, diff: n - current })
  }
  if (!changes.length) done('ok', `No changes for ${brand} ${color}.`)

  await prisma.$transaction(
    changes.flatMap(({ size, quantity, diff }) => [
      prisma.blankStock.upsert({
        where: { key_size: { key, size } },
        create: { key, garment, brand, color, size, quantity },
        update: { quantity },
      }),
      prisma.blankMovement.create({ data: { kind: 'ADJUST', garment, brand, color, size, quantity: diff } }),
    ]),
  )

  revalidatePath('/admin')
  done('ok', `Updated ${brand} ${color} ${garment.toLowerCase()}.`)
}

class NotEnough extends Error {}
