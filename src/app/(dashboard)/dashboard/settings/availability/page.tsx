'use client'

import { useState, useTransition } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { updateBusinessHours } from '@/lib/actions'

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

interface DaySlot { enabled: boolean; startTime: string; endTime: string }

const DEFAULT: DaySlot[] = DAYS.map((_, i) => ({
  enabled: i >= 1 && i <= 6,
  startTime: '09:00',
  endTime: '18:00',
}))

export default function AvailabilityPage() {
  const [slots, setSlots] = useState<DaySlot[]>(DEFAULT)
  const [saved, setSaved] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function toggle(i: number) {
    setSlots(prev => prev.map((s, j) => j === i ? { ...s, enabled: !s.enabled } : s))
  }

  function setTime(i: number, field: 'startTime' | 'endTime', val: string) {
    setSlots(prev => prev.map((s, j) => j === i ? { ...s, [field]: val } : s))
  }

  function save() {
    setErrorMsg(null)
    startTransition(async () => {
      try {
        await updateBusinessHours(
          slots.map((s, i) => ({ dayOfWeek: i, ...s })).filter(s => s.enabled)
        )
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      } catch (err: any) {
        console.error('Error saving availability:', err)
        setErrorMsg(err.message || 'Error al guardar el horario. Por favor intenta de nuevo.')
      }
    })
  }

  return (
    <div className="max-w-xl">
      <PageHeader title="Horario de atención" description="Define cuándo recibes citas" />
      
      {errorMsg && (
        <div className="p-3 mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4 mb-6">
        {DAYS.map((day, i) => (
          <div key={i} className="flex items-center gap-4">
            <label className="flex items-center gap-2 w-28 cursor-pointer select-none">
              <input type="checkbox" checked={slots[i].enabled} onChange={() => toggle(i)} className="h-4 w-4 rounded text-indigo-600" />
              <span className="text-sm font-medium text-gray-700">{day}</span>
            </label>
            {slots[i].enabled ? (
              <div className="flex items-center gap-2">
                <input type="time" value={slots[i].startTime} onChange={e => setTime(i, 'startTime', e.target.value)}
                  className="w-28 rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                <span className="text-gray-400 text-sm">→</span>
                <input type="time" value={slots[i].endTime} onChange={e => setTime(i, 'endTime', e.target.value)}
                  className="w-28 rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            ) : (
              <span className="text-sm text-gray-400">Cerrado</span>
            )}
          </div>
        ))}
      </div>
      <button onClick={save} disabled={pending}
        className="rounded-lg bg-indigo-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-indigo-500 disabled:opacity-50">
        {saved ? '✓ Guardado' : pending ? 'Guardando...' : 'Guardar horario'}
      </button>
    </div>
  )
}
