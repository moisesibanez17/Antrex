'use client'

import type { TimeSlot } from '@/types/tenant'

interface TimeSlotsProps {
  slots: TimeSlot[]
  selected: string | null
  onSelect: (slot: TimeSlot) => void
  loading?: boolean
}

export function TimeSlots({ slots, selected, onSelect, loading }: TimeSlotsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-10 rounded-lg bg-gray-100 animate-pulse" />
        ))}
      </div>
    )
  }

  if (slots.length === 0) {
    return (
      <p className="text-sm text-gray-400 text-center py-6">
        Sin horarios para este día. Prueba otra fecha.
      </p>
    )
  }

  return (
    <div className="grid grid-cols-4 gap-2">
      {slots.map((slot) => {
        const isSelected = selected === slot.startTime
        return (
          <button
            key={slot.startTime}
            onClick={() => onSelect(slot)}
            className={`h-10 rounded-lg border text-sm font-medium transition-colors ${
              isSelected
                ? 'border-[hsl(var(--brand-primary))] text-white'
                : 'border-gray-200 text-gray-700 hover:border-[hsl(var(--brand-primary))] hover:text-[hsl(var(--brand-primary))]'
            }`}
            style={isSelected ? { background: 'hsl(var(--brand-primary))' } : {}}
          >
            {slot.startTime}
          </button>
        )
      })}
    </div>
  )
}
