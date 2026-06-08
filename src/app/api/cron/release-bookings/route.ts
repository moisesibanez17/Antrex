import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization');
  
  // Protect the cron endpoint using a secure secret token header validation
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  try {
    // Update expired pending bookings to CANCELLED (Tarea G3)
    const result = await prisma.booking.updateMany({
      where: {
        status: 'PENDING',
        expiresAt: {
          lt: new Date(),
        },
      },
      data: {
        status: 'CANCELLED',
      },
    });

    console.log(`Cron job cancelled ${result.count} expired pending booking locks`);

    return NextResponse.json({
      success: true,
      releasedCount: result.count,
    });
  } catch (err: any) {
    console.error('Error running release bookings cron job:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
