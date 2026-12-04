import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { buildInventoryFile, compareBlanks, type BlankRow } from '@/lib/blanks'

export const dynamic = 'force-dynamic'

/** Owners only: current blank counts as an .xlsx in the same layout as the inventory sheet. */
export async function GET() {
  if (!isAdmin()) return new Response('Not signed in', { status: 401 })

  const rows = await prisma.blankStock.findMany({ where: { quantity: { gt: 0 } } })
  const byKey = new Map<string, BlankRow>()
  for (const r of rows) {
    const b = byKey.get(r.key) ?? { garment: r.garment, brand: r.brand, color: r.color, counts: {} }
    b.counts[r.size] = r.quantity
    byKey.set(r.key, b)
  }
  const file = await buildInventoryFile([...byKey.values()].sort(compareBlanks))
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
  return new Response(file, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="Anchors Mill Blank Stock ${date}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  })
}
