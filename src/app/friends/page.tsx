// src/app/friends/page.tsx
'use client';

import * as React from 'react';
import { Loader2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import { useAuth } from '@/lib/hooks/use-auth';
import { useLanguage } from '@/lib/i18n-context';
import { useToast } from '@/components/ui/toast';
import { FriendsList } from '@/components/friends/friends-list';
import { AddFriend } from '@/components/friends/add-friend';
import { FriendsOverview } from '@/lib/types';
import {
  getFriendsOverview,
  acceptFriendRequest,
  rejectFriendRequest,
  removeFriend,
} from '@/app/actions';

type Tab = 'friends' | 'requests' | 'add';
type ActionResult = { success: boolean; message: string };

const emptyOverview: FriendsOverview = { friends: [], requestsReceived: [], requestsSent: [] };

async function loadOverview(user: User) {
  const idToken = await user.getIdToken();
  return getFriendsOverview(idToken);
}

export default function FriendsPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = React.useState<Tab>('friends');
  const [overview, setOverview] = React.useState<FriendsOverview>(emptyOverview);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!user) return;
    let cancelled = false;
    loadOverview(user)
      .then((result) => {
        if (cancelled) return;
        if ('error' in result) {
          console.error('Failed to fetch friends:', result.error);
        } else {
          setOverview(result);
        }
      })
      .catch((error) => console.error('Failed to fetch friends:', error))
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const fetchOverview = async () => {
    if (!user) return;
    try {
      const result = await loadOverview(user);
      if ('error' in result) {
        addToast(result.error, 'error');
      } else {
        setOverview(result);
      }
    } catch (error) {
      console.error('Failed to fetch friends:', error);
    }
  };

  const runAction = (
    action: (uid: string, idToken: string) => Promise<ActionResult>,
    successMessage: string,
  ) => {
    startTransition(async () => {
      if (!user) return;
      try {
        const idToken = await user.getIdToken();
        const result = await action(user.uid, idToken);
        addToast(result.success ? successMessage : result.message, result.success ? 'success' : 'error');
      } catch (error) {
        addToast(error instanceof Error ? error.message : String(error), 'error');
      }
      await fetchOverview();
    });
  };

  if (isAuthLoading || !user || isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'friends', label: `${t('myFriends')} (${overview.friends.length})` },
    { id: 'requests', label: `${t('friendRequests')} (${overview.requestsReceived.length})` },
    { id: 'add', label: t('addFriend') },
  ];

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <h1 className="text-3xl font-bold text-foreground">{t('friends')}</h1>

      <div className="flex space-x-4 border-b border-muted overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`py-2 px-4 whitespace-nowrap ${activeTab === tab.id ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground'}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-8">
        {activeTab === 'friends' && (
          <FriendsList
            profiles={overview.friends}
            emptyMessage={t('noFriends')}
            disabled={isPending}
            actions={[
              {
                label: t('removeFriend'),
                variant: 'destructive',
                onClick: (friendUid) =>
                  runAction((uid, idToken) => removeFriend(uid, friendUid, idToken), t('friendRemoved')),
              },
            ]}
          />
        )}

        {activeTab === 'requests' && (
          <FriendsList
            profiles={overview.requestsReceived}
            emptyMessage={t('noFriendRequests')}
            disabled={isPending}
            actions={[
              {
                label: t('accept'),
                variant: 'default',
                onClick: (senderUid) =>
                  runAction((uid, idToken) => acceptFriendRequest(uid, senderUid, idToken), t('requestAccepted')),
              },
              {
                label: t('reject'),
                variant: 'outline',
                onClick: (senderUid) =>
                  runAction((uid, idToken) => rejectFriendRequest(uid, senderUid, idToken), t('requestRejected')),
              },
            ]}
          />
        )}

        {activeTab === 'add' && (
          <>
            <AddFriend onSent={fetchOverview} />
            {overview.requestsSent.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground">{t('sentRequests')}</h3>
                <FriendsList profiles={overview.requestsSent} emptyMessage="" actions={[]} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
