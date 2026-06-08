'use server';

import { auth } from '@clerk/nextjs/server';
import { prisma, getTenantPrisma } from './db';
import { calculateGlobalSlots } from './booking-utils';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-04-10',
});

// Helper: Ensure user is authenticated and retrieve their current Clerk Organization ID
// NOTE: Clerk JWT v2 stores org in `o.id` — SDK 5.7.x doesn't auto-map it, so we extract manually
async function getAuthContext() {
  const { userId, orgId: rawOrgId, orgRole: rawOrgRole, sessionClaims } = auth();
  if (!userId) {
    throw new Error('UNAUTHENTICATED');
  }
  const claims = sessionClaims as any;
  const orgId = rawOrgId ?? claims?.o?.id ?? null;
  const orgRole = rawOrgRole ?? claims?.o?.rol ?? null;
  return { userId, orgId, orgRole };
}

// Helper: Resolve a Clerk orgId to a database Business ID and retrieve its scoped DB client
async function getDashboardTenantContext() {
  const { userId, orgId, orgRole } = await getAuthContext();
  if (!orgId) {
    throw new Error('NO_ORGANIZATION_SELECTED');
  }

  // FIXED BUG: Sync webhook saves Clerk organization ID directly as business.id
  const business = await prisma.business.findUnique({
    where: { id: orgId },
  });

  if (!business) {
    throw new Error('BUSINESS_NOT_FOUND');
  }

  return {
    db: getTenantPrisma(business.id),
    business,
    userId,
    orgRole,
  };
}

// ==========================================
// 1. MERCHANT DASHBOARD CRUD & SETTINGS
// ==========================================

/**
 * Registers a new business tenant and maps the authenticated owner user.
 */
export async function registerBusiness(data: { name: string; slug: string }) {
  const { userId } = await getAuthContext();

  const existing = await prisma.business.findUnique({
    where: { slug: data.slug },
  });
  if (existing) {
    throw new Error('SLUG_ALREADY_TAKEN');
  }

  let dbUser = await prisma.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!dbUser) {
    dbUser = await prisma.user.create({
      data: {
        clerkUserId: userId,
        email: `placeholder-${userId}@clerk-user.com`,
      },
    });
  }

  const business = await prisma.$transaction(async (tx: any) => {
    const biz = await tx.business.create({
      data: {
        name: data.name,
        slug: data.slug,
      },
    });

    await tx.membership.create({
      data: {
        userId: dbUser!.id,
        businessId: biz.id,
        role: 'OWNER',
      },
    });

    return biz;
  });

  return { success: true, businessId: business.id };
}

/**
 * Generates a Stripe Connect Express onboarding link for the current business.
 */
export async function setupStripeConnect() {
  const { business } = await getDashboardTenantContext();

  let stripeAccountId = business.stripeConnectAccountId;

  if (!stripeAccountId) {
    const account = await stripe.accounts.create({
      type: 'express',
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      business_profile: {
        name: business.name,
      },
    });

    stripeAccountId = account.id;

    await prisma.business.update({
      where: { id: business.id },
      data: { stripeConnectAccountId: stripeAccountId },
    });
  }

  const accountLink = await stripe.accountLinks.create({
    account: stripeAccountId,
    refresh_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard/settings`,
    return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard/settings`,
    type: 'account_onboarding',
  });

  return { onboardingUrl: accountLink.url };
}

/**
 * Fetches all products of the authenticated tenant.
 */
export async function getDashboardProducts() {
  try {
    const { db } = await getDashboardTenantContext();
    return await db.product.findMany({
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    });
  } catch (error) {
    console.log('[getDashboardProducts] Scoping error, returning default empty list:', error);
    return [];
  }
}

/**
 * Creates a product in the merchant's store catalog.
 */
export async function createProduct(data: {
  name: string;
  description?: string;
  price: number;
  stock: number;
  sku?: string;
  images?: string[];
  categoryId?: string;
}) {
  const { db } = await getDashboardTenantContext();

  return await db.product.create({
    data: {
      name: data.name,
      description: data.description,
      price: data.price,
      stock: data.stock,
      sku: data.sku,
      images: data.images || [],
      categoryId: data.categoryId || null,
    } as any,
  });
}

/**
 * Updates an existing product for the tenant.
 */
export async function updateProduct(
  id: string,
  data: {
    name?: string;
    description?: string;
    price?: number;
    stock?: number;
    sku?: string;
    images?: string[];
    categoryId?: string;
    isActive?: boolean;
  }
) {
  const { db } = await getDashboardTenantContext();
  return await db.product.update({
    where: { id },
    data: {
      ...data,
      categoryId: data.categoryId || undefined,
    },
  });
}

/**
 * Deletes a product from the tenant's catalog.
 */
export async function deleteProduct(id: string) {
  const { db } = await getDashboardTenantContext();
  await db.product.delete({
    where: { id },
  });
  return { success: true };
}

/**
 * Fetches all services of the authenticated tenant.
 */
export async function getDashboardServices() {
  try {
    const { db } = await getDashboardTenantContext();
    return await db.service.findMany({
      orderBy: { createdAt: 'desc' },
    });
  } catch (error) {
    console.log('[getDashboardServices] Scoping error, returning default empty list:', error);
    return [];
  }
}

/**
 * Creates a bookable service catalog item.
 */
export async function createService(data: {
  name: string;
  description?: string;
  price: number;
  durationMin: number;
}) {
  const { db } = await getDashboardTenantContext();

  return await db.service.create({
    data: {
      name: data.name,
      description: data.description,
      price: data.price,
      durationMin: data.durationMin,
    } as any,
  });
}

/**
 * Updates a service detail.
 */
export async function updateService(
  id: string,
  data: {
    name?: string;
    description?: string;
    price?: number;
    durationMin?: number;
    isActive?: boolean;
  }
) {
  const { db } = await getDashboardTenantContext();
  return await db.service.update({
    where: { id },
    data,
  });
}

/**
 * Deletes a service.
 */
export async function deleteService(id: string) {
  const { db } = await getDashboardTenantContext();
  await db.service.delete({
    where: { id },
  });
  return { success: true };
}

/**
 * Updates business hours (global availability schedules).
 */
export async function updateBusinessHours(
  slots: Array<{ dayOfWeek: number; startTime: string; endTime: string }>
) {
  const { db, business } = await getDashboardTenantContext();

  await prisma.$transaction([
    prisma.availability.deleteMany({
      where: {
        businessId: business.id,
        specificDate: null,
      },
    }),
    prisma.availability.createMany({
      data: slots.map((slot) => ({
        businessId: business.id,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
      })),
    }),
  ]);

  return { success: true };
}

/**
 * Fetches the global availability schedule of the business.
 */
export async function getDashboardAvailability() {
  try {
    const { db } = await getDashboardTenantContext();
    return await db.availability.findMany({
      where: { specificDate: null },
      orderBy: { dayOfWeek: 'asc' },
    });
  } catch (error) {
    console.log('[getDashboardAvailability] Scoping error, returning default empty list:', error);
    return [];
  }
}

/**
 * Fetches bookings inside a specific week.
 * 
 * @param weekStart ISO date string of start of the week
 */
export async function getDashboardBookings(weekStart: string) {
  try {
    const { db } = await getDashboardTenantContext();

    const start = new Date(weekStart);
    const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);

    return await db.booking.findMany({
      where: {
        startTime: {
          gte: start,
          lt: end,
        },
      },
      include: {
        service: true,
        customerProfile: true,
      },
      orderBy: { startTime: 'asc' },
    });
  } catch (error) {
    console.log('[getDashboardBookings] Scoping error, returning default empty list:', error);
    return [];
  }
}

/**
 * Updates the status of a booking (confirmed, cancelled, completed).
 */
export async function updateBookingStatus(
  id: string,
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
) {
  const { db } = await getDashboardTenantContext();
  return await db.booking.update({
    where: { id },
    data: { status },
  });
}

/**
 * Returns KPI analytics overview metrics for the current day.
 */
export async function getOverviewKPIs() {
  try {
    const { db } = await getDashboardTenantContext();

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // 1. Sales Today: Total amount from PAID orders today
    const ordersToday = await db.order.findMany({
      where: {
        status: 'PAID',
        createdAt: { gte: startOfToday, lte: endOfToday },
      },
    });
    const salesToday = ordersToday.reduce(
      (acc: number, curr: any) => acc + Number(curr.totalAmount),
      0
    );

    // 2. Appointments Today: Count of active bookings scheduled for today
    const appointmentsTodayCount = await db.booking.count({
      where: {
        status: 'CONFIRMED',
        startTime: { gte: startOfToday, lte: endOfToday },
      },
    });

    // 3. Active Products count
    const activeProductsCount = await db.product.count({
      where: { isActive: true },
    });

    // 4. New Customers count (registered in the last 30 days)
    const newCustomersCount = await db.customerProfile.count({
      where: {
        createdAt: { gte: thirtyDaysAgo },
      },
    });

    return {
      salesToday,
      appointmentsTodayCount,
      activeProductsCount,
      newCustomersCount,
    };
  } catch (error) {
    console.log('[getOverviewKPIs] Scoping error, returning default analytics zeros:', error);
    return {
      salesToday: 0,
      appointmentsTodayCount: 0,
      activeProductsCount: 0,
      newCustomersCount: 0,
    };
  }
}

/**
 * Updates storefront styling appearance.
 */
export async function updateAppearance(data: {
  primaryColor?: string;
  accentColor?: string;
  logoUrl?: string;
  fontFamily?: string;
}) {
  const { business } = await getDashboardTenantContext();

  return await prisma.business.update({
    where: { id: business.id },
    data,
  });
}

/**
 * Creates a product category.
 */
export async function createCategory(name: string) {
  const { db } = await getDashboardTenantContext();
  return await db.category.create({
    data: { name } as any,
  });
}

/**
 * Retrieves all product categories.
 */
export async function getCategories() {
  try {
    const { db } = await getDashboardTenantContext();
    return await db.category.findMany({
      orderBy: { name: 'asc' },
    });
  } catch (error) {
    console.log('[getCategories] Scoping error, returning default empty list:', error);
    return [];
  }
}

// ==========================================
// 2. PUBLIC CUSTOMER STOREFRONT ACTIONS
// ==========================================

/**
 * Fetches products, services, and categories for a given storefront.
 */
export async function getStoreCatalog(slug: string) {
  const business = await prisma.business.findUnique({
    where: { slug },
  });

  if (!business) {
    throw new Error('STOREFRONT_NOT_FOUND');
  }

  const tenantDb = getTenantPrisma(business.id);

  const [products, services, categories] = await Promise.all([
    tenantDb.product.findMany({ where: { isActive: true }, include: { category: true } }),
    tenantDb.service.findMany({ where: { isActive: true } }),
    tenantDb.category.findMany(),
  ]);

  return { business, products, services, categories };
}

/**
 * Evaluates business schedules and booking conflicts to return free time slots.
 */
export async function getAvailableTimes(
  slug: string,
  serviceId: string,
  dateStr: string
) {
  const business = await prisma.business.findUnique({
    where: { slug },
  });
  if (!business) {
    throw new Error('STOREFRONT_NOT_FOUND');
  }

  const tenantDb = getTenantPrisma(business.id);

  const service = await tenantDb.service.findUnique({
    where: { id: serviceId },
  });
  if (!service) {
    throw new Error('SERVICE_NOT_FOUND');
  }

  const targetDate = new Date(`${dateStr}T00:00:00`);
  const dayOfWeek = targetDate.getDay();

  const schedule = await tenantDb.availability.findFirst({
    where: {
      dayOfWeek,
      specificDate: null,
      isActive: true,
    },
  });

  if (!schedule) {
    return [];
  }

  const startOfDay = new Date(`${dateStr}T00:00:00Z`);
  const endOfDay = new Date(`${dateStr}T23:59:59Z`);

  const bookings = await tenantDb.booking.findMany({
    where: {
      startTime: { gte: startOfDay, lte: endOfDay },
      OR: [
        { status: 'CONFIRMED' },
        {
          status: 'PENDING',
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } }
          ]
        }
      ]
    },
  });

  const bookingRanges = bookings.map((b: any) => ({
    start: b.startTime,
    end: b.endTime,
  }));

  return calculateGlobalSlots(
    schedule.startTime,
    schedule.endTime,
    service.durationMin,
    bookingRanges,
    1 // Concurrency limit
  );
}

/**
 * Creates a pending booking reservation (locks slot temporarily before checkout).
 * Double-checks slot availability to prevent race conditions.
 */
export async function createBookingIntent(data: {
  slug: string;
  serviceId: string;
  startTimeStr: string; // ISO string format
  customerInfo: { name: string; email: string; phone?: string; notes?: string };
}) {
  const business = await prisma.business.findUnique({
    where: { slug: data.slug },
  });
  if (!business) {
    throw new Error('STOREFRONT_NOT_FOUND');
  }

  const tenantDb = getTenantPrisma(business.id);

  const service = await tenantDb.service.findUnique({
    where: { id: data.serviceId },
  });
  if (!service) {
    throw new Error('SERVICE_NOT_FOUND');
  }

  const startTime = new Date(data.startTimeStr);

  // DOUBLE-CHECK SLOT AVAILABILITY (Tarea G3)
  const dayOfWeek = startTime.getDay();
  const schedule = await tenantDb.availability.findFirst({
    where: {
      dayOfWeek,
      specificDate: null,
      isActive: true,
    },
  });

  if (!schedule) {
    throw new Error('SLOT_CONFLICT'); // Closed
  }

  const dateStr = startTime.toISOString().split('T')[0];
  const startOfDay = new Date(`${dateStr}T00:00:00Z`);
  const endOfDay = new Date(`${dateStr}T23:59:59Z`);

  const bookings = await tenantDb.booking.findMany({
    where: {
      startTime: { gte: startOfDay, lte: endOfDay },
      OR: [
        { status: 'CONFIRMED' },
        {
          status: 'PENDING',
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } }
          ]
        }
      ]
    },
  });

  const bookingRanges = bookings.map((b: any) => ({
    start: b.startTime,
    end: b.endTime,
  }));

  const availableSlots = calculateGlobalSlots(
    schedule.startTime,
    schedule.endTime,
    service.durationMin,
    bookingRanges,
    1 // Capacity limit
  );

  const hours = startTime.getHours().toString().padStart(2, '0');
  const minutes = startTime.getMinutes().toString().padStart(2, '0');
  const targetTimeStr = `${hours}:${minutes}`;

  const slotIsAvailable = availableSlots.some(
    (slot) => slot.startTime === targetTimeStr
  );

  if (!slotIsAvailable) {
    throw new Error('SLOT_CONFLICT');
  }

  const endTime = new Date(startTime.getTime() + service.durationMin * 60000);

  // 1. Upsert business-scoped Customer Profile
  const customerProfile = await tenantDb.customerProfile.upsert({
    where: {
      businessId_email: {
        businessId: business.id,
        email: data.customerInfo.email.toLowerCase(),
      },
    },
    update: {
      name: data.customerInfo.name,
      phone: data.customerInfo.phone,
    },
    create: {
      email: data.customerInfo.email.toLowerCase(),
      name: data.customerInfo.name,
      phone: data.customerInfo.phone,
    } as any,
  });

  // 2. Create the pending Booking record with 15 minutes lock
  const booking = await tenantDb.booking.create({
    data: {
      serviceId: service.id,
      customerProfileId: customerProfile.id,
      startTime,
      endTime,
      notes: data.customerInfo.notes,
      status: 'PENDING',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    } as any,
  });

  return { bookingId: booking.id };
}

/**
 * Initiates Stripe Checkout Session using Destination Charges for a shopping cart.
 */
export async function checkoutCart(data: {
  slug: string;
  items: Array<{ productId: string; quantity: number }>;
  customerEmail: string;
}) {
  const business = await prisma.business.findUnique({
    where: { slug: data.slug },
  });
  if (!business || !business.stripeConnectAccountId || !business.isOnboarded) {
    throw new Error('MERCHANT_PAYMENTS_NOT_CONFIGURED');
  }

  const tenantDb = getTenantPrisma(business.id);

  const dbProducts = await tenantDb.product.findMany({
    where: {
      id: { in: data.items.map((i) => i.productId) },
    },
  });

  const lineItems = data.items.map((cartItem) => {
    const prod = dbProducts.find((p: any) => p.id === cartItem.productId);
    if (!prod) throw new Error(`PRODUCT_NOT_FOUND: ${cartItem.productId}`);
    return {
      price_data: {
        currency: 'usd',
        product_data: { name: prod.name },
        unit_amount: Math.round(Number(prod.price) * 100),
      },
      quantity: cartItem.quantity,
    };
  });

  const totalCents = lineItems.reduce((acc, curr) => acc + curr.price_data.unit_amount * curr.quantity, 0);
  const applicationFeeCents = Math.round(totalCents * 0.05);

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    customer_email: data.customerEmail,
    line_items: lineItems,
    mode: 'payment',
    payment_intent_data: {
      application_fee_amount: applicationFeeCents,
      transfer_data: {
        destination: business.stripeConnectAccountId,
      },
    },
    metadata: {
      businessId: business.id,
      type: 'PRODUCT_ORDER',
      itemsJson: JSON.stringify(data.items),
    },
    success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/${data.slug}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/${data.slug}/catalog`,
  });

  return { checkoutUrl: session.url };
}

/**
 * Initiates Stripe Checkout Session using Destination Charges for a specific booking reservation.
 */
export async function checkoutBooking(data: {
  bookingId: string;
  slug: string;
  customerEmail: string;
}) {
  const business = await prisma.business.findUnique({
    where: { slug: data.slug },
  });
  if (!business || !business.stripeConnectAccountId || !business.isOnboarded) {
    throw new Error('MERCHANT_PAYMENTS_NOT_CONFIGURED');
  }

  const tenantDb = getTenantPrisma(business.id);

  const booking = await tenantDb.booking.findUnique({
    where: { id: data.bookingId },
    include: { service: true },
  });

  if (!booking) {
    throw new Error('BOOKING_NOT_FOUND');
  }

  if (booking.status === 'CONFIRMED') {
    throw new Error('BOOKING_ALREADY_CONFIRMED');
  }
  if (booking.expiresAt && booking.expiresAt < new Date()) {
    throw new Error('BOOKING_LOCK_EXPIRED');
  }

  const lineItems = [
    {
      price_data: {
        currency: 'usd',
        product_data: {
          name: `Reserva: ${booking.service.name}`,
          description: `Fecha: ${booking.startTime.toLocaleDateString()} a las ${booking.startTime.toLocaleTimeString()}`,
        },
        unit_amount: Math.round(Number(booking.service.price) * 100),
      },
      quantity: 1,
    },
  ];

  const totalCents = lineItems[0].price_data.unit_amount;
  const applicationFeeCents = Math.round(totalCents * 0.05);

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    customer_email: data.customerEmail,
    line_items: lineItems,
    mode: 'payment',
    payment_intent_data: {
      application_fee_amount: applicationFeeCents,
      transfer_data: {
        destination: business.stripeConnectAccountId,
      },
    },
    metadata: {
      businessId: business.id,
      type: 'BOOKING_PAYMENT',
      bookingId: booking.id,
    },
    success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/${data.slug}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/${data.slug}/booking/${booking.serviceId}`,
  });

  return { checkoutUrl: session.url };
}
