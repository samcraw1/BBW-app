// ============================================================
// CurvdUp - TypeScript Types & Interfaces
// ============================================================

// ---------- Enums ----------

export type Gender = 'male' | 'female' | 'non_binary' | 'other';

export type BodyType =
  | 'curvy'
  | 'plus_size'
  | 'full_figured'
  | 'thick'
  | 'bbw'
  | 'ssbbw'
  | 'average'
  | 'athletic'
  | 'slim'
  | 'prefer_not_to_say';

export type LookingFor = 'relationship' | 'casual' | 'friends' | 'open';

export type SwipeAction = 'like' | 'pass' | 'super_like';

export type LikedContentType = 'photo' | 'prompt' | 'profile';

export type MessageType = 'text' | 'gif' | 'ai_icebreaker';

export type ReportReason =
  | 'fake'
  | 'harassment'
  | 'inappropriate'
  | 'underage'
  | 'spam'
  | 'other';

export type ReportStatus = 'pending' | 'reviewed' | 'action_taken' | 'dismissed';

// ---------- Database Models ----------

export interface User {
  id: string;
  phone_number: string | null;
  email: string | null;
  name: string;
  date_of_birth: string; // ISO date string
  gender: Gender;
  bio: string;
  body_type: BodyType;
  looking_for: LookingFor;
  location: { latitude: number; longitude: number } | null;
  city: string | null;
  is_verified: boolean;
  is_premium: boolean;
  premium_expires_at: string | null;
  last_active_at: string;
  created_at: string;
  updated_at: string;
  is_banned: boolean;
}

export interface Photo {
  id: string;
  user_id: string;
  storage_path: string;
  url?: string; // computed from storage_path
  position: number;
  is_primary: boolean;
  created_at: string;
}

export interface Prompt {
  id: string;
  user_id: string;
  prompt_question: string;
  prompt_answer: string;
  position: number;
}

export interface Swipe {
  id: string;
  swiper_id: string;
  swiped_id: string;
  action: SwipeAction;
  liked_content_type: LikedContentType | null;
  liked_content_id: string | null;
  created_at: string;
}

export interface Match {
  id: string;
  user1_id: string;
  user2_id: string;
  matched_at: string;
  is_active: boolean;
  unmatched_by: string | null;
  unmatched_at: string | null;
}

export interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  content: string;
  message_type: MessageType;
  is_read: boolean;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_id: string;
  reason: ReportReason;
  description: string | null;
  status: ReportStatus;
  created_at: string;
}

export interface Block {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

// ---------- Composite / View Models ----------

export interface ProfileCard {
  user: User;
  photos: Photo[];
  prompts: Prompt[];
  distance?: number; // in miles/km
}

export interface MatchWithProfile {
  match: Match;
  profile: ProfileCard;
  lastMessage?: Message;
  unreadCount: number;
}

export interface ChatMessage extends Message {
  isOwn: boolean;
}

// ---------- API Request/Response Types ----------

export interface DiscoverParams {
  latitude: number;
  longitude: number;
  max_distance: number; // miles
  min_age: number;
  max_age: number;
  gender_preference: Gender[];
  page: number;
  limit: number;
}

export interface SwipeRequest {
  swiped_id: string;
  action: SwipeAction;
  liked_content_type?: LikedContentType;
  liked_content_id?: string;
}

export interface SwipeResponse {
  matched: boolean;
  match_id?: string;
}

export interface IcebreakerRequest {
  match_id: string;
  target_user_id: string;
}

export interface IcebreakerResponse {
  message: string;
  remaining_uses: number;
}

// ---------- Onboarding State ----------

export interface OnboardingData {
  name: string;
  dateOfBirth: Date | null;
  gender: Gender | null;
  photos: string[]; // local URIs during onboarding
  bodyType: BodyType | null;
  bio: string;
  prompts: { question: string; answer: string }[];
  lookingFor: LookingFor | null;
  minAge: number;
  maxAge: number;
  maxDistance: number;
}

// ---------- Navigation Types ----------

export type RootStackParamList = {
  Auth: undefined;
  Onboarding: undefined;
  Main: undefined;
  ProfileDetail: { userId: string };
  Chat: { matchId: string; profileName: string; profilePhoto?: string };
  PremiumUpsell: undefined;
};

export type MainTabParamList = {
  Discover: undefined;
  Matches: undefined;
  WhoLikedYou: undefined;
  Profile: undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  PhoneEntry: undefined;
  PhoneVerify: { phoneNumber: string };
};

export type OnboardingStackParamList = {
  OnboardingName: undefined;
  OnboardingBirthday: undefined;
  OnboardingGender: undefined;
  OnboardingPhotos: undefined;
  OnboardingBodyType: undefined;
  OnboardingBio: undefined;
  OnboardingPrompts: undefined;
  OnboardingLookingFor: undefined;
  OnboardingPreferences: undefined;
  OnboardingLocation: undefined;
};
