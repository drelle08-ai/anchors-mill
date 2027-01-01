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
  const to = process.env.QUOTE_NOTIFY_EMAIL?.split(',').map((s) => s.trim()).filter(Boolean)
  if (!to?.length) {
    console.warn('Owner email not sent: QUOTE_NOTIFY_EMAIL is not set.')
    return false
  }
  return sendEmail({ to, subject, text, replyTo })
}

/** Sends one email (to any address) through Resend. Same settings as notifyOwners. */
export async function sendEmail({ to, subject, text, replyTo }: Email & { to: string | string[] }) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.QUOTE_FROM_EMAIL || "Anchor's Mill <onboarding@resend.dev>"
  const recipients = Array.isArray(to) ? to : [to]
  if (!apiKey || recipients.length === 0) {
    console.warn('Email not sent: RESEND_API_KEY is not set or there is no recipient.')
    return false
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: recipients, subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    })
    if (!res.ok) {
      console.error(`Email failed: ${res.status} ${await res.text()}`)
      return false
    }
    return true
  } catch (error) {
    console.error('Email failed:', error)
    return false
  }
}
