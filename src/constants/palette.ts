export const C = {
  deep: '#07291E',
  deepAlt: '#0B3829',
  green: '#105A43',
  greenLight: '#187558',
  greenSoft: '#E8F3EE',
  gold: '#C9A24A',
  goldSoft: '#F5E7C4',
  goldDark: '#8B6816',
  goldTint: 'rgba(201, 162, 74, 0.13)',
  cream: '#F7F4EC',
  creamDeep: '#ECE6D8',
  card: '#FFFFFF',
  border: '#E9E2D2',
  borderStrong: '#D9C69A',
  text: '#0C2B20',
  textSecondary: '#335246',
  muted: '#5A7369',
  placeholder: '#879E94',
  danger: '#C0392B',
  dangerSoft: '#FDF1EF',
  success: '#178A52',
  successSoft: '#E9F8F0',
  white: '#FFFFFF',
  onDarkMuted: '#BBD1C6',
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
  hero: { fontSize: 30, fontWeight: '800' as const, lineHeight: 36, letterSpacing: 1.5 },
  h1: { fontSize: 24, fontWeight: '800' as const, lineHeight: 30, letterSpacing: 0.3 },
  h2: { fontSize: 18, fontWeight: '700' as const, lineHeight: 24 },
  h3: { fontSize: 16, fontWeight: '700' as const, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodyMedium: { fontSize: 15, fontWeight: '600' as const, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
  label: { fontSize: 11, fontWeight: '700' as const, lineHeight: 15, letterSpacing: 1.4 },
  arabicLg: { fontSize: 28, lineHeight: 50 },
  arabicMd: { fontSize: 20, lineHeight: 34 },
};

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
};

export type PrayerKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export const PRAYERS: { key: PrayerKey; nama: string; arab: string; icon: string }[] = [
  { key: 'Fajr', nama: 'Subuh', arab: 'الفجر', icon: '🌙' },
  { key: 'Dhuhr', nama: 'Dzuhur', arab: 'الظهر', icon: '☀️' },
  { key: 'Asr', nama: 'Ashar', arab: 'العصر', icon: '⛅' },
  { key: 'Maghrib', nama: 'Maghrib', arab: 'المغرب', icon: '🌇' },
  { key: 'Isha', nama: 'Isya', arab: 'العشاء', icon: '🌌' },
];

export const MAX_WIDTH = 720;