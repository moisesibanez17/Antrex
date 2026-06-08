'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle } from 'lucide-react'
import { useCart } from '@/hooks/use-cart'

export default function SuccessPage({ params }: { params: { businessSlug: string } }) {
  const { clearCart } = useCart()
  useEffect(() => { clearCart() }, [clearCart])

  return (
    <div className="max-w-md mx-auto text-center py-20">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="flex justify-center mb-6"
      >
        <CheckCircle className="h-20 w-20 text-green-500" />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">¡Listo!</h1>
        <p className="text-gray-500 text-sm mb-8">
          Tu reserva o pedido fue confirmado. Recibirás un correo de confirmación pronto.
        </p>
        <Link href={`/${params.businessSlug}`}>
          <button
            className="rounded-xl px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
            style={{ background: 'hsl(var(--brand-primary))' }}
          >
            Volver a la tienda
          </button>
        </Link>
      </motion.div>
    </div>
  )
}
