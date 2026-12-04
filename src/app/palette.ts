export const C = {
  deep: '#072E22',
  deepAlt: '#0B3D2E',
  green: '#115E46',
  greenLight: '#1A7557',
  greenSoft: '#E6F2EC',
  gold: '#C59B3B',
  goldSoft: '#F4E6C1',
  goldDark: '#8C6A1A',
  goldTint: 'rgba(197, 155, 59, 0.14)',
  cream: '#FAF7F0',
  creamDeep: '#F0EAE0',
  card: '#FFFFFF',
  border: '#E8DFCC',
  borderStrong: '#D8C394',
  text: '#0E2E23',
  textSecondary: '#355448',
  muted: '#556E64',
  placeholder: '#82998F',
  danger: '#C0392B',
  dangerSoft: '#FDF0EE',
  success: '#1A8A54',
  successSoft: '#E8F7EF',
  white: '#FFFFFF',
  onDarkMuted: '#C2D6CC',
} as const;

export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const RADIUS = {
  sm: 12,
  md: 16,
  lg: 24,
  xl: 28,
  pill: 999,
} as const;

export const TYPE = {
  hero: { fontSize: 30, fontWeight: '800', lineHeight: 36, letterSpacing: 1.5 },
  h1: { fontSize: 24, fontWeight: '800', lineHeight: 30, letterSpacing: 0.3 },
  h2: { fontSize: 18, fontWeight: '700', lineHeight: 24 },
  h3: { fontSize: 16, fontWeight: '700', lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
  bodyMedium: { fontSize: 15, fontWeight: '600', lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '500', lineHeight: 18 },
  label: { fontSize: 11, fontWeight: '700', lineHeight: 15, letterSpacing: 1.4 },
  arabicLg: { fontSize: 28, lineHeight: 50 },
  arabicMd: { fontSize: 20, lineHeight: 34 },
} as const;

export const SHADOW = {
  card: {
    shadowColor: '#072E22',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  elevated: {
    shadowColor: '#072E22',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  floating: {
    shadowColor: '#041C14',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
} as const;

export type PrayerKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export const PRAYERS: { key: PrayerKey; nama: string; arab: string; icon: string }[] = [
  { key: 'Fajr', nama: 'Subuh', arab: 'الفجر', icon: '🌙' },
  { key: 'Dhuhr', nama: 'Dzuhur', arab: 'الظهر', icon: '☀️' },
  { key: 'Asr', nama: 'Ashar', arab: 'العصر', icon: '⛅' },
  { key: 'Maghrib', nama: 'Maghrib', arab: 'المغرب', icon: '🌇' },
  { key: 'Isha', nama: 'Isya', arab: 'العشاء', icon: '🌌' },
];

export const MAX_WIDTH = 720;