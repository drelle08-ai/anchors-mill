import type { ShopItem } from '@/lib/blankShop'
import { itemPrice, regularItemPrice } from '@/lib/shop'
import { colorHex } from '@/lib/colorHex'

/**
 * One card per design and garment: every color and brand of that design is a swatch on the card.
 * Pure helpers, safe to use on the server and in client components.
 */

export type ShopColor = {
  id: string
  /** Color name as stored on the blank, e.g. "Black". */
  name: string
  /** Brand of the blank this swatch's photo and link belong to. */
  brand: string
  hex: string
  image: string
  href: string
  /** No pieces on hand in any size. */
  soldOut: boolean
}

export type ShopGroup = {
  key: string
  designName: string
  garment: string
  /** In-stock colors first, then sold-out colors. One swatch per color. */
  colors: ShopColor[]
  /** Index of the color shown first: the first in-stock color. */
  defaultIndex: number
  /** "From" price in cents (size S, before the 2XL/3XL upcharge). */
  fromRegular: number
  /** Lowest current price in cents, when any color is on sale. */
  fromCurrent: number
  soldOut: boolean
}

/** Color a card opens on, per garment (lowercase), when it is in stock. Other garments open on their first in-stock color. */
const PREFERRED_COLOR: Record<string, string> = {
  'long sleeve': 'heather gray',
}

function defaultColorIndex(garment: string, colors: ShopColor[]): number {
  const preferred = PREFERRED_COLOR[garment.toLowerCase()]
  const preferredIndex = preferred ? colors.findIndex((c) => !c.soldOut && c.name.toLowerCase() === preferred) : -1
  return preferredIndex >= 0 ? preferredIndex : Math.max(0, colors.findIndex((c) => !c.soldOut))
}

export function groupShopItems(items: ShopItem[]): ShopGroup[] {
  const byKey = new Map<string, ShopItem[]>()
  for (const item of items) {
    const key = [item.designSlug, item.garment.toLowerCase()].join('|')
    byKey.set(key, [...(byKey.get(key) ?? []), item])
  }

  return [...byKey.entries()].map(([key, group]) => {
    // One swatch per color: when several brands come in a color, use an in-stock one.
    const byColor = new Map<string, ShopItem>()
    for (const item of group) {
      const k = item.color.toLowerCase()
      const current = byColor.get(k)
      if (!current || (current.total === 0 && item.total > 0)) byColor.set(k, item)
    }
    const colors: ShopColor[] = [...byColor.values()]
      .map((item) => ({
        id: item.id,
        name: item.color,
        brand: item.brand,
        hex: colorHex(item.color),
        image: item.image,
        href: `/shop/${item.id}`,
        soldOut: item.total === 0,
      }))
      .sort((a, b) => Number(a.soldOut) - Number(b.soldOut))

    const inStock = group.filter((item) => item.total > 0)
    const priced = inStock.length > 0 ? inStock : group
    const fromRegular = Math.min(...group.map((item) => regularItemPrice(item.price, 'S')))
    const fromCurrent = Math.min(...priced.map((item) => itemPrice(item.price, item.salePrice, 'S')))

    return {
      key,
      designName: group[0].designName,
      garment: group[0].garment,
      colors,
      defaultIndex: defaultColorIndex(group[0].garment, colors),
      fromRegular,
      fromCurrent,
      soldOut: inStock.length === 0,
    }
  })
}
