import { useEffect } from 'react';
import { useAuthStore } from '../store';

export function useAuth() {
  const store = useAuthStore();

  useEffect(() => {
    if (!store.session && !store.isLoading) {
      store.initialize();
    }
  }, []);

  return {
    isAuthenticated: !!store.session,
    isLoading: store.isLoading,
    isOnboarded: store.isOnboarded,
    user: store.user,
    session: store.session,
    signOut: store.signOut,
  };
}
