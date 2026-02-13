import { supabase } from './supabase';
import { ProfileCard, User, Photo, Prompt } from '../types';

export async function fetchProfileById(userId: string): Promise<ProfileCard | null> {
  const [profileRes, photosRes, promptsRes] = await Promise.all([
    supabase.from('users').select('*').eq('id', userId).single(),
    supabase.from('photos').select('*').eq('user_id', userId).order('position'),
    supabase.from('prompts').select('*').eq('user_id', userId).order('position'),
  ]);

  if (!profileRes.data) return null;

  return {
    user: profileRes.data as User,
    photos: (photosRes.data as Photo[]) || [],
    prompts: (promptsRes.data as Prompt[]) || [],
  };
}

export async function fetchWhoLikedMe(): Promise<ProfileCard[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  // Get users who liked me but I haven't swiped on yet
  const { data: swipes } = await supabase
    .from('swipes')
    .select('swiper_id')
    .eq('swiped_id', user.id)
    .in('action', ['like', 'super_like']);

  if (!swipes || swipes.length === 0) return [];

  // Exclude users I've already swiped on
  const { data: mySwipes } = await supabase
    .from('swipes')
    .select('swiped_id')
    .eq('swiper_id', user.id);

  const mySwipedIds = new Set((mySwipes || []).map((s: any) => s.swiped_id));
  const likerIds = swipes
    .map((s: any) => s.swiper_id)
    .filter((id: string) => !mySwipedIds.has(id));

  if (likerIds.length === 0) return [];

  const profiles = await Promise.all(
    likerIds.map((id: string) => fetchProfileById(id))
  );

  return profiles.filter(Boolean) as ProfileCard[];
}

export async function reportUser(
  reportedId: string,
  reason: string,
  description?: string
): Promise<{ error: Error | null }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: new Error('Not authenticated') };

  const { error } = await supabase.from('reports').insert({
    reporter_id: user.id,
    reported_id: reportedId,
    reason,
    description,
  });

  return { error: error ? new Error(error.message) : null };
}

export async function blockUser(blockedId: string): Promise<{ error: Error | null }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: new Error('Not authenticated') };

  const { error } = await supabase.from('blocks').insert({
    blocker_id: user.id,
    blocked_id: blockedId,
  });

  return { error: error ? new Error(error.message) : null };
}

export async function updateLocation(
  latitude: number,
  longitude: number,
  city?: string
): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from('users')
    .update({
      location: `POINT(${longitude} ${latitude})`,
      city: city || undefined,
      last_active_at: new Date().toISOString(),
    })
    .eq('id', user.id);
}
