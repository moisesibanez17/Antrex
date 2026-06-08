'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AppointmentCard } from './appointment-card'

type Booking = {
  id: string
  startTime: Date
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
  service: { name: string }
  customerProfile: { name: string }
}

const HOURS = Array.from({ length: 13 }, (_, i) => i + 8)
const DAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

function getWeekDays(date: Date): Date[] {
  const start = new Date(date)
  start.setDate(date.getDate() - date.getDay())
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
}

export function WeekView({ bookings }: { bookings: Booking[] }) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const weekDays = getWeekDays(currentDate)

  function prevWeek() {
    const d = new Date(currentDate)
    d.setDate(d.getDate() - 7)
    setCurrentDate(d)
  }

  function nextWeek() {
    const d = new Date(currentDate)
    d.setDate(d.getDate() + 7)
    setCurrentDate(d)
  }

  function slotBookings(day: Date, hour: number) {
    return bookings.filter((b) => {
      const bt = new Date(b.startTime)
      return bt.toDateString() === day.toDateString() && bt.getHours() === hour
    })
  }

  const today = new Date().toDateString()

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <button onClick={prevWeek} className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-medium text-gray-700">
          {weekDays[0].toLocaleDateString('es-MX', { month: 'long', day: 'numeric' })} –{' '}
          {weekDays[6].toLocaleDateString('es-MX', { month: 'long', day: 'numeric', year: 'numeric' })}
        </span>
        <button onClick={nextWeek} className="rounded-lg border border-gray-200 p-1.5 hover:bg-gray-50">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="min-w-[700px]" style={{ display: 'grid', gridTemplateColumns: '56px repeat(7, 1fr)' }}>
          {/* Header */}
          <div className="border-b bg-gray-50 p-2" />
          {weekDays.map((d, i) => (
            <div key={i} className="border-b border-l bg-gray-50 p-2 text-center">
              <span className="block text-xs text-gray-500">{DAY_LABELS[d.getDay()]}</span>
              <span className={`text-base font-bold ${d.toDateString() === today ? 'text-indigo-600' : 'text-gray-800'}`}>
                {d.getDate()}
              </span>
            </div>
          ))}

          {/* Rows */}
          {HOURS.map((hour) => (
            <>
              <div key={`h-${hour}`} className="border-b p-2 text-right text-xs text-gray-400 pr-2 leading-none pt-3">
                {hour}:00
              </div>
              {weekDays.map((d, di) => {
                const items = slotBookings(d, hour)
                return (
                  <div key={`${hour}-${di}`} className="border-b border-l min-h-[52px] p-1 space-y-1">
                    {items.map((b) => (
                      <AppointmentCard
                        key={b.id}
                        customerName={b.customerProfile.name}
                        serviceName={b.service.name}
                        startTime={new Date(b.startTime)}
                        status={b.status}
                      />
                    ))}
                  </div>
                )
              })}
            </>
          ))}
        </div>
      </div>
    </div>
  )
}
