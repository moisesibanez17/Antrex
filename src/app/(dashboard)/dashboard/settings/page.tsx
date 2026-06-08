import Link from 'next/link'
import { PageHeader } from '@/components/shared/page-header'
import { Palette, Clock, CreditCard } from 'lucide-react'

const SECTIONS = [
  { label: 'Apariencia', description: 'Colores y logo de tu tienda', href: '/dashboard/settings/appearance', icon: Palette },
  { label: 'Horario', description: 'Días y horas de atención', href: '/dashboard/settings/availability', icon: Clock },
  { label: 'Pagos', description: 'Configurar Stripe Connect', href: '/dashboard/settings/payments', icon: CreditCard },
]

export default function SettingsPage() {
  return (
    <div>
      <PageHeader title="Ajustes" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl">
        {SECTIONS.map((s) => (
          <Link key={s.href} href={s.href}>
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow cursor-pointer h-full">
              <s.icon className="h-5 w-5 text-gray-400 mb-3" />
              <p className="font-semibold text-sm text-gray-900">{s.label}</p>
              <p className="text-xs text-gray-400 mt-1">{s.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
