import 'server-only'
import { prisma } from '@/lib/db'
import { GARMENT_PRICE, SHOP_DESIGNS, SHOP_SIZES, shopItemId } from '@/lib/shop'
import { BLANK_PHOTOS, MODEL_PHOTOS } from '@/lib/blankPhotos'

/** One Shop item: a design printed on one blank garment (garment + brand + color). */
export type ShopItem = {
  id: string
  designSlug: string
  designName: string
  image: string
  /** Model photos shown under the flat photo on the product page. */
  models: string[]
  /** Regular price in cents, before the 2XL and 3XL upcharge. */
  price: number
  key: string
  garment: string
  brand: string
  color: string
  /** Printed pieces on hand per size. Sizes not listed are 0. */
  stock: Record<string, number>
  total: number
  /** Sale price in cents, when the item is on sale. */
  salePrice?: number
}

/** The only sweatshirt blanks sold in the Shop (blank key = garment|brand|color, lowercased). */
const SWEATSHIRT_LISTED = new Set(['sweatshirt|gildan|sand', 'sweatshirt|gildan|white'])

/**
 * Every Shop item in a stable order. Each blank in inventory is available with every design;
 * its stock per size is the blank's count (BlankStock), and a paid order takes it out of there.
 * Items with no pieces on hand are left out unless includeSoldOut is set (the shop listing
 * shows them dimmed). Checkout and the cart always use the default, in-stock only.
 */
export async function getShopItems(includeSoldOut = false): Promise<ShopItem[]> {
  const rows = await prisma.blankStock.findMany({ select: { key: true, garment: true, brand: true, color: true, size: true, quantity: true } })

  // One entry per blank (key): its names, and units on hand per size.
  const blanks = new Map<string, { garment: string; brand: string; color: string; stock: Record<string, number>; total: number }>()
  for (const row of rows) {
    if (!SHOP_SIZES.includes(row.size)) continue
    if (row.garment.toLowerCase() === 'sweatshirt' && !SWEATSHIRT_LISTED.has(row.key)) continue
    const blank = blanks.get(row.key) ?? { garment: row.garment, brand: row.brand, color: row.color, stock: {}, total: 0 }
    blank.stock[row.size] = row.quantity
    blank.total += row.quantity
    blanks.set(row.key, blank)
  }
  if (blanks.size === 0) return []

  const [listings, blankPrices] = await Promise.all([
    prisma.shopListing.findMany({ where: { salePrice: { not: null } }, select: { productId: true, salePrice: true } }),
    prisma.blankPrice.findMany(),
  ])
  const priceByKey = new Map(blankPrices.map((b) => [b.key, b.priceCents]))
  const saleById = new Map(listings.map((l) => [l.productId, l.salePrice ?? undefined]))

  const items: ShopItem[] = []
  for (const design of SHOP_DESIGNS) {
    for (const [key, blank] of blanks) {
      if (!includeSoldOut && blank.total === 0) continue
      const id = shopItemId(design.slug, key)
      items.push({
        id,
        designSlug: design.slug,
        designName: design.name,
        image: BLANK_PHOTOS[id] ?? design.image,
        models: MODEL_PHOTOS[id] ?? [],
        price: priceByKey.get(key) ?? GARMENT_PRICE[blank.garment.toLowerCase()] ?? design.price,
        key,
        garment: blank.garment,
        brand: blank.brand,
        color: blank.color,
        stock: blank.stock,
        total: blank.total,
        salePrice: saleById.get(id),
      })
    }
  }

  return items.sort(
    (a, b) => a.designName.localeCompare(b.designName) || a.garment.localeCompare(b.garment) || a.brand.localeCompare(b.brand) || a.color.localeCompare(b.color),
  )
}

/** The Shop item with this id, or undefined when it has no printed pieces on hand (unless includeSoldOut). */
export async function getShopItem(id: string, includeSoldOut = false): Promise<ShopItem | undefined> {
  return (await getShopItems(includeSoldOut)).find((i) => i.id === id)
}

/** The regular price set for one blank (in cents), or undefined when it uses the design's price. */
export async function getBlankPrice(key: string): Promise<number | undefined> {
  const row = await prisma.blankPrice.findUnique({ where: { key } })
  return row?.priceCents
}
