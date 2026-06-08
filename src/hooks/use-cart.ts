import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from '@/types/tenant'

interface CartStore {
  items: CartItem[]
  tenantSlug: string
  total: number
  addItem: (item: CartItem, slug: string) => 'added' | 'tenant_mismatch'
  removeItem: (productId: string) => void
  clearCart: () => void
}

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      tenantSlug: '',
      total: 0,

      addItem(item, slug) {
        const { tenantSlug, items } = get()
        if (tenantSlug && tenantSlug !== slug && items.length > 0) {
          return 'tenant_mismatch'
        }
        set((state) => {
          const existing = state.items.find((i) => i.productId === item.productId)
          const newItems = existing
            ? state.items.map((i) => i.productId === item.productId ? { ...i, qty: i.qty + 1 } : i)
            : [...state.items, { ...item, qty: 1 }]
          return {
            items: newItems,
            tenantSlug: slug,
            total: newItems.reduce((acc, i) => acc + i.price * i.qty, 0),
          }
        })
        return 'added'
      },

      removeItem(productId) {
        set((state) => {
          const newItems = state.items.filter((i) => i.productId !== productId)
          return {
            items: newItems,
            total: newItems.reduce((acc, i) => acc + i.price * i.qty, 0),
            tenantSlug: newItems.length === 0 ? '' : state.tenantSlug,
          }
        })
      },

      clearCart() {
        set({ items: [], tenantSlug: '', total: 0 })
      },
    }),
    { name: 'plataforma-cart' }
  )
)
