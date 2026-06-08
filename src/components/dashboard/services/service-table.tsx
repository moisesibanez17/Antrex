'use client'

import { useState, useTransition } from 'react'
import { Pencil, Trash2, Plus } from 'lucide-react'
import { deleteService, getDashboardServices } from '@/lib/actions'
import { ServiceForm } from './service-form'

type Service = { id: string; name: string; description: string | null; price: number; durationMin: number; isActive: boolean }

export function ServiceTable({ initialServices }: { initialServices: Service[] }) {
  const [services, setServices] = useState(initialServices)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Service | undefined>()
  const [, startTransition] = useTransition()

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteService(id)
      setServices((prev) => prev.filter((s) => s.id !== id))
    })
  }

  async function refresh() {
    const fresh = await getDashboardServices()
    setServices(fresh.map((s: any) => ({ ...s, price: Number(s.price) })))
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button
          onClick={() => { setEditing(undefined); setSheetOpen(true) }}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" /> Nuevo Servicio
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Nombre</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Duración</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Precio</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Estado</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {services.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{s.name}</td>
                <td className="px-4 py-3 text-gray-600">{s.durationMin} min</td>
                <td className="px-4 py-3 text-gray-600">${Number(s.price).toLocaleString('es-MX')}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${s.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {s.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => { setEditing(s); setSheetOpen(true) }} className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(s.id)} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {services.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">Sin servicios. Crea el primero.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <ServiceForm
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        service={editing ? { ...editing, price: Number(editing.price) } : undefined}
        onSuccess={refresh}
      />
    </div>
  )
}
