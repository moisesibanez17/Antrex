import { NextResponse } from 'next/server';
import { prisma, getTenantPrisma } from '@/lib/db';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-04-10',
});

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature') || '';

  let event: Stripe.Event;

  try {
    if (endpointSecret) {
      event = stripe.webhooks.constructEvent(body, signature, endpointSecret);
    } else {
      // Fallback for development without local webhook keys configured
      event = JSON.parse(body);
    }
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return new NextResponse(`Webhook Error: ${err.message}`, { status: 400 });
  }

  const session = event.data.object as Stripe.Checkout.Session;

  // Handle successful checkout payments
  if (event.type === 'checkout.session.completed') {
    const businessId = session.metadata?.businessId;
    const paymentType = session.metadata?.type; // e.g., 'PRODUCT_ORDER' or 'BOOKING'

    if (!businessId) {
      console.warn('Webhook received checkout session without businessId metadata');
      return NextResponse.json({ received: true });
    }

    const tenantDb = getTenantPrisma(businessId);

    // 1. Process Product Storefront Order Fulfillments
    if (paymentType === 'PRODUCT_ORDER') {
      const itemsJson = session.metadata?.itemsJson;
      const items: Array<{ productId: string; quantity: number }> = itemsJson
        ? JSON.parse(itemsJson)
        : [];

      // Find or create customer profile by session details
      const customerEmail = session.customer_details?.email?.toLowerCase();
      const customerName = session.customer_details?.name || 'Storefront Customer';
      const customerPhone = session.customer_details?.phone;

      if (!customerEmail) {
        console.error('Checkout completed without email address');
        return new NextResponse('Missing customer email', { status: 400 });
      }

      await prisma.$transaction(async (tx: any) => {
        // Find or create customer profile scoped to this business
        const customerProfile = await tx.customerProfile.upsert({
          where: {
            businessId_email: {
              businessId,
              email: customerEmail,
            },
          },
          update: {
            name: customerName,
            phone: customerPhone,
          },
          create: {
            businessId,
            email: customerEmail,
            name: customerName,
            phone: customerPhone,
          },
        });

        // Create the official paid order record
        const order = await tx.order.create({
          data: {
            businessId,
            customerProfileId: customerProfile.id,
            totalAmount: (session.amount_total || 0) / 100, // convert back to decimal
            status: 'PAID',
            stripeSessionId: session.id,
          },
        });

        // Insert order line items and adjust inventory counts
        for (const item of items) {
          const product = await tx.product.findUnique({
            where: { id: item.productId },
          });

          if (!product) {
            throw new Error(`Product ${item.productId} not found during order processing`);
          }

          // Create order item detail
          await tx.orderItem.create({
            data: {
              orderId: order.id,
              productId: product.id,
              quantity: item.quantity,
              price: product.price,
            },
          });

          // Decrement stock inventory level
          await tx.product.update({
            where: { id: product.id },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          });
        }
      });

      console.log(`Order ${session.id} fulfilled successfully for business ${businessId}`);
    }

    // 2. Process Booking Citas
    if (paymentType === 'BOOKING_PAYMENT') {
      const bookingId = session.metadata?.bookingId;
      if (bookingId) {
        await tenantDb.booking.update({
          where: { id: bookingId },
          data: {
            status: 'CONFIRMED',
            stripePaymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : null,
          },
        });
        console.log(`Booking ${bookingId} confirmed successfully for business ${businessId}`);
      }
    }
  }

  return NextResponse.json({ received: true });
}
