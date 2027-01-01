'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { isAdmin } from '@/lib/admin-auth'
import { CLIENT_LINK_DAYS, IMAGE_TYPES, MAX_UPLOAD_BYTES, expiryFromNow, hashPassword, validSlug } from '@/lib/clientPages'
import { sendEmail } from '@/lib/email'
import { blankBrandsFor } from '@/lib/clientBrands'

const LIVE_ORIGIN = 'https://www.anchorsmillclothing.com'
const MAX_PHOTOS = 5

function requireOwner() {
  if (!isAdmin()) redirect('/admin')
}

function text(form: FormData, name: string) {
  const value = form.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

function enc(message: string) {
  return encodeURIComponent(message)
}

/** Back to a client's admin page with a message. */
function back(pageId: string, kind: 'ok' | 'error', message: string): never {
  redirect(`/admin/clients/${pageId}?${kind}=${enc(message)}`)
}

/** Parses a price typed in dollars ("35", "$27.50") into cents, or null when it isn't a price. */
function dollarsToCents(value: string): number | null {
  const dollars = Number(value.replace(/^\$/, ''))
  const cents = Math.round(dollars * 100)
  return Number.isFinite(dollars) && cents > 0 ? cents : null
}

/** Reads an uploaded picture. Returns null when none was chosen; redirects back when it isn't a usable image. */
async function imageFrom(form: FormData, pageId: string) {
  const file = form.get('image')
  if (!(file instanceof File) || file.size === 0) return null
  if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES) {
    back(pageId, 'error', 'Pictures must be JPG, PNG or WebP and under 4 MB.')
  }
  return { type: file.type, data: Buffer.from(await file.arrayBuffer()) }
}

/** Reads up to MAX_PHOTOS uploaded photos for a mockup. Redirects back when one isn't a usable image. */
async function imagesFrom(form: FormData, pageId: string) {
  const files = form.getAll('images').filter((f): f is File => f instanceof File && f.size > 0)
  for (const file of files) {
    if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES) {
      back(pageId, 'error', 'Pictures must be JPG, PNG or WebP and under 4 MB each.')
    }
  }
  return Promise.all(files.map(async (file) => ({ type: file.type, data: Buffer.from(await file.arrayBuffer()) })))
}

function originNow() {
  return process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || LIVE_ORIGIN
}

/** Emails the client a link to their page. Returns false when email isn't set up or sending fails. */
async function tellClient(page: { slug: string; clientName: string; clientEmail: string }, subject: string, body: string) {
  return sendEmail({
    to: page.clientEmail,
    subject,
    text: `Hi ${page.clientName},\n\n${body}\n\nOpen your page: ${originNow()}/client/${page.slug}\nYou will need the password we gave you.\n\nAnchor's Mill`,
  })
}

const emailNote = (sent: boolean) => (sent ? ' The client was emailed.' : ' The client email could not be sent; let them know directly.')

export async function createPageAction(formData: FormData) {
  requireOwner()
  const slug = text(formData, 'slug').toLowerCase()
  const title = text(formData, 'title')
  const clientName = text(formData, 'clientName')
  const clientEmail = text(formData, 'clientEmail')
  const intro = text(formData, 'intro')
  const password = text(formData, 'password')

  if (!validSlug(slug)) redirect(`/admin/clients?error=${enc('Link name: 3 to 60 letters, numbers or dashes.')}`)
  if (!title || !clientName || !clientEmail) redirect(`/admin/clients?error=${enc('Fill in the title, client name and client email.')}`)
  if (password.length < 8) redirect(`/admin/clients?error=${enc('The password must be at least 8 characters.')}`)

  let id: string
  try {
    const page = await prisma.clientPage.create({
      data: {
        slug,
        title,
        clientName,
        clientEmail,
        intro: intro || null,
        passwordHash: hashPassword(password),
        expiresAt: expiryFromNow(),
      },
    })
    id = page.id
  } catch {
    redirect(`/admin/clients?error=${enc('That link name is already used.')}`)
  }
  revalidatePath('/admin/clients')
  back(id, 'ok', `Page created. It is open for ${CLIENT_LINK_DAYS} days. Add the mockups below.`)
}

export async function updatePageAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  const title = text(formData, 'title')
  const clientName = text(formData, 'clientName')
  const clientEmail = text(formData, 'clientEmail')
  const intro = text(formData, 'intro')
  if (!title || !clientName || !clientEmail) back(pageId, 'error', 'Fill in the title, client name and client email.')
  await prisma.clientPage.update({
    where: { id: pageId },
    data: { title, clientName, clientEmail, intro: intro || null },
  })
  revalidatePath(`/admin/clients/${pageId}`)
  back(pageId, 'ok', 'Page details saved.')
}

export async function changePasswordAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  const password = text(formData, 'password')
  if (password.length < 8) back(pageId, 'error', 'The password must be at least 8 characters.')
  await prisma.clientPage.update({ where: { id: pageId }, data: { passwordHash: hashPassword(password) } })
  back(pageId, 'ok', 'Password changed. The client will need the new password.')
}

export async function extendPageAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  await prisma.clientPage.update({ where: { id: pageId }, data: { expiresAt: expiryFromNow() } })
  back(pageId, 'ok', `Link extended ${CLIENT_LINK_DAYS} days from today.`)
}

export async function deletePageAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  if (text(formData, 'confirm') !== 'yes') back(pageId, 'error', 'Tick the box to confirm deleting this page.')
  await prisma.clientPage.delete({ where: { id: pageId } })
  revalidatePath('/admin/clients')
  redirect(`/admin/clients?ok=${enc('Page deleted, with its mockups and messages.')}`)
}

export async function addItemAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  const name = text(formData, 'name')
  const garment = text(formData, 'garment')
  const brand = text(formData, 'brand')
  const color = text(formData, 'color')
  const description = text(formData, 'description')
  const priceCents = dollarsToCents(text(formData, 'price'))

  if (!name || !garment || priceCents === null) back(pageId, 'error', 'Add a name, a garment and a price.')
  const images = await imagesFrom(formData, pageId)
  if (images.length === 0) back(pageId, 'error', 'Choose at least one photo.')
  if (images.length > MAX_PHOTOS) back(pageId, 'error', `Up to ${MAX_PHOTOS} photos per mockup.`)

  const count = await prisma.clientItem.count({ where: { pageId } })
  await prisma.clientItem.create({
    data: {
      pageId,
      name,
      garment,
      brand: brand || null,
      color: color || null,
      description: description || null,
      priceCents,
      sortOrder: count,
      images: {
        create: images.map((img, i) => ({ imageType: img.type, imageData: img.data, sortOrder: i })),
      },
    },
  })
  revalidatePath(`/admin/clients/${pageId}`)
  back(pageId, 'ok', 'Mockup added.')
}

/** Changes a mockup's details and adds photos (up to 5 in all). If photos are added, the client is emailed. */
export async function updateItemAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  const itemId = text(formData, 'itemId')
  const name = text(formData, 'name')
  const garment = text(formData, 'garment')
  const brand = text(formData, 'brand')
  const color = text(formData, 'color')
  const description = text(formData, 'description')
  const priceCents = dollarsToCents(text(formData, 'price'))

  if (!name || !garment || priceCents === null) back(pageId, 'error', 'Add a name, a garment and a price.')
  const item = await prisma.clientItem.findFirst({ where: { id: itemId, pageId }, select: { id: true } })
  if (!item) back(pageId, 'error', 'That mockup was not found.')
  const images = await imagesFrom(formData, pageId)
  const existing = await prisma.clientItemImage.count({ where: { itemId } })
  if (existing + images.length > MAX_PHOTOS) {
    back(pageId, 'error', `A mockup can have up to ${MAX_PHOTOS} photos. It has ${existing} now.`)
  }

  await prisma.clientItem.update({
    where: { id: itemId },
    data: {
      name,
      garment,
      brand: brand || null,
      color: color || null,
      description: description || null,
      priceCents,
    },
  })
  if (images.length > 0) {
    await prisma.clientItemImage.createMany({
      data: images.map((img, i) => ({ itemId, imageType: img.type, imageData: img.data, sortOrder: existing + i })),
    })
  }

  let emailed = true
  if (images.length > 0) {
    const page = await prisma.clientPage.findUnique({ where: { id: pageId }, select: { slug: true, clientName: true, clientEmail: true } })
    if (page) {
      emailed = await tellClient(page, "Your Anchor's Mill mockups were updated", `We added photos to "${name}" on your page.`)
    }
  }
  revalidatePath(`/admin/clients/${pageId}`)
  back(pageId, 'ok', `Mockup saved.${images.length > 0 ? emailNote(emailed) : ''}`)
}

/** Removes one photo. A mockup keeps at least one photo. */
export async function deleteImageAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  const imageId = text(formData, 'imageId')
  const image = await prisma.clientItemImage.findFirst({ where: { id: imageId, item: { pageId } }, select: { id: true, itemId: true } })
  if (!image) back(pageId, 'error', 'That photo was not found.')
  const count = await prisma.clientItemImage.count({ where: { itemId: image.itemId } })
  if (count <= 1) back(pageId, 'error', 'A mockup needs at least one photo. Add another first, or remove the whole mockup.')
  await prisma.clientItemImage.delete({ where: { id: image.id } })
  revalidatePath(`/admin/clients/${pageId}`)
  back(pageId, 'ok', 'Photo removed.')
}

export async function deleteItemAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  await prisma.clientItem.delete({ where: { id: text(formData, 'itemId') } })
  revalidatePath(`/admin/clients/${pageId}`)
  back(pageId, 'ok', 'Mockup removed.')
}

/** A reply from us to the client, with an optional picture. The client is emailed. */
export async function replyAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  const body = text(formData, 'body')
  if (body.length > 2000) back(pageId, 'error', 'Keep the message under 2,000 characters.')
  const image = await imageFrom(formData, pageId)
  if (!body && !image) back(pageId, 'error', 'Write a message or add a picture.')

  await prisma.clientMessage.create({
    data: {
      pageId,
      fromClient: false,
      body: body || '(picture)',
      imageType: image?.type ?? null,
      imageData: image?.data ?? null,
    },
  })
  const page = await prisma.clientPage.findUnique({ where: { id: pageId }, select: { slug: true, clientName: true, clientEmail: true } })
  const emailed = page ? await tellClient(page, "New message from Anchor's Mill", 'We replied on your page.') : false
  revalidatePath(`/admin/clients/${pageId}`)
  back(pageId, 'ok', `Reply sent.${emailNote(emailed)}`)
}

/** A custom email to the client. Replies go to the first owner address. Also kept in the page's messages. */
export async function emailClientAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  const subject = text(formData, 'subject')
  const body = text(formData, 'body')
  if (!subject || subject.length > 150) back(pageId, 'error', 'Add a subject (up to 150 characters).')
  if (!body || body.length > 5000) back(pageId, 'error', 'Write the email (up to 5,000 characters).')

  const page = await prisma.clientPage.findUnique({ where: { id: pageId }, select: { slug: true, clientName: true, clientEmail: true } })
  if (!page) redirect('/admin/clients')

  const owner = process.env.QUOTE_NOTIFY_EMAIL?.split(',').map((s) => s.trim()).find(Boolean)
  const sent = await sendEmail({
    to: page.clientEmail,
    subject,
    replyTo: owner,
    text: `Hi ${page.clientName},\n\n${body}\n\nYour page: ${originNow()}/client/${page.slug}\n\nAnchor's Mill`,
  })
  if (!sent) back(pageId, 'error', 'The email could not be sent. Check the email settings, then try again.')

  await prisma.clientMessage.create({
    data: { pageId, fromClient: false, body: `Email sent: ${subject}\n\n${body}` },
  })
  revalidatePath(`/admin/clients/${pageId}`)
  back(pageId, 'ok', 'Email sent to the client.')
}

/** Saves which brands a client can choose for a mockup, and their prices. Only brands in blank stock for its garment and color are accepted. */
export async function saveOptionsAction(formData: FormData) {
  requireOwner()
  const pageId = text(formData, 'pageId')
  const itemId = text(formData, 'itemId')
  const item = await prisma.clientItem.findFirst({ where: { id: itemId, pageId }, select: { garment: true, color: true } })
  if (!item) back(pageId, 'error', 'That mockup was not found.')

  const offered = new Set((await blankBrandsFor(item.garment, item.color ?? '')).map((o) => o.brand))
  const chosen = [...new Set(formData.getAll('brands').map(String))].filter((b) => offered.has(b))
  const rows = chosen.map((brand, i) => {
    const cents = dollarsToCents(String(formData.get(`price:${brand}`) ?? ''))
    if (cents === null) back(pageId, 'error', `Add a price for ${brand}.`)
    return { itemId, brand, priceCents: cents, sortOrder: i }
  })

  await prisma.$transaction([
    prisma.clientItemOption.deleteMany({ where: { itemId } }),
    prisma.clientItemOption.createMany({ data: rows }),
  ])
  revalidatePath(`/admin/clients/${pageId}`)
  back(
    pageId,
    'ok',
    rows.length > 0
      ? `Brand options saved (${rows.length}).`
      : "Brand options cleared. The client will see the mockup's own brand and price.",
  )
}
