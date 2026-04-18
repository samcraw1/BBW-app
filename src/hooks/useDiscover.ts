import { useEffect } from 'react';
import { useMatchStore } from '../store';
import { useLocation } from './useLocation';

export function useDiscover() {
  const {
    discoverProfiles,
    currentIndex,
    isLoading,
    hasMore,
    newMatchProfile,
    newMatchId,
    fetchDiscoverProfiles,
    processSwipe,
    nextProfile,
    clearNewMatch,
  } = useMatchStore();

  const location = useLocation();

  const loadProfiles = async () => {
    if (location.latitude && location.longitude) {
      await fetchDiscoverProfiles({
        latitude: location.latitude,
        longitude: location.longitude,
        maxDistance: 50,
        minAge: 18,
        maxAge: 55,
      });
    }
  };

  useEffect(() => {
    if (location.latitude && location.longitude) {
      loadProfiles();
    }
  }, [location.latitude, location.longitude]);

  const currentProfile =
    currentIndex < discoverProfiles.length ? discoverProfiles[currentIndex] : null;

  const isOutOfProfiles = !isLoading && !currentProfile;

  return {
    currentProfile,
    isLoading,
    isOutOfProfiles,
    hasMore,
    newMatchProfile,
    newMatchId,
    processSwipe,
    nextProfile,
    clearNewMatch,
    loadProfiles,
    requestLocation: location.requestPermission,
    refreshLocation: location.refreshLocation,
  };
}
