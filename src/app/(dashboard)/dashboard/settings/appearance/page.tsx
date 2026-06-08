'use client'

import { useState, useTransition } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { updateAppearance } from '@/lib/actions'

export default function AppearancePage() {
  const [primaryColor, setPrimaryColor] = useState('220 90% 56%')
  const [accentColor, setAccentColor] = useState('262 83% 58%')
  const [saved, setSaved] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function save() {
    setErrorMsg(null)
    startTransition(async () => {
      try {
        await updateAppearance({ primaryColor, accentColor })
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      } catch (err: any) {
        console.error('Error saving appearance:', err)
        setErrorMsg(err.message || 'Error al guardar la apariencia. Por favor intenta de nuevo.')
      }
    })
  }

  return (
    <div className="max-w-md">
      <PageHeader title="Apariencia" description="Personaliza los colores de tu tienda pública" />

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-6">
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Color principal (HSL)</label>
          <p className="text-xs text-gray-400 mb-2">Ej: 220 90% 56% (azul) · 142 76% 36% (verde) · 346 77% 49% (rojo)</p>
          <div className="flex items-center gap-3">
            <input value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} placeholder="220 90% 56%"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <div className="h-10 w-10 rounded-lg border shrink-0 shadow-sm" style={{ background: `hsl(${primaryColor})` }} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Color de acento (HSL)</label>
          <div className="flex items-center gap-3">
            <input value={accentColor} onChange={e => setAccentColor(e.target.value)} placeholder="262 83% 58%"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <div className="h-10 w-10 rounded-lg border shrink-0 shadow-sm" style={{ background: `hsl(${accentColor})` }} />
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 p-4 bg-gray-50">
          <p className="text-xs text-gray-400 mb-2">Vista previa</p>
          <div className="rounded-lg p-4 text-center text-white text-sm font-semibold" style={{ background: `hsl(${primaryColor})` }}>
            Tu tienda aquí
          </div>
        </div>

        <button onClick={save} disabled={pending}
          className="w-full rounded-lg bg-indigo-600 text-white py-2.5 text-sm font-semibold hover:bg-indigo-500 disabled:opacity-50">
          {saved ? '✓ Guardado' : pending ? 'Guardando...' : 'Guardar apariencia'}
        </button>
      </div>
    </div>
  )
}
