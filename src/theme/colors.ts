export const brand = {
  primary: '#F2600C',
  accent: '#D92D20',
} as const;

export const palette = {
  light: {
    background: '#F4F4F6',
    surface: '#FFFFFF',
    text: '#111827',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',
    border: '#E5E7EB',
    chip: '#F3F4F6',
    chipText: '#374151',
    onPrimary: '#FFFFFF',
    danger: '#DC2626',
    dangerSurface: '#FEF2F2',
    offerSurface: '#FFF1EA',
    overlay: 'rgba(0,0,0,0.35)',
    skeleton: '#E5E7EB',
    skeletonHighlight: '#F3F4F6',
    shadow: '#000000',
    unavailable: '#9CA3AF',
  },
  dark: {
    background: '#0F1115',
    surface: '#1A1D24',
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
    textMuted: '#6B7280',
    border: '#2E3138',
    chip: '#252830',
    chipText: '#E5E7EB',
    onPrimary: '#FFFFFF',
    danger: '#F87171',
    dangerSurface: '#3F1D1D',
    offerSurface: '#3D2618',
    overlay: 'rgba(0,0,0,0.55)',
    skeleton: '#2E3138',
    skeletonHighlight: '#3A3F4A',
    shadow: '#000000',
    unavailable: '#6B7280',
  },
} as const;

export type AppPalette = (typeof palette)['light'];