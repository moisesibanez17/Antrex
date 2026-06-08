import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

type ClerkWebhookEvent = {
  data: any;
  object: 'event';
  type: string;
};

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    console.error('Missing CLERK_WEBHOOK_SECRET environment variable');
    return new Response('Please add CLERK_WEBHOOK_SECRET from Clerk Dashboard to .env', {
      status: 500,
    });
  }

  // Get headers for Svix verification
  const headerPayload = headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  // If headers are missing, abort
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Error: Missing svix headers', {
      status: 400,
    });
  }

  // Get raw body payload
  const payload = await req.json();
  const body = JSON.stringify(payload);

  // Create new Svix instance with secret
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: ClerkWebhookEvent;

  // Verify webhook signature
  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as ClerkWebhookEvent;
  } catch (err) {
    console.error('Error verifying Clerk webhook:', err);
    return new Response('Error: Verification failed', {
      status: 400,
    });
  }

  const { type } = evt;
  const { id: eventId } = evt.data;

  console.log(`Clerk Webhook received event ID: ${eventId}, Type: ${type}`);

  try {
    // ----------------------------------------------------
    // 1. Sync Users (user.created)
    // ----------------------------------------------------
    if (type === 'user.created') {
      const { id, email_addresses, first_name, last_name } = evt.data;
      const email = email_addresses?.[0]?.email_address;

      if (!email) {
        return new Response('Error: User created without email address', { status: 400 });
      }

      await prisma.user.create({
        data: {
          clerkUserId: id,
          email: email.toLowerCase(),
          firstName: first_name || null,
          lastName: last_name || null,
        },
      });

      console.log(`Synced user ${id} to database`);
    }

    // ----------------------------------------------------
    // 2. Sync Organizations -> Businesses (organization.created)
    // ----------------------------------------------------
    if (type === 'organization.created') {
      const { id, name, slug } = evt.data;

      // Clean slug fallback
      const tenantSlug = slug || `org-${id.substring(4, 12)}`;

      await prisma.business.create({
        data: {
          id: id, // Explicitly write Clerk Organization ID as our primary key
          name: name,
          slug: tenantSlug.toLowerCase(),
        },
      });

      console.log(`Synced Clerk Organization ${id} to Business table`);
    }

    // ----------------------------------------------------
    // 3. Sync User-Tenant Memberships (organizationMembership.created)
    // ----------------------------------------------------
    if (type === 'organizationMembership.created') {
      const { organization, public_user_data, role } = evt.data;
      const clerkUserId = public_user_data?.user_id;
      const clerkOrgId = organization?.id;

      if (!clerkUserId || !clerkOrgId) {
        return new Response('Error: Missing membership metadata', { status: 400 });
      }

      // Find local records
      const user = await prisma.user.findUnique({
        where: { clerkUserId },
      });

      const business = await prisma.business.findUnique({
        where: { id: clerkOrgId },
      });

      if (!user || !business) {
        console.warn(`Postponing membership sync: User (${clerkUserId}) or Business (${clerkOrgId}) not found locally yet.`);
        return new Response('Prerequisites not found in local db, deferring', { status: 202 });
      }

      // Map Clerk role structure to our database UserRole enum
      let mappedRole: 'OWNER' | 'ADMIN' | 'STAFF' = 'STAFF';
      if (role === 'org:admin') {
        mappedRole = 'ADMIN';
      } else if (role === 'org:owner' || role === 'owner') {
        mappedRole = 'OWNER';
      }

      await prisma.membership.upsert({
        where: {
          userId_businessId: {
            userId: user.id,
            businessId: business.id,
          },
        },
        update: {
          role: mappedRole,
        },
        create: {
          userId: user.id,
          businessId: business.id,
          role: mappedRole,
        },
      });

      console.log(`Synced membership for User ${clerkUserId} in Organization ${clerkOrgId} as ${mappedRole}`);
    }

    // ----------------------------------------------------
    // 4. Handle Membership removal (organizationMembership.deleted)
    // ----------------------------------------------------
    if (type === 'organizationMembership.deleted') {
      const { organization, public_user_data } = evt.data;
      const clerkUserId = public_user_data?.user_id;
      const clerkOrgId = organization?.id;

      if (clerkUserId && clerkOrgId) {
        const user = await prisma.user.findUnique({
          where: { clerkUserId },
        });

        if (user) {
          await prisma.membership.deleteMany({
            where: {
              userId: user.id,
              businessId: clerkOrgId,
            },
          });
          console.log(`Removed membership for User ${clerkUserId} in Organization ${clerkOrgId}`);
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error handling Clerk Webhook action:', error);
    return new Response('Database operation failed during webhook sync', { status: 500 });
  }
}
