'use client'

import { useState, useEffect } from 'react'
import { getStoreCatalog } from '@/lib/actions'
import { ProductCard } from '@/components/storefront/product-card'
import { ServiceCard } from '@/components/storefront/service-card'
import { useCart } from '@/hooks/use-cart'

export default function StorefrontPage({ params }: { params: { businessSlug: string } }) {
  const [catalog, setCatalog] = useState<any>(null)
  const [mismatch, setMismatch] = useState(false)
  const { clearCart } = useCart()

  useEffect(() => {
    getStoreCatalog(params.businessSlug).then(setCatalog)
  }, [params.businessSlug])

  if (!catalog) {
    return <div className="flex items-center justify-center py-20 text-gray-400 text-sm">Cargando...</div>
  }

  return (
    <div>
      {/* Hero */}
      <div className="rounded-2xl p-10 mb-10 text-center" style={{ background: 'hsl(var(--brand-primary))' }}>
        <h1 className="text-3xl font-bold text-white">{catalog.business.name}</h1>
        <p className="mt-2 text-white/70 text-sm">Bienvenido a nuestra tienda</p>
      </div>

      {/* Products */}
      {catalog.products.length > 0 && (
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Productos</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {catalog.products.map((p: any) => (
              <ProductCard
                key={p.id}
                product={{ ...p, price: Number(p.price) }}
                businessSlug={params.businessSlug}
                onTenantMismatch={() => setMismatch(true)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Services */}
      {catalog.services.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Servicios</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {catalog.services.map((s: any) => (
              <ServiceCard key={s.id} service={{ ...s, price: Number(s.price) }} businessSlug={params.businessSlug} />
            ))}
          </div>
        </section>
      )}

      {/* Tenant mismatch modal */}
      {mismatch && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="font-semibold text-gray-900 mb-1">¿Vaciar carrito anterior?</h3>
            <p className="text-sm text-gray-500 mb-4">Tienes productos de otra tienda en tu carrito.</p>
            <div className="flex gap-2">
              <button onClick={() => { clearCart(); setMismatch(false) }}
                className="flex-1 rounded-lg bg-red-500 text-white py-2 text-sm font-medium hover:bg-red-400">
                Vaciar y continuar
              </button>
              <button onClick={() => setMismatch(false)}
                className="flex-1 rounded-lg border border-gray-200 text-gray-700 py-2 text-sm font-medium hover:bg-gray-50">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
