import 'server-only'
import { prisma } from '@/lib/db'

/** Stock counts keyed by size, for one product. */
export type StockBySize = Record<string, number>

export type ShopInventory = {
  /** Product ids listed in the Shop (items on hand). */
  listed: Set<string>
  /** productId -> size -> units on hand. Missing sizes mean 0. */
  stock: Map<string, StockBySize>
}

export async function getShopInventory(): Promise<ShopInventory> {
  const [listings, levels] = await Promise.all([
    prisma.shopListing.findMany({ where: { listed: true } }),
    prisma.stockLevel.findMany(),
  ])
  const stock = new Map<string, StockBySize>()
  for (const level of levels) {
    const bySize = stock.get(level.productId) ?? {}
    bySize[level.size] = level.quantity
    stock.set(level.productId, bySize)
  }
  return { listed: new Set(listings.map((l) => l.productId)), stock }
}

export function unitsOnHand(inventory: ShopInventory, productId: string, size: string) {
  return inventory.stock.get(productId)?.[size] ?? 0
}
