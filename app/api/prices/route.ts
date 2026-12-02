import { NextResponse } from 'next/server'
import { currentPrice, getShopInventory } from '@/lib/inventory'
import { CATEGORIES } from '@/lib/products'

export const dynamic = 'force-dynamic'

/** Current price (cents) of every item listed in the Shop, so the cart can show sale prices. */
export async function GET() {
  try {
    const inventory = await getShopInventory()
    const prices: Record<string, number> = {}
    for (const c of CATEGORIES) for (const p of c.products) if (inventory.listed.has(p.id)) prices[p.id] = currentPrice(inventory, p)
    return NextResponse.json({ prices }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ prices: {} }, { status: 503 })
  }
}
