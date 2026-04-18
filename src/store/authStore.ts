import { create } from 'zustand';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '../api/supabase';

interface AuthState {
  session: Session | null;
  user: SupabaseUser | null;
  isLoading: boolean;
  isOnboarded: boolean;

  initialize: () => Promise<void>;
  signInWithPhone: (phone: string) => Promise<{ error: Error | null }>;
  verifyOtp: (phone: string, token: string) => Promise<{ error: Error | null }>;
  signInWithApple: () => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<{ error: Error | null }>;
  setOnboarded: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  isLoading: true,
  isOnboarded: false,

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      set({ session, user: session?.user ?? null, isLoading: false });

      // Check if user has completed onboarding
      if (session?.user) {
        const { data: profile } = await supabase
          .from('users')
          .select('name')
          .eq('id', session.user.id)
          .single();

        set({ isOnboarded: !!profile?.name });
      }

      // Listen for auth state changes
      supabase.auth.onAuthStateChange((_event, session) => {
        set({ session, user: session?.user ?? null });
      });
    } catch {
      set({ isLoading: false });
    }
  },

  signInWithPhone: async (phone: string) => {
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone });
      return { error: error ? new Error(error.message) : null };
    } catch (e) {
      return { error: e as Error };
    }
  },

  verifyOtp: async (phone: string, token: string) => {
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone,
        token,
        type: 'sms',
      });
      if (error) return { error: new Error(error.message) };
      set({ session: data.session, user: data.session?.user ?? null });
      return { error: null };
    } catch (e) {
      return { error: e as Error };
    }
  },

  signInWithApple: async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
      });
      return { error: error ? new Error(error.message) : null };
    } catch (e) {
      return { error: e as Error };
    }
  },

  signInWithGoogle: async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
      });
      return { error: error ? new Error(error.message) : null };
    } catch (e) {
      return { error: e as Error };
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null, isOnboarded: false });
  },

  deleteAccount: async () => {
    try {
      const { error } = await supabase.functions.invoke('delete-account', {
        method: 'POST',
      });
      if (error) return { error: new Error(error.message) };
      await supabase.auth.signOut();
      set({ session: null, user: null, isOnboarded: false });
      return { error: null };
    } catch (e) {
      return { error: e as Error };
    }
  },

  setOnboarded: (value: boolean) => set({ isOnboarded: value }),
}));
