import { NextResponse } from 'next/server'
import { getShopItems } from '@/lib/blankShop'
import { blankTitle } from '@/lib/shop'

export const dynamic = 'force-dynamic'

/** Names for the Shop items currently in stock, so the cart can label its lines. */
export async function GET() {
  try {
    const found = await getShopItems()
    const items = Object.fromEntries(
      found.map((i) => [i.id, { label: `${i.designName}, ${blankTitle(i.brand, i.color)}`, image: i.image, price: i.price, salePrice: i.salePrice ?? null }]),
    )
    return NextResponse.json({ items })
  } catch (error) {
    console.error('Shop items unavailable:', error)
    return NextResponse.json({ items: {} }, { status: 503 })
  }
}
