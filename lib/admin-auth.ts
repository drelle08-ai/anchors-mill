import 'server-only'
import { createHash, createHmac, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'

/**
 * Simple shared-password login for the owners' admin page (/admin).
 * The password lives only in the ADMIN_PASSWORD environment variable.
 * A signed, httpOnly cookie keeps the owner signed in for 30 days.
 */
const COOKIE = 'am_admin'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30

function password() {
  const value = process.env.ADMIN_PASSWORD
  return value && value.length >= 8 ? value : null
}

function sign(expires: number, secret: string) {
  return createHmac('sha256', secret).update(`anchors-mill-admin:${expires}`).digest('hex')
}

function sameText(a: string, b: string) {
  // Hash first so the comparison takes the same time whatever the lengths.
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function adminConfigured() {
  return password() !== null
}

export function isAdmin() {
  const secret = password()
  const value = cookies().get(COOKIE)?.value
  if (!secret || !value) return false
  const [expiresText, signature] = value.split('.')
  const expires = Number(expiresText)
  if (!Number.isFinite(expires) || expires < Date.now() / 1000 || !signature) return false
  return sameText(signature, sign(expires, secret))
}

/** Returns true and sets the session cookie when the password matches. */
export function signIn(attempt: string) {
  const secret = password()
  if (!secret || !sameText(attempt, secret)) return false
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS
  cookies().set(COOKIE, `${expires}.${sign(expires, secret)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/admin',
    maxAge: MAX_AGE_SECONDS,
  })
  return true
}

export function signOut() {
  cookies().set(COOKIE, '', { path: '/admin', maxAge: 0 })
}
