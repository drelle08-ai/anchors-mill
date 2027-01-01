import 'server-only'
import { prisma } from '@/lib/db'
import { blankKey } from '@/lib/blanks'

export type BrandOffer = { brand: string; key: string; priceCents: number | null }

/**
 * Brands the owners offer for each garment, whether or not they are on the shelf right now.
 * Keys are the garment name with case, dashes and spaces removed (so "T-shirt", "Tshirt"
 * and "t shirt" all match). Garments not listed here only offer brands from blank stock.
 */
const CATALOG: Record<string, string[]> = {
  tshirt: ['Bella Canvas', 'Comfort Colors', 'Gildan', 'Next Level Apparel', 'Shaka Wear Active', 'Shaka Wear Super Max'],
  longsleeve: ['Port & Company', 'Shaka Wear Active', 'Shaka Wear Super Max', 'Bella Canvas 3511', 'Gildan G240'],
  sweatshirt: ['Gildan'],
  hoodie: ['Gildan', 'Port & Company', 'Shaka Wear Fleece'],
}

function catalogFor(garment: string): string[] {
  return CATALOG[garment.toLowerCase().replace(/[\s-]+/g, '')] ?? []
}

/**
 * Brands offered for this garment and color: the owners' catalog for that garment, plus any
 * brand we carry in this color in blank stock. priceCents is the Blank prices list price for
 * that blank, when one is set (owners can still type a price in admin).
 */
export async function blankBrandsFor(garment: string, color: string): Promise<BrandOffer[]> {
  if (!garment.trim() || !color.trim()) return []
  const stocked = await prisma.blankStock.findMany({
    where: {
      garment: { equals: garment.trim(), mode: 'insensitive' },
      color: { equals: color.trim(), mode: 'insensitive' },
    },
    select: { brand: true, key: true },
    distinct: ['brand'],
  })

  const keyByBrand = new Map<string, string>()
  for (const r of stocked) keyByBrand.set(r.brand, r.key)
  for (const brand of catalogFor(garment)) {
    if (!keyByBrand.has(brand)) keyByBrand.set(brand, blankKey(garment, brand, color))
  }

  const keys = [...keyByBrand.values()]
  const prices = keys.length
    ? await prisma.blankPrice.findMany({ where: { key: { in: keys } }, select: { key: true, priceCents: true } })
    : []
  const priceByKey = new Map(prices.map((p) => [p.key, p.priceCents]))

  return [...keyByBrand.entries()]
    .map(([brand, key]) => ({ brand, key, priceCents: priceByKey.get(key) ?? null }))
    .sort((a, b) => a.brand.localeCompare(b.brand))
}
