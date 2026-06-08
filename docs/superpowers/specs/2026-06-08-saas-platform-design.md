# SaaS Multi-tenant Platform — Frontend Design Spec

**Date:** 2026-06-08  
**Stack:** Next.js 14+ (App Router), Tailwind CSS, Shadcn/UI, Lucide Icons, React Hook Form + Zod, Framer Motion, Clerk, Stripe  
**Backend Architect:** Gemini (provides schemas + APIs)

---

## 1. Project Architecture

### Approach
Single Next.js app (Option A). One repo, one deployment. Route groups separate dashboard, storefront, and auth concerns. Tenant theming via CSS variables injected server-side.

### Folder Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── sign-in/[[...sign-in]]/page.tsx
│   │   └── sign-up/[[...sign-up]]/page.tsx
│   │
│   ├── (dashboard)/
│   │   └── dashboard/
│   │       ├── layout.tsx              ← Shell: sidebar + topbar
│   │       ├── page.tsx                ← Overview / métricas rápidas
│   │       ├── products/
│   │       │   ├── page.tsx
│   │       │   └── [productId]/page.tsx
│   │       ├── services/
│   │       ├── calendar/
│   │       ├── appointments/
│   │       ├── customers/
│   │       ├── settings/
│   │       │   ├── page.tsx
│   │       │   ├── appearance/page.tsx
│   │       │   └── availability/page.tsx
│   │       └── analytics/
│   │
│   ├── (storefront)/
│   │   └── [businessSlug]/
│   │       ├── layout.tsx              ← Injects tenant CSS vars
│   │       ├── page.tsx
│   │       ├── products/
│   │       │   └── [productId]/page.tsx
│   │       ├── booking/
│   │       │   └── [serviceId]/
│   │       │       ├── page.tsx
│   │       │       └── confirm/page.tsx
│   │       └── checkout/
│   │           ├── page.tsx
│   │           └── success/page.tsx
│   │
│   ├── api/
│   │   ├── webhooks/clerk/route.ts
│   │   └── webhooks/stripe/route.ts
│   │
│   └── layout.tsx                      ← Root: ClerkProvider + fonts
│
├── components/
│   ├── ui/                             ← shadcn only, never modify directly
│   ├── dashboard/
│   │   ├── sidebar.tsx
│   │   ├── calendar/
│   │   │   ├── week-view.tsx
│   │   │   └── appointment-card.tsx
│   │   ├── products/
│   │   │   ├── product-table.tsx
│   │   │   └── product-form.tsx
│   │   └── analytics/
│   ├── storefront/
│   │   ├── product-card.tsx
│   │   ├── booking-flow/
│   │   │   ├── service-selector.tsx
│   │   │   ├── date-picker.tsx
│   │   │   └── time-slots.tsx
│   │   └── cart/
│   └── shared/
│       ├── tenant-theme-provider.tsx
│       └── page-header.tsx
│
├── lib/
│   ├── db.ts                           ← Prisma client (from backend)
│   ├── stripe.ts
│   └── validations/                    ← Zod schemas per domain
│
├── hooks/
│   ├── use-cart.ts                     ← Zustand cart store
│   └── use-booking.ts
│
└── types/
    └── tenant.ts                       ← TenantConfig, ThemeConfig
```

---

## 2. Multi-tenant Theming System

### Tenant CSS Variables
Each business stores `primaryColor` and `accentColor` in HSL format in the database. The storefront layout injects them server-side so every page renders with the correct theme without a flash.

```css
/* globals.css — base tokens */
:root {
  --brand-primary:   220 90% 56%;
  --brand-accent:    262 83% 58%;
  --brand-fg:        0 0% 100%;
  --background:      0 0% 100%;
  --foreground:      222 47% 11%;
  --muted:           220 14% 96%;
  --muted-foreground:220 9% 46%;
  --border:          220 13% 91%;
  --radius:          0.5rem;
}
```

```tsx
// app/(storefront)/[businessSlug]/layout.tsx
export default async function StorefrontLayout({ children, params }) {
  const business = await getBusinessTheme(params.businessSlug)
  return (
    <html style={{
      '--brand-primary': business.primaryColor,
      '--brand-accent':  business.accentColor,
    } as CSSProperties}>
      {children}
    </html>
  )
}
```

### Appearance Settings (`/dashboard/settings/appearance`)
- Color picker → saves HSL to DB → reflects live on storefront
- Logo upload → CDN → used in storefront header
- Business name + slogan

### Semantic colors (fixed, non-overridable)
- Success: `green-500`
- Error: `red-500`
- Warning: `amber-500`

---

## 3. Authentication Model

### Merchants (Business Owners + Staff)
- Clerk Organizations = tenants. Each business = one Clerk org.
- `orgId` from Clerk session is the tenant identifier.
- Staff invited via Clerk's native org invite → assigned roles (`org:admin`, `org:member`).
- `/dashboard` routes protected by Clerk middleware.

### Customers (End Buyers)
- Global Clerk users OR guest checkout.
- Guest checkout: name + email + phone → creates `CustomerProfile` in DB.
- Customers are not part of any organization.

### Middleware
```ts
// middleware.ts
const isDashboardRoute = createRouteMatcher(["/dashboard(.*)"])
export default clerkMiddleware((auth, req) => {
  if (isDashboardRoute(req)) auth().protect()
})
```

### Server Action Authorization Pattern
Every dashboard action reads `userId`, `orgId`, `orgRole` from `auth()` server-side. Never trusts client-sent IDs. Maps `orgId` → `business.id` in DB before any data operation.

### Clerk Webhooks → DB Sync
- `user.created` → insert into `User`
- `organization.created` → insert into `Business`
- `organizationMembership.created` → insert into `Membership`

---

## 4. Dashboard Layout

### Shell Structure
- **Sidebar** (240px fixed on lg+, 64px icon-only on md, Sheet drawer on mobile)
- **Topbar**: Clerk `OrganizationSwitcher` + notification badge (pending appointments today) + Clerk `UserButton`

### Sidebar Navigation Groups
1. Overview
2. Catálogo: Productos, Servicios
3. Agenda: Calendario, Citas, Clientes
4. Negocio: Analytics, Settings
5. Footer link: "Ver tienda ↗" → opens `[businessSlug]` in new tab

### Overview Page KPIs
4-card grid: Ventas hoy, Citas hoy, Productos activos, Clientes nuevos  
Below: mini week calendar + next 5 upcoming appointments list.

### Calendar Page (`/dashboard/calendar`)
- Default view: week
- Appointment card colors by status:
  - Confirmed: `bg-blue-100`
  - Pending: `bg-amber-100`
  - Completed: `bg-green-100`
  - Cancelled: `bg-red-100`
- Click empty slot → "Nueva Cita" modal
- Click appointment → detail/edit modal

### Responsive Breakpoints
| Breakpoint | Sidebar behavior |
|---|---|
| lg+ (≥1024px) | Fixed 240px |
| md (768-1023px) | Collapsed to 64px icons-only |
| sm- (<768px) | Hidden, toggled via hamburger Sheet |

---

## 5. Storefront + Booking Flow

### Storefront Home (`/[businessSlug]`)
- Header: logo, business name, cart icon with item count
- Hero banner using `brand-primary`
- Two sections: Products grid + Services grid (each service card has "Agendar" CTA)

### Booking Flow (3 steps, single page with progressive reveal)

**Step 1 — Date selection**  
Calendar component. Days with zero available slots are grayed out. Fetches availability server-side per day.

**Step 2 — Time slot selection** (appears below after date pick)  
Renders slots from `calculateGlobalSlots()` (already implemented in `src/lib/booking-utils.ts`). Full slots disabled and visually crossed out.

**Step 3 — Confirm** (`/booking/[serviceId]/confirm`)  
Summary card + React Hook Form (name, email, phone) validated with Zod → Stripe Checkout Session.

### Booking Edge Cases
| Scenario | UI behavior |
|---|---|
| Loading slots | Skeleton grid (8 ghost buttons) |
| No availability | Empty state: "Sin horarios para este día. Prueba otra fecha." |
| Slot taken between select and confirm | Toast error + redirect back to step 2 |
| Payment success | Framer Motion confetti + confirmation screen |

---

## 6. Product Checkout Flow

Cart → Zustand store (persisted in localStorage, scoped to `tenantSlug`).

If customer adds product from different tenant: modal "¿Vaciar carrito anterior?"

Flow: Product card → Add to cart → `/checkout` (summary + guest form) → Stripe Checkout Session → `/checkout/success`

### Cart Store Interface
```ts
interface CartStore {
  items: CartItem[]        // { productId, name, price, qty, image }
  tenantSlug: string
  addItem:    (item: CartItem) => void
  removeItem: (productId: string) => void
  clearCart:  () => void
  total:      number       // computed
}
```

---

## 7. Inventory Management UI

### Products Table (`/dashboard/products`)
Columns: checkbox, image, name, price, stock, status badge, row actions (edit/delete).  
Filters: search text, category dropdown, status dropdown.  
Bulk action: delete selected.  
Pagination: 20 per page.

### Stock Status Badges
- `> 5` → green "En stock"
- `1–5` → amber "Stock bajo" (row highlighted) 
- `0` → red "Agotado" (auto-hidden in storefront)

### Product Form
Shadcn Sheet (side drawer, not fullscreen modal) to preserve table context.  
Fields: image upload, name*, description, price*, initial stock*, category (with inline "create new"), status toggle (Active / Draft).

### Services Table (`/dashboard/services`)
Columns: name, duration, price, concurrent capacity, status.  
- Duration feeds `slotDurationMin` in `calculateGlobalSlots()`
- Capacity field reserved for future per-service override (currently uses business-level capacity)

### Availability Settings (`/dashboard/settings/availability`)
- Per-day toggles with open/close time selectors
- Default slot duration selector (15 / 30 / 45 / 60 min)
- Concurrent capacity input (maps to `capacity` field on `Business`)

---

## 8. Component Priority (MVP)

| Component | Priority |
|---|---|
| `sidebar.tsx` | P0 |
| `product-table.tsx` | P0 |
| `product-form.tsx` | P0 |
| `week-view.tsx` | P0 |
| `appointment-card.tsx` | P0 |
| `date-picker.tsx` | P0 |
| `time-slots.tsx` (uses `calculateGlobalSlots`) | P0 |
| `tenant-theme-provider.tsx` | P0 |
| `product-card.tsx` | P1 |
| `use-cart.ts` | P1 |
| `analytics/` dashboard | P2 |

---

## 9. Out of Scope (MVP)

- Staff assignment per appointment (extensible via `staffId` field — backend ready)
- Per-service capacity override
- Custom domain per tenant
- Dark mode storefront
- Email notifications (Stripe handles payment confirmation)
- Mobile app
