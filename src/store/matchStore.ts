import { create } from 'zustand';
import { supabase } from '../api/supabase';
import {
  Match,
  MatchWithProfile,
  ProfileCard,
  SwipeAction,
  SwipeRequest,
  SwipeResponse,
  LikedContentType,
} from '../types';

interface MatchState {
  matches: MatchWithProfile[];
  discoverProfiles: ProfileCard[];
  currentIndex: number;
  isLoading: boolean;
  hasMore: boolean;
  newMatchProfile: ProfileCard | null; // for match animation
  newMatchId: string | null;

  fetchMatches: () => Promise<void>;
  fetchDiscoverProfiles: (params: {
    latitude: number;
    longitude: number;
    maxDistance: number;
    minAge: number;
    maxAge: number;
  }) => Promise<void>;
  processSwipe: (request: SwipeRequest) => Promise<SwipeResponse>;
  nextProfile: () => void;
  unmatch: (matchId: string) => Promise<void>;
  clearNewMatch: () => void;
}

export const useMatchStore = create<MatchState>((set, get) => ({
  matches: [],
  discoverProfiles: [],
  currentIndex: 0,
  isLoading: false,
  hasMore: true,
  newMatchProfile: null,
  newMatchId: null,

  fetchMatches: async () => {
    set({ isLoading: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: matchesData } = await supabase
        .from('matches')
        .select('*')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .eq('is_active', true)
        .order('matched_at', { ascending: false });

      if (!matchesData) {
        set({ isLoading: false });
        return;
      }

      const matchesWithProfiles: MatchWithProfile[] = await Promise.all(
        matchesData.map(async (match: Match) => {
          const otherUserId =
            match.user1_id === user.id ? match.user2_id : match.user1_id;

          const [profileRes, photosRes, promptsRes, messagesRes] = await Promise.all([
            supabase.from('users').select('*').eq('id', otherUserId).single(),
            supabase.from('photos').select('*').eq('user_id', otherUserId).order('position'),
            supabase.from('prompts').select('*').eq('user_id', otherUserId).order('position'),
            supabase
              .from('messages')
              .select('*')
              .eq('match_id', match.id)
              .order('created_at', { ascending: false })
              .limit(1),
          ]);

          const unreadRes = await supabase
            .from('messages')
            .select('id', { count: 'exact' })
            .eq('match_id', match.id)
            .neq('sender_id', user.id)
            .eq('is_read', false);

          return {
            match,
            profile: {
              user: profileRes.data,
              photos: photosRes.data || [],
              prompts: promptsRes.data || [],
            },
            lastMessage: messagesRes.data?.[0] || undefined,
            unreadCount: unreadRes.count || 0,
          } as MatchWithProfile;
        })
      );

      set({ matches: matchesWithProfiles, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchDiscoverProfiles: async (params) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.functions.invoke('discover-profiles', {
        body: {
          latitude: params.latitude,
          longitude: params.longitude,
          max_distance: params.maxDistance,
          min_age: params.minAge,
          max_age: params.maxAge,
          page: 0,
          limit: 20,
        },
      });

      if (error) throw error;

      set({
        discoverProfiles: data?.profiles || [],
        currentIndex: 0,
        isLoading: false,
        hasMore: (data?.profiles?.length || 0) >= 20,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  processSwipe: async (request: SwipeRequest) => {
    try {
      const { data, error } = await supabase.functions.invoke('process-swipe', {
        body: request,
      });

      if (error) throw error;

      const response = data as SwipeResponse;

      if (response.matched) {
        const { discoverProfiles, currentIndex } = get();
        set({
          newMatchProfile: discoverProfiles[currentIndex],
          newMatchId: response.match_id ?? null,
        });
        // Refresh matches list
        get().fetchMatches();
      }

      return response;
    } catch {
      return { matched: false };
    }
  },

  nextProfile: () => {
    const { currentIndex } = get();
    set({ currentIndex: currentIndex + 1 });
  },

  unmatch: async (matchId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('matches')
      .update({
        is_active: false,
        unmatched_by: user.id,
        unmatched_at: new Date().toISOString(),
      })
      .eq('id', matchId);

    const { matches } = get();
    set({ matches: matches.filter((m) => m.match.id !== matchId) });
  },

  clearNewMatch: () => set({ newMatchProfile: null, newMatchId: null }),
}));
