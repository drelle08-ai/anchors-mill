/** Blanks on the prices page, grouped garment → brand → color. Plain data, safe to pass to a client component. */

export type BlankPriceRow = {
  key: string
  color: string
  /** Pieces on hand across all sizes. */
  total: number
  /** Regular price for this blank in cents, or null to use each design's price. */
  cents: number | null
}

export type BlankPriceBrand = { brand: string; rows: BlankPriceRow[] }
export type BlankPriceGarment = { garment: string; brands: BlankPriceBrand[] }

const GARMENT_ORDER = ['t-shirt', 'long sleeve', 'sweatshirt', 'hoodie']

function garmentRank(garment: string) {
  const i = GARMENT_ORDER.indexOf(garment.toLowerCase())
  return i < 0 ? 99 : i
}

export function groupBlankPrices(
  blanks: { key: string; garment: string; brand: string; color: string; total: number }[],
  priceByKey: Map<string, number>,
): BlankPriceGarment[] {
  const byGarment = new Map<string, Map<string, BlankPriceRow[]>>()
  for (const b of blanks) {
    const brands = byGarment.get(b.garment) ?? new Map<string, BlankPriceRow[]>()
    byGarment.set(b.garment, brands)
    const row: BlankPriceRow = { key: b.key, color: b.color, total: b.total, cents: priceByKey.get(b.key) ?? null }
    brands.set(b.brand, [...(brands.get(b.brand) ?? []), row])
  }

  return [...byGarment.entries()]
    .sort(([a], [b]) => garmentRank(a) - garmentRank(b) || a.localeCompare(b))
    .map(([garment, brands]) => ({
      garment,
      brands: [...brands.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([brand, rows]) => ({ brand, rows: [...rows].sort((x, y) => x.color.localeCompare(y.color)) })),
    }))
}
