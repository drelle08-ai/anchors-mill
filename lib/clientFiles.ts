import 'server-only'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/** A client-page photo: a mockup ("item") or a picture sent in a message ("message"). */
export async function loadClientFile(kind: string, id: string) {
  if (kind === 'item') {
    const item = await prisma.clientItem.findUnique({ where: { id }, include: { page: true } })
    return item ? { page: item.page, bytes: item.imageData, type: item.imageType } : null
  }
  if (kind === 'message') {
    const message = await prisma.clientMessage.findUnique({ where: { id }, include: { page: true } })
    return message?.imageData && message.imageType ? { page: message.page, bytes: message.imageData, type: message.imageType } : null
  }
  return null
}

export function imageResponse(bytes: Uint8Array, type: string) {
  return new NextResponse(Buffer.from(bytes), {
    headers: { 'Content-Type': type, 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  })
}
