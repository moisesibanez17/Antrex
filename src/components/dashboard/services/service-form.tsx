'use client'

import { useTransition, useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createService, updateService } from '@/lib/actions'
import { 
  X, 
  Loader2, 
  Clock, 
  DollarSign, 
  Layers, 
  Settings, 
  Check, 
  AlertCircle,
  ToggleLeft,
  ToggleRight
} from 'lucide-react'

const schema = z.object({
  name: z.string().min(1, 'El nombre del servicio es requerido'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'El precio debe ser mayor o igual a 0'),
  durationMin: z.coerce.number().int().min(15, 'Mínimo 15 minutos de duración'),
  isActive: z.boolean().default(true),
})

type FormData = z.infer<typeof schema>

interface ServiceFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  service?: { 
    id: string; 
    name: string; 
    description: string | null; 
    price: number; 
    durationMin: number;
    isActive?: boolean;
  }
  onSuccess: () => void
}

export function ServiceForm({ open, onOpenChange, service, onSuccess }: ServiceFormProps) {
  const [pending, startTransition] = useTransition()
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'general' | 'pricing'>('general')

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: service
      ? { 
          name: service.name, 
          description: service.description ?? '', 
          price: service.price, 
          durationMin: service.durationMin,
          isActive: service.isActive ?? true 
        }
      : { 
          name: '', 
          description: '', 
          price: 0, 
          durationMin: 30,
          isActive: true 
        },
  })

  const watchIsActive = watch('isActive')
  const watchDuration = watch('durationMin')

  // Reset states when closed
  useEffect(() => {
    if (!open) {
      setErrorMsg(null)
      setActiveTab('general')
    }
  }, [open])

  // Watch for external service object updates when sheet is opened
  useEffect(() => {
    if (open && service) {
      setValue('name', service.name)
      setValue('description', service.description ?? '')
      setValue('price', service.price)
      setValue('durationMin', service.durationMin)
      setValue('isActive', service.isActive ?? true)
    } else if (open && !service) {
      reset({
        name: '',
        description: '',
        price: 0,
        durationMin: 30,
        isActive: true
      })
    }
  }, [open, service, setValue, reset])

  function onSubmit(data: FormData) {
    setErrorMsg(null)
    startTransition(async () => {
      try {
        if (service) {
          // Update can accept all fields including isActive
          await updateService(service.id, {
            name: data.name,
            description: data.description,
            price: data.price,
            durationMin: data.durationMin,
            isActive: data.isActive
          })
        } else {
          // Creation doesn't take isActive in actions.ts signature, it defaults to true
          await createService({
            name: data.name,
            description: data.description,
            price: data.price,
            durationMin: data.durationMin
          })
        }
        reset()
        onOpenChange(false)
        onSuccess()
      } catch (err: any) {
        console.error('Error submitting service form:', err)
        setErrorMsg(err.message || 'Error al guardar el servicio. Inténtalo de nuevo.')
      }
    })
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300 ease-out" 
        onClick={() => onOpenChange(false)} 
      />

      {/* Drawer Content */}
      <div className="relative w-full max-w-lg bg-white shadow-2xl flex flex-col h-full z-10 animate-slide-in border-l border-slate-100">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Settings className="h-5 w-5 text-indigo-600" />
              {service ? 'Editar Servicio' : 'Nuevo Servicio'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {service ? 'Actualiza la información del servicio seleccionado' : 'Añade un nuevo servicio agendable a tu negocio'}
            </p>
          </div>
          <button 
            onClick={() => onOpenChange(false)} 
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-100 px-6 bg-slate-50/20">
          <button 
            type="button"
            onClick={() => setActiveTab('general')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'general' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="h-4 w-4" />
            General
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab('pricing')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'pricing' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <DollarSign className="h-4 w-4" />
            Precio
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-6">
            {errorMsg && (
              <div className="p-4 bg-rose-50 border border-rose-100 text-rose-800 text-sm rounded-xl flex gap-2.5 items-start animate-fade-in">
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div>{errorMsg}</div>
              </div>
            )}

            {/* TAB: GENERAL */}
            {activeTab === 'general' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Nombre del Servicio *</label>
                  <input 
                    {...register('name')} 
                    placeholder="Ej. Sesión de Masaje Relajante"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400 bg-slate-50/30 hover:border-slate-300" 
                  />
                  {errors.name && <p className="text-xs text-rose-600 mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {errors.name.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Duración del Servicio *</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-sm">
                      <Clock className="h-4 w-4" />
                    </span>
                    <input 
                      type="number" 
                      {...register('durationMin')} 
                      placeholder="30"
                      className="w-full rounded-xl border border-slate-200 pl-11 pr-16 py-3.5 text-lg font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-white" 
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Minutos</span>
                  </div>
                  {errors.durationMin && <p className="text-xs text-rose-600 mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {errors.durationMin.message}</p>}

                  {/* Preset Durations */}
                  <div className="mt-3 flex items-center gap-2">
                    {[15, 30, 45, 60, 90, 120].map((mins) => (
                      <button 
                        key={mins}
                        type="button" 
                        onClick={() => setValue('durationMin', mins)}
                        className={`px-2.5 py-1 text-xs border rounded-lg transition-all ${
                          watchDuration === mins 
                            ? 'border-indigo-600 bg-indigo-50/50 text-indigo-600 font-bold'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        {mins} min
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Descripción</label>
                  <textarea 
                    {...register('description')} 
                    rows={4}
                    placeholder="Describe en qué consiste el servicio, materiales incluidos, preparación necesaria, etc..."
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-slate-50/30 hover:border-slate-300 resize-none" 
                  />
                </div>

                {service && (
                  <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="block text-sm font-semibold text-slate-800">Estado del Servicio</span>
                      <span className="text-xs text-slate-500">¿El servicio estará visible para agendar en la plataforma?</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setValue('isActive', !watchIsActive)}
                      className="text-slate-400 hover:text-indigo-600 transition-colors"
                    >
                      {watchIsActive ? (
                        <ToggleRight className="h-9 w-9 text-indigo-600" />
                      ) : (
                        <ToggleLeft className="h-9 w-9 text-slate-400" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB: PRICING */}
            {activeTab === 'pricing' && (
              <div className="bg-slate-50/40 border border-slate-100 p-5 rounded-2xl">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Precio del Servicio *</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-sm">$</span>
                  <input 
                    type="number" 
                    step="0.01" 
                    {...register('price')} 
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-200 pl-8 pr-16 py-3.5 text-lg font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-white" 
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">MXN</span>
                </div>
                {errors.price && <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {errors.price.message}</p>}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex gap-3 pt-6 border-t border-slate-100 bg-white">
            <button 
              type="submit" 
              disabled={pending} 
              className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white py-3 px-4 text-sm font-semibold shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  {service ? 'Actualizar Servicio' : 'Crear Servicio'}
                </>
              )}
            </button>
            <button 
              type="button" 
              onClick={() => onOpenChange(false)} 
              className="flex-1 rounded-xl border border-slate-200 text-slate-600 py-3 px-4 text-sm font-semibold hover:bg-slate-50 hover:text-slate-800 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
