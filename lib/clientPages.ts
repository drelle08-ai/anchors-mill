import 'server-only'
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'
import type { ClientPage } from '@prisma/client'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'

/**
 * Private client pages: a link plus a password, open for 30 days.
 * The client's unlock cookie is a token derived from the stored password hash, so changing the
 * password signs everyone out of that page.
 */

export const CLIENT_LINK_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000
const UNLOCK_SECONDS = CLIENT_LINK_DAYS * 24 * 60 * 60
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function expiryFromNow() {
  return new Date(Date.now() + CLIENT_LINK_DAYS * DAY_MS)
}

export function validSlug(slug: string) {
  return /^[a-z0-9][a-z0-9-]{2,59}$/.test(slug)
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

function checkPassword(attempt: string, stored: string) {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const expected = Buffer.from(hash, 'hex')
  const actual = scryptSync(attempt, salt, expected.length)
  return timingSafeEqual(actual, expected)
}

function cookieName(slug: string) {
  return `am_client_${slug}`
}

function tokenFor(page: Pick<ClientPage, 'slug' | 'passwordHash'>) {
  return createHmac('sha256', page.passwordHash).update(`client:${page.slug}`).digest('hex')
}

function sameText(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function isExpired(page: Pick<ClientPage, 'expiresAt'>) {
  return page.expiresAt.getTime() <= Date.now()
}

export function findClientPage(slug: string) {
  if (!validSlug(slug)) return Promise.resolve(null)
  return prisma.clientPage.findUnique({ where: { slug } })
}

/** Checks the password. On success, sets the unlock cookie for this page. */
export function unlockClientPage(page: ClientPage, password: string) {
  if (!checkPassword(password, page.passwordHash)) return false
  cookies().set(cookieName(page.slug), tokenFor(page), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: UNLOCK_SECONDS,
  })
  return true
}

/** True when this browser has the unlock cookie for the page (and the page is still open). */
export function hasClientAccess(page: ClientPage) {
  const value = cookies().get(cookieName(page.slug))?.value
  return !!value && sameText(value, tokenFor(page)) && !isExpired(page)
}

/** Client with the password, or an owner signed in to /admin. */
export function canViewClientPage(page: ClientPage) {
  return hasClientAccess(page) || isAdmin()
}
