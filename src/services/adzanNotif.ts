import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { PrayerTimes } from './prayerApi';

const DAFTAR = [
  { key: 'Fajr', nama: 'Subuh' },
  { key: 'Dhuhr', nama: 'Dzuhur' },
  { key: 'Asr', nama: 'Ashar' },
  { key: 'Maghrib', nama: 'Maghrib' },
  { key: 'Isha', nama: 'Isya' },
] as const;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function siapkanAdzan(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Gagal meminta izin notifikasi:', error);
    return false;
  }
}

export async function jadwalkanAdzan(times: PrayerTimes, kota: string) {
  if (Platform.OS === 'web') return;

  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const s of DAFTAR) {
    const m = times[s.key]?.match(/(\d{1,2}):(\d{2})/);
    if (!m) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Waktu ${s.nama}`,
        body: `Saatnya sholat ${s.nama} untuk wilayah ${kota}`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: parseInt(m[1], 10),
        minute: parseInt(m[2], 10),
      },
    });
  }
}
