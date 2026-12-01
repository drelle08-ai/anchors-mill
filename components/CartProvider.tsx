'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getProduct } from '@/lib/products'

export type CartItem = {
  productId: string
  size: string
  personalization?: string
  quantity: number
}

type CartContextValue = {
  items: CartItem[]
  count: number
  subtotal: number
  ready: boolean
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void
  setQuantity: (key: string, quantity: number) => void
  removeItem: (key: string) => void
  clear: () => void
}

export const MAX_QUANTITY = 10
const STORAGE_KEY = 'anchors-mill-cart'

/** Same product + size + name is one cart line. */
export function itemKey(item: Pick<CartItem, 'productId' | 'size' | 'personalization'>) {
  return [item.productId, item.size, item.personalization ?? ''].join('|')
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [ready, setReady] = useState(false)

  // Load the saved cart once, dropping anything that no longer exists in lib/products.ts.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
      if (Array.isArray(saved)) {
        setItems(saved.filter((i: CartItem) => i && getProduct(i.productId) && i.quantity > 0))
      }
    } catch {
      // Ignore a corrupt saved cart.
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items, ready])

  const addItem = useCallback((item: Omit<CartItem, 'quantity'>, quantity = 1) => {
    setItems((current) => {
      const key = itemKey(item)
      const existing = current.find((i) => itemKey(i) === key)
      if (existing) {
        return current.map((i) => (itemKey(i) === key ? { ...i, quantity: Math.min(MAX_QUANTITY, i.quantity + quantity) } : i))
      }
      return [...current, { ...item, quantity: Math.min(MAX_QUANTITY, quantity) }]
    })
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) =>
      quantity <= 0
        ? current.filter((i) => itemKey(i) !== key)
        : current.map((i) => (itemKey(i) === key ? { ...i, quantity: Math.min(MAX_QUANTITY, quantity) } : i)),
    )
  }, [])

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((i) => itemKey(i) !== key))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo(() => {
    const count = items.reduce((sum, i) => sum + i.quantity, 0)
    const subtotal = items.reduce((sum, i) => sum + (getProduct(i.productId)?.price ?? 0) * i.quantity, 0)
    return { items, count, subtotal, ready, addItem, setQuantity, removeItem, clear }
  }, [items, ready, addItem, setQuantity, removeItem, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
