import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import FooterSholaty from '@/components/FooterSholaty';
import JadwalTab from '@/components/JadwalTab';
import LuangTab from '@/components/LuangTab';
import NextPrayerCard from '@/components/NextPrayerCard';
import { C, MAX_WIDTH, RADIUS, SHADOW, SPACE } from '@/constants/palette';
import {
  buildSunnah,
  FALLBACK,
  fardhuBerikut,
  fetchTimes,
  HARI,
  JAKARTA,
  susunJadwal,
  type Slot,
  type Times,
} from '@/services/prayerTimes';
import {
  addSlot,
  deleteSlot,
  getDone,
  getSlots,
  initSunnahTables,
  setDone as simpanDone,
} from '@/services/sunnahDb';
import KalenderTab from '../components/KalenderTab';

/* Foto header */
const FOTO_HEADER = require('../../assets/images/mushola.jpg');

type Tab = 'jadwal' | 'luang' | 'kalender';
type NamaIkon = React.ComponentProps<typeof Ionicons>['name'];

const TABS: { k: Tab; label: string; icon: NamaIkon; iconAktif: NamaIkon }[] = [
  { k: 'jadwal', label: 'Jadwal', icon: 'time-outline', iconAktif: 'time' },
  { k: 'luang', label: 'Waktu Luang', icon: 'hourglass-outline', iconAktif: 'hourglass' },
  { k: 'kalender', label: 'Kalender', icon: 'calendar-outline', iconAktif: 'calendar' },
];

export default function JadwalScreen() {
  const db = useSQLiteContext();

  const [tab, setTab] = useState<Tab>('jadwal');
  const [now, setNow] = useState(new Date());

  // jadwal sholat
  const [times, setTimes] = useState<Times>(FALLBACK);
  const [perkiraan, setPerkiraan] = useState(true);

  // data lokal
  const [slots, setSlots] = useState<Slot[]>([]);
  const [done, setDone] = useState<Record<string, boolean>>({});

  /* jam berjalan */
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  /* data lokal */
  const muatLokal = useCallback(async () => {
    await initSunnahTables(db);
    const [slots, done] = await Promise.all([getSlots(db), getDone(db)]);
    return { slots, done };
  }, [db]);

  const segarkanLokal = useCallback(async () => {
    const data = await muatLokal();
    setSlots(data.slots);
    setDone(data.done);
  }, [muatLokal]);

  useEffect(() => {
    let aktif = true;

    muatLokal().then((data) => {
      if (!aktif) return;
      setSlots(data.slots);
      setDone(data.done);
    });

    return () => {
      aktif = false;
    };
  }, [muatLokal]);

  /* lokasi */
  const ambilLokasi = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { lat: pos.coords.latitude, lon: pos.coords.longitude };
  }, []);

  /* waktu sholat (saat dibuka) */
  useEffect(() => {
    (async () => {
      const c = await ambilLokasi().catch(() => null);
      const t = await fetchTimes(c?.lat ?? JAKARTA.lat, c?.lon ?? JAKARTA.lon);
      if (t) {
        setTimes(t);
        setPerkiraan(false);
      }
    })();
  }, [ambilLokasi]);

  /* aksi */
  async function tambahSlot(a: number, b: number) {
    if (b - a < 5) return;
    await addSlot(db, a, b);
    await segarkanLokal();
  }
  async function hapusSlot(id: number) {
    await deleteSlot(db, id);
    await segarkanLokal();
  }
  async function toggleSunnah(key: string) {
    await simpanDone(db, key, !done[key]);
    await segarkanLokal();
  }

  /* turunan data */
  const sunnah = useMemo(() => buildSunnah(times), [times]);
  const jadwal = useMemo(() => susunJadwal(sunnah, slots), [sunnah, slots]);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const berikut = fardhuBerikut(times, nowMin);

  const tanggal = `${HARI[now.getDay()]}, ${now.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
        {/* HEADER FOTO */}
        <ImageBackground source={FOTO_HEADER} resizeMode="cover" style={s.header}>
          <View style={s.overlay} pointerEvents="none" />

          <Text style={s.arab}>الصلاة والتقويم</Text>
          <View style={s.ornamen}>
            <View style={s.garis} />
            <Text style={s.bintang}>✦</Text>
            <View style={s.garis} />
          </View>
          <Text style={s.title}>Sunnah & Kalender</Text>

          <View style={s.tanggalChip}>
            <Ionicons name="calendar-outline" size={14} color="#FFFFFF" />
            <Text style={s.sub}>{tanggal}</Text>
          </View>
        </ImageBackground>

        <View style={s.body}>
          <NextPrayerCard
            nama={berikut.nama}
            waktu={berikut.t}
            sisaTeks={berikut.sisaTeks}
            perkiraan={perkiraan}
          />

          {/* TAB */}
          <View style={s.tabWrap}>
            {TABS.map((t) => {
              const aktif = tab === t.k;
              return (
                <Pressable
                  key={t.k}
                  onPress={() => setTab(t.k)}
                  style={[s.tabItem, aktif && s.tabAktif]}
                >
                  <View style={[s.tabIkonBulat, aktif && s.tabIkonBulatAktif]}>
                    <Ionicons
                      name={aktif ? t.iconAktif : t.icon}
                      size={18}
                      color={aktif ? C.white : C.muted}
                    />
                  </View>
                  <Text style={[s.tabTeks, aktif && s.tabTeksAktif]}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {tab === 'jadwal' && (
            <JadwalTab
              times={times}
              sunnah={sunnah}
              done={done}
              nowMin={nowMin}
              onToggle={toggleSunnah}
            />
          )}

          {tab === 'luang' && (
            <LuangTab slots={slots} jadwal={jadwal} onAdd={tambahSlot} onDelete={hapusSlot} />
          )}

          {tab === 'kalender' && <KalenderTab />}
        </View>

        <FooterSholaty />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.deep },
  scroll: { backgroundColor: C.cream },

  header: {
    backgroundColor: C.deep,
    paddingTop: SPACE.lg + 2,
    paddingBottom: 76,
    paddingHorizontal: SPACE.xl,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7,46,34,0.62)',
  },
  arab: {
    fontSize: 26,
    color: C.goldSoft,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  ornamen: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACE.md,
    width: '56%',
    maxWidth: 240,
  },
  garis: { flex: 1, height: 1, backgroundColor: C.gold, opacity: 0.75 },
  bintang: { color: C.gold, marginHorizontal: SPACE.md, fontSize: 14 },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: C.white,
    letterSpacing: 1.5,
    marginTop: SPACE.md,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  tanggalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginTop: SPACE.md,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(7,46,34,0.58)',
    borderWidth: 1,
    borderColor: 'rgba(244,230,193,0.35)',
  },
  sub: { color: C.white, fontSize: 13, fontWeight: '600' },

  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingBottom: SPACE.xl },

  tabWrap: {
    flexDirection: 'row',
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: SPACE.lg,
    padding: 5,
    borderRadius: RADIUS.lg,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW.card,
  },
  tabItem: {
    flex: 1,
    minHeight: 54,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.lg - 5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabAktif: {
    backgroundColor: C.green,
  },
  tabIkonBulat: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabIkonBulatAktif: { backgroundColor: 'rgba(255,255,255,0.16)' },
  tabTeks: { fontSize: 12, fontWeight: '600', color: C.muted },
  tabTeksAktif: { color: C.white, fontWeight: '800' },
});