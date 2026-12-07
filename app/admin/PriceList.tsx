'use client'

import { useEffect, useRef } from 'react'
import type { BlankPriceGarment } from '@/lib/blankPriceGroups'
import { setBlankPrice, setGroupPrice } from './price-actions'

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} bg-cobalt border border-cobalt px-4 py-2 text-white hover:bg-cobalt-dark transition-colors`
const field = 'border border-charcoal/30 bg-white px-3 py-2 text-sm focus:border-cobalt focus:outline-none'

/** Remembers which groups are open and the scroll position across a save. */
const VIEW_KEY = 'anchors-mill-prices-view'

function count(n: number) {
  return `${n} color${n === 1 ? '' : 's'}`
}

function dollars(cents: number | null) {
  return cents === null ? '' : String(cents / 100)
}

export function PriceList({ groups }: { groups: BlankPriceGarment[] }) {
  const listRef = useRef<HTMLDivElement>(null)

  // After a save the page reloads; put back the open groups and the scroll position.
  useEffect(() => {
    const raw = sessionStorage.getItem(VIEW_KEY)
    if (!raw) return
    sessionStorage.removeItem(VIEW_KEY)
    try {
      const saved = JSON.parse(raw) as { open: string[]; y: number }
      listRef.current?.querySelectorAll<HTMLDetailsElement>('details[data-key]').forEach((d) => {
        if (saved.open.includes(d.dataset.key ?? '')) d.open = true
      })
      window.scrollTo({ top: saved.y })
    } catch {
      // Not saved in a readable form; the page just stays at the top.
    }
  }, [])

  function remember() {
    const open = [...(listRef.current?.querySelectorAll<HTMLDetailsElement>('details[open][data-key]') ?? [])].map((d) => d.dataset.key ?? '')
    sessionStorage.setItem(VIEW_KEY, JSON.stringify({ open, y: window.scrollY }))
  }

  return (
    <div ref={listRef} onSubmitCapture={remember} className="space-y-3">
      {groups.map((g) => (
        <details key={g.garment} data-key={`g:${g.garment}`} className="border-2 border-charcoal bg-white">
          <summary className="flex cursor-pointer items-baseline justify-between gap-3 px-5 py-4 font-display text-xl">
            <span>{g.garment}</span>
            <span className="text-sm font-normal text-charcoal/60">{count(g.brands.reduce((n, b) => n + b.rows.length, 0))}</span>
          </summary>

          <div className="space-y-3 border-t border-charcoal/15 p-4">
            {g.brands.map((b) => (
              <details key={b.brand} data-key={`b:${g.garment}|${b.brand}`} className="border border-charcoal/15">
                <summary className="flex cursor-pointer items-baseline justify-between gap-3 px-4 py-3 text-sm font-medium">
                  <span>{b.brand}</span>
                  <span className="font-normal text-charcoal/60">{count(b.rows.length)}</span>
                </summary>

                <div className="space-y-4 border-t border-charcoal/10 p-4">
                  {/* One price for every color of this brand. */}
                  <form action={setGroupPrice} className="flex flex-wrap items-end gap-3 bg-mist p-3">
                    <input type="hidden" name="garment" value={g.garment} />
                    <input type="hidden" name="brand" value={b.brand} />
                    <label className="text-xs text-charcoal/70">
                      Set one price for all {b.brand} {g.garment.toLowerCase()} colors $
                      <input type="text" inputMode="decimal" name="price" required placeholder="e.g. 35" className={`mt-1 block w-28 ${field}`} />
                    </label>
                    <button className={button}>Set for brand</button>
                  </form>

                  <ul className="divide-y divide-charcoal/10 text-sm">
                    {b.rows.map((r) => (
                      <li key={r.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <span className="font-medium">
                          {r.color} <span className="ml-2 font-normal text-charcoal/60">{r.total} on hand</span>
                        </span>
                        <form action={setBlankPrice} className="flex items-center gap-2">
                          <input type="hidden" name="key" value={r.key} />
                          <span>$</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            name="price"
                            defaultValue={dollars(r.cents)}
                            placeholder="regular"
                            aria-label={`Price for ${b.brand} ${r.color} ${g.garment}`}
                            className={`w-24 ${field}`}
                          />
                          <button className="border border-charcoal px-3 py-2 text-[11px] font-medium uppercase tracking-[0.22em] text-charcoal hover:bg-charcoal hover:text-white transition-colors">
                            Save
                          </button>
                        </form>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            ))}
          </div>
        </details>
      ))}
    </div>
  )
}
