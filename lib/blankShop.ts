import 'server-only'
import { prisma } from '@/lib/db'
import { SHOP_DESIGN, SHOP_SIZES, shopItemId } from '@/lib/shop'

/** One blank garment (garment + brand + color) that has units on hand, shown in the Shop with the design. */
export type ShopBlank = {
  id: string
  key: string
  garment: string
  brand: string
  color: string
  /** Units on hand per size. Sizes not listed are 0. */
  stock: Record<string, number>
  total: number
  /** Sale price in cents, when the item is on sale (regular price otherwise). */
  salePrice?: number
}

/**
 * Every blank with printed pieces for sale, one entry per garment + brand + color.
 * The shop sells printed pieces (StockLevel rows keyed by shop item id), not blank garments.
 */
export async function getShopBlanks(): Promise<ShopBlank[]> {
  const [names, printed, listings] = await Promise.all([
    prisma.blankStock.findMany({ distinct: ['key'], select: { key: true, garment: true, brand: true, color: true } }),
    prisma.stockLevel.findMany({ where: { productId: { startsWith: `${SHOP_DESIGN.slug}--` }, quantity: { gt: 0 } } }),
    prisma.shopListing.findMany({ where: { salePrice: { not: null } }, select: { productId: true, salePrice: true } }),
  ])
  const saleById = new Map(listings.map((l) => [l.productId, l.salePrice ?? undefined]))
  const nameById = new Map(names.map((n) => [shopItemId(n.key), n]))
  const byKey = new Map<string, ShopBlank>()
  for (const level of printed) {
    const name = nameById.get(level.productId)
    if (!name || !SHOP_SIZES.includes(level.size)) continue
    const entry = byKey.get(name.key) ?? {
      id: level.productId,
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
    byKey.set(name.key, entry)
  }
  return [...byKey.values()].sort((a, b) => a.garment.localeCompare(b.garment) || a.brand.localeCompare(b.brand) || a.color.localeCompare(b.color))
}

/** The blank behind a Shop item id, or undefined when it has no units on hand. */
export async function getShopBlank(id: string): Promise<ShopBlank | undefined> {
  return (await getShopBlanks()).find((b) => b.id === id)
}
