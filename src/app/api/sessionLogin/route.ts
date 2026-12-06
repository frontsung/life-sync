import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';

const SESSION_DURATION_MS = 60 * 60 * 24 * 5 * 1000; // 5 days

export async function POST(request: NextRequest) {
  let idToken: unknown;
  try {
    ({ idToken } = await request.json());
  } catch {
    idToken = undefined;
  }

  if (typeof idToken !== 'string' || idToken === '') {
    return NextResponse.json({ success: false, message: 'idToken is required' }, { status: 400 });
  }

  try {
    // createSessionCookie takes milliseconds; the cookie's maxAge takes seconds.
    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn: SESSION_DURATION_MS });
    const response = NextResponse.json({ success: true, message: 'Signed in successfully' });
    response.cookies.set('__session', sessionCookie, {
      maxAge: SESSION_DURATION_MS / 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
    return response;
  } catch (error) {
    console.error("Error creating session cookie:", error);
    return NextResponse.json({ success: false, message: 'Failed to create session cookie' }, { status: 401 });
  }
}
