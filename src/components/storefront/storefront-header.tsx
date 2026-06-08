'use client'

import Link from 'next/link'
import { ShoppingCart } from 'lucide-react'
import { useCart } from '@/hooks/use-cart'

interface StorefrontHeaderProps {
  businessName: string
  businessSlug: string
  logoUrl: string | null
}

export function StorefrontHeader({ businessName, businessSlug, logoUrl }: StorefrontHeaderProps) {
  const { items } = useCart()
  const itemCount = items.reduce((acc, i) => acc + i.qty, 0)

  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
        <Link href={`/${businessSlug}`} className="flex items-center gap-2">
          {logoUrl && <img src={logoUrl} alt={businessName} className="h-8 w-8 object-contain rounded" />}
          <span className="font-semibold text-gray-900">{businessName}</span>
        </Link>
        <Link href={`/${businessSlug}/checkout`}>
          <button className="relative flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">
            <ShoppingCart className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-[hsl(var(--brand-primary))] text-white text-[10px] font-bold flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </button>
        </Link>
      </div>
    </header>
  )
}
