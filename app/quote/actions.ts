'use server'

import { prisma } from '@/lib/db'
import { notifyOwners } from '@/lib/email'
import { getProduct } from '@/lib/products'

export type QuoteState = { ok: boolean; error?: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function field(formData: FormData, name: string, max: number) {
  return String(formData.get(name) ?? '').trim().slice(0, max)
}

export async function submitQuote(_prev: QuoteState, formData: FormData): Promise<QuoteState> {
  // Hidden "website" field: people leave it empty, spam bots fill it in.
  if (field(formData, 'website', 200)) return { ok: true }

  const name = field(formData, 'name', 100)
  const email = field(formData, 'email', 200)
  const phone = field(formData, 'phone', 30)
  const designId = field(formData, 'design', 60)
  const quantity = field(formData, 'quantity', 60)
  const neededBy = field(formData, 'neededBy', 60)
  const message = field(formData, 'message', 3000)
  const callBack = formData.get('callBack') === 'on'

  if (!name) return { ok: false, error: 'Please add your name.' }
  if (!EMAIL.test(email)) return { ok: false, error: 'Please add a valid email address.' }
  if (!message) return { ok: false, error: 'Please tell us a little about what you need.' }
  if (callBack && phone.replace(/\D/g, '').length < 10) return { ok: false, error: 'Add a phone number so we can call you back.' }

  const design = designId && getProduct(designId) ? designId : null

  try {
    await prisma.quoteRequest.create({
      data: { name, email, phone: phone || null, design, quantity: quantity || null, neededBy: neededBy || null, message, callBack },
    })
  } catch (error) {
    console.error('Quote request not saved:', error)
    return { ok: false, error: 'Something went wrong sending your request. Please try again in a few minutes.' }
  }

  const designName = design ? getProduct(design)!.name : 'Something new'
  await notifyOwners({
    subject: `New quote request from ${name}${callBack ? ' (call back)' : ''}`,
    replyTo: email,
    text: [
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone || '-'}${callBack ? '  (wants a call back)' : ''}`,
      `Design: ${designName}`,
      `Quantity: ${quantity || '-'}`,
      `Needed by: ${neededBy || '-'}`,
      '',
      message,
      '',
      'Reply to this email to answer the customer. All requests: https://anchorsmillclothing.com/admin#requests',
    ].join('\n'),
  })

  return { ok: true }
}
