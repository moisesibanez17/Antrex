'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getAvailableTimes } from '@/lib/actions'
import { TimeSlots } from '@/components/storefront/booking-flow/time-slots'
import type { TimeSlot } from '@/types/tenant'

function formatDate(d: Date) {
  return d.toISOString().split('T')[0]
}

export default function BookingPage({ params }: { params: { businessSlug: string; serviceId: string } }) {
  const router = useRouter()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null)
  const [loadingSlots, setLoadingSlots] = useState(false)

  useEffect(() => {
    if (!selectedDate) return
    setLoadingSlots(true)
    setSelectedSlot(null)
    getAvailableTimes(params.businessSlug, params.serviceId, formatDate(selectedDate))
      .then(setSlots)
      .finally(() => setLoadingSlots(false))
  }, [selectedDate, params.businessSlug, params.serviceId])

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  function handleContinue() {
    if (!selectedDate || !selectedSlot) return
    const startISO = `${formatDate(selectedDate)}T${selectedSlot.startTime}:00`
    router.push(`/${params.businessSlug}/booking/${params.serviceId}/confirm?slot=${encodeURIComponent(startISO)}`)
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-6">Selecciona fecha y hora</h1>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-6 text-xs text-gray-400">
        <span className="h-6 w-6 rounded-full text-white flex items-center justify-center text-[11px] font-bold" style={{ background: 'hsl(var(--brand-primary))' }}>1</span>
        <div className="flex-1 h-px bg-gray-200" />
        <span className={`h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold border ${selectedSlot ? 'text-white border-0' : 'text-gray-300 border-gray-200'}`}
          style={selectedSlot ? { background: 'hsl(var(--brand-primary))' } : {}}>2</span>
      </div>

      {/* Calendar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => setCurrentMonth(new Date(year, month - 1))} className="rounded-lg p-1.5 hover:bg-gray-100">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold text-gray-700 capitalize">
            {currentMonth.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}
          </span>
          <button onClick={() => setCurrentMonth(new Date(year, month + 1))} className="rounded-lg p-1.5 hover:bg-gray-100">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 text-center text-xs text-gray-400 mb-2">
          {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, i) => <div key={i} className="py-1">{d}</div>)}
        </div>

        <div className="grid grid-cols-7 text-center gap-1">
          {Array.from({ length: firstDay }).map((_, i) => <div key={`e-${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = new Date(year, month, i + 1)
            const isPast = d < today
            const isSelected = selectedDate?.toDateString() === d.toDateString()
            return (
              <button key={i} disabled={isPast} onClick={() => setSelectedDate(d)}
                className={`h-9 w-9 mx-auto rounded-full text-sm transition-colors ${
                  isSelected ? 'text-white' : isPast ? 'text-gray-200 cursor-not-allowed' : 'hover:bg-gray-100 text-gray-700'
                }`}
                style={isSelected ? { background: 'hsl(var(--brand-primary))' } : {}}>
                {i + 1}
              </button>
            )
          })}
        </div>
      </div>

      {/* Time slots */}
      {selectedDate && (
        <div className="mb-6">
          <p className="text-sm font-medium text-gray-700 mb-3 capitalize">
            {selectedDate.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <TimeSlots slots={slots} selected={selectedSlot?.startTime ?? null} onSelect={setSelectedSlot} loading={loadingSlots} />
        </div>
      )}

      <button
        disabled={!selectedDate || !selectedSlot}
        onClick={handleContinue}
        className="w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-30 transition-opacity hover:opacity-90"
        style={{ background: 'hsl(var(--brand-primary))' }}
      >
        Continuar →
      </button>
    </div>
  )
}
