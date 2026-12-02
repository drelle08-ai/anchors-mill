import 'server-only'

type Email = { subject: string; text: string; replyTo?: string }

/**
 * Sends a notification email to the owners through Resend (https://resend.com).
 * Needs RESEND_API_KEY and QUOTE_NOTIFY_EMAIL (one address, or several separated
 * by commas). QUOTE_FROM_EMAIL must use a domain verified in Resend, for example
 * "Anchor's Mill <quotes@anchorsmillclothing.com>".
 * Returns false (without throwing) when email isn't set up or sending fails.
 */
export async function notifyOwners({ subject, text, replyTo }: Email) {
  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.QUOTE_NOTIFY_EMAIL?.split(',').map((s) => s.trim()).filter(Boolean)
  const from = process.env.QUOTE_FROM_EMAIL || "Anchor's Mill <onboarding@resend.dev>"
  if (!apiKey || !to?.length) {
    console.warn('Owner email not sent: RESEND_API_KEY or QUOTE_NOTIFY_EMAIL is not set.')
    return false
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    })
    if (!res.ok) {
      console.error(`Owner email failed: ${res.status} ${await res.text()}`)
      return false
    }
    return true
  } catch (error) {
    console.error('Owner email failed:', error)
    return false
  }
}
