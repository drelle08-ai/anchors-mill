'use client'

import { useEffect, useRef, type ChangeEvent } from 'react'
import type { PrintedGarment } from '@/lib/printedGroups'
import { moveBackToBlank, setShopSales } from './printed-actions'

const label = 'text-[11px] font-medium uppercase tracking-[0.22em]'
const button = `${label} bg-cobalt border border-cobalt px-4 py-2 text-white hover:bg-cobalt-dark transition-colors disabled:opacity-50`

/** Remembers which groups are open and the scroll position across the save redirect. */
const VIEW_KEY = 'anchors-mill-printed-view'

function count(n: number) {
  return `${n} item${n === 1 ? '' : 's'}`
}

/**
 * The printed items, grouped garment → brand (both closed to start). One form for the whole
 * list: check items for a sale change, type quantities to move back, then pick a button.
 */
export function PrintedList({ groups }: { groups: PrintedGarment[] }) {
  const formRef = useRef<HTMLFormElement>(null)

  // After a save the page reloads; put back the open groups and the scroll position.
  useEffect(() => {
    const raw = sessionStorage.getItem(VIEW_KEY)
    if (!raw) return
    sessionStorage.removeItem(VIEW_KEY)
    try {
      const saved = JSON.parse(raw) as { open: string[]; y: number }
      formRef.current?.querySelectorAll<HTMLDetailsElement>('details[data-key]').forEach((d) => {
        if (saved.open.includes(d.dataset.key ?? '')) d.open = true
      })
      window.scrollTo({ top: saved.y })
    } catch {
      // Not saved in a readable form; the page just stays at the top.
    }
  }, [])

  function remember() {
    const open = [...(formRef.current?.querySelectorAll<HTMLDetailsElement>('details[open][data-key]') ?? [])].map((d) => d.dataset.key ?? '')
    sessionStorage.setItem(VIEW_KEY, JSON.stringify({ open, y: window.scrollY }))
  }

  // Checks or unchecks every item under this brand.
  function selectBrand(e: ChangeEvent<HTMLInputElement>) {
    const checked = e.currentTarget.checked
    e.currentTarget.closest('details')?.querySelectorAll<HTMLInputElement>('input[name="productId"]').forEach((i) => {
      i.checked = checked
    })
  }

  return (
    <form ref={formRef} onSubmit={remember} className="mt-3 space-y-5">
      {/* Keeps Enter from submitting the form with a sale action by accident. */}
      <button type="submit" disabled aria-hidden="true" tabIndex={-1} className="hidden" />

      <div className="flex flex-wrap items-end gap-4 border border-charcoal/15 bg-mist p-4">
        <label className="text-xs text-charcoal/70">
          Sale price for checked items $
          <input type="text" inputMode="decimal" name="salePrice" placeholder="e.g. 20" className="mt-1 block w-32 border border-charcoal/30 bg-white px-2 py-2 text-sm" />
        </label>
        <button formAction={setShopSales} className={button}>Save sale on checked</button>
        <p className="basis-full text-xs text-charcoal/70">Leave the price empty and click Save sale on checked to end the sale on those items.</p>
      </div>

      <div className="space-y-3">
        {groups.map((g) => (
          <details key={g.garment} data-key={`g:${g.garment}`} className="border border-charcoal/15">
            <summary className="flex cursor-pointer items-baseline justify-between gap-3 px-4 py-3 font-display text-lg">
              <span>{g.garment}</span>
              <span className="text-sm font-normal text-charcoal/60">{count(g.brands.reduce((n, b) => n + b.items.length, 0))}</span>
            </summary>

            <div className="space-y-2 border-t border-charcoal/10 p-3">
              {g.brands.map((b) => (
                <details key={b.brand} data-key={`b:${g.garment}|${b.brand}`} className="border border-charcoal/10">
                  <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm font-medium">
                    <span className="flex items-center gap-3">
                      <input type="checkbox" aria-label={`Select all ${b.brand} items`} onChange={selectBrand} onClick={(e) => e.stopPropagation()} className="h-4 w-4" />
                      {b.brand}
                    </span>
                    <span className="text-sm font-normal text-charcoal/60">{count(b.items.length)}</span>
                  </summary>

                  <ul className="divide-y divide-charcoal/10 border-t border-charcoal/10 px-3 text-sm">
                    {b.items.map((item) => (
                      <li key={item.id} className="space-y-3 py-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <label className="flex items-center gap-3 font-medium">
                            <input type="checkbox" name="productId" value={item.id} className="h-4 w-4" />
                            <span>
                              {item.title}
                              {item.saleText && <span className="ml-2 text-xs font-medium text-red-700">{item.saleText}</span>}
                            </span>
                          </label>
                          <span className="text-charcoal/70">{item.sizes.map((s) => `${s.size} ${s.onHand}`).join(' · ')}</span>
                        </div>

                        <div className="flex flex-wrap gap-4 pl-7">
                          {item.sizes.map((s) => (
                            <label key={s.size} className="text-xs text-charcoal/70">
                              Move back {s.size} (on hand {s.onHand})
                              <input type="number" name={`back:${item.id}:${s.size}`} min={0} max={s.onHand} placeholder="0" className="mt-1 block w-24 border border-charcoal/30 bg-white px-2 py-2 text-sm" />
                            </label>
                          ))}
                        </div>
                        <input type="hidden" name={`key:${item.id}`} value={item.key} />
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </details>
        ))}
      </div>

      <div className="flex justify-end">
        <button formAction={moveBackToBlank} className={button}>Move back to blank</button>
      </div>
    </form>
  )
}
