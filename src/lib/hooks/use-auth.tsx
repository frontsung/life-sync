// src/lib/hooks/use-auth.ts
import { useState, useEffect, useContext, createContext, ReactNode } from 'react';
import { User as FirebaseAuthUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { getOrCreateUserProfile } from '@/app/actions';
import { UserProfile } from '@/lib/types';

// The shape of the authentication state
interface AuthState {
  user: FirebaseAuthUser | null;
  userProfile: UserProfile | null;
  isLoading: boolean;
  // Set when Firebase says the user is signed in but the app could not finish
  // setting up (profile or server session). The Firebase sign-in is left alone.
  hasSignInError: boolean;
}

// The shape of the context value
interface AuthContextType extends AuthState {
  // We might add functions here later, e.g., signOut
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    userProfile: null,
    isLoading: true,
    hasSignInError: false,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        let profile: UserProfile | null = null;
        let failure: unknown = null;
        try {
          const token = await firebaseUser.getIdToken();

          const profileResult = await getOrCreateUserProfile({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
          }, token);
          if (profileResult && 'error' in profileResult) {
            throw new Error(profileResult.error);
          }
          profile = profileResult;

          // Create the server session that the route guard checks
          const response = await fetch('/api/sessionLogin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken: token }),
          });
          if (!response.ok) {
            throw new Error(`Session login failed (${response.status})`);
          }
        } catch (error) {
          failure = error ?? new Error('Unknown sign-in failure');
        }

        if (failure) {
          // Do not sign out here: a guest account cannot be signed back into,
          // so one network blip would lock the user out of their data. Report
          // the failure and let AuthLayout offer a retry instead.
          console.error("Sign-in could not be completed:", failure);
          setAuthState({ user: null, userProfile: null, isLoading: false, hasSignInError: true });
        } else {
          setAuthState({
            user: firebaseUser,
            userProfile: profile,
            isLoading: false,
            hasSignInError: false,
          });
        }
      } else {
        // User is signed out: drop any leftover session cookie so the route
        // guard does not treat this browser as logged in.
        try {
          await fetch('/api/sessionLogout', { method: 'POST' });
        } catch (error) {
          console.error("Error clearing server session:", error);
        }
        setAuthState({ user: null, userProfile: null, isLoading: false, hasSignInError: false });
      }
    });

    return () => unsubscribe();
  }, []);

  // We no longer need a separate idToken in the context state,
  // as it's an implementation detail for server actions.
  // Components that need it can get it from `user.getIdToken()`.
  const contextValue = {
    ...authState,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
