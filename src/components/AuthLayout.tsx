'use client';

import { useAuth } from '@/lib/hooks/use-auth';
import { usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import AppLayout from './AppLayout';
import { useRouter } from 'next/navigation';
import React from 'react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n-context';

const publicPaths = ['/', '/login'];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isLoading, hasSignInError } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const isPublic = publicPaths.includes(pathname);

  React.useEffect(() => {
    // Stay put on a sign-in error: redirecting would bounce between /login
    // and the route guard, and the login page could replace a guest account.
    if (hasSignInError) return;
    if (!isLoading && user && isPublic) {
      router.refresh();
      router.replace('/dashboard');
    }
    if (!isLoading && !user && !isPublic) {
      router.refresh();
      router.replace('/login');
    }
  }, [isLoading, user, isPublic, router, hasSignInError]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (hasSignInError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-4 text-center">
        <p className="text-muted-foreground">{t('signInFailed')}</p>
        <Button onClick={() => window.location.reload()}>{t('retry')}</Button>
      </div>
    );
  }

  if (isPublic) {
    return <>{children}</>;
  }

  if (!user && !isPublic) {
    // The middleware should have already started the redirect.
    // We show a loader as a fallback.
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  if(user && !isPublic){
      return <AppLayout>{children}</AppLayout>;
  }

  return <>{children}</>;
}
