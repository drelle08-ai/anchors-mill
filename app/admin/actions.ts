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

/** Saves "Listed in Shop" and the on-hand count for every size of one product. */
export async function saveProductStock(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const product = getProduct(String(formData.get('productId') ?? ''))
  if (!product) return

  const listed = formData.get('listed') === 'on'
  const counts = SIZES[product.sizes].map((size) => {
    const raw = Number(formData.get(`qty:${size}`) ?? 0)
    const quantity = Number.isFinite(raw) ? Math.min(MAX_UNITS, Math.max(0, Math.floor(raw))) : 0
    return { size, quantity }
  })

  await prisma.$transaction([
    prisma.shopListing.upsert({
      where: { productId: product.id },
      create: { productId: product.id, listed },
      update: { listed },
    }),
    ...counts.map(({ size, quantity }) =>
      prisma.stockLevel.upsert({
        where: { productId_size: { productId: product.id, size } },
        create: { productId: product.id, size, quantity },
        update: { quantity },
      }),
    ),
  ])

  revalidatePath('/admin')
  revalidatePath('/shop')
  redirect(`/admin?saved=${encodeURIComponent(product.id)}#${product.id}`)
}

export async function setRequestStatus(formData: FormData) {
  if (!isAdmin()) redirect('/admin')
  const id = Number(formData.get('id'))
  const status = formData.get('status') === 'DONE' ? 'DONE' : 'NEW'
  if (!Number.isInteger(id)) return
  await prisma.quoteRequest.update({ where: { id }, data: { status } })
  revalidatePath('/admin')
  redirect('/admin#requests')
}
