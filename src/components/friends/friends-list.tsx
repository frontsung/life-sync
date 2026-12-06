// src/components/friends/friends-list.tsx
'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { UserProfile } from '@/lib/types';

interface FriendAction {
  label: string;
  variant: 'default' | 'outline' | 'destructive';
  onClick: (uid: string) => void;
}

interface FriendsListProps {
  profiles: UserProfile[];
  emptyMessage: string;
  actions: FriendAction[];
  disabled?: boolean;
}

export function FriendsList({ profiles, emptyMessage, actions, disabled = false }: FriendsListProps) {
  if (profiles.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {profiles.map((profile) => (
        <div key={profile.uid} className="flex items-center justify-between gap-4 p-4 bg-muted/20 rounded-lg border">
          <div className="flex items-center space-x-4 min-w-0">
            <Image
              src={profile.photoURL || '/default-avatar.svg'}
              alt={profile.displayName || 'User'}
              width={40}
              height={40}
              unoptimized
              className="w-10 h-10 rounded-full object-cover flex-shrink-0"
            />
            <div className="min-w-0">
              <p className="font-semibold text-foreground truncate">{profile.displayName || 'Anonymous User'}</p>
              <p className="text-sm text-muted-foreground truncate">{profile.email}</p>
            </div>
          </div>
          {actions.length > 0 && (
            <div className="flex gap-2 flex-shrink-0">
              {actions.map((action) => (
                <Button
                  key={action.label}
                  size="sm"
                  variant={action.variant}
                  disabled={disabled}
                  onClick={() => action.onClick(profile.uid)}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
