import { useEffect, useCallback } from 'react';
import { useMatchStore } from '../store';

export function useMatches() {
  const { matches, isLoading, fetchMatches } = useMatchStore();

  useEffect(() => {
    fetchMatches();
  }, []);

  const refresh = useCallback(() => {
    fetchMatches();
  }, [fetchMatches]);

  const activeMatches = matches.filter((m) => m.match.is_active);
  const newMatches = activeMatches.filter((m) => !m.lastMessage);
  const conversations = activeMatches
    .filter((m) => m.lastMessage)
    .sort((a, b) => {
      const aTime = a.lastMessage?.created_at || a.match.matched_at;
      const bTime = b.lastMessage?.created_at || b.match.matched_at;
      return new Date(bTime).getTime() - new Date(aTime).getTime();
    });

  return {
    matches: activeMatches,
    newMatches,
    conversations,
    isLoading,
    refresh,
  };
}
