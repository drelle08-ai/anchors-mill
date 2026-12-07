import 'server-only'
import { prisma } from '@/lib/db'
import { SHOP_DESIGNS, SHOP_SIZES, shopItemId } from '@/lib/shop'
import { BLANK_PHOTOS } from '@/lib/blankPhotos'

/** One Shop item: a design printed on one blank garment (garment + brand + color). */
export type ShopItem = {
  id: string
  designSlug: string
  designName: string
  image: string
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

/**
 * Every Shop item with printed pieces for sale, in a stable order.
 * Items with no pieces on hand are left out unless includeSoldOut is set (the shop listing
 * shows them dimmed). Checkout and the cart always use the default, in-stock only.
 */
export async function getShopItems(includeSoldOut = false): Promise<ShopItem[]> {
  const names = await prisma.blankStock.findMany({ distinct: ['key'], select: { key: true, garment: true, brand: true, color: true } })

  // Every possible item id (design x blank) and what it stands for.
  const candidates = new Map<string, { design: (typeof SHOP_DESIGNS)[number]; name: (typeof names)[number] }>()
  for (const design of SHOP_DESIGNS) {
    for (const name of names) candidates.set(shopItemId(design.slug, name.key), { design, name })
  }
  if (candidates.size === 0) return []

  const [printed, listings, blankPrices] = await Promise.all([
    prisma.stockLevel.findMany({
      where: { productId: { in: [...candidates.keys()] }, ...(includeSoldOut ? {} : { quantity: { gt: 0 } }) },
    }),
    prisma.shopListing.findMany({ where: { salePrice: { not: null } }, select: { productId: true, salePrice: true } }),
    prisma.blankPrice.findMany(),
  ])
  const priceByKey = new Map(blankPrices.map((b) => [b.key, b.priceCents]))
  const saleById = new Map(listings.map((l) => [l.productId, l.salePrice ?? undefined]))

  const byId = new Map<string, ShopItem>()
  for (const level of printed) {
    const found = candidates.get(level.productId)
    if (!found || !SHOP_SIZES.includes(level.size)) continue
    const { design, name } = found
    const entry = byId.get(level.productId) ?? {
      id: level.productId,
      designSlug: design.slug,
      designName: design.name,
      image: BLANK_PHOTOS[level.productId] ?? design.image,
      price: priceByKey.get(name.key) ?? design.price,
      key: name.key,
      garment: name.garment,
      brand: name.brand,
      color: name.color,
      stock: {},
      total: 0,
      salePrice: saleById.get(level.productId),
    }
    entry.stock[level.size] = level.quantity
    entry.total += level.quantity
    byId.set(level.productId, entry)
  }

  return [...byId.values()].sort(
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
