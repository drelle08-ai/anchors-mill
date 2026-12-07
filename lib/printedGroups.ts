import { SHOP_SIZES } from '@/lib/shop'

/** Printed items in the admin list, grouped garment → brand. Plain data, safe to pass to a client component. */

export type PrintedRow = {
  id: string
  /** Design and color, e.g. "Jesus Over Everything · Black". */
  title: string
  /** "On sale: $20.00" when the item is on sale, otherwise null. */
  saleText: string | null
  /** The blank behind this item (garment + brand + color). */
  key: string
  /** Sizes with pieces on hand. */
  sizes: { size: string; onHand: number }[]
}

export type PrintedBrand = { brand: string; items: PrintedRow[] }
export type PrintedGarment = { garment: string; brands: PrintedBrand[] }

const GARMENT_ORDER = ['t-shirt', 'long sleeve', 'sweatshirt', 'hoodie']

function garmentRank(garment: string) {
  const i = GARMENT_ORDER.indexOf(garment.toLowerCase())
  return i < 0 ? 99 : i
}

type Printed = {
  id: string
  designName: string
  garment: string
  brand: string
  color: string
  key: string
  salePrice?: number
  stock: Record<string, number>
}

export function groupPrinted(items: Printed[]): PrintedGarment[] {
  const byGarment = new Map<string, Map<string, PrintedRow[]>>()
  for (const item of items) {
    const row: PrintedRow = {
      id: item.id,
      title: `${item.designName} · ${item.color}`,
      saleText: item.salePrice != null ? `On sale: $${(item.salePrice / 100).toFixed(2)}` : null,
      key: item.key,
      sizes: SHOP_SIZES.filter((s) => item.stock[s]).map((size) => ({ size, onHand: item.stock[size] })),
    }
    const brands = byGarment.get(item.garment) ?? new Map<string, PrintedRow[]>()
    byGarment.set(item.garment, brands)
    brands.set(item.brand, [...(brands.get(item.brand) ?? []), row])
  }

  return [...byGarment.entries()]
    .sort(([a], [b]) => garmentRank(a) - garmentRank(b) || a.localeCompare(b))
    .map(([garment, brands]) => ({
      garment,
      brands: [...brands.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([brand, rows]) => ({ brand, items: [...rows].sort((x, y) => x.title.localeCompare(y.title)) })),
    }))
}
