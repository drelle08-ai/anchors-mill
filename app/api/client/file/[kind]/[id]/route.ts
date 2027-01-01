import { NextResponse } from 'next/server'
import { canViewClientPage } from '@/lib/clientPages'
import { loadClientFile, imageResponse } from '@/lib/clientFiles'

export const dynamic = 'force-dynamic'

/** A mockup or a client's picture. Only for people with the page's password (or an owner). */
export async function GET(_request: Request, { params }: { params: { kind: string; id: string } }) {
  const file = await loadClientFile(params.kind, params.id)
  if (!file || !canViewClientPage(file.page)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return imageResponse(file.bytes, file.type)
}
