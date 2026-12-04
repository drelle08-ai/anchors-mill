import { SIZES, formatPrice, sizeUpcharge } from '@/lib/products'

const SQ = 'https://images.squarespace-cdn.com/content/v1/6936df470b902d320ef93d31'

/** The design sold in the Shop. Any blank garment can carry it. */
export const SHOP_DESIGN = {
  slug: 'jesus-over-everything',
  name: 'Jesus Over Everything',
  image: `${SQ}/4e801ddb-58f4-418c-85f1-1d2a23175c3a/JesusOEtsirt.png`,
  /** Price in cents before the 2XL and 3XL upcharge. */
  price: 2500,
}

/** Sizes sold in the Shop (the adult chart). */
export const SHOP_SIZES = SIZES.adult

/** URL-safe text: "Bella Canvas" -> "bella-canvas". */
export function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

/** Shop item id for one blank, e.g. "jesus-over-everything--t-shirt-bella-canvas-black". `key` is the blank's garment|brand|color key. */
export function shopItemId(key: string) {
  return `${SHOP_DESIGN.slug}--${slugify(key)}`
}

export function isShopItemId(id: unknown): id is string {
  return typeof id === 'string' && id.startsWith(`${SHOP_DESIGN.slug}--`)
}

/** Price per piece in one size, in cents, including the 2XL and 3XL upcharge. */
export function shopPrice(size: string) {
  return SHOP_DESIGN.price + sizeUpcharge(size)
}

/** "Bella Canvas · Black" */
export function blankTitle(brand: string, color: string) {
  return `${brand} · ${color}`
}

export { formatPrice }
