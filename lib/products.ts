export type SizeChart = 'adult' | 'baby'

export type Product = {
  id: string
  name: string
  image: string
  /** Price in cents (2500 = $25.00). */
  price: number
  sizes: SizeChart
  /** Shopper must type a name to print on the item. */
  personalize?: boolean
  /** Optional back-of-garment photo, shown when hovering over the item in the Shop. */
  backImage?: string
  /** Sold only from stock in the Shop; hidden from Custom Apparel and the quote form. */
  shopOnly?: boolean
}

export type Category = {
  slug: string
  name: string
  blurb: string
  cover: string
  intro: string
  products: Product[]
}

const SQ = 'https://images.squarespace-cdn.com/content/v1/6936df470b902d320ef93d31'

export const CATEGORIES: Category[] = [
  {
    slug: 'tshirts',
    name: 'T-Shirts',
    blurb: 'Everyday essentials with bold graphics.',
    cover: `${SQ}/4e801ddb-58f4-418c-85f1-1d2a23175c3a/JesusOEtsirt.png`,
    intro: 'Everyday essentials with bold graphics, from statement pieces to quiet classics.',
    products: [
      { id: 'jesus-tee', name: 'Jesus Over Everything T-Shirt', image: `${SQ}/4e801ddb-58f4-418c-85f1-1d2a23175c3a/JesusOEtsirt.png`, price: 2500, sizes: 'adult' },
      { id: 'rob-hell', name: 'Rob Hell T-Shirt', image: `${SQ}/f42cec8e-ddf1-45c8-bd83-8ccb6aab32c3/Rob+hell-+-+Front.png`, price: 2500, sizes: 'adult' },
      { id: 'blah-tee', name: 'Blah! Blah! Blah! T-Shirt', image: '/products/tshirt-blah.webp', price: 2500, sizes: 'adult' },
      { id: 'faith-tee', name: 'Faith, Hope, Love T-Shirt', image: '/products/tshirt-faith-hope-love.webp', price: 2500, sizes: 'adult' },
      { id: 'jesus-tee-charcoal-heavyweight', name: 'Jesus Over Everything Heavyweight Tee, Charcoal', image: '/products/tshirt-jesus-charcoal-front.webp', backImage: '/products/tshirt-jesus-charcoal-back.webp', price: 2500, sizes: 'adult', shopOnly: true },
      { id: 'reason-season-tee', name: 'Jesus Is the Reason for the Season Long-Sleeve Tee', image: '/products/tshirt-reason-for-season.jpg', price: 2800, sizes: 'adult' },
    ],
  },
  {
    slug: 'hoodies',
    name: 'Hoodies',
    blurb: 'Cozy layers with the Anchor’s Mill look.',
    cover: `${SQ}/20f96128-1fef-484b-907b-1e12e6786c65/JesusOverEverythinghoodie+Medium.jpeg`,
    intro: 'Cozy layers with the Anchor’s Mill look, built for cooler days.',
    products: [
      { id: 'jesus-hoodie', name: 'Jesus Over Everything Hoodie', image: `${SQ}/20f96128-1fef-484b-907b-1e12e6786c65/JesusOverEverythinghoodie+Medium.jpeg`, price: 4000, sizes: 'adult' },
    ],
  },
  {
    slug: 'sweatshirts',
    name: 'Sweatshirts',
    blurb: 'Relaxed fits built for everyday wear.',
    cover: '/products/sweatshirt-pjs-cocoa-white.jpg',
    intro: 'Relaxed fits built for everyday wear, with graphics that feel like the holidays.',
    products: [
      { id: 'pjs-sweatshirt', name: 'PJs, Cocoa & Candy Canes Sweatshirt', image: '/products/sweatshirt-pjs-cocoa-white.jpg', price: 3500, sizes: 'adult' },
    ],
  },
  {
    slug: 'babies',
    name: 'Infants & Babies',
    blurb: 'Little ones, big statements.',
    cover: '/products/babies-onesie-emmett.webp',
    intro: 'Little ones, big statements. Soft, simple pieces for the youngest members of the family.',
    products: [
      { id: 'emmett-onesie', name: 'Personalized Baby Bodysuit', image: '/products/babies-onesie-emmett.webp', price: 2000, sizes: 'baby', personalize: true },
      { id: 'siblings-tee', name: 'Big Brother & Little Sister Tees', image: '/products/tshirt-big-little-siblings.webp', price: 2000, sizes: 'baby' },
    ],
  },
]

export const SIZES: Record<SizeChart, string[]> = {
  adult: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
  baby: ['Newborn', '0-3M', '3-6M', '6-12M', '12-18M', '18-24M'],
}

/** Flat shipping charge per order, in cents (US only). */
export const SHIPPING_FLAT_RATE = 700

/** Personalization text: starts with a letter; letters, spaces, apostrophes, periods and hyphens; up to 20 characters. */
export const PERSONALIZATION_PATTERN = /^[A-Za-z][A-Za-z .'-]{0,19}$/

export function formatPrice(cents: number) {
  const dollars = cents / 100
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`
}

export function getProduct(id: string) {
  for (const category of CATEGORIES) {
    const product = category.products.find((p) => p.id === id)
    if (product) return product
  }
  return undefined
}

export function getCategory(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug)
}
