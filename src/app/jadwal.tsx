import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useSQLiteContext } from 'expo-sqlite';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ImageBackground,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import FooterSholaty from '@/components/FooterSholaty';
import JadwalTab from '@/components/JadwalTab';
import LuangTab from '@/components/LuangTab';
import MasjidTab from '@/components/MasjidTab';
import NextPrayerCard from '@/components/NextPrayerCard';
import { C, MAX_WIDTH, RADIUS, SHADOW, SPACE } from '@/constants/palette';
import { ambilMasjid, perkayaMasjid, type Masjid } from '@/services/masjid';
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

/* Video header (bergerak) dan foto cadangan (tampil selagi video dimuat) */
const VIDEO_HEADER = require('../../assets/videos/masjid2.mp4');
const FOTO_HEADER = require('../../assets/images/masjid_header.jpg');

type Tab = 'jadwal' | 'luang' | 'masjid';
type NamaIkon = React.ComponentProps<typeof Ionicons>['name'];

const TABS: { k: Tab; label: string; icon: NamaIkon; iconAktif: NamaIkon }[] = [
  { k: 'jadwal', label: 'Jadwal', icon: 'calendar-outline', iconAktif: 'calendar' },
  { k: 'luang', label: 'Waktu Luang', icon: 'hourglass-outline', iconAktif: 'hourglass' },
  { k: 'masjid', label: 'Masjid', icon: 'location-outline', iconAktif: 'location' },
];

export default function JadwalScreen() {
  const db = useSQLiteContext();
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const [bodyY, setBodyY] = useState(0);

  const [tab, setTab] = useState<Tab>('jadwal');
  const [now, setNow] = useState(new Date());

  /* video header: berulang terus, tanpa suara */
  const player = useVideoPlayer(VIDEO_HEADER, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  // jadwal sholat
  const [times, setTimes] = useState<Times>(FALLBACK);
  const [perkiraan, setPerkiraan] = useState(true);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);

  // data lokal
  const [slots, setSlots] = useState<Slot[]>([]);
  const [done, setDone] = useState<Record<string, boolean>>({});

  // masjid
  const [radius, setRadius] = useState(5000);
  const [masjid, setMasjid] = useState<Masjid[]>([]);
  const [loadingMasjid, setLoadingMasjid] = useState(false);
  const [errMasjid, setErrMasjid] = useState<string | null>(null);
  const reqId = useRef(0);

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
    if (status !== 'granted') {
      setErrMasjid('Izin lokasi ditolak. Aktifkan izin lokasi untuk Expo Go di pengaturan HP.');
      return null;
    }
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const c = { lat: pos.coords.latitude, lon: pos.coords.longitude };
    setCoords(c);
    return c;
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

  /* masjid: daftar cepat dulu, lalu foto + waktu tempuh menyusul */
  const cariMasjid = useCallback(
    async (r: number) => {
      const id = ++reqId.current;
      setLoadingMasjid(true);
      setErrMasjid(null);
      setMasjid([]);
      try {
        const c = coords ?? (await ambilLokasi());
        if (!c) return;

        const dasar = await ambilMasjid(c.lat, c.lon, r);
        if (id !== reqId.current) return;

        setMasjid(dasar);
        setLoadingMasjid(false);
        if (dasar.length === 0) {
          setErrMasjid('Belum ada masjid terdata di radius ini. Coba perluas.');
          return;
        }

        const lengkap = await perkayaMasjid(c.lat, c.lon, dasar).catch(() => dasar);
        if (id === reqId.current) setMasjid(lengkap);
      } catch (e: any) {
        if (id === reqId.current) {
          setErrMasjid('Gagal memuat masjid: ' + (e?.message ?? 'periksa koneksi internet'));
        }
      } finally {
        if (id === reqId.current) setLoadingMasjid(false);
      }
    },
    [coords, ambilLokasi],
  );

  const pilihTab = (nextTab: Tab) => {
    setTab(nextTab);
    if (nextTab === 'masjid' && masjid.length === 0 && !loadingMasjid) {
      void cariMasjid(radius);
    }
  };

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
      <ScrollView ref={scrollRef} style={s.scroll} showsVerticalScrollIndicator={false}>
        {/* HEADER VIDEO */}
        <ImageBackground source={FOTO_HEADER} resizeMode="cover" style={s.header}>
          <VideoView
            player={player}
            style={s.video}
            contentFit="cover"
            nativeControls={false}
            pointerEvents="none"
          />
          <View style={s.overlay} pointerEvents="none" />

          <Text style={s.arab}>الصلاة والمساجد</Text>
          <View style={s.ornamen}>
            <View style={s.garis} />
            <Text style={s.bintang}>✦</Text>
            <View style={s.garis} />
          </View>
          <Text style={s.title}>Sunnah & Masjid</Text>

          <View style={s.tanggalChip}>
            <Ionicons name="calendar-outline" size={14} color="#FFFFFF" />
            <Text style={s.sub}>{tanggal}</Text>
          </View>
        </ImageBackground>

        <View style={s.body} onLayout={(e) => setBodyY(e.nativeEvent.layout.y)}>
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
                  onPress={() => pilihTab(t.k)}
                  style={[s.tabItem, aktif && s.tabAktif]}>
                  <View style={[s.tabIkonBulat, aktif && s.tabIkonBulatAktif]}>
                    <Ionicons
                      name={aktif ? t.iconAktif : t.icon}
                      size={20}
                      color={aktif ? C.goldSoft : C.muted}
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

          {tab === 'masjid' && (
            <MasjidTab
              masjid={masjid}
              loading={loadingMasjid}
              error={errMasjid}
              radius={radius}
              coords={coords}
              onRadius={(r) => {
                setRadius(r);
                cariMasjid(r);
              }}
              onReload={() => cariMasjid(radius)}
              onFokusPeta={(y) =>
                scrollRef.current?.scrollTo({ y: Math.max(0, bodyY + y - 12), animated: true })
              }
            />
          )}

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
    paddingTop: SPACE.xl,
    paddingBottom: 92,
    paddingHorizontal: SPACE.xl,
    alignItems: 'center',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
    marginTop: SPACE.xl - 4,
    padding: 5,
    borderRadius: RADIUS.lg,
    backgroundColor: C.creamDeep,
    borderWidth: 1,
    borderColor: C.border,
  },
  tabItem: {
    flex: 1,
    minHeight: 58,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.lg - 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tabAktif: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.borderStrong,
    ...SHADOW.card,
  },
  tabIkonBulat: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabIkonBulatAktif: { backgroundColor: C.green },
  tabTeks: { fontSize: 12, fontWeight: '600', color: C.muted },
  tabTeksAktif: { color: C.green, fontWeight: '800' },
});