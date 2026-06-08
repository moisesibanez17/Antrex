import { getDashboardBookings } from '@/lib/actions'
import { PageHeader } from '@/components/shared/page-header'
import { WeekView } from '@/components/dashboard/calendar/week-view'

function getSundayOfWeek() {
  const d = new Date()
  d.setDate(d.getDate() - d.getDay())
  return d.toISOString().split('T')[0]
}

export default async function CalendarPage() {
  const bookings = await getDashboardBookings(getSundayOfWeek())
  return (
    <div>
      <PageHeader title="Calendario" description="Vista semanal de citas" />
      <WeekView bookings={bookings.map(b => ({ ...b, startTime: new Date(b.startTime) }))} />
    </div>
  )
}
