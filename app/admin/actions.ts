'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { isAdmin, signIn, signOut } from '@/lib/admin-auth'
import { SIZES, getProduct } from '@/lib/products'

const MAX_UNITS = 9999

export async function login(formData: FormData) {
  const ok = signIn(String(formData.get('password') ?? ''))
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800)) // slow down guessing
    redirect('/admin?error=1')
  }
  redirect('/admin')
}

export async function logout() {
  signOut()
  redirect('/admin')
}

/**
 * Saves the on-hand count for every size of one product. An item appears in the Shop
 * automatically once it has stock, and stays listed (as sold out) when sales bring it to 0,
 * unless "Hide from Shop" is ticked.
 */
export async function setRequestStatus(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const id = Number(formData.get('id'))
  const status = formData.get('status') === 'DONE' ? 'DONE' : 'NEW'
  if (!Number.isInteger(id)) return
  await prisma.quoteRequest.update({ where: { id }, data: { status } })
  revalidatePath('/admin')
  redirect('/admin#requests')
}
