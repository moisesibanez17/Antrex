import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
  const { userId, orgId, orgRole, sessionClaims } = auth();

  // Decode JWT without verification to inspect claims
  const sessionCookie = cookies().get('__session')?.value;
  let jwtPayload: any = null;
  if (sessionCookie) {
    try {
      const [, payload] = sessionCookie.split('.');
      jwtPayload = JSON.parse(Buffer.from(payload, 'base64url').toString());
    } catch {
      jwtPayload = 'failed to decode';
    }
  }

  return NextResponse.json({
    clerk_auth: { userId, orgId, orgRole },
    sessionClaims,
    jwt_org_id: jwtPayload?.org_id ?? 'NOT IN TOKEN',
    jwt_payload: jwtPayload,
    cookie_present: !!sessionCookie,
  });
}
