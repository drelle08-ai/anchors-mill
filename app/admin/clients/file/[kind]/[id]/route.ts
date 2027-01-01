import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/admin-auth'
import { loadClientFile, imageResponse } from '@/lib/clientFiles'

export const dynamic = 'force-dynamic'

/** Owner preview of a client mockup or picture (owners are signed in to /admin). */
export async function GET(_request: Request, { params }: { params: { kind: string; id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const file = await loadClientFile(params.kind, params.id)
  if (!file) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return imageResponse(file.bytes, file.type)
}
