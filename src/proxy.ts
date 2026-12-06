import { NextRequest, NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';

// Routes that don't require authentication
const publicPaths = ['/', '/login'];

// This only decides which page shell to show. Every Server Action still
// verifies the caller's ID token itself, so data never depends on this guard.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const sessionCookie = request.cookies.get('__session')?.value;

  let isLoggedIn = false;
  if (sessionCookie) {
    try {
      await adminAuth.verifySessionCookie(sessionCookie);
      isLoggedIn = true;
    } catch {
      // Expired or forged cookie: treated as signed out and removed below.
    }
  }

  const isPublic = publicPaths.includes(path);

  let response: NextResponse;
  if (isLoggedIn && isPublic) {
    response = NextResponse.redirect(new URL('/dashboard', request.url));
  } else if (!isLoggedIn && !isPublic) {
    response = NextResponse.redirect(new URL('/login', request.url));
  } else {
    response = NextResponse.next();
  }

  if (sessionCookie && !isLoggedIn) {
    response.cookies.delete('__session');
  }
  return response;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
