import { SIZES, formatPrice, sizeUpcharge } from '@/lib/products'

const SQ = 'https://images.squarespace-cdn.com/content/v1/6936df470b902d320ef93d31'

/**
 * Designs sold in the Shop. To add a design, add an entry here with a unique `slug`,
 * its name, a photo (an https link, or a file in public/products/) and its regular price in cents.
 * Any design can go on any blank when it is printed in the admin.
 */
export const SHOP_DESIGNS: { slug: string; name: string; image: string; price: number }[] = [
  {
    slug: 'jesus-over-everything',
    name: 'Jesus Over Everything',
    image: `${SQ}/4e801ddb-58f4-418c-85f1-1d2a23175c3a/JesusOEtsirt.png`,
    price: 2500,
  },
  {
    slug: 'faith',
    name: 'Faith',
    image: '/products/faith-black.jpg',
    price: 2500,
  },
  {
    slug: 'strength-isaiah-40-31',
    name: 'Strength (Isaiah 40:31)',
    image: '/products/strength-isaiah-40-31-royal-blue.jpg',
    price: 2500,
  },
  {
    slug: 'love-1-corinthians-13-13',
    name: 'Love (1 Corinthians 13:13)',
    image: '/products/love-1-corinthians-13-13-royal-blue.webp',
    price: 2500,
  },
]

/** Sizes sold in the Shop (the adult chart). */
export const SHOP_SIZES = SIZES.adult

/**
 * Regular Shop price by garment, in cents. Used for every blank unless a price is set for that
 * blank in the admin. Keys are garment names lowercased.
 */
export const GARMENT_PRICE: Record<string, number> = {
  't-shirt': 2500,
  'long sleeve': 3000,
  sweatshirt: 3500,
  hoodie: 4500,
}

export function designBySlug(slug: string) {
  return SHOP_DESIGNS.find((d) => d.slug === slug)
}

/** URL-safe text: "Bella Canvas" -> "bella-canvas". */
export function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

/** Shop item id for one design on one blank, e.g. "jesus-over-everything--t-shirt-bella-canvas-black". `key` is the blank's garment|brand|color key. */
export function shopItemId(designSlug: string, key: string) {
  return `${designSlug}--${slugify(key)}`
}

/** True for any id that starts with a design slug (a Shop item). */
export function isShopItemId(id: unknown): id is string {
  return typeof id === 'string' && SHOP_DESIGNS.some((d) => id.startsWith(`${d.slug}--`))
}

/**
 * What one piece costs in one size, in cents: the sale price when the item is on sale, otherwise the
 * regular price, plus the 2XL and 3XL upcharge. A sale price only counts if it is below the regular price.
 */
export function itemPrice(regular: number, salePrice: number | undefined, size: string) {
  const base = salePrice != null && salePrice > 0 && salePrice < regular ? salePrice : regular
  return base + sizeUpcharge(size)
}

/** Regular price in one size, in cents. */
export function regularItemPrice(regular: number, size: string) {
  return regular + sizeUpcharge(size)
}

/** "Bella Canvas · Black" */
export function blankTitle(brand: string, color: string) {
  return `${brand} · ${color}`
}

export { formatPrice }
