'use client'

import { useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Trash2 } from 'lucide-react'
import { useCart } from '@/hooks/use-cart'
import { checkoutCart } from '@/lib/actions'

const schema = z.object({ email: z.string().email('Email inválido') })
type FormData = z.infer<typeof schema>

export default function CheckoutPage({ params }: { params: { businessSlug: string } }) {
  const { items, removeItem, total } = useCart()
  const [pending, startTransition] = useTransition()
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) })

  function onSubmit(data: FormData) {
    startTransition(async () => {
      const result = await checkoutCart({
        slug: params.businessSlug,
        items: items.map((i) => ({ productId: i.productId, quantity: i.qty })),
        customerEmail: data.email,
      })
      if (result.checkoutUrl) window.location.href = result.checkoutUrl
    })
  }

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <p className="text-gray-400 text-sm">Tu carrito está vacío.</p>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-6">Tu carrito</h1>

      <div className="space-y-3 mb-6">
        {items.map((item) => (
          <div key={item.productId} className="flex items-center justify-between bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div>
              <p className="font-medium text-sm text-gray-900">{item.name}</p>
              <p className="text-xs text-gray-400">{item.qty} × ${item.price.toLocaleString('es-MX')}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-sm text-gray-900">${(item.price * item.qty).toLocaleString('es-MX')}</span>
              <button onClick={() => removeItem(item.productId)} className="text-gray-300 hover:text-red-400 transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center font-bold text-lg text-gray-900 mb-6 px-1">
        <span>Total</span>
        <span>${total.toLocaleString('es-MX')}</span>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email de confirmación *</label>
          <input {...register('email')} type="email" placeholder="tu@email.com"
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--brand-primary))]" />
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
        </div>
        <button type="submit" disabled={pending}
          className="w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-50 hover:opacity-90 transition-opacity"
          style={{ background: 'hsl(var(--brand-primary))' }}>
          {pending ? 'Redirigiendo a pago...' : 'Proceder al pago →'}
        </button>
      </form>
    </div>
  )
}
