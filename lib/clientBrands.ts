import 'server-only'
import { prisma } from '@/lib/db'

export type BrandOffer = { brand: string; key: string; priceCents: number | null }

/**
 * Brands we carry in this garment and color (in stock or not), from blank stock.
 * priceCents is the Blank prices list price for that blank, when one is set.
 */
export async function blankBrandsFor(garment: string, color: string): Promise<BrandOffer[]> {
  if (!garment.trim() || !color.trim()) return []
  const rows = await prisma.blankStock.findMany({
    where: {
      garment: { equals: garment.trim(), mode: 'insensitive' },
      color: { equals: color.trim(), mode: 'insensitive' },
    },
    select: { brand: true, key: true },
    distinct: ['brand'],
  })
  const prices = await prisma.blankPrice.findMany({
    where: { key: { in: rows.map((r) => r.key) } },
    select: { key: true, priceCents: true },
  })
  const priceByKey = new Map(prices.map((p) => [p.key, p.priceCents]))
  return rows
    .map((r) => ({ brand: r.brand, key: r.key, priceCents: priceByKey.get(r.key) ?? null }))
    .sort((a, b) => a.brand.localeCompare(b.brand))
}
