// src/components/friends/add-friend.tsx
'use client';

import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/i18n-context';
import { useToast } from '@/components/ui/toast';
import { sendFriendRequest } from '@/app/actions';

export function AddFriend({ onSent }: { onSent: () => void }) {
  const [email, setEmail] = React.useState('');
  const [isPending, startTransition] = React.useTransition();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToast();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const target = email.trim();
    if (!user || !target) return;

    startTransition(async () => {
      try {
        const idToken = await user.getIdToken();
        const result = await sendFriendRequest(user.uid, target, idToken);
        if (result.success) {
          addToast(t('friendRequestSent'), 'success');
          setEmail('');
          onSent();
        } else {
          // Keep the email so a typo can be corrected.
          addToast(result.message, 'error');
        }
      } catch (error) {
        addToast(error instanceof Error ? error.message : String(error), 'error');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg bg-card shadow-sm">
      <h3 className="font-semibold text-lg text-foreground">{t('sendFriendRequest')}</h3>
      <p className="text-sm text-muted-foreground">{t('addFriendDesc')}</p>
      <div className="flex space-x-2">
        <Input
          type="email"
          required
          placeholder={t('friendEmailPlaceholder')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : t('sendRequest')}
        </Button>
      </div>
    </form>
  );
}
