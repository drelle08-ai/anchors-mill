import { NextResponse } from 'next/server'
import { getShopBlanks } from '@/lib/blankShop'
import { SHOP_DESIGN, blankTitle } from '@/lib/shop'

export const dynamic = 'force-dynamic'

/** Names for the Shop items currently in stock, so the cart can label its lines. */
export async function GET() {
  try {
    const blanks = await getShopBlanks()
    const items = Object.fromEntries(
      blanks.map((b) => [b.id, { label: `${SHOP_DESIGN.name}, ${blankTitle(b.brand, b.color)}`, image: SHOP_DESIGN.image, salePrice: b.salePrice ?? null }]),
    )
    return NextResponse.json({ items })
  } catch (error) {
    console.error('Shop items unavailable:', error)
    return NextResponse.json({ items: {} }, { status: 503 })
  }
}
