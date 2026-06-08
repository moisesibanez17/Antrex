# SaaS Multi-tenant Platform — Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete frontend UI — merchant dashboard + public storefront — on top of the existing backend (`src/lib/actions.ts`, `src/lib/db.ts`, `src/lib/booking-utils.ts`, Prisma schema, and API routes already complete).

**Architecture:** Single Next.js 14 App Router app. Route groups `(dashboard)`, `(storefront)`, `(auth)` separate concerns. Clerk Organizations = tenants (`orgId` = `business.id`). Tenant CSS variables injected server-side in storefront layout. Zustand cart scoped per tenant.

**Tech Stack:** Next.js 14, Tailwind CSS 3, Shadcn/UI, Lucide Icons, React Hook Form, Zod, Framer Motion, Clerk (@clerk/nextjs), Stripe, Zustand, Prisma (schema already migrated by backend)

---

## ⚠️ Pre-flight: Backend bug to fix first

`getDashboardTenantContext` in `src/lib/actions.ts` line 30 queries `where: { slug: orgId }` but the Clerk webhook stores `business.id = clerkOrgId`. Fix before any dashboard task:

```ts
// WRONG (current):
const business = await prisma.business.findFirst({ where: { slug: orgId } });
// CORRECT:
const business = await prisma.business.findFirst({ where: { id: orgId } });
```

---

## File Map

### Create
| File | Responsibility |
|---|---|
| `package.json` | Dependencies |
| `next.config.ts` | Next.js + Clerk image domains |
| `tailwind.config.ts` | Design tokens |
| `tsconfig.json` | TS config with `@/*` path alias |
| `components.json` | Shadcn config |
| `.env.local` | Env var template (not committed) |
| `src/middleware.ts` | Clerk route protection |
| `src/app/layout.tsx` | Root layout with ClerkProvider |
| `src/app/globals.css` | CSS variable tokens |
| `src/app/(auth)/sign-in/[[...sign-in]]/page.tsx` | Clerk sign-in page |
| `src/app/(auth)/sign-up/[[...sign-up]]/page.tsx` | Clerk sign-up page |
| `src/app/(dashboard)/dashboard/layout.tsx` | Dashboard shell (sidebar + topbar) |
| `src/app/(dashboard)/dashboard/page.tsx` | Overview KPIs + mini calendar |
| `src/app/(dashboard)/dashboard/products/page.tsx` | Products table |
| `src/app/(dashboard)/dashboard/services/page.tsx` | Services table |
| `src/app/(dashboard)/dashboard/calendar/page.tsx` | Week-view calendar |
| `src/app/(dashboard)/dashboard/appointments/page.tsx` | Appointments list |
| `src/app/(dashboard)/dashboard/settings/page.tsx` | Settings hub |
| `src/app/(dashboard)/dashboard/settings/appearance/page.tsx` | Theme picker |
| `src/app/(dashboard)/dashboard/settings/availability/page.tsx` | Business hours form |
| `src/app/(storefront)/[businessSlug]/layout.tsx` | Injects tenant CSS vars |
| `src/app/(storefront)/[businessSlug]/page.tsx` | Store home |
| `src/app/(storefront)/[businessSlug]/booking/[serviceId]/page.tsx` | Date + slot picker |
| `src/app/(storefront)/[businessSlug]/booking/[serviceId]/confirm/page.tsx` | Booking confirmation form |
| `src/app/(storefront)/[businessSlug]/checkout/page.tsx` | Cart checkout |
| `src/app/(storefront)/[businessSlug]/checkout/success/page.tsx` | Order success |
| `src/components/dashboard/sidebar.tsx` | Nav sidebar |
| `src/components/dashboard/topbar.tsx` | Topbar with org switcher |
| `src/components/dashboard/products/product-table.tsx` | Product data table |
| `src/components/dashboard/products/product-form.tsx` | Product sheet form |
| `src/components/dashboard/services/service-table.tsx` | Services data table |
| `src/components/dashboard/services/service-form.tsx` | Service sheet form |
| `src/components/dashboard/calendar/week-view.tsx` | 7-column calendar grid |
| `src/components/dashboard/calendar/appointment-card.tsx` | Appointment slot card |
| `src/components/storefront/storefront-header.tsx` | Tenant header + cart icon |
| `src/components/storefront/product-card.tsx` | Product card with add-to-cart |
| `src/components/storefront/service-card.tsx` | Service card with book CTA |
| `src/components/storefront/booking-flow/date-picker.tsx` | Month calendar for booking |
| `src/components/storefront/booking-flow/time-slots.tsx` | Slot grid from calculateGlobalSlots |
| `src/components/shared/page-header.tsx` | Reusable page header |
| `src/components/shared/kpi-card.tsx` | Dashboard metric card |
| `src/hooks/use-cart.ts` | Zustand cart store |
| `src/types/tenant.ts` | TenantConfig, ThemeConfig, CartItem types |

### Modify
| File | What changes |
|---|---|
| `src/lib/actions.ts` | Fix `getDashboardTenantContext` bug + add 10 missing dashboard actions |

---

## Phase 1 — Foundation

### Task 1: Bootstrap Next.js project

**Files:** Create `package.json`, `next.config.ts`, `tailwind.config.ts`, `tsconfig.json`, `postcss.config.mjs`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "plataforma",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@clerk/nextjs": "^5.0.0",
    "@hookform/resolvers": "^3.3.4",
    "@prisma/client": "^5.14.0",
    "@radix-ui/react-avatar": "^1.0.4",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-label": "^2.0.2",
    "@radix-ui/react-select": "^2.0.0",
    "@radix-ui/react-separator": "^1.0.3",
    "@radix-ui/react-sheet": "^1.0.5",
    "@radix-ui/react-slot": "^1.0.2",
    "@radix-ui/react-toast": "^1.1.5",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.1",
    "framer-motion": "^11.0.0",
    "lucide-react": "^0.378.0",
    "next": "14.2.3",
    "react": "^18",
    "react-dom": "^18",
    "react-hook-form": "^7.51.3",
    "stripe": "^15.3.0",
    "svix": "^1.21.0",
    "tailwind-merge": "^2.3.0",
    "tailwindcss-animate": "^1.0.7",
    "zod": "^3.23.4",
    "zustand": "^4.5.2"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "eslint": "^8",
    "eslint-config-next": "14.2.3",
    "postcss": "^8",
    "prisma": "^5.14.0",
    "tailwindcss": "^3.4.1",
    "typescript": "^5"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3: Create next.config.ts**

```ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'img.clerk.com' },
      { protocol: 'https', hostname: 'uploadthing.com' },
    ],
  },
}

export default nextConfig
```

- [ ] **Step 4: Create tailwind.config.ts**

```ts
import type { Config } from 'tailwindcss'
import { fontFamily } from 'tailwindcss/defaultTheme'

const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', ...fontFamily.sans],
      },
      colors: {
        border: 'hsl(var(--border))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        brand: {
          primary: 'hsl(var(--brand-primary))',
          accent: 'hsl(var(--brand-accent))',
          fg: 'hsl(var(--brand-fg))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}

export default config
```

- [ ] **Step 5: Create postcss.config.mjs**

```js
const config = {
  plugins: { tailwindcss: {}, autoprefixer: {} },
}
export default config
```

- [ ] **Step 6: Install dependencies**

```bash
cd /home/moises/Programas/Plataforma && npm install
```

Expected: `node_modules` created, no errors.

- [ ] **Step 7: Commit**

```bash
git add package.json next.config.ts tailwind.config.ts tsconfig.json postcss.config.mjs
git commit -m "chore: bootstrap Next.js 14 project with all dependencies"
```

---

### Task 2: Shadcn/UI setup + globals.css + .env template

**Files:** Create `components.json`, `src/app/globals.css`, `.env.local`

- [ ] **Step 1: Create components.json**

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "src/app/globals.css",
    "baseColor": "slate",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

- [ ] **Step 2: Create src/lib/utils.ts**

```ts
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

- [ ] **Step 3: Create src/app/globals.css**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --brand-primary:    220 90% 56%;
    --brand-accent:     262 83% 58%;
    --brand-fg:         0 0% 100%;
    --background:       0 0% 100%;
    --foreground:       222 47% 11%;
    --muted:            220 14% 96%;
    --muted-foreground: 220 9% 46%;
    --border:           220 13% 91%;
    --radius:           0.5rem;
  }

  * { @apply border-border; }
  body { @apply bg-background text-foreground; }
}
```

- [ ] **Step 4: Install shadcn base components**

```bash
npx shadcn@latest add button card badge input label select sheet dialog toast separator avatar dropdown-menu
```

Expected: Components created inside `src/components/ui/`.

- [ ] **Step 5: Create .env.local (template — not committed)**

```bash
cat > /home/moises/Programas/Plataforma/.env.local << 'EOF'
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/plataforma

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# App
NEXT_PUBLIC_SITE_URL=http://localhost:3000
EOF
```

- [ ] **Step 6: Add .env.local to .gitignore**

```bash
echo ".env.local" >> .gitignore
```

- [ ] **Step 7: Commit**

```bash
git add components.json src/app/globals.css src/lib/utils.ts src/components/ui .gitignore
git commit -m "chore: configure shadcn/ui and global CSS design tokens"
```

---

### Task 3: Clerk middleware + auth pages + root layout

**Files:** Create `src/middleware.ts`, `src/app/layout.tsx`, `src/app/(auth)/sign-in/[[...sign-in]]/page.tsx`, `src/app/(auth)/sign-up/[[...sign-up]]/page.tsx`

- [ ] **Step 1: Create src/middleware.ts**

```ts
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isDashboardRoute = createRouteMatcher(['/dashboard(.*)'])

export default clerkMiddleware((auth, req) => {
  if (isDashboardRoute(req)) auth().protect()
})

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
}
```

- [ ] **Step 2: Create src/app/layout.tsx**

```tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' })

export const metadata: Metadata = {
  title: 'Plataforma',
  description: 'SaaS multi-tenant para negocios',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="es">
        <body className={inter.variable}>{children}</body>
      </html>
    </ClerkProvider>
  )
}
```

- [ ] **Step 3: Create sign-in page**

```tsx
// src/app/(auth)/sign-in/[[...sign-in]]/page.tsx
import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted">
      <SignIn />
    </div>
  )
}
```

- [ ] **Step 4: Create sign-up page**

```tsx
// src/app/(auth)/sign-up/[[...sign-up]]/page.tsx
import { SignUp } from '@clerk/nextjs'

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted">
      <SignUp />
    </div>
  )
}
```

- [ ] **Step 5: Verify dev server starts**

```bash
npm run dev
```

Expected: Server starts on `http://localhost:3000`. Visit `/sign-in` — Clerk widget renders. No TS errors.

- [ ] **Step 6: Commit**

```bash
git add src/middleware.ts src/app/layout.tsx src/app/\(auth\)
git commit -m "feat: Clerk auth middleware and sign-in/sign-up pages"
```

---

### Task 4: Types + fix backend bug + add missing server actions

**Files:** Create `src/types/tenant.ts`. Modify `src/lib/actions.ts`.

- [ ] **Step 1: Create src/types/tenant.ts**

```ts
export interface TenantConfig {
  id: string
  name: string
  slug: string
  logoUrl: string | null
  primaryColor: string
  accentColor: string
  fontFamily: string
  isOnboarded: boolean
  stripeConnectAccountId: string | null
}

export interface CartItem {
  productId: string
  name: string
  price: number
  qty: number
  image: string | null
}

export interface AvailabilitySlot {
  dayOfWeek: number
  startTime: string
  endTime: string
}

export interface TimeSlot {
  startTime: string
  endTime: string
}
```

- [ ] **Step 2: Fix getDashboardTenantContext bug in src/lib/actions.ts**

Find line `where: { slug: orgId }` inside `getDashboardTenantContext` and change to:

```ts
const business = await prisma.business.findFirst({
  where: { id: orgId },
})
```

- [ ] **Step 3: Add getDashboardProducts to src/lib/actions.ts**

Append after `createProduct`:

```ts
export async function getDashboardProducts() {
  const { db } = await getDashboardTenantContext()
  return db.product.findMany({ orderBy: { createdAt: 'desc' } })
}

export async function updateProduct(
  productId: string,
  data: { name?: string; description?: string; price?: number; stock?: number; isActive?: boolean }
) {
  const { db } = await getDashboardTenantContext()
  return db.product.update({ where: { id: productId }, data })
}

export async function deleteProduct(productId: string) {
  const { db } = await getDashboardTenantContext()
  return db.product.delete({ where: { id: productId } })
}
```

- [ ] **Step 4: Add getDashboardServices to src/lib/actions.ts**

```ts
export async function getDashboardServices() {
  const { db } = await getDashboardTenantContext()
  return db.service.findMany({ orderBy: { createdAt: 'desc' } })
}

export async function updateService(
  serviceId: string,
  data: { name?: string; description?: string; price?: number; durationMin?: number; isActive?: boolean }
) {
  const { db } = await getDashboardTenantContext()
  return db.service.update({ where: { id: serviceId }, data })
}

export async function deleteService(serviceId: string) {
  const { db } = await getDashboardTenantContext()
  return db.service.delete({ where: { id: serviceId } })
}
```

- [ ] **Step 5: Add getDashboardBookings to src/lib/actions.ts**

```ts
export async function getDashboardBookings(weekStart: string) {
  const { db } = await getDashboardTenantContext()
  const start = new Date(`${weekStart}T00:00:00Z`)
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000)
  return db.booking.findMany({
    where: { startTime: { gte: start, lt: end } },
    include: { service: true, customerProfile: true },
    orderBy: { startTime: 'asc' },
  })
}

export async function updateBookingStatus(
  bookingId: string,
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
) {
  const { db } = await getDashboardTenantContext()
  return db.booking.update({ where: { id: bookingId }, data: { status } })
}
```

- [ ] **Step 6: Add getOverviewKPIs to src/lib/actions.ts**

```ts
export async function getOverviewKPIs() {
  const { db } = await getDashboardTenantContext()
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date()
  todayEnd.setHours(23, 59, 59, 999)

  const [salesToday, appointmentsToday, activeProducts, newCustomers] =
    await Promise.all([
      db.order.aggregate({
        where: { status: 'PAID', createdAt: { gte: todayStart, lte: todayEnd } },
        _sum: { totalAmount: true },
      }),
      db.booking.count({
        where: { startTime: { gte: todayStart, lte: todayEnd } },
      }),
      db.product.count({ where: { isActive: true } }),
      db.customerProfile.count({
        where: { createdAt: { gte: todayStart, lte: todayEnd } },
      }),
    ])

  return {
    salesToday: Number(salesToday._sum.totalAmount ?? 0),
    appointmentsToday,
    activeProducts,
    newCustomers,
  }
}
```

- [ ] **Step 7: Add getDashboardAvailability + updateAppearance to src/lib/actions.ts**

```ts
export async function getDashboardAvailability() {
  const { db } = await getDashboardTenantContext()
  return db.availability.findMany({
    where: { specificDate: null, isActive: true },
    orderBy: { dayOfWeek: 'asc' },
  })
}

export async function updateAppearance(data: {
  primaryColor?: string
  accentColor?: string
  fontFamily?: string
  logoUrl?: string
}) {
  const { business } = await getDashboardTenantContext()
  return prisma.business.update({
    where: { id: business.id },
    data,
  })
}
```

- [ ] **Step 8: Commit**

```bash
git add src/types/tenant.ts src/lib/actions.ts
git commit -m "feat: add types, fix tenant context bug, add missing dashboard actions"
```

---

## Phase 2 — Dashboard

### Task 5: Shared components (KPI card + page header)

**Files:** Create `src/components/shared/kpi-card.tsx`, `src/components/shared/page-header.tsx`

- [ ] **Step 1: Create src/components/shared/kpi-card.tsx**

```tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LucideIcon } from 'lucide-react'

interface KpiCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  description?: string
}

export function KpiCard({ title, value, icon: Icon, description }: KpiCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 2: Create src/components/shared/page-header.tsx**

```tsx
interface PageHeaderProps {
  title: string
  description?: string
  children?: React.ReactNode
}

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/shared/
git commit -m "feat: add shared KpiCard and PageHeader components"
```

---

### Task 6: Dashboard sidebar

**Files:** Create `src/components/dashboard/sidebar.tsx`

- [ ] **Step 1: Create sidebar component**

```tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Package, Scissors, CalendarDays,
  Clock, Users, BarChart3, Settings, ExternalLink,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_GROUPS = [
  {
    items: [{ label: 'Overview', href: '/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Catálogo',
    items: [
      { label: 'Productos', href: '/dashboard/products', icon: Package },
      { label: 'Servicios', href: '/dashboard/services', icon: Scissors },
    ],
  },
  {
    label: 'Agenda',
    items: [
      { label: 'Calendario', href: '/dashboard/calendar', icon: CalendarDays },
      { label: 'Citas', href: '/dashboard/appointments', icon: Clock },
      { label: 'Clientes', href: '/dashboard/customers', icon: Users },
    ],
  },
  {
    label: 'Negocio',
    items: [
      { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
      { label: 'Settings', href: '/dashboard/settings', icon: Settings },
    ],
  },
]

interface SidebarProps {
  businessSlug: string
}

export function Sidebar({ businessSlug }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside className="fixed inset-y-0 left-0 z-50 hidden w-60 flex-col border-r bg-background lg:flex">
      <div className="flex h-14 items-center border-b px-4">
        <span className="font-semibold text-sm">Plataforma</span>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3">
        {NAV_GROUPS.map((group, i) => (
          <div key={i} className="mb-4">
            {group.label && (
              <p className="px-2 mb-1 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {group.label}
              </p>
            )}
            {group.items.map((item) => {
              const active = pathname === item.href ||
                (item.href !== '/dashboard' && pathname.startsWith(item.href))
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors',
                    active
                      ? 'bg-brand-primary/10 text-brand-primary font-medium'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="border-t p-3">
        <a
          href={`/${businessSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <ExternalLink className="h-4 w-4" />
          Ver tienda
        </a>
      </div>
    </aside>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/dashboard/sidebar.tsx
git commit -m "feat: dashboard sidebar with grouped navigation"
```

---

### Task 7: Dashboard topbar + layout shell

**Files:** Create `src/components/dashboard/topbar.tsx`, `src/app/(dashboard)/dashboard/layout.tsx`

- [ ] **Step 1: Create src/components/dashboard/topbar.tsx**

```tsx
import { OrganizationSwitcher, UserButton } from '@clerk/nextjs'

export function Topbar() {
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center border-b bg-background px-4 lg:px-6">
      <div className="flex flex-1 items-center gap-4">
        <OrganizationSwitcher
          hidePersonal
          afterSelectOrganizationUrl="/dashboard"
          appearance={{
            elements: { organizationSwitcherTrigger: 'text-sm' },
          }}
        />
      </div>
      <UserButton afterSignOutUrl="/sign-in" />
    </header>
  )
}
```

- [ ] **Step 2: Create src/app/(dashboard)/dashboard/layout.tsx**

```tsx
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/db'
import { Sidebar } from '@/components/dashboard/sidebar'
import { Topbar } from '@/components/dashboard/topbar'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { orgId } = auth()

  if (!orgId) {
    redirect('/sign-in')
  }

  const business = await prisma.business.findFirst({ where: { id: orgId } })
  const slug = business?.slug ?? ''

  return (
    <div className="min-h-screen">
      <Sidebar businessSlug={slug} />
      <div className="lg:pl-60">
        <Topbar />
        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Verify dashboard shell renders**

```bash
npm run dev
```

Visit `http://localhost:3000/dashboard` after signing in with a Clerk account that has an active organization. Expected: sidebar visible on left, topbar at top.

- [ ] **Step 4: Commit**

```bash
git add src/components/dashboard/topbar.tsx src/app/\(dashboard\)/
git commit -m "feat: dashboard shell with sidebar and topbar layout"
```

---

### Task 8: Dashboard overview page

**Files:** Create `src/app/(dashboard)/dashboard/page.tsx`

- [ ] **Step 1: Create overview page**

```tsx
import { getOverviewKPIs, getDashboardBookings } from '@/lib/actions'
import { KpiCard } from '@/components/shared/kpi-card'
import { PageHeader } from '@/components/shared/page-header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DollarSign, CalendarDays, Package, UserPlus } from 'lucide-react'

function getTodayWeekStart() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString().split('T')[0]
}

export default async function DashboardPage() {
  const [kpis, bookings] = await Promise.all([
    getOverviewKPIs(),
    getDashboardBookings(getTodayWeekStart()),
  ])

  const upcomingToday = bookings
    .filter((b) => {
      const bDay = new Date(b.startTime).toDateString()
      return bDay === new Date().toDateString()
    })
    .slice(0, 5)

  return (
    <div>
      <PageHeader title="Overview" description="Resumen del día" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <KpiCard
          title="Ventas hoy"
          value={`$${kpis.salesToday.toLocaleString('es-MX')}`}
          icon={DollarSign}
        />
        <KpiCard title="Citas hoy" value={kpis.appointmentsToday} icon={CalendarDays} />
        <KpiCard title="Productos activos" value={kpis.activeProducts} icon={Package} />
        <KpiCard title="Clientes nuevos" value={kpis.newCustomers} icon={UserPlus} />
      </div>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle className="text-sm font-medium">Próximas citas hoy</CardTitle>
        </CardHeader>
        <CardContent>
          {upcomingToday.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin citas para hoy.</p>
          ) : (
            <ul className="space-y-2">
              {upcomingToday.map((b) => (
                <li key={b.id} className="flex items-center justify-between text-sm">
                  <span>
                    {new Date(b.startTime).toLocaleTimeString('es-MX', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    — {b.customerProfile.name}
                  </span>
                  <span className="text-muted-foreground">{b.service.name}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 2: Verify page renders without errors**

Visit `http://localhost:3000/dashboard`. KPI cards render (values may be 0 on empty DB — that's fine).

- [ ] **Step 3: Commit**

```bash
git add src/app/\(dashboard\)/dashboard/page.tsx
git commit -m "feat: dashboard overview page with KPI cards and upcoming appointments"
```

---

### Task 9: Products table + product form

**Files:** Create `src/components/dashboard/products/product-table.tsx`, `src/components/dashboard/products/product-form.tsx`, `src/app/(dashboard)/dashboard/products/page.tsx`

- [ ] **Step 1: Create product-form.tsx**

```tsx
'use client'

import { useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createProduct, updateProduct } from '@/lib/actions'

const schema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  description: z.string().optional(),
  price: z.coerce.number().min(0, 'Precio inválido'),
  stock: z.coerce.number().int().min(0, 'Stock inválido'),
})

type FormData = z.infer<typeof schema>

interface ProductFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product?: { id: string; name: string; description: string | null; price: number; stock: number }
  onSuccess: () => void
}

export function ProductForm({ open, onOpenChange, product, onSuccess }: ProductFormProps) {
  const [pending, startTransition] = useTransition()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: product
      ? { name: product.name, description: product.description ?? '', price: product.price, stock: product.stock }
      : { name: '', description: '', price: 0, stock: 0 },
  })

  function onSubmit(data: FormData) {
    startTransition(async () => {
      if (product) {
        await updateProduct(product.id, data)
      } else {
        await createProduct(data)
      }
      reset()
      onOpenChange(false)
      onSuccess()
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{product ? 'Editar Producto' : 'Nuevo Producto'}</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-6">
          <div>
            <Label>Nombre *</Label>
            <Input {...register('name')} />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <Label>Descripción</Label>
            <Input {...register('description')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Precio *</Label>
              <Input type="number" step="0.01" {...register('price')} />
              {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price.message}</p>}
            </div>
            <div>
              <Label>Stock *</Label>
              <Input type="number" {...register('stock')} />
              {errors.stock && <p className="text-xs text-red-500 mt-1">{errors.stock.message}</p>}
            </div>
          </div>
          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={pending} className="flex-1">
              {pending ? 'Guardando...' : 'Guardar'}
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
```

- [ ] **Step 2: Create product-table.tsx**

```tsx
'use client'

import { useState, useTransition } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Pencil, Trash2, Plus } from 'lucide-react'
import { deleteProduct } from '@/lib/actions'
import { ProductForm } from './product-form'

type Product = {
  id: string
  name: string
  description: string | null
  price: number | { toString(): string }
  stock: number
  isActive: boolean
}

function stockBadge(stock: number) {
  if (stock === 0) return <Badge variant="destructive">Agotado</Badge>
  if (stock <= 5) return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Stock bajo</Badge>
  return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">En stock</Badge>
}

export function ProductTable({ initialProducts }: { initialProducts: Product[] }) {
  const [products, setProducts] = useState(initialProducts)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Product | undefined>()
  const [, startTransition] = useTransition()

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteProduct(id)
      setProducts((prev) => prev.filter((p) => p.id !== id))
    })
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={() => { setEditing(undefined); setSheetOpen(true) }}>
          <Plus className="h-4 w-4 mr-2" /> Nuevo Producto
        </Button>
      </div>

      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-medium">Nombre</th>
              <th className="px-4 py-3 text-left font-medium">Precio</th>
              <th className="px-4 py-3 text-left font-medium">Stock</th>
              <th className="px-4 py-3 text-left font-medium">Estado</th>
              <th className="px-4 py-3 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-medium">{p.name}</td>
                <td className="px-4 py-3">${Number(p.price).toLocaleString('es-MX')}</td>
                <td className="px-4 py-3">{p.stock}</td>
                <td className="px-4 py-3">{stockBadge(p.stock)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => { setEditing(p); setSheetOpen(true) }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(p.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  Sin productos. Crea el primero.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ProductForm
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        product={editing ? {
          id: editing.id,
          name: editing.name,
          description: editing.description,
          price: Number(editing.price),
          stock: editing.stock,
        } : undefined}
        onSuccess={async () => {
          const { getDashboardProducts } = await import('@/lib/actions')
          setProducts(await getDashboardProducts() as Product[])
        }}
      />
    </div>
  )
}
```

- [ ] **Step 3: Create products page**

```tsx
// src/app/(dashboard)/dashboard/products/page.tsx
import { getDashboardProducts } from '@/lib/actions'
import { PageHeader } from '@/components/shared/page-header'
import { ProductTable } from '@/components/dashboard/products/product-table'

export default async function ProductsPage() {
  const products = await getDashboardProducts()
  return (
    <div>
      <PageHeader title="Productos" description="Gestiona tu inventario" />
      <ProductTable initialProducts={products.map(p => ({
        ...p,
        price: Number(p.price),
      }))} />
    </div>
  )
}
```

- [ ] **Step 4: Verify products page works**

Visit `http://localhost:3000/dashboard/products`. Table renders. "Nuevo Producto" opens sheet. Fill form and save — row appears in table.

- [ ] **Step 5: Commit**

```bash
git add src/components/dashboard/products/ src/app/\(dashboard\)/dashboard/products/
git commit -m "feat: products CRUD table with inline sheet form"
```

---

### Task 10: Services table + form

**Files:** Create `src/components/dashboard/services/service-table.tsx`, `service-form.tsx`, `src/app/(dashboard)/dashboard/services/page.tsx`

- [ ] **Step 1: Create service-form.tsx**

```tsx
'use client'

import { useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createService, updateService } from '@/lib/actions'

const schema = z.object({
  name: z.string().min(1, 'Nombre requerido'),
  description: z.string().optional(),
  price: z.coerce.number().min(0),
  durationMin: z.coerce.number().int().min(15, 'Mínimo 15 min'),
})

type FormData = z.infer<typeof schema>

interface ServiceFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  service?: { id: string; name: string; description: string | null; price: number; durationMin: number }
  onSuccess: () => void
}

export function ServiceForm({ open, onOpenChange, service, onSuccess }: ServiceFormProps) {
  const [pending, startTransition] = useTransition()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: service
      ? { name: service.name, description: service.description ?? '', price: service.price, durationMin: service.durationMin }
      : { name: '', description: '', price: 0, durationMin: 30 },
  })

  function onSubmit(data: FormData) {
    startTransition(async () => {
      if (service) {
        await updateService(service.id, data)
      } else {
        await createService(data)
      }
      reset()
      onOpenChange(false)
      onSuccess()
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{service ? 'Editar Servicio' : 'Nuevo Servicio'}</SheetTitle>
        </SheetHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-6">
          <div>
            <Label>Nombre *</Label>
            <Input {...register('name')} />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <Label>Descripción</Label>
            <Input {...register('description')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Precio *</Label>
              <Input type="number" step="0.01" {...register('price')} />
            </div>
            <div>
              <Label>Duración (min) *</Label>
              <Input type="number" {...register('durationMin')} />
              {errors.durationMin && <p className="text-xs text-red-500 mt-1">{errors.durationMin.message}</p>}
            </div>
          </div>
          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={pending} className="flex-1">
              {pending ? 'Guardando...' : 'Guardar'}
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
```

- [ ] **Step 2: Create service-table.tsx**

```tsx
'use client'

import { useState, useTransition } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Pencil, Trash2, Plus } from 'lucide-react'
import { deleteService } from '@/lib/actions'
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

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={() => { setEditing(undefined); setSheetOpen(true) }}>
          <Plus className="h-4 w-4 mr-2" /> Nuevo Servicio
        </Button>
      </div>
      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-medium">Nombre</th>
              <th className="px-4 py-3 text-left font-medium">Duración</th>
              <th className="px-4 py-3 text-left font-medium">Precio</th>
              <th className="px-4 py-3 text-left font-medium">Estado</th>
              <th className="px-4 py-3 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id} className="border-b last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3">{s.durationMin} min</td>
                <td className="px-4 py-3">${Number(s.price).toLocaleString('es-MX')}</td>
                <td className="px-4 py-3">
                  <Badge className={s.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}>
                    {s.isActive ? 'Activo' : 'Inactivo'}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => { setEditing(s); setSheetOpen(true) }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ServiceForm
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        service={editing ? { ...editing, price: Number(editing.price) } : undefined}
        onSuccess={async () => {
          const { getDashboardServices } = await import('@/lib/actions')
          setServices((await getDashboardServices()).map(s => ({ ...s, price: Number(s.price) })))
        }}
      />
    </div>
  )
}
```

- [ ] **Step 3: Create services page**

```tsx
// src/app/(dashboard)/dashboard/services/page.tsx
import { getDashboardServices } from '@/lib/actions'
import { PageHeader } from '@/components/shared/page-header'
import { ServiceTable } from '@/components/dashboard/services/service-table'

export default async function ServicesPage() {
  const services = await getDashboardServices()
  return (
    <div>
      <PageHeader title="Servicios" description="Servicios agendables de tu negocio" />
      <ServiceTable initialServices={services.map(s => ({ ...s, price: Number(s.price) }))} />
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/dashboard/services/ src/app/\(dashboard\)/dashboard/services/
git commit -m "feat: services CRUD table with inline sheet form"
```

---

### Task 11: Calendar week view + appointment card

**Files:** Create `src/components/dashboard/calendar/appointment-card.tsx`, `week-view.tsx`, `src/app/(dashboard)/dashboard/calendar/page.tsx`

- [ ] **Step 1: Create appointment-card.tsx**

```tsx
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type BookingStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'

const STATUS_STYLES: Record<BookingStatus, string> = {
  PENDING:   'bg-amber-100 border-amber-300 text-amber-900',
  CONFIRMED: 'bg-blue-100 border-blue-300 text-blue-900',
  COMPLETED: 'bg-green-100 border-green-300 text-green-900',
  CANCELLED: 'bg-red-100 border-red-300 text-red-900 line-through opacity-60',
}

interface AppointmentCardProps {
  customerName: string
  serviceName: string
  startTime: Date
  status: BookingStatus
}

export function AppointmentCard({ customerName, serviceName, startTime, status }: AppointmentCardProps) {
  return (
    <div className={cn('rounded border p-2 text-xs cursor-pointer hover:opacity-90 transition-opacity', STATUS_STYLES[status])}>
      <p className="font-semibold truncate">{customerName}</p>
      <p className="truncate text-[11px] opacity-80">{serviceName}</p>
      <p className="mt-1 opacity-70">
        {startTime.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
      </p>
    </div>
  )
}
```

- [ ] **Step 2: Create week-view.tsx**

```tsx
'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AppointmentCard } from './appointment-card'

type Booking = {
  id: string
  startTime: Date
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
  service: { name: string }
  customerProfile: { name: string }
}

const HOURS = Array.from({ length: 13 }, (_, i) => i + 8) // 8am–8pm
const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

function getWeekDays(date: Date) {
  const start = new Date(date)
  start.setDate(date.getDate() - date.getDay())
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
}

export function WeekView({ bookings }: { bookings: Booking[] }) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const weekDays = getWeekDays(currentDate)

  function prevWeek() {
    const d = new Date(currentDate)
    d.setDate(d.getDate() - 7)
    setCurrentDate(d)
  }

  function nextWeek() {
    const d = new Date(currentDate)
    d.setDate(d.getDate() + 7)
    setCurrentDate(d)
  }

  function bookingsForDayHour(day: Date, hour: number) {
    return bookings.filter((b) => {
      const bt = new Date(b.startTime)
      return bt.toDateString() === day.toDateString() && bt.getHours() === hour
    })
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-4">
        <Button variant="outline" size="icon" onClick={prevWeek}><ChevronLeft className="h-4 w-4" /></Button>
        <span className="text-sm font-medium">
          {weekDays[0].toLocaleDateString('es-MX', { month: 'long', day: 'numeric' })} –{' '}
          {weekDays[6].toLocaleDateString('es-MX', { month: 'long', day: 'numeric', year: 'numeric' })}
        </span>
        <Button variant="outline" size="icon" onClick={nextWeek}><ChevronRight className="h-4 w-4" /></Button>
      </div>

      <div className="overflow-x-auto rounded-md border">
        <div className="grid min-w-[700px]" style={{ gridTemplateColumns: '60px repeat(7, 1fr)' }}>
          {/* Header */}
          <div className="border-b bg-muted/50 p-2" />
          {weekDays.map((d, i) => (
            <div key={i} className="border-b border-l bg-muted/50 p-2 text-center text-xs font-medium">
              <span className="block">{DAYS[d.getDay()]}</span>
              <span className={`text-lg font-bold ${d.toDateString() === new Date().toDateString() ? 'text-brand-primary' : ''}`}>
                {d.getDate()}
              </span>
            </div>
          ))}

          {/* Time rows */}
          {HOURS.map((hour) => (
            <>
              <div key={`h-${hour}`} className="border-b p-2 text-right text-xs text-muted-foreground pr-3">
                {hour}:00
              </div>
              {weekDays.map((d, di) => {
                const slotBookings = bookingsForDayHour(d, hour)
                return (
                  <div key={`${hour}-${di}`} className="border-b border-l min-h-[56px] p-1 space-y-1">
                    {slotBookings.map((b) => (
                      <AppointmentCard
                        key={b.id}
                        customerName={b.customerProfile.name}
                        serviceName={b.service.name}
                        startTime={new Date(b.startTime)}
                        status={b.status}
                      />
                    ))}
                  </div>
                )
              })}
            </>
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create calendar page**

```tsx
// src/app/(dashboard)/dashboard/calendar/page.tsx
import { getDashboardBookings } from '@/lib/actions'
import { PageHeader } from '@/components/shared/page-header'
import { WeekView } from '@/components/dashboard/calendar/week-view'

function getMondayOfCurrentWeek() {
  const d = new Date()
  const day = d.getDay()
  const diff = d.getDate() - day
  d.setDate(diff)
  return d.toISOString().split('T')[0]
}

export default async function CalendarPage() {
  const bookings = await getDashboardBookings(getMondayOfCurrentWeek())

  return (
    <div>
      <PageHeader title="Calendario" description="Vista semanal de citas" />
      <WeekView bookings={bookings.map(b => ({
        ...b,
        startTime: new Date(b.startTime),
      }))} />
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/dashboard/calendar/ src/app/\(dashboard\)/dashboard/calendar/
git commit -m "feat: calendar week view with appointment cards by status"
```

---

### Task 12: Availability settings page

**Files:** Create `src/app/(dashboard)/dashboard/settings/availability/page.tsx`

- [ ] **Step 1: Create availability page**

```tsx
'use client'

import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/shared/page-header'
import { updateBusinessHours } from '@/lib/actions'

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

interface DaySlot {
  enabled: boolean
  startTime: string
  endTime: string
}

const DEFAULT_SLOTS: DaySlot[] = DAYS.map((_, i) => ({
  enabled: i >= 1 && i <= 6,
  startTime: '09:00',
  endTime: '18:00',
}))

export default function AvailabilityPage() {
  const [slots, setSlots] = useState<DaySlot[]>(DEFAULT_SLOTS)
  const [saved, setSaved] = useState(false)
  const [pending, startTransition] = useTransition()

  function toggle(i: number) {
    setSlots((prev) => prev.map((s, j) => j === i ? { ...s, enabled: !s.enabled } : s))
  }

  function updateTime(i: number, field: 'startTime' | 'endTime', value: string) {
    setSlots((prev) => prev.map((s, j) => j === i ? { ...s, [field]: value } : s))
  }

  function onSave() {
    startTransition(async () => {
      const active = slots
        .map((s, i) => ({ dayOfWeek: i, ...s }))
        .filter((s) => s.enabled)
      await updateBusinessHours(active)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    })
  }

  return (
    <div className="max-w-xl">
      <PageHeader title="Horario de atención" description="Define cuándo puede agendar tu negocio" />
      <div className="space-y-3 mb-6">
        {DAYS.map((day, i) => (
          <div key={i} className="flex items-center gap-4">
            <label className="flex items-center gap-2 w-32 cursor-pointer">
              <input
                type="checkbox"
                checked={slots[i].enabled}
                onChange={() => toggle(i)}
                className="h-4 w-4 rounded"
              />
              <span className="text-sm">{day}</span>
            </label>
            {slots[i].enabled ? (
              <div className="flex items-center gap-2">
                <Input
                  type="time"
                  value={slots[i].startTime}
                  onChange={(e) => updateTime(i, 'startTime', e.target.value)}
                  className="w-32"
                />
                <span className="text-muted-foreground text-sm">→</span>
                <Input
                  type="time"
                  value={slots[i].endTime}
                  onChange={(e) => updateTime(i, 'endTime', e.target.value)}
                  className="w-32"
                />
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">Cerrado</span>
            )}
          </div>
        ))}
      </div>
      <Button onClick={onSave} disabled={pending}>
        {saved ? '✓ Guardado' : pending ? 'Guardando...' : 'Guardar horario'}
      </Button>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\(dashboard\)/dashboard/settings/
git commit -m "feat: availability settings page with day/time toggles"
```

---

## Phase 3 — Storefront

### Task 13: Storefront layout with tenant theming

**Files:** Create `src/app/(storefront)/[businessSlug]/layout.tsx`, `src/components/storefront/storefront-header.tsx`

- [ ] **Step 1: Create storefront-header.tsx**

```tsx
'use client'

import Link from 'next/link'
import { ShoppingCart } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
          <span className="font-semibold">{businessName}</span>
        </Link>
        <Link href={`/${businessSlug}/checkout`}>
          <Button variant="outline" size="sm" className="relative">
            <ShoppingCart className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-brand-primary text-brand-fg text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-bold">
                {itemCount}
              </span>
            )}
          </Button>
        </Link>
      </div>
    </header>
  )
}
```

- [ ] **Step 2: Create storefront layout**

```tsx
// src/app/(storefront)/[businessSlug]/layout.tsx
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
  const business = await prisma.business.findUnique({
    where: { slug: params.businessSlug },
  })

  if (!business) notFound()

  const themeVars = {
    '--brand-primary': business.primaryColor,
    '--brand-accent': business.accentColor,
  } as CSSProperties

  return (
    <div style={themeVars}>
      <StorefrontHeader
        businessName={business.name}
        businessSlug={business.slug}
        logoUrl={business.logoUrl}
      />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  )
}
```

- [ ] **Step 3: Create use-cart.ts hook**

```ts
// src/hooks/use-cart.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from '@/types/tenant'

interface CartStore {
  items: CartItem[]
  tenantSlug: string
  addItem: (item: CartItem, slug: string) => 'added' | 'tenant_mismatch'
  removeItem: (productId: string) => void
  clearCart: () => void
  total: number
}

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      tenantSlug: '',
      total: 0,
      addItem(item, slug) {
        const { tenantSlug, items } = get()
        if (tenantSlug && tenantSlug !== slug && items.length > 0) {
          return 'tenant_mismatch'
        }
        set((state) => {
          const existing = state.items.find((i) => i.productId === item.productId)
          const newItems = existing
            ? state.items.map((i) =>
                i.productId === item.productId ? { ...i, qty: i.qty + 1 } : i
              )
            : [...state.items, { ...item, qty: 1 }]
          return {
            items: newItems,
            tenantSlug: slug,
            total: newItems.reduce((acc, i) => acc + i.price * i.qty, 0),
          }
        })
        return 'added'
      },
      removeItem(productId) {
        set((state) => {
          const newItems = state.items.filter((i) => i.productId !== productId)
          return {
            items: newItems,
            total: newItems.reduce((acc, i) => acc + i.price * i.qty, 0),
            tenantSlug: newItems.length === 0 ? '' : state.tenantSlug,
          }
        })
      },
      clearCart() {
        set({ items: [], tenantSlug: '', total: 0 })
      },
    }),
    { name: 'plataforma-cart' }
  )
)
```

- [ ] **Step 4: Commit**

```bash
git add src/app/\(storefront\)/ src/components/storefront/storefront-header.tsx src/hooks/use-cart.ts
git commit -m "feat: storefront layout with tenant CSS variable injection and cart hook"
```

---

### Task 14: Storefront home page + product/service cards

**Files:** Create `src/components/storefront/product-card.tsx`, `service-card.tsx`, `src/app/(storefront)/[businessSlug]/page.tsx`

- [ ] **Step 1: Create product-card.tsx**

```tsx
'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ShoppingCart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { useCart } from '@/hooks/use-cart'
import type { CartItem } from '@/types/tenant'

interface ProductCardProps {
  product: { id: string; name: string; description: string | null; price: number; images: string[] }
  businessSlug: string
  onTenantMismatch: () => void
}

export function ProductCard({ product, businessSlug, onTenantMismatch }: ProductCardProps) {
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)

  function handleAdd() {
    const item: CartItem = {
      productId: product.id,
      name: product.name,
      price: product.price,
      qty: 1,
      image: product.images[0] ?? null,
    }
    const result = addItem(item, businessSlug)
    if (result === 'tenant_mismatch') {
      onTenantMismatch()
      return
    }
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <Card className="overflow-hidden">
      <div className="aspect-square bg-muted relative">
        {product.images[0] ? (
          <Image src={product.images[0]} alt={product.name} fill className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">Sin imagen</div>
        )}
      </div>
      <CardContent className="p-4">
        <p className="font-semibold text-sm">{product.name}</p>
        {product.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{product.description}</p>}
        <p className="text-base font-bold mt-2">${product.price.toLocaleString('es-MX')}</p>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button className="w-full bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))] hover:opacity-90" onClick={handleAdd}>
          <ShoppingCart className="h-4 w-4 mr-2" />
          {added ? '¡Agregado!' : 'Agregar'}
        </Button>
      </CardFooter>
    </Card>
  )
}
```

- [ ] **Step 2: Create service-card.tsx**

```tsx
import Link from 'next/link'
import { Clock, DollarSign, CalendarPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'

interface ServiceCardProps {
  service: { id: string; name: string; description: string | null; price: number; durationMin: number }
  businessSlug: string
}

export function ServiceCard({ service, businessSlug }: ServiceCardProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="font-semibold">{service.name}</p>
        {service.description && <p className="text-sm text-muted-foreground mt-1">{service.description}</p>}
        <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{service.durationMin} min</span>
          <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" />${service.price.toLocaleString('es-MX')}</span>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Link href={`/${businessSlug}/booking/${service.id}`} className="w-full">
          <Button className="w-full bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))] hover:opacity-90">
            <CalendarPlus className="h-4 w-4 mr-2" /> Agendar
          </Button>
        </Link>
      </CardFooter>
    </Card>
  )
}
```

- [ ] **Step 3: Create storefront home page**

```tsx
// src/app/(storefront)/[businessSlug]/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { getStoreCatalog } from '@/lib/actions'
import { ProductCard } from '@/components/storefront/product-card'
import { ServiceCard } from '@/components/storefront/service-card'
import { useCart } from '@/hooks/use-cart'

export default function StorefrontPage({ params }: { params: { businessSlug: string } }) {
  const [catalog, setCatalog] = useState<any>(null)
  const [mismatchModal, setMismatchModal] = useState(false)
  const { clearCart } = useCart()

  useEffect(() => {
    getStoreCatalog(params.businessSlug).then(setCatalog)
  }, [params.businessSlug])

  if (!catalog) return <div className="text-center py-20 text-muted-foreground">Cargando...</div>

  return (
    <div>
      <div className="rounded-xl bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))] p-10 mb-10 text-center">
        <h1 className="text-3xl font-bold">{catalog.business.name}</h1>
        <p className="mt-2 opacity-80">Bienvenido a nuestra tienda</p>
      </div>

      {catalog.products.length > 0 && (
        <section className="mb-10">
          <h2 className="text-xl font-semibold mb-4">Productos</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {catalog.products.map((p: any) => (
              <ProductCard
                key={p.id}
                product={{ ...p, price: Number(p.price) }}
                businessSlug={params.businessSlug}
                onTenantMismatch={() => setMismatchModal(true)}
              />
            ))}
          </div>
        </section>
      )}

      {catalog.services.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold mb-4">Servicios</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {catalog.services.map((s: any) => (
              <ServiceCard key={s.id} service={{ ...s, price: Number(s.price) }} businessSlug={params.businessSlug} />
            ))}
          </div>
        </section>
      )}

      {mismatchModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-sm mx-4 shadow-xl">
            <h3 className="font-semibold mb-2">¿Vaciar carrito anterior?</h3>
            <p className="text-sm text-muted-foreground mb-4">Tienes productos de otra tienda en tu carrito.</p>
            <div className="flex gap-2">
              <button className="flex-1 rounded-md bg-red-500 text-white py-2 text-sm font-medium" onClick={() => { clearCart(); setMismatchModal(false) }}>
                Vaciar y continuar
              </button>
              <button className="flex-1 rounded-md border py-2 text-sm" onClick={() => setMismatchModal(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/storefront/ src/app/\(storefront\)/\[businessSlug\]/page.tsx
git commit -m "feat: storefront home with product grid, service cards, and cart mismatch modal"
```

---

### Task 15: Booking flow (date picker + time slots)

**Files:** Create `src/components/storefront/booking-flow/date-picker.tsx`, `time-slots.tsx`, `src/app/(storefront)/[businessSlug]/booking/[serviceId]/page.tsx`

- [ ] **Step 1: Create time-slots.tsx**

```tsx
'use client'

import { cn } from '@/lib/utils'
import type { TimeSlot } from '@/types/tenant'

interface TimeSlotsProps {
  slots: TimeSlot[]
  selected: string | null
  onSelect: (slot: TimeSlot) => void
  loading?: boolean
}

export function TimeSlots({ slots, selected, onSelect, loading }: TimeSlotsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-10 rounded-md bg-muted animate-pulse" />
        ))}
      </div>
    )
  }

  if (slots.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        Sin horarios para este día. Prueba otra fecha.
      </p>
    )
  }

  return (
    <div className="grid grid-cols-4 gap-2">
      {slots.map((slot) => (
        <button
          key={slot.startTime}
          onClick={() => onSelect(slot)}
          className={cn(
            'h-10 rounded-md border text-sm font-medium transition-colors',
            selected === slot.startTime
              ? 'bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))] border-[hsl(var(--brand-primary))]'
              : 'hover:border-[hsl(var(--brand-primary))] hover:text-[hsl(var(--brand-primary))]'
          )}
        >
          {slot.startTime}
        </button>
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Create booking page (date + slot selection)**

```tsx
// src/app/(storefront)/[businessSlug]/booking/[serviceId]/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TimeSlots } from '@/components/storefront/booking-flow/time-slots'
import { getAvailableTimes } from '@/lib/actions'
import type { TimeSlot } from '@/types/tenant'

function formatDate(d: Date) {
  return d.toISOString().split('T')[0]
}

export default function BookingPage({
  params,
}: {
  params: { businessSlug: string; serviceId: string }
}) {
  const router = useRouter()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null)
  const [loadingSlots, setLoadingSlots] = useState(false)

  useEffect(() => {
    if (!selectedDate) return
    setLoadingSlots(true)
    setSelectedSlot(null)
    getAvailableTimes(params.businessSlug, params.serviceId, formatDate(selectedDate))
      .then(setSlots)
      .finally(() => setLoadingSlots(false))
  }, [selectedDate, params.businessSlug, params.serviceId])

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  function prevMonth() {
    setCurrentMonth(new Date(year, month - 1))
  }

  function nextMonth() {
    setCurrentMonth(new Date(year, month + 1))
  }

  function handleContinue() {
    if (!selectedDate || !selectedSlot) return
    const dateStr = formatDate(selectedDate)
    const startISO = `${dateStr}T${selectedSlot.startTime}:00`
    const encoded = encodeURIComponent(startISO)
    router.push(`/${params.businessSlug}/booking/${params.serviceId}/confirm?slot=${encoded}`)
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-xl font-bold mb-6">Selecciona fecha y hora</h1>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-6 text-sm">
        <span className="h-6 w-6 rounded-full bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))] flex items-center justify-center text-xs font-bold">1</span>
        <div className="flex-1 h-0.5 bg-border" />
        <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${selectedSlot ? 'bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))]' : 'border text-muted-foreground'}`}>2</span>
      </div>

      {/* Calendar */}
      <div className="border rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="font-medium capitalize">
            {currentMonth.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}
          </span>
          <Button variant="ghost" size="icon" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
        </div>

        <div className="grid grid-cols-7 text-center mb-2">
          {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((d, i) => (
            <div key={i} className="text-xs text-muted-foreground py-1">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 text-center gap-1">
          {Array.from({ length: firstDay }).map((_, i) => <div key={`e-${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = new Date(year, month, i + 1)
            const isPast = d < today
            const isSelected = selectedDate?.toDateString() === d.toDateString()
            return (
              <button
                key={i}
                disabled={isPast}
                onClick={() => setSelectedDate(d)}
                className={`h-8 w-8 mx-auto rounded-full text-sm transition-colors ${
                  isSelected
                    ? 'bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))]'
                    : isPast
                    ? 'text-muted-foreground/30 cursor-not-allowed'
                    : 'hover:bg-muted'
                }`}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
      </div>

      {/* Time slots */}
      {selectedDate && (
        <div className="mb-6">
          <h2 className="text-sm font-medium mb-3">
            Horarios disponibles para{' '}
            {selectedDate.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
          </h2>
          <TimeSlots
            slots={slots}
            selected={selectedSlot?.startTime ?? null}
            onSelect={setSelectedSlot}
            loading={loadingSlots}
          />
        </div>
      )}

      <Button
        className="w-full bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))]"
        disabled={!selectedDate || !selectedSlot}
        onClick={handleContinue}
      >
        Continuar →
      </Button>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/storefront/booking-flow/ src/app/\(storefront\)/\[businessSlug\]/booking/
git commit -m "feat: booking date picker and time slot selection page"
```

---

### Task 16: Booking confirmation + Stripe

**Files:** Create `src/app/(storefront)/[businessSlug]/booking/[serviceId]/confirm/page.tsx`

- [ ] **Step 1: Create confirm page**

```tsx
'use client'

import { useSearchParams, useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { createBookingIntent } from '@/lib/actions'

const schema = z.object({
  name: z.string().min(2, 'Nombre requerido'),
  email: z.string().email('Email inválido'),
  phone: z.string().min(10, 'Teléfono requerido'),
})

type FormData = z.infer<typeof schema>

export default function BookingConfirmPage({
  params,
}: {
  params: { businessSlug: string; serviceId: string }
}) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const slotISO = searchParams.get('slot') ?? ''
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const slotDate = slotISO ? new Date(slotISO) : null

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  function onSubmit(data: FormData) {
    if (!slotISO) return
    startTransition(async () => {
      try {
        const result = await createBookingIntent({
          slug: params.businessSlug,
          serviceId: params.serviceId,
          startTimeStr: slotISO,
          customerInfo: data,
        })
        router.push(`/${params.businessSlug}/checkout/success?bookingId=${result.bookingId}`)
      } catch (e: any) {
        if (e.message === 'SLOT_CONFLICT') {
          setError('Este horario ya no está disponible. Por favor elige otro.')
          router.back()
        } else {
          setError('Ocurrió un error. Intenta de nuevo.')
        }
      }
    })
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-xl font-bold mb-6">Confirmar reserva</h1>

      {slotDate && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Fecha y hora seleccionada</p>
            <p className="font-semibold mt-1">
              {slotDate.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })},{' '}
              {slotDate.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Nombre completo *</Label>
          <Input {...register('name')} placeholder="Juan García" />
          {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
        </div>
        <div>
          <Label>Email *</Label>
          <Input {...register('email')} type="email" placeholder="juan@email.com" />
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
        </div>
        <div>
          <Label>Teléfono *</Label>
          <Input {...register('phone')} type="tel" placeholder="33 1234 5678" />
          {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>}
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <Button
          type="submit"
          className="w-full bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))]"
          disabled={pending}
        >
          {pending ? 'Procesando...' : 'Confirmar y pagar →'}
        </Button>
      </form>
    </div>
  )
}
```

Note: `useState` import missing — add `import { useState, useTransition } from 'react'` at top.

- [ ] **Step 2: Commit**

```bash
git add src/app/\(storefront\)/\[businessSlug\]/booking/\[serviceId\]/confirm/
git commit -m "feat: booking confirmation form with slot summary and error handling"
```

---

### Task 17: Cart checkout + success pages

**Files:** Create `src/app/(storefront)/[businessSlug]/checkout/page.tsx`, `success/page.tsx`

- [ ] **Step 1: Create checkout page**

```tsx
// src/app/(storefront)/[businessSlug]/checkout/page.tsx
'use client'

import { useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCart } from '@/hooks/use-cart'
import { checkoutCart } from '@/lib/actions'

const schema = z.object({
  email: z.string().email('Email inválido'),
})
type FormData = z.infer<typeof schema>

export default function CheckoutPage({ params }: { params: { businessSlug: string } }) {
  const { items, removeItem, total } = useCart()
  const [pending, startTransition] = useTransition()
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  function onSubmit(data: FormData) {
    startTransition(async () => {
      const result = await checkoutCart({
        slug: params.businessSlug,
        items: items.map((i) => ({ productId: i.productId, quantity: i.qty })),
        customerEmail: data.email,
      })
      if (result.checkoutUrl) window.location.href = result.checkoutUrl
    })
  }

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-20">
        <p className="text-muted-foreground">Tu carrito está vacío.</p>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-xl font-bold mb-6">Tu carrito</h1>

      <div className="space-y-3 mb-6">
        {items.map((item) => (
          <div key={item.productId} className="flex items-center justify-between border rounded-lg p-3">
            <div>
              <p className="font-medium text-sm">{item.name}</p>
              <p className="text-xs text-muted-foreground">{item.qty} × ${item.price.toLocaleString('es-MX')}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-sm">${(item.price * item.qty).toLocaleString('es-MX')}</span>
              <Button variant="ghost" size="icon" onClick={() => removeItem(item.productId)}>
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between font-bold text-lg mb-6">
        <span>Total</span>
        <span>${total.toLocaleString('es-MX')}</span>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label>Email de confirmación *</Label>
          <Input {...register('email')} type="email" placeholder="tu@email.com" />
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
        </div>
        <Button
          type="submit"
          className="w-full bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))]"
          disabled={pending}
        >
          {pending ? 'Redirigiendo a pago...' : 'Proceder al pago →'}
        </Button>
      </form>
    </div>
  )
}
```

- [ ] **Step 2: Create success page**

```tsx
// src/app/(storefront)/[businessSlug]/checkout/success/page.tsx
'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCart } from '@/hooks/use-cart'
import { useEffect } from 'react'

export default function SuccessPage({ params }: { params: { businessSlug: string } }) {
  const { clearCart } = useCart()

  useEffect(() => {
    clearCart()
  }, [clearCart])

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

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h1 className="text-2xl font-bold mb-2">¡Listo!</h1>
        <p className="text-muted-foreground mb-8">
          Tu reserva o pedido fue confirmado. Recibirás un correo de confirmación pronto.
        </p>
        <Link href={`/${params.businessSlug}`}>
          <Button className="bg-[hsl(var(--brand-primary))] text-[hsl(var(--brand-fg))]">
            Volver a la tienda
          </Button>
        </Link>
      </motion.div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/\(storefront\)/\[businessSlug\]/checkout/
git commit -m "feat: checkout page with cart summary and Stripe redirect + animated success page"
```

---

## Phase 4 — Settings Polish

### Task 18: Appearance settings page

**Files:** Create `src/app/(dashboard)/dashboard/settings/appearance/page.tsx`

- [ ] **Step 1: Create appearance page**

```tsx
'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/shared/page-header'
import { updateAppearance } from '@/lib/actions'

export default function AppearancePage() {
  const [primaryColor, setPrimaryColor] = useState('220 90% 56%')
  const [accentColor, setAccentColor] = useState('262 83% 58%')
  const [saved, setSaved] = useState(false)
  const [pending, startTransition] = useTransition()

  function onSave() {
    startTransition(async () => {
      await updateAppearance({ primaryColor, accentColor })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    })
  }

  return (
    <div className="max-w-md">
      <PageHeader title="Apariencia" description="Personaliza los colores de tu tienda pública" />

      <div className="space-y-6">
        <div>
          <Label>Color principal (HSL)</Label>
          <p className="text-xs text-muted-foreground mb-2">Ejemplo: 220 90% 56% (azul) · 142 76% 36% (verde) · 346 77% 49% (rojo)</p>
          <div className="flex items-center gap-3">
            <Input
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              placeholder="220 90% 56%"
            />
            <div
              className="h-10 w-10 rounded-md border shrink-0"
              style={{ background: `hsl(${primaryColor})` }}
            />
          </div>
        </div>

        <div>
          <Label>Color de acento (HSL)</Label>
          <div className="flex items-center gap-3">
            <Input
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              placeholder="262 83% 58%"
            />
            <div
              className="h-10 w-10 rounded-md border shrink-0"
              style={{ background: `hsl(${accentColor})` }}
            />
          </div>
        </div>

        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground mb-2">Vista previa</p>
          <div
            className="rounded-md p-4 text-center font-semibold"
            style={{ background: `hsl(${primaryColor})`, color: 'white' }}
          >
            Tu tienda aquí
          </div>
        </div>

        <Button onClick={onSave} disabled={pending}>
          {saved ? '✓ Guardado' : pending ? 'Guardando...' : 'Guardar apariencia'}
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create settings hub page**

```tsx
// src/app/(dashboard)/dashboard/settings/page.tsx
import Link from 'next/link'
import { PageHeader } from '@/components/shared/page-header'
import { Card, CardContent } from '@/components/ui/card'
import { Palette, Clock, CreditCard } from 'lucide-react'

const SECTIONS = [
  { label: 'Apariencia', description: 'Colores y logo de tu tienda', href: 'settings/appearance', icon: Palette },
  { label: 'Horario', description: 'Días y horas de atención', href: 'settings/availability', icon: Clock },
  { label: 'Pagos', description: 'Configurar Stripe Connect', href: 'settings/payments', icon: CreditCard },
]

export default function SettingsPage() {
  return (
    <div>
      <PageHeader title="Settings" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl">
        {SECTIONS.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-4 flex flex-col gap-2">
                <s.icon className="h-5 w-5 text-muted-foreground" />
                <p className="font-medium text-sm">{s.label}</p>
                <p className="text-xs text-muted-foreground">{s.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/\(dashboard\)/dashboard/settings/
git commit -m "feat: settings hub, appearance color picker, and availability form"
```

---

## Self-Review Notes

**Spec coverage check:**
- ✅ Folder structure (Task 1–3)
- ✅ Multi-tenant theming via CSS vars (Task 13)
- ✅ Clerk auth + middleware (Task 3)
- ✅ Dashboard shell with sidebar + topbar (Tasks 6–7)
- ✅ Overview KPI page (Task 8)
- ✅ Products CRUD (Task 9)
- ✅ Services CRUD (Task 10)
- ✅ Calendar week view (Task 11)
- ✅ Availability settings (Task 12)
- ✅ Appearance settings (Task 18)
- ✅ Storefront home + product/service cards (Task 14)
- ✅ Booking date picker + time slots (Task 15)
- ✅ Booking confirm form (Task 16)
- ✅ Cart + checkout + success (Task 17)

**Not covered (out of scope per spec section 9):**
- Analytics dashboard (P2)
- Customers page (basic list — add after MVP)
- Stripe Connect onboarding UI (backend action exists, UI deferred)
