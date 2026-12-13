export const colors = {
  light: {
    primary: '#F2600C',
    accent: '#D92D20',
    onPrimary: '#FFFFFF',
    background: '#FFF9F2',
    surface: '#FFFFFF',
    surfaceMuted: '#FFF3E3',
    primarySurface: '#FFF0E5',
    successSurface: '#E8F5EC',
    warningSurface: '#FFF1D6',
    errorSurface: '#FDEBE8',
    text: '#2B211A',
    textSecondary: '#75685D',
    border: '#E8D9C9',
    success: '#197A45',
    error: '#D92D20',
    warning: '#A95E00',
  },
  dark: {
    primary: '#F2600C',
    accent: '#D92D20',
    onPrimary: '#FFFFFF',
    background: '#1D1712',
    surface: '#2A211A',
    surfaceMuted: '#38291F',
    primarySurface: '#402615',
    successSurface: '#1D3828',
    warningSurface: '#3D321B',
    errorSurface: '#3C2421',
    text: '#FFF4E8',
    textSecondary: '#C6B4A3',
    border: '#4C392B',
    success: '#69CF8A',
    error: '#FF766B',
    warning: '#F0B84B',
  },
} as const;

export type ThemeMode = keyof typeof colors;
export type ThemeColors = (typeof colors)[ThemeMode];
export type ThemeColor = keyof ThemeColors;
