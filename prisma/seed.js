const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // Clean up existing records
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "User", "Business", "Membership", "CustomerProfile", "Product", "Service", "Availability", "Booking", "Order", "OrderItem", "Category" CASCADE;');

  // 1. Create a Global User
  const user = await prisma.user.create({
    data: {
      email: 'owner@testshop.com',
      firstName: 'John',
      lastName: 'Doe',
      clerkUserId: 'user_clerk_test_owner',
    },
  });

  // 2. Create the Tenant Business
  // We use the Clerk Organization ID as the primary key id
  const businessId = 'org_clerk_test'; 
  const business = await prisma.business.create({
    data: {
      id: businessId,
      name: 'Alpha Wellness & Products',
      slug: 'alpha-wellness',
      stripeConnectAccountId: 'acct_1H1Z2A3B4C5D6E7F', // Mock Stripe Connect ID
      isOnboarded: true,
      primaryColor: '220 90% 56%', // HSL Blue
      accentColor: '262 83% 58%',   // HSL Violet
      fontFamily: 'Inter, sans-serif',
    },
  });

  // 3. Link Owner User to the Business Tenant
  await prisma.membership.create({
    data: {
      userId: user.id,
      businessId: business.id,
      role: 'OWNER',
    },
  });

  // 4. Create Product Category
  const category = await prisma.category.create({
    data: {
      businessId: business.id,
      name: 'Cuidado Personal',
    },
  });

  // 5. Create 3 Products (In Stock, Low Stock, Out of Stock)
  const productInStock = await prisma.product.create({
    data: {
      businessId: business.id,
      categoryId: category.id,
      name: 'Aceite Esencial de Eucalipto',
      description: 'Aceite 100% natural purificante de 15ml.',
      price: 19.99,
      stock: 50,
      sku: 'OIL-EUC-15',
      images: ['https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=500'],
      isActive: true,
    },
  });

  const productLowStock = await prisma.product.create({
    data: {
      businessId: business.id,
      categoryId: category.id,
      name: 'Crema Hidratante Facial Orgánica',
      description: 'Con aloe vera y ácido hialurónico.',
      price: 45.50,
      stock: 3, // Low stock triggers warning
      sku: 'CRM-FAC-50',
      images: ['https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500'],
      isActive: true,
    },
  });

  const productOutOfStock = await prisma.product.create({
    data: {
      businessId: business.id,
      categoryId: category.id,
      name: 'Protector Solar FPS 50+',
      description: 'Protección diaria resistente al agua.',
      price: 29.99,
      stock: 0, // Out of stock
      sku: 'SUN-PRO-100',
      images: ['https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=500'],
      isActive: true,
    },
  });

  // 6. Create 3 Services (duration variations)
  const serviceShort = await prisma.service.create({
    data: {
      businessId: business.id,
      name: 'Masaje Expreso de Espalda',
      description: 'Masaje relajante enfocado en cuello y espalda alta.',
      price: 35.00,
      durationMin: 30,
      isActive: true,
    },
  });

  const serviceMedium = await prisma.service.create({
    data: {
      businessId: business.id,
      name: 'Limpieza Facial Profunda',
      description: 'Exfoliación, extracción e hidratación profunda.',
      price: 65.00,
      durationMin: 60,
      isActive: true,
    },
  });

  const serviceLong = await prisma.service.create({
    data: {
      businessId: business.id,
      name: 'Sesión Completa Spa & Sauna',
      description: 'Circuito húmedo de 90 minutos con masaje corporal.',
      price: 120.00,
      durationMin: 90,
      isActive: true,
    },
  });

  // 7. Create Global Availability (Monday to Saturday, 09:00 - 18:00)
  const daysToSeed = [1, 2, 3, 4, 5, 6]; // Mon-Sat
  for (const day of daysToSeed) {
    await prisma.availability.create({
      data: {
        businessId: business.id,
        dayOfWeek: day,
        startTime: '09:00',
        endTime: '18:00',
      },
    });
  }

  // 8. Create Customer Profiles for bookings
  const customer1 = await prisma.customerProfile.create({
    data: { businessId: business.id, name: 'Alice Smith', email: 'alice@gmail.com', phone: '+1234567890' },
  });
  const customer2 = await prisma.customerProfile.create({
    data: { businessId: business.id, name: 'Bob Jones', email: 'bob@gmail.com', phone: '+1987654321' },
  });
  const customer3 = await prisma.customerProfile.create({
    data: { businessId: business.id, name: 'Charlie Miller', email: 'charlie@gmail.com', phone: '+1555555555' },
  });

  // 9. Bookings in the current week (June 8, 2026 is Monday)
  // Let's create bookings at specific dates
  const bookingsData = [
    {
      serviceId: serviceShort.id,
      customerProfileId: customer1.id,
      startTime: new Date('2026-06-08T10:00:00Z'),
      endTime: new Date('2026-06-08T10:30:00Z'),
      status: 'CONFIRMED',
      notes: 'Prefiere aromaterapia de lavanda.',
    },
    {
      serviceId: serviceMedium.id,
      customerProfileId: customer2.id,
      startTime: new Date('2026-06-08T14:00:00Z'),
      endTime: new Date('2026-06-08T15:00:00Z'),
      status: 'CONFIRMED',
      notes: 'Primera visita.',
    },
    {
      serviceId: serviceShort.id,
      customerProfileId: customer3.id,
      startTime: new Date('2026-06-09T11:30:00Z'),
      endTime: new Date('2026-06-09T12:00:00Z'),
      status: 'CONFIRMED',
    },
    {
      serviceId: serviceLong.id,
      customerProfileId: customer1.id,
      startTime: new Date('2026-06-10T15:00:00Z'),
      endTime: new Date('2026-06-10T16:30:00Z'),
      status: 'PENDING',
      expiresAt: new Date('2026-06-10T15:15:00Z'), // lock expiry
    },
    {
      serviceId: serviceMedium.id,
      customerProfileId: customer2.id,
      startTime: new Date('2026-06-11T09:30:00Z'),
      endTime: new Date('2026-06-11T10:30:00Z'),
      status: 'CONFIRMED',
    },
  ];

  for (const booking of bookingsData) {
    await prisma.booking.create({
      data: {
        businessId: business.id,
        ...booking,
      },
    });
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
