'use client'

import { useState, useTransition } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createBookingIntent } from '@/lib/actions'

const schema = z.object({
  name: z.string().min(2, 'Nombre requerido'),
  email: z.string().email('Email inválido'),
  phone: z.string().min(10, 'Teléfono requerido'),
})
type FormData = z.infer<typeof schema>

export default function BookingConfirmPage({ params }: { params: { businessSlug: string; serviceId: string } }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const slotISO = searchParams.get('slot') ?? ''
  const slotDate = slotISO ? new Date(slotISO) : null
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  function onSubmit(data: FormData) {
    if (!slotISO) return
    startTransition(async () => {
      try {
        const result = await createBookingIntent({
          slug: params.businessSlug,
          serviceId: params.serviceId,
          startTimeStr: slotISO,
          customerInfo: data,
        })
        router.push(`/${params.businessSlug}/checkout/success?bookingId=${result.bookingId}`)
      } catch (e: any) {
        if (e.message === 'SLOT_CONFLICT') {
          setError('Este horario ya no está disponible. Por favor elige otro.')
          router.back()
        } else {
          setError('Ocurrió un error. Intenta de nuevo.')
        }
      }
    })
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-6">Confirmar reserva</h1>

      {slotDate && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 shadow-sm">
          <p className="text-xs text-gray-400 mb-1">Fecha y hora</p>
          <p className="font-semibold text-gray-900 capitalize">
            {slotDate.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })},{' '}
            {slotDate.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo *</label>
          <input {...register('name')} placeholder="Juan García"
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--brand-primary))]" />
          {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
          <input {...register('email')} type="email" placeholder="juan@email.com"
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--brand-primary))]" />
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono *</label>
          <input {...register('phone')} type="tel" placeholder="33 1234 5678"
            className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--brand-primary))]" />
          {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>}
        </div>

        {error && <p className="text-sm text-red-500 bg-red-50 rounded-lg p-3">{error}</p>}

        <button type="submit" disabled={pending}
          className="w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-50 hover:opacity-90 transition-opacity"
          style={{ background: 'hsl(var(--brand-primary))' }}>
          {pending ? 'Procesando...' : 'Confirmar reserva →'}
        </button>
      </form>
    </div>
  )
}
