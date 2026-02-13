// Vibe Check prompt questions — tailored for the CurvdUp community
// Users select 3 from this list during onboarding

export const PROMPT_QUESTIONS = [
  'My ideal Friday night...',
  'The way to my heart is...',
  'I feel most confident when...',
  'A perfect first date would be...',
  'I\'m looking for someone who...',
  'My love language is...',
  'I geek out about...',
  'The quickest way to make me laugh...',
  'I knew it was time to join this app when...',
  'My friends would describe me as...',
  'Two truths and a lie...',
  'A shower thought I had recently...',
  'I\'ll know we\'re a match if...',
  'My most controversial opinion is...',
  'I\'m weirdly attracted to...',
  'My comfort food is...',
  'The last thing that made me smile...',
  'I want someone who will...',
  'My hidden talent is...',
  'I\'m convinced I\'d win at...',
] as const;

export const MIN_PROMPTS = 3;
export const MAX_PROMPTS = 3;

// Body type display labels (respectful, empowering language)
export const BODY_TYPE_LABELS: Record<string, string> = {
  curvy: 'Curvy',
  plus_size: 'Plus Size',
  full_figured: 'Full Figured',
  thick: 'Thick',
  bbw: 'BBW',
  ssbbw: 'SSBBW',
  average: 'Average',
  athletic: 'Athletic',
  slim: 'Slim',
  prefer_not_to_say: 'Prefer not to say',
};

export const GENDER_LABELS: Record<string, string> = {
  male: 'Man',
  female: 'Woman',
  non_binary: 'Non-binary',
  other: 'Other',
};

export const LOOKING_FOR_LABELS: Record<string, string> = {
  relationship: 'Relationship',
  casual: 'Something Casual',
  friends: 'New Friends',
  open: 'Open to Anything',
};

// Photo limits
export const MIN_PHOTOS = 3;
export const MAX_PHOTOS = 6;

// Free tier limits
export const FREE_DAILY_LIKES = 10;
export const FREE_DAILY_SUPER_LIKES = 1;
export const FREE_DAILY_ICEBREAKERS = 3;

// Preference defaults
export const DEFAULT_MIN_AGE = 18;
export const DEFAULT_MAX_AGE = 55;
export const DEFAULT_MAX_DISTANCE = 50; // miles
export const MIN_AGE = 18;
export const MAX_AGE = 99;
export const MAX_DISTANCE = 100; // miles
