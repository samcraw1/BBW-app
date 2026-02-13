import { create } from 'zustand';
import { supabase } from '../api/supabase';
import { User, Photo, Prompt, OnboardingData } from '../types';

interface UserState {
  profile: User | null;
  photos: Photo[];
  prompts: Prompt[];
  isLoading: boolean;

  fetchProfile: (userId: string) => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<{ error: Error | null }>;
  uploadPhoto: (uri: string, position: number) => Promise<{ error: Error | null }>;
  deletePhoto: (photoId: string) => Promise<{ error: Error | null }>;
  reorderPhotos: (photos: Photo[]) => Promise<void>;
  updatePrompt: (promptId: string, answer: string) => Promise<void>;
  completeOnboarding: (data: OnboardingData) => Promise<{ error: Error | null }>;
  clearProfile: () => void;
}

export const useUserStore = create<UserState>((set, get) => ({
  profile: null,
  photos: [],
  prompts: [],
  isLoading: false,

  fetchProfile: async (userId: string) => {
    set({ isLoading: true });
    try {
      const [profileRes, photosRes, promptsRes] = await Promise.all([
        supabase.from('users').select('*').eq('id', userId).single(),
        supabase.from('photos').select('*').eq('user_id', userId).order('position'),
        supabase.from('prompts').select('*').eq('user_id', userId).order('position'),
      ]);

      set({
        profile: profileRes.data as User | null,
        photos: (photosRes.data as Photo[]) || [],
        prompts: (promptsRes.data as Prompt[]) || [],
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  updateProfile: async (updates: Partial<User>) => {
    const { profile } = get();
    if (!profile) return { error: new Error('No profile loaded') };

    const { error } = await supabase
      .from('users')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', profile.id);

    if (!error) {
      set({ profile: { ...profile, ...updates } as User });
    }
    return { error: error ? new Error(error.message) : null };
  },

  uploadPhoto: async (uri: string, position: number) => {
    const { profile, photos } = get();
    if (!profile) return { error: new Error('No profile loaded') };

    try {
      const fileName = `${profile.id}/${Date.now()}.jpg`;
      const response = await fetch(uri);
      const blob = await response.blob();

      const { error: uploadError } = await supabase.storage
        .from('photos')
        .upload(fileName, blob, { contentType: 'image/jpeg' });

      if (uploadError) return { error: new Error(uploadError.message) };

      const { data, error: insertError } = await supabase
        .from('photos')
        .insert({
          user_id: profile.id,
          storage_path: fileName,
          position,
          is_primary: position === 1,
        })
        .select()
        .single();

      if (insertError) return { error: new Error(insertError.message) };

      set({ photos: [...photos, data as Photo].sort((a, b) => a.position - b.position) });
      return { error: null };
    } catch (e) {
      return { error: e as Error };
    }
  },

  deletePhoto: async (photoId: string) => {
    const { photos } = get();
    const photo = photos.find((p) => p.id === photoId);
    if (!photo) return { error: new Error('Photo not found') };

    await supabase.storage.from('photos').remove([photo.storage_path]);
    await supabase.from('photos').delete().eq('id', photoId);

    set({ photos: photos.filter((p) => p.id !== photoId) });
    return { error: null };
  },

  reorderPhotos: async (reorderedPhotos: Photo[]) => {
    set({ photos: reorderedPhotos });
    const updates = reorderedPhotos.map((p, index) => ({
      id: p.id,
      position: index + 1,
      is_primary: index === 0,
    }));
    for (const update of updates) {
      await supabase
        .from('photos')
        .update({ position: update.position, is_primary: update.is_primary })
        .eq('id', update.id);
    }
  },

  updatePrompt: async (promptId: string, answer: string) => {
    const { prompts } = get();
    await supabase.from('prompts').update({ prompt_answer: answer }).eq('id', promptId);
    set({
      prompts: prompts.map((p) =>
        p.id === promptId ? { ...p, prompt_answer: answer } : p
      ),
    });
  },

  completeOnboarding: async (data: OnboardingData) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { error: new Error('Not authenticated') };

      // Create user profile
      const { error: profileError } = await supabase.from('users').upsert({
        id: user.id,
        name: data.name,
        date_of_birth: data.dateOfBirth?.toISOString().split('T')[0],
        gender: data.gender,
        bio: data.bio,
        body_type: data.bodyType,
        looking_for: data.lookingFor,
        is_verified: false,
        is_premium: false,
        last_active_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      if (profileError) return { error: new Error(profileError.message) };

      // Upload photos
      for (let i = 0; i < data.photos.length; i++) {
        const uri = data.photos[i];
        const fileName = `${user.id}/${Date.now()}_${i}.jpg`;

        const response = await fetch(uri);
        const blob = await response.blob();

        await supabase.storage
          .from('photos')
          .upload(fileName, blob, { contentType: 'image/jpeg' });

        await supabase.from('photos').insert({
          user_id: user.id,
          storage_path: fileName,
          position: i + 1,
          is_primary: i === 0,
        });
      }

      // Insert prompts
      for (let i = 0; i < data.prompts.length; i++) {
        await supabase.from('prompts').insert({
          user_id: user.id,
          prompt_question: data.prompts[i].question,
          prompt_answer: data.prompts[i].answer,
          position: i + 1,
        });
      }

      return { error: null };
    } catch (e) {
      return { error: e as Error };
    }
  },

  clearProfile: () => set({ profile: null, photos: [], prompts: [] }),
}));
