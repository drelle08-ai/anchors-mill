import 'server-only'
import { prisma } from '@/lib/db'
import type { Product } from '@/lib/products'

/** Stock counts keyed by size, for one product. */
export type StockBySize = Record<string, number>

export type ShopInventory = {
  /** Product ids listed in the Shop (items on hand). */
  listed: Set<string>
  /** productId -> size -> units on hand. Missing sizes mean 0. */
  stock: Map<string, StockBySize>
  /** productId -> sale price in cents, for listed items on sale. */
  sales: Map<string, number>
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
  const sales = new Map<string, number>()
  for (const l of listings) if (l.salePrice != null) sales.set(l.productId, l.salePrice)
  return { listed: new Set(listings.map((l) => l.productId)), stock, sales }
}

/** Sale price if the item is on sale for less than its regular price, otherwise undefined. */
export function salePriceOf(inventory: ShopInventory, product: Product) {
  const sale = inventory.sales.get(product.id)
  return sale != null && sale > 0 && sale < product.price ? sale : undefined
}

/** The price a shopper pays right now, in cents. */
export function currentPrice(inventory: ShopInventory, product: Product) {
  return salePriceOf(inventory, product) ?? product.price
}

export function unitsOnHand(inventory: ShopInventory, productId: string, size: string) {
  return inventory.stock.get(productId)?.[size] ?? 0
}
