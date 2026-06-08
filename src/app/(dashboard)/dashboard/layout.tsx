import React from 'react';
import Link from 'next/link';
import { OrganizationSwitcher, UserButton } from '@clerk/nextjs';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { prisma } from '@/lib/db';
import { redirect } from 'next/navigation';
import { OrgWatcher } from '@/components/dashboard/org-watcher';
import { OrgActivator } from '@/components/dashboard/org-activator';
import { 
  BarChart3, 
  ShoppingBag, 
  CalendarRange, 
  CalendarDays, 
  Receipt, 
  Settings, 
  Building2,
  ExternalLink
} from 'lucide-react';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { orgId: rawOrgId, userId, sessionClaims } = auth();
  const orgId = rawOrgId ?? (sessionClaims as any)?.o?.id ?? null;
  console.log('=== DASHBOARD LAYOUT AUTH CONTEXT ===', { orgId, userId });

  if (!userId) {
    redirect('/sign-in');
  }

  // Fetch business metadata if an organization is currently active
  let business = null;
  if (orgId) {
    business = await prisma.business.findUnique({
      where: { id: orgId },
    });

    if (!business) {
      try {
        const org = await clerkClient.organizations.getOrganization({ organizationId: orgId });
        
        business = await prisma.$transaction(async (tx: any) => {
          const biz = await tx.business.create({
            data: {
              id: org.id,
              name: org.name,
              slug: org.slug || `org-${org.id}`,
            },
          });
          
          // Seed default availability (Mon-Sat 9:00 - 18:00)
          const days = [1, 2, 3, 4, 5, 6];
          await tx.availability.createMany({
            data: days.map((day) => ({
              businessId: biz.id,
              dayOfWeek: day,
              startTime: '09:00',
              endTime: '18:00',
            })),
          });

          return biz;
        });
        console.log(`[Auto-heal] Created business and availability in database for Clerk org: ${org.name} (${org.id})`);
      } catch (err) {
        console.error('[Auto-heal] Failed to auto-create business from Clerk organization:', err);
      }
    }
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <OrgWatcher serverOrgId={orgId || null} />
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed inset-y-0 left-0 z-40">
        {/* Brand Header */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-800 bg-slate-950">
          <div className="h-8 w-8 rounded bg-indigo-600 flex items-center justify-center font-bold text-lg text-white">
            <Building2 className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-sm tracking-wide text-slate-100">Portal Admin</span>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 px-4 py-6 space-y-7 overflow-y-auto">
          {/* Main Group */}
          <div>
            <span className="text-[10px] uppercase text-slate-500 font-bold tracking-wider px-2">
              General
            </span>
            <ul className="mt-3 space-y-1">
              <li>
                <Link
                  href="/dashboard"
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 text-slate-300 hover:text-white transition group"
                >
                  <BarChart3 className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-350 transition-colors" />
                  Overview
                </Link>
              </li>
            </ul>
          </div>

          {/* Catalog Group */}
          <div>
            <span className="text-[10px] uppercase text-slate-500 font-bold tracking-wider px-2">
              Catálogo
            </span>
            <ul className="mt-3 space-y-1">
              <li>
                <Link
                  href="/dashboard/products"
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 text-slate-300 hover:text-white transition group"
                >
                  <ShoppingBag className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-350 transition-colors" />
                  Productos
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/services"
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 text-slate-300 hover:text-white transition group"
                >
                  <CalendarRange className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-350 transition-colors" />
                  Servicios
                </Link>
              </li>
            </ul>
          </div>

          {/* Booking / Agenda Group */}
          <div>
            <span className="text-[10px] uppercase text-slate-500 font-bold tracking-wider px-2">
              Agenda
            </span>
            <ul className="mt-3 space-y-1">
              <li>
                <Link
                  href="/dashboard/calendar"
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 text-slate-300 hover:text-white transition group"
                >
                  <CalendarDays className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-350 transition-colors" />
                  Calendario
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/appointments"
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 text-slate-300 hover:text-white transition group"
                >
                  <Receipt className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-350 transition-colors" />
                  Citas / Ventas
                </Link>
              </li>
            </ul>
          </div>

          {/* Settings Group */}
          <div>
            <span className="text-[10px] uppercase text-slate-500 font-bold tracking-wider px-2">
              Negocio
            </span>
            <ul className="mt-3 space-y-1">
              <li>
                <Link
                  href="/dashboard/settings"
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 text-slate-300 hover:text-white transition group"
                >
                  <Settings className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-slate-350 transition-colors" />
                  Ajustes
                </Link>
              </li>
            </ul>
          </div>
        </nav>

        {/* View Storefront Link */}
        {business && (
          <div className="p-4 border-t border-slate-800 bg-slate-950/50">
            <a
              href={`/${business.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow-sm transition group"
            >
              <span>Ver tienda</span>
              <ExternalLink className="h-3.5 w-3.5 text-indigo-200 group-hover:text-white transition-colors" />
            </a>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 pl-64 flex flex-col">
        {/* Top Navbar */}
        <header className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-8 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            {/* Organization switcher handles switching tenants directly */}
            <OrganizationSwitcher
              afterCreateOrganizationUrl="/dashboard"
              afterLeaveOrganizationUrl="/dashboard"
              afterSelectOrganizationUrl="/dashboard"
              appearance={{
                elements: {
                  rootBox: 'border border-gray-200 rounded-lg shadow-sm px-2 py-1',
                },
              }}
            />
          </div>
          <div className="flex items-center gap-4">
            <UserButton />
          </div>
        </header>

        {/* Inner Content */}
        <main className="flex-1 p-8">
          {orgId ? children : <OrgActivator />}
        </main>
      </div>
    </div>
  );
}
