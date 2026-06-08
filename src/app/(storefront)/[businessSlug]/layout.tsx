import { CSSProperties } from 'react'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { StorefrontHeader } from '@/components/storefront/storefront-header'

export default async function StorefrontLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: { businessSlug: string }
}) {
  const business = await prisma.business.findUnique({ where: { slug: params.businessSlug } })
  if (!business) notFound()

  const themeVars = {
    '--brand-primary': business.primaryColor,
    '--brand-accent': business.accentColor,
  } as CSSProperties

  return (
    <div style={themeVars} className="min-h-screen bg-white">
      <StorefrontHeader
        businessName={business.name}
        businessSlug={business.slug}
        logoUrl={business.logoUrl}
      />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  )
}
