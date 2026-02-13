import { create } from 'zustand';
import { Appearance } from 'react-native';
import { ThemeMode } from '../constants/colors';
import { getTheme, Theme } from '../constants/theme';

interface ThemeState {
  mode: ThemeMode;
  theme: Theme;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const initialMode: ThemeMode = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';

export const useThemeStore = create<ThemeState>((set) => ({
  mode: initialMode,
  theme: getTheme(initialMode),

  setMode: (mode: ThemeMode) => set({ mode, theme: getTheme(mode) }),
  toggleMode: () =>
    set((state) => {
      const newMode = state.mode === 'light' ? 'dark' : 'light';
      return { mode: newMode, theme: getTheme(newMode) };
    }),
}));
