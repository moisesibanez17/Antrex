import { getDashboardServices } from '@/lib/actions'
import { PageHeader } from '@/components/shared/page-header'
import { ServiceTable } from '@/components/dashboard/services/service-table'

export default async function ServicesPage() {
  const services = await getDashboardServices()
  return (
    <div>
      <PageHeader title="Servicios" description="Servicios agendables de tu negocio" />
      <ServiceTable initialServices={services.map(s => ({ ...s, price: Number(s.price) }))} />
    </div>
  )
}
