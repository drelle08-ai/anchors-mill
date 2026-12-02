'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { submitQuote, type QuoteState } from '@/app/quote/actions'

type DesignOption = { id: string; name: string; group: string }

const input = 'w-full border border-charcoal/30 px-3 py-3 text-sm text-charcoal placeholder:text-charcoal/45 focus:border-charcoal'
const label = 'block mb-2 text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button disabled={pending} className="border border-charcoal px-8 py-4 text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:bg-charcoal hover:text-white transition-colors disabled:opacity-50">
      {pending ? 'Sending…' : 'Send request'}
    </button>
  )
}

export function QuoteForm({ designs, initialDesign }: { designs: DesignOption[]; initialDesign?: string }) {
  const [state, action] = useFormState<QuoteState, FormData>(submitQuote, { ok: false })

  if (state.ok) {
    return (
      <div role="status" className="border border-cobalt p-8">
        <h2 className="text-2xl">Thanks, we got your request.</h2>
        <p className="mt-3 text-charcoal/75">We&rsquo;ll get back to you soon, usually within a day or two.</p>
        <a href="/shop" className="mt-6 inline-block text-cobalt underline underline-offset-4">Meanwhile, see what&rsquo;s in stock</a>
      </div>
    )
  }

  const groups = Array.from(new Set(designs.map((d) => d.group)))

  return (
    <form action={action} className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <label htmlFor="q-name" className={label}>Name *</label>
        <input id="q-name" name="name" required maxLength={100} autoComplete="name" className={input} />
      </div>
      <div>
        <label htmlFor="q-email" className={label}>Email *</label>
        <input id="q-email" name="email" type="email" required maxLength={200} autoComplete="email" className={input} />
      </div>
      <div>
        <label htmlFor="q-phone" className={label}>Phone</label>
        <input id="q-phone" name="phone" type="tel" maxLength={30} autoComplete="tel" className={input} />
      </div>
      <div>
        <label htmlFor="q-design" className={label}>Design</label>
        <select id="q-design" name="design" defaultValue={initialDesign ?? ''} className={`${input} bg-white`}>
          <option value="">Something new / my own idea</option>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {designs.filter((d) => d.group === g).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="q-quantity" className={label}>How many?</label>
        <input id="q-quantity" name="quantity" maxLength={60} placeholder="e.g. 25 shirts" className={input} />
      </div>
      <div>
        <label htmlFor="q-needed" className={label}>Needed by</label>
        <input id="q-needed" name="neededBy" maxLength={60} placeholder="e.g. March 15 or 'no rush'" className={input} />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="q-message" className={label}>Tell us about it *</label>
        <textarea id="q-message" name="message" required maxLength={3000} rows={5} placeholder="Colors, sizes, event, wording, front/back print…" className={input} />
      </div>
      {/* Spam trap: hidden from people, bots fill it in. */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor="q-website">Website</label>
        <input id="q-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="md:col-span-2 flex items-center gap-3 text-sm text-charcoal">
        <input type="checkbox" name="callBack" className="h-4 w-4" /> Please call me back (add your phone number above)
      </label>
      <div className="md:col-span-2 flex flex-wrap items-center gap-6">
        <SubmitButton />
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      </div>
    </form>
  )
}
