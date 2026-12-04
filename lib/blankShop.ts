import 'server-only'
import { prisma } from '@/lib/db'
import { SHOP_SIZES, shopItemId } from '@/lib/shop'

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
}

/** Every blank with units on hand, one entry per garment + brand + color, in a stable order. */
export async function getShopBlanks(): Promise<ShopBlank[]> {
  const rows = await prisma.blankStock.findMany({
    where: { quantity: { gt: 0 } },
    orderBy: [{ garment: 'asc' }, { brand: 'asc' }, { color: 'asc' }, { size: 'asc' }],
  })
  const byKey = new Map<string, ShopBlank>()
  for (const row of rows) {
    if (!SHOP_SIZES.includes(row.size)) continue
    const entry = byKey.get(row.key) ?? {
      id: shopItemId(row.key),
      key: row.key,
      garment: row.garment,
      brand: row.brand,
      color: row.color,
      stock: {},
      total: 0,
    }
    entry.stock[row.size] = row.quantity
    entry.total += row.quantity
    byKey.set(row.key, entry)
  }
  return [...byKey.values()]
}

/** The blank behind a Shop item id, or undefined when it has no units on hand. */
export async function getShopBlank(id: string): Promise<ShopBlank | undefined> {
  return (await getShopBlanks()).find((b) => b.id === id)
}
