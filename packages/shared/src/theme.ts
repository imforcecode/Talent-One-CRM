// Design tokens from the production samples. Used by web (inline styles) and
// mobile (StyleSheet), so both apps share one palette.

export const colors = {
  canvas: '#F9F8F6',
  surface: '#FFFFFF',
  surfaceMuted: '#FBFAF8',
  border: '#ECEAE6',
  borderStrong: '#E3E0DA',
  ink: '#141413',
  text: '#3D3B37',
  textMuted: '#686661',
  textFaint: '#8A877F',
  placeholder: '#9C9991',
  accent: '#4F46E5',
  accentSoft: '#EEF2FF',
  link: '#1D4ED8',
  danger: '#DC2626',
  success: '#10B981',
  trend: '#2563EB',
} as const

export type Tone = 'blue' | 'lime' | 'lavender' | 'teal' | 'amber' | 'green' | 'red' | 'neutral'

/** Background, border and text colour for each tone (KPI cards, pills). */
export const tones: Record<Tone, { bg: string; border: string; fg: string }> = {
  blue: { bg: '#EEF4FF', border: '#DCE7FA', fg: '#1D4ED8' },
  lime: { bg: '#F3F9E8', border: '#E1ECCB', fg: '#4D7C0F' },
  lavender: { bg: '#F3EFFF', border: '#E2D9FA', fg: '#6D28D9' },
  teal: { bg: '#EAF8F2', border: '#CFE8DE', fg: '#0F766E' },
  amber: { bg: '#FEF3C7', border: '#FDE68A', fg: '#92400E' },
  green: { bg: '#F0FDF4', border: '#BBF7D0', fg: '#15803D' },
  red: { bg: '#FEF2F2', border: '#FECACA', fg: '#B91C1C' },
  neutral: { bg: '#F1EFEB', border: '#E3E0DA', fg: '#57554F' },
}
