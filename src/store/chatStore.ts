import { create } from 'zustand';
import { supabase } from '../api/supabase';
import { Message, ChatMessage } from '../types';
import { RealtimeChannel } from '@supabase/supabase-js';

interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;
  isTyping: boolean;
  realtimeChannel: RealtimeChannel | null;

  fetchMessages: (matchId: string) => Promise<void>;
  sendMessage: (matchId: string, content: string, type?: 'text' | 'gif' | 'ai_icebreaker') => Promise<void>;
  markAsRead: (matchId: string) => Promise<void>;
  subscribeToMessages: (matchId: string) => void;
  unsubscribe: () => void;
  generateIcebreaker: (matchId: string, targetUserId: string) => Promise<string | null>;
  setTyping: (matchId: string, isTyping: boolean) => void;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,
  isTyping: false,
  realtimeChannel: null,

  fetchMessages: async (matchId: string) => {
    set({ isLoading: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('match_id', matchId)
        .order('created_at', { ascending: false })
        .limit(50);

      const messages: ChatMessage[] = (data || []).map((msg: Message) => ({
        ...msg,
        isOwn: msg.sender_id === user.id,
      }));

      set({ messages, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  sendMessage: async (matchId: string, content: string, type = 'text') => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('messages')
        .insert({
          match_id: matchId,
          sender_id: user.id,
          content,
          message_type: type,
          is_read: false,
        })
        .select()
        .single();

      if (error) throw error;

      const newMessage: ChatMessage = { ...data, isOwn: true };
      const { messages } = get();
      set({ messages: [newMessage, ...messages] });
    } catch {
      // Handle send failure
    }
  },

  markAsRead: async (matchId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('match_id', matchId)
        .neq('sender_id', user.id)
        .eq('is_read', false);
    } catch {
      // Ignore
    }
  },

  subscribeToMessages: (matchId: string) => {
    const channel = supabase
      .channel(`messages:${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${matchId}`,
        },
        async (payload) => {
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) return;

          const newMessage: ChatMessage = {
            ...(payload.new as Message),
            isOwn: (payload.new as Message).sender_id === user.id,
          };

          // Only add if not already in the list (avoid duplicates from own messages)
          const { messages } = get();
          if (!messages.find((m) => m.id === newMessage.id)) {
            set({ messages: [newMessage, ...messages] });
          }
        }
      )
      .on('presence', { event: 'sync' }, () => {
        // Handle typing indicators
      })
      .subscribe();

    set({ realtimeChannel: channel });
  },

  unsubscribe: () => {
    const { realtimeChannel } = get();
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
      set({ realtimeChannel: null });
    }
  },

  generateIcebreaker: async (matchId: string, targetUserId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('generate-icebreaker', {
        body: { match_id: matchId, target_user_id: targetUserId },
      });

      if (error) throw error;
      return data?.message || null;
    } catch {
      return null;
    }
  },

  setTyping: (matchId: string, isTyping: boolean) => {
    const { realtimeChannel } = get();
    if (realtimeChannel) {
      realtimeChannel.track({ typing: isTyping });
    }
  },

  clearMessages: () => {
    get().unsubscribe();
    set({ messages: [], isTyping: false });
  },
}));
