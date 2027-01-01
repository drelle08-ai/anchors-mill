'use client'

import { useState } from 'react'

export type BrandChoice = { id: string; brand: string; price: string; description: string }

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const field = 'w-full border border-charcoal/30 bg-white px-3 py-2'

/** Brand dropdown for a client's purchase. Shows the chosen brand's description under it. */
export function BrandPicker({ options }: { options: BrandChoice[] }) {
  const [selected, setSelected] = useState(options[0]?.id ?? '')
  const current = options.find((o) => o.id === selected) ?? options[0]
  if (!current) return null
  return (
    <div className="space-y-2">
      <label className="block">
        <span className={`block mb-1 ${label}`}>Brand</span>
        <select name="optionId" required value={selected} onChange={(e) => setSelected(e.target.value)} className={field}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.brand} ({o.price})
            </option>
          ))}
        </select>
      </label>
      {current.description && <p className="text-sm text-charcoal/80 whitespace-pre-wrap">{current.description}</p>}
    </div>
  )
}
