import Link from 'next/link'
import { Clock, CalendarPlus } from 'lucide-react'

interface ServiceCardProps {
  service: { id: string; name: string; description: string | null; price: number; durationMin: number }
  businessSlug: string
}

export function ServiceCard({ service, businessSlug }: ServiceCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
      <p className="font-semibold text-gray-900">{service.name}</p>
      {service.description && <p className="text-sm text-gray-500 mt-1">{service.description}</p>}
      <div className="flex items-center gap-4 mt-3 text-sm text-gray-400">
        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{service.durationMin} min</span>
        <span className="font-semibold text-gray-700">${service.price.toLocaleString('es-MX')}</span>
      </div>
      <Link href={`/${businessSlug}/booking/${service.id}`}>
        <button
          className="mt-4 w-full flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          style={{ background: 'hsl(var(--brand-primary))' }}
        >
          <CalendarPlus className="h-4 w-4" /> Agendar
        </button>
      </Link>
    </div>
  )
}
