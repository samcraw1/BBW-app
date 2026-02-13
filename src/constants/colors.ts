// CurvdUp Color System
// Warm, inviting palette with deep purple accent

export const Colors = {
  light: {
    // Primary palette
    primary: '#7C3AED',        // Deep purple - main accent
    primaryLight: '#A78BFA',   // Lighter purple
    primaryDark: '#5B21B6',    // Darker purple

    // Secondary palette
    secondary: '#F97066',      // Warm coral
    secondaryLight: '#FCA5A1',
    secondaryDark: '#DC2626',

    // Neutrals
    background: '#FAFAF9',     // Warm white
    surface: '#FFFFFF',
    surfaceSecondary: '#F5F5F4',

    // Text
    text: '#1C1917',           // Almost black, warm
    textSecondary: '#78716C',  // Muted text
    textTertiary: '#A8A29E',   // Even more muted
    textInverse: '#FFFFFF',

    // Borders
    border: '#E7E5E4',
    borderLight: '#F5F5F4',

    // Status
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',

    // Special
    superLike: '#3B82F6',      // Blue for super likes
    like: '#10B981',           // Green for likes
    pass: '#EF4444',           // Red for pass
    premium: '#F59E0B',        // Gold for premium

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.5)',
    overlayLight: 'rgba(0, 0, 0, 0.3)',

    // Card
    cardShadow: 'rgba(0, 0, 0, 0.08)',

    // Tab bar
    tabBarBackground: '#FFFFFF',
    tabBarInactive: '#A8A29E',
    tabBarActive: '#7C3AED',
  },
  dark: {
    // Primary palette
    primary: '#A78BFA',
    primaryLight: '#C4B5FD',
    primaryDark: '#7C3AED',

    // Secondary palette
    secondary: '#FCA5A1',
    secondaryLight: '#FECACA',
    secondaryDark: '#F97066',

    // Neutrals
    background: '#0C0A09',
    surface: '#1C1917',
    surfaceSecondary: '#292524',

    // Text
    text: '#FAFAF9',
    textSecondary: '#A8A29E',
    textTertiary: '#78716C',
    textInverse: '#1C1917',

    // Borders
    border: '#44403C',
    borderLight: '#292524',

    // Status
    success: '#34D399',
    warning: '#FBBF24',
    error: '#F87171',
    info: '#60A5FA',

    // Special
    superLike: '#60A5FA',
    like: '#34D399',
    pass: '#F87171',
    premium: '#FBBF24',

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.7)',
    overlayLight: 'rgba(0, 0, 0, 0.5)',

    // Card
    cardShadow: 'rgba(0, 0, 0, 0.3)',

    // Tab bar
    tabBarBackground: '#1C1917',
    tabBarInactive: '#78716C',
    tabBarActive: '#A78BFA',
  },
} as const;

// Use a wider type so both light and dark schemes are assignable
export type ColorScheme = {
  [K in keyof typeof Colors.light]: string;
};
export type ThemeMode = 'light' | 'dark';
