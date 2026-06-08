import { getOverviewKPIs, getDashboardBookings } from '@/lib/actions'
import { KpiCard } from '@/components/shared/kpi-card'
import { PageHeader } from '@/components/shared/page-header'
import { DollarSign, CalendarDays, Package, UserPlus } from 'lucide-react'

function getTodayStr() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString().split('T')[0]
}

export default async function DashboardPage() {
  const [kpis, bookings] = await Promise.all([
    getOverviewKPIs(),
    getDashboardBookings(getTodayStr()),
  ])

  const upcomingToday = bookings
    .filter((b) => new Date(b.startTime).toDateString() === new Date().toDateString())
    .slice(0, 5)

  return (
    <div>
      <PageHeader title="Overview" description="Resumen del día" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-8">
        <KpiCard title="Ventas hoy" value={`$${kpis.salesToday.toLocaleString('es-MX')}`} icon={DollarSign} />
        <KpiCard title="Citas hoy" value={kpis.appointmentsTodayCount} icon={CalendarDays} />
        <KpiCard title="Productos activos" value={kpis.activeProductsCount} icon={Package} />
        <KpiCard title="Clientes nuevos" value={kpis.newCustomersCount} icon={UserPlus} />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm max-w-lg">
        <p className="text-sm font-semibold text-gray-700 mb-4">Próximas citas hoy</p>
        {upcomingToday.length === 0 ? (
          <p className="text-sm text-gray-400">Sin citas para hoy.</p>
        ) : (
          <ul className="space-y-3">
            {upcomingToday.map((b) => (
              <li key={b.id} className="flex items-center justify-between text-sm">
                <span className="font-medium text-gray-800">
                  {new Date(b.startTime).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                  {' — '}
                  {b.customerProfile.name}
                </span>
                <span className="text-gray-400 text-xs">{b.service.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
