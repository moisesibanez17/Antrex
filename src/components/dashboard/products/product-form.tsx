'use client'

import { useTransition, useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createProduct, updateProduct, getCategories, createCategory } from '@/lib/actions'
import { 
  X, 
  Loader2, 
  Sparkles, 
  Plus, 
  Tag, 
  DollarSign, 
  Layers, 
  Package, 
  Image as ImageIcon,
  Check,
  AlertCircle,
  ToggleLeft,
  ToggleRight
} from 'lucide-react'

const schema = z.object({
  name: z.string().min(1, 'El nombre del producto es requerido'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'El precio debe ser mayor o igual a 0'),
  stock: z.coerce.number().int().min(0, 'El stock debe ser un número entero mayor o igual a 0'),
  sku: z.string().optional(),
  categoryId: z.string().optional(),
  isActive: z.boolean().default(true),
})

type FormData = z.infer<typeof schema>

interface ProductFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product?: { 
    id: string; 
    name: string; 
    description: string | null; 
    price: number; 
    stock: number;
    sku?: string | null;
    categoryId?: string | null;
    images?: string[];
    isActive?: boolean;
  }
  onSuccess: () => void
}

const IMAGE_PRESETS = [
  {
    name: 'Cuidado Facial / Serum',
    url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400&auto=format&fit=crop&q=80',
  },
  {
    name: 'Bienestar / Suplementos',
    url: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=400&auto=format&fit=crop&q=80',
  },
  {
    name: 'Accesorios / Empaque',
    url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=400&auto=format&fit=crop&q=80',
  },
  {
    name: 'Genérico / Regalo',
    url: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=400&auto=format&fit=crop&q=80',
  }
]

export function ProductForm({ open, onOpenChange, product, onSuccess }: ProductFormProps) {
  const [pending, startTransition] = useTransition()
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'general' | 'pricing' | 'media'>('general')
  
  // Categories states
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [showNewCat, setShowNewCat] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [creatingCat, setCreatingCat] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string>('')

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: product
      ? { 
          name: product.name, 
          description: product.description ?? '', 
          price: product.price, 
          stock: product.stock,
          sku: product.sku ?? '',
          categoryId: product.categoryId ?? '',
          isActive: product.isActive ?? true,
        }
      : { 
          name: '', 
          description: '', 
          price: 0, 
          stock: 0,
          sku: '',
          categoryId: '',
          isActive: true,
        },
  })

  const watchIsActive = watch('isActive')
  const watchName = watch('name')

  // Fetch categories when opening
  useEffect(() => {
    if (open) {
      getCategories().then(setCategories)
      if (product?.images && product.images.length > 0) {
        setSelectedImage(product.images[0])
      } else {
        setSelectedImage('')
      }
    }
  }, [open, product])

  // Reset form when product changes or modal is closed
  useEffect(() => {
    if (!open) {
      setErrorMsg(null)
      setActiveTab('general')
      setShowNewCat(false)
      setNewCatName('')
    }
  }, [open])

  // Generate random SKU
  function handleGenerateSKU() {
    const randomSKU = 'PROD-' + Math.random().toString(36).substring(2, 8).toUpperCase()
    setValue('sku', randomSKU)
  }

  // Handle inline category creation
  async function handleAddCategory() {
    const name = newCatName.trim()
    if (!name) return
    setCreatingCat(true)
    try {
      const newCat = await createCategory(name)
      setCategories(prev => [...prev, newCat])
      setValue('categoryId', newCat.id)
      setNewCatName('')
      setShowNewCat(false)
    } catch (err: any) {
      console.error(err)
      setErrorMsg('No se pudo crear la categoría.')
    } finally {
      setCreatingCat(false)
    }
  }

  function onSubmit(data: FormData) {
    setErrorMsg(null)
    startTransition(async () => {
      try {
        const payload = {
          ...data,
          images: selectedImage ? [selectedImage] : [],
        }

        if (product) {
          await updateProduct(product.id, payload)
        } else {
          await createProduct(payload)
        }
        reset()
        onOpenChange(false)
        onSuccess()
      } catch (err: any) {
        console.error('Error submitting product form:', err)
        setErrorMsg(err.message || 'Error al guardar el producto. Inténtalo de nuevo.')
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
      
      {/* Drawer content */}
      <div className="relative w-full max-w-lg bg-white shadow-2xl flex flex-col h-full z-10 animate-slide-in border-l border-slate-100">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Package className="h-5 w-5 text-indigo-600" />
              {product ? 'Editar Producto' : 'Nuevo Producto'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {product ? 'Actualiza los datos del producto seleccionado' : 'Añade un nuevo producto físico a tu catálogo'}
            </p>
          </div>
          <button 
            onClick={() => onOpenChange(false)} 
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs navigation */}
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
            Precios e Inventario
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab('media')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'media' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ImageIcon className="h-4 w-4" />
            Imagen
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-6">
            {errorMsg && (
              <div className="p-4 bg-rose-50 border border-rose-100 text-rose-800 text-sm rounded-xl flex gap-2.5 items-start">
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div>{errorMsg}</div>
              </div>
            )}

            {/* TAB: GENERAL */}
            {activeTab === 'general' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Nombre del Producto *</label>
                  <input 
                    {...register('name')} 
                    placeholder="Ej. Serum de Ácido Hialurónico"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400 bg-slate-50/30 hover:border-slate-300" 
                  />
                  {errors.name && <p className="text-xs text-rose-600 mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {errors.name.message}</p>}
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">Categoría</label>
                    <button 
                      type="button"
                      onClick={() => setShowNewCat(!showNewCat)}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Plus className="h-3 w-3" /> {showNewCat ? 'Cancelar' : 'Nueva Categoría'}
                    </button>
                  </div>

                  {showNewCat ? (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Nombre de la categoría"
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white" 
                        />
                        <button 
                          type="button"
                          disabled={creatingCat}
                          onClick={handleAddCategory}
                          className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 text-xs font-bold flex items-center gap-1 disabled:opacity-50 transition-all"
                        >
                          {creatingCat ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Añadir'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <select 
                      {...register('categoryId')}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-slate-50/30 hover:border-slate-300"
                    >
                      <option value="">Ninguna categoría</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">SKU / Código de Barras</label>
                    <button 
                      type="button"
                      onClick={handleGenerateSKU}
                      className="text-xs text-slate-500 hover:text-indigo-600 font-medium flex items-center gap-1 transition-colors"
                    >
                      <Sparkles className="h-3 w-3" /> Auto-generar
                    </button>
                  </div>
                  <input 
                    {...register('sku')} 
                    placeholder="Ej. AW-SKU-1002"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-slate-50/30 hover:border-slate-300" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Descripción</label>
                  <textarea 
                    {...register('description')} 
                    rows={4}
                    placeholder="Ingresa una descripción detallada que convenza a tus clientes..."
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-slate-50/30 hover:border-slate-300 resize-none" 
                  />
                </div>

                <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="block text-sm font-semibold text-slate-800">Estado del Producto</span>
                    <span className="text-xs text-slate-500">¿El producto estará visible inmediatamente en la tienda?</span>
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
              </div>
            )}

            {/* TAB: PRICING */}
            {activeTab === 'pricing' && (
              <div className="grid grid-cols-1 gap-5">
                <div className="bg-slate-50/40 border border-slate-100 p-5 rounded-2xl">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Precio de venta *</label>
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

                <div className="bg-slate-50/40 border border-slate-100 p-5 rounded-2xl">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Inventario / Stock disponible *</label>
                  <div className="relative">
                    <input 
                      type="number" 
                      {...register('stock')} 
                      placeholder="0"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-lg font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-white" 
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Unidades</span>
                  </div>
                  {errors.stock && <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {errors.stock.message}</p>}
                  
                  <div className="mt-3 flex items-center gap-2">
                    <button 
                      type="button" 
                      onClick={() => setValue('stock', 10)}
                      className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
                    >
                      10 u.
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setValue('stock', 50)}
                      className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
                    >
                      50 u.
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setValue('stock', 100)}
                      className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
                    >
                      100 u.
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: MEDIA */}
            {activeTab === 'media' && (
              <div className="space-y-5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">Mockup de Producto</label>
                
                {/* Image Preview */}
                {selectedImage ? (
                  <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-50 group">
                    <img 
                      src={selectedImage} 
                      alt="Preview del producto" 
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedImage('')}
                      className="absolute top-3 right-3 bg-slate-900/60 hover:bg-slate-900/80 text-white rounded-full p-1.5 transition-colors backdrop-blur-sm"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="aspect-video rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center p-6 text-center bg-slate-50/50">
                    <ImageIcon className="h-10 w-10 text-slate-300 mb-2" />
                    <span className="text-sm font-semibold text-slate-700">Sin imagen seleccionada</span>
                    <span className="text-xs text-slate-400 mt-1">Elige uno de nuestros presets a continuación</span>
                  </div>
                )}

                {/* Presets Grid */}
                <div>
                  <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Imágenes de Demostración</span>
                  <div className="grid grid-cols-2 gap-3">
                    {IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setSelectedImage(preset.url)}
                        className={`relative rounded-xl overflow-hidden aspect-video border text-left group transition-all ${
                          selectedImage === preset.url 
                            ? 'border-indigo-600 ring-2 ring-indigo-500/20' 
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <img 
                          src={preset.url} 
                          alt={preset.name} 
                          className="w-full h-full object-cover transition-transform group-hover:scale-105"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/80 via-slate-900/30 to-transparent p-2">
                          <span className="text-[10px] font-bold text-white block truncate">{preset.name}</span>
                        </div>
                        {selectedImage === preset.url && (
                          <div className="absolute top-2 right-2 bg-indigo-600 text-white rounded-full p-1">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom URL Option */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">O introduce una URL personalizada</label>
                  <input 
                    type="url" 
                    value={selectedImage}
                    onChange={(e) => setSelectedImage(e.target.value)}
                    placeholder="https://ejemplo.com/mi-imagen.png"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-slate-50/30 hover:border-slate-300" 
                  />
                </div>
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
                  {product ? 'Actualizar Producto' : 'Crear Producto'}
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
