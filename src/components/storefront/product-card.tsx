'use client'

import { useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { useCart } from '@/hooks/use-cart'
import type { CartItem } from '@/types/tenant'

interface ProductCardProps {
  product: { id: string; name: string; description: string | null; price: number; images: string[] }
  businessSlug: string
  onTenantMismatch: () => void
}

export function ProductCard({ product, businessSlug, onTenantMismatch }: ProductCardProps) {
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)

  function handleAdd() {
    const item: CartItem = {
      productId: product.id,
      name: product.name,
      price: product.price,
      qty: 1,
      image: product.images[0] ?? null,
    }
    const result = addItem(item, businessSlug)
    if (result === 'tenant_mismatch') { onTenantMismatch(); return }
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <div className="aspect-square bg-gray-100 flex items-center justify-center">
        {product.images[0]
          ? <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
          : <span className="text-gray-300 text-xs">Sin imagen</span>
        }
      </div>
      <div className="p-4">
        <p className="font-semibold text-sm text-gray-900">{product.name}</p>
        {product.description && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{product.description}</p>}
        <p className="text-base font-bold text-gray-900 mt-2">${product.price.toLocaleString('es-MX')}</p>
        <button
          onClick={handleAdd}
          className="mt-3 w-full flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          style={{ background: 'hsl(var(--brand-primary))' }}
        >
          <ShoppingCart className="h-4 w-4" />
          {added ? '¡Agregado!' : 'Agregar'}
        </button>
      </div>
    </div>
  )
}
