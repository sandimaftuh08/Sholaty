import { Ionicons } from '@expo/vector-icons';
import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import FooterSholaty from '@/components/FooterSholaty';
import { C, MAX_WIDTH, RADIUS, SHADOW, SPACE, TYPE } from '@/constants/palette';
import { pushFavorite } from '@/services/sync';

type Dua = {
  id: number;
  title: string;
  arabic: string | null;
  latin: string | null;
  translation: string | null;
  category: string | null;
  fav: number;
};

type NamaIkon = React.ComponentProps<typeof Ionicons>['name'];

const FILTER = ['Semua', 'Dzikir', 'Sholat', 'Harian', 'Favorit'] as const;
type Filter = (typeof FILTER)[number];

const IKON_KATEGORI: Record<string, NamaIkon> = {
  Dzikir: 'sparkles-outline',
  Sholat: 'moon-outline',
  Harian: 'leaf-outline',
};

// ===== TASBIH: daftar dzikir yang bisa dihitung =====
const TASBIH = [
  { key: 'subhanallah', latin: 'Subhanallah', arab: 'سُبْحَانَ ٱللَّٰهِ', arti: 'Maha Suci Allah' },
  { key: 'alhamdulillah', latin: 'Alhamdulillah', arab: 'ٱلْحَمْدُ لِلَّٰهِ', arti: 'Segala puji bagi Allah' },
  { key: 'allahuakbar', latin: 'Allahu Akbar', arab: 'ٱللَّٰهُ أَكْبَرُ', arti: 'Allah Maha Besar' },
  { key: 'lailaha', latin: 'La ilaha illallah', arab: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', arti: 'Tiada Tuhan selain Allah' },
  { key: 'istighfar', latin: 'Astaghfirullah', arab: 'أَسْتَغْفِرُ ٱللَّٰهَ', arti: 'Aku memohon ampun kepada Allah' },
  {
    key: 'sholawat',
    latin: 'Allahumma shalli ala Muhammad',
    arab: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    arti: 'Ya Allah, limpahkan shalawat kepada Nabi Muhammad',
  },
] as const;

const TARGET_PILIHAN = [33, 99, 100, 0] as const; // 0 = tanpa batas

// ===== INSPIRASI HARIAN =====
const INSPIRASI_HARIAN = [
  'Awali setiap aktivitas dengan mengingat Allah dan niat yang baik.',
  'Jangan menunda salat, karena waktu yang telah berlalu tidak akan kembali.',
  'Bersyukurlah atas nikmat kecil, karena dari sanalah kebahagiaan tumbuh.',
  'Jadikan Al-Qur’an sebagai teman dalam menjalani kehidupan.',
  'Tidak harus menjadi sempurna untuk mulai memperbaiki diri.',
  'Perbanyak istighfar, karena manusia tidak luput dari kesalahan.',
  'Berbuat baiklah kepada siapa pun tanpa mengharapkan balasan.',
  'Sabar dalam menghadapi ujian dan tetaplah berprasangka baik kepada Allah.',
  'Luangkan waktu untuk berdoa, karena Allah Maha Mendengar.',
  'Jangan lupa bersedekah, sebab berbagi adalah bentuk rasa syukur.',
  'Jadikan salat sebagai waktu terbaik untuk mendekatkan diri kepada Allah.',
  'Hari yang baik dimulai dengan hati yang bersyukur.',
  'Teruslah belajar menjadi pribadi yang lebih baik setiap hari.',
  'Jagalah lisan, karena perkataan dapat membawa kebaikan maupun keburukan.',
  'Semoga setiap langkah hari ini menjadi jalan menuju kebaikan.',
];

// ===== PENGATURAN JADWAL SHOLAT =====
const KOORDINAT = { lat: -6.2088, lng: 106.8456 };
const NAMA_SHOLAT: Record<string, string> = {
  fajr: 'Subuh',
  sunrise: 'Syuruq',
  dhuhr: 'Dzuhur',
  asr: 'Ashar',
  maghrib: 'Maghrib',
  isha: 'Isya',
};

const pad = (n: number) => String(n).padStart(2, '0');

function jamTeks(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function sisaTeks(target: Date, now: Date) {
  const menit = Math.max(Math.round((target.getTime() - now.getTime()) / 60000), 0);
  const j = Math.floor(menit / 60);
  const m = menit % 60;
  return j > 0 ? `${j} j ${m} m` : `${m} menit`;
}

function sholatBerikutnya(now: Date): { nama: string; waktu: Date } {
  const koor = new Coordinates(KOORDINAT.lat, KOORDINAT.lng);
  const params = CalculationMethod.Other();
  params.fajrAngle = 20;
  params.ishaAngle = 18;

  const hariIni = new PrayerTimes(koor, now, params);
  const next = hariIni.nextPrayer(now);
  const kode = String(next);

  if (kode === 'none') {
    const besok = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const pt = new PrayerTimes(koor, besok, params);
    return { nama: NAMA_SHOLAT.fajr, waktu: pt.fajr };
  }
  return {
    nama: NAMA_SHOLAT[kode] ?? kode,
    waktu: hariIni.timeForPrayer(next) ?? now,
  };
}

function jalankanGetar(pola: number | number[]) {
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pola);
      }
      return;
    }
    Vibration.vibrate(pola);
  } catch {
    // Abaikan jika perangkat tidak mendukung getar
  }
}

// ===== SAMPUL MASJID (SILUET + BULAN SABIT + BINTANG) =====
function SampulMasjid() {
  return (
    <View pointerEvents="none" style={s.sampul}>
      <Svg width="100%" height="100%" viewBox="0 0 340 250" preserveAspectRatio="xMidYMax slice">
        <Circle cx="30" cy="30" r="1.5" fill={C.goldSoft} />
        <Circle cx="70" cy="58" r="1" fill={C.goldSoft} />
        <Circle cx="120" cy="22" r="1.2" fill={C.goldSoft} />
        <Circle cx="200" cy="40" r="1" fill={C.goldSoft} />
        <Circle cx="245" cy="18" r="1.5" fill={C.goldSoft} />
        <Circle cx="320" cy="70" r="1" fill={C.goldSoft} />
        <Circle cx="15" cy="90" r="1" fill={C.goldSoft} />

        <Circle cx="292" cy="44" r="15" fill={C.goldSoft} />
        <Circle cx="299" cy="39" r="13" fill={C.deep} />

        <G fill="#FFFFFF" opacity={0.08}>
          <Path d="M20 250 L20 200 Q45 160 70 200 L70 250 Z" />
          <Path d="M270 250 L270 200 Q295 160 320 200 L320 250 Z" />
          <Rect x="30" y="170" width="8" height="80" />
          <Path d="M29 170 L34 154 L39 170 Z" />
          <Rect x="302" y="170" width="8" height="80" />
          <Path d="M301 170 L306 154 L311 170 Z" />
        </G>

        <G fill="#000000" opacity={0.35}>
          <Rect x="0" y="228" width="340" height="22" />
          <Rect x="106" y="196" width="128" height="40" />
          <Path d="M114 196 Q170 118 226 196 Z" />
          <Rect x="169" y="132" width="2" height="16" />
          <Rect x="54" y="150" width="13" height="90" />
          <Path d="M52 150 L60.5 128 L69 150 Z" />
          <Rect x="50" y="170" width="21" height="4" />
          <Rect x="273" y="150" width="13" height="90" />
          <Path d="M271 150 L279.5 128 L288 150 Z" />
          <Rect x="269" y="170" width="21" height="4" />
          <Path d="M76 228 L76 208 Q91 186 106 208 L106 228 Z" />
          <Path d="M234 228 L234 208 Q249 186 264 208 L264 228 Z" />
        </G>

        <Circle cx="170" cy="128" r="4" fill={C.gold} />
        <Circle cx="60.5" cy="124" r="3" fill={C.gold} />
        <Circle cx="279.5" cy="124" r="3" fill={C.gold} />

        <G fill={C.gold} opacity={0.9}>
          <Rect x="150" y="206" width="8" height="22" rx="4" />
          <Rect x="166" y="202" width="8" height="26" rx="4" />
          <Rect x="182" y="206" width="8" height="22" rx="4" />
          <Rect x="58" y="188" width="5" height="10" rx="2.5" />
          <Rect x="277" y="188" width="5" height="10" rx="2.5" />
        </G>
      </Svg>
    </View>
  );
}

export default function DhikrScreen() {
  const db = useSQLiteContext();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 820;
  const isTablet = width >= 600;

  const [duas, setDuas] = useState<Dua[]>([]);
  const [filter, setFilter] = useState<Filter>('Semua');
  const [cari, setCari] = useState('');
  const [terbuka, setTerbuka] = useState<number | null>(null);

  // ===== TASBIH STATE =====
  const [tasbihBuka, setTasbihBuka] = useState(true);
  const [idxTasbih, setIdxTasbih] = useState(0);
  const [target, setTarget] = useState<number>(33);
  const [jumlah, setJumlah] = useState<Record<string, number>>({});
  const [getar, setGetar] = useState(true);
  const [autoLanjut, setAutoLanjut] = useState(true);
  const [notifTercapai, setNotifTercapai] = useState<string | null>(null);

  const jumlahRef = useRef<Record<string, number>>({});
  const pilihanRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const posisiPil = useRef<number[]>([]);
  const pindahTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notifTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const terkunci = useRef(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const bersihkanTimer = useCallback(() => {
    if (pindahTimer.current) {
      clearTimeout(pindahTimer.current);
      pindahTimer.current = null;
    }
    if (notifTimer.current) {
      clearTimeout(notifTimer.current);
      notifTimer.current = null;
    }
    terkunci.current = false;
  }, []);

  useEffect(() => {
    return () => bersihkanTimer();
  }, [bersihkanTimer]);

  // ===== WAKTU SEKARANG =====
  const [sekarang, setSekarang] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setSekarang(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  const sholatNext = useMemo(() => sholatBerikutnya(sekarang), [sekarang]);

  const tasbih = TASBIH[idxTasbih];
  const hitung = jumlah[tasbih.key] ?? 0;
  const tercapai = target > 0 && hitung >= target;
  const persen = target > 0 ? Math.min(hitung / target, 1) : 0;

  const load = useCallback(async () => {
    const rows = await db.getAllAsync<Dua>(
      `SELECT d.id, d.title, d.arabic, d.latin, d.translation, d.category,
              CASE WHEN f.dua_id IS NULL THEN 0 ELSE 1 END AS fav
       FROM daily_duas d
       LEFT JOIN favorites f ON f.dua_id = d.id
       ORDER BY d.id`,
    );
    setDuas(rows);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const loadTasbih = useCallback(async () => {
    try {
      await db.execAsync(
        `CREATE TABLE IF NOT EXISTS tasbih_count (
           dzikir TEXT PRIMARY KEY NOT NULL,
           total INTEGER NOT NULL DEFAULT 0
         );`,
      );
      const t = await db.getAllAsync<{ dzikir: string; total: number }>(
        'SELECT dzikir, total FROM tasbih_count',
      );
      const map: Record<string, number> = {};
      t.forEach((r) => {
        map[r.dzikir] = r.total;
      });
      jumlahRef.current = map;
      setJumlah(map);
    } catch {
      // tetap jalan meski tanpa penyimpanan
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadTasbih();
    }, [loadTasbih]),
  );

  function animasiTercapai() {
    Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1.07, duration: 130, useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 1, duration: 160, useNativeDriver: true }),
    ]).start();
  }

  function pilihDzikirManual(i: number) {
    bersihkanTimer();
    setNotifTercapai(null);
    setIdxTasbih(i);
    pilihanRef.current?.scrollTo({
      x: Math.max((posisiPil.current[i] ?? 0) - 16, 0),
      animated: true,
    });
  }

  function ketukTasbih() {
    if (terkunci.current) return;

    const key = tasbih.key;
    const next = (jumlahRef.current[key] ?? 0) + 1;
    jumlahRef.current = { ...jumlahRef.current, [key]: next };
    setJumlah(jumlahRef.current);

    const baruTercapai = target > 0 && next === target;

    if (getar) {
      if (baruTercapai) {
        // Pola getar kuat & jelas saat target tercapai
        jalankanGetar([0, 180, 90, 220, 90, 260]);
      } else {
        jalankanGetar(20);
      }
    }

    db.runAsync('INSERT OR REPLACE INTO tasbih_count (dzikir, total) VALUES (?, ?)', [
      key,
      next,
    ]).catch(() => {});

    if (baruTercapai) {
      animasiTercapai();
      setNotifTercapai(`Alhamdulillah! Target ${target}x ${tasbih.latin} tercapai.`);

      if (autoLanjut && idxTasbih < TASBIH.length - 1) {
        terkunci.current = true;
        const nextIdx = idxTasbih + 1;
        pindahTimer.current = setTimeout(() => {
          const nextKey = TASBIH[nextIdx].key;
          jumlahRef.current = { ...jumlahRef.current, [nextKey]: 0 };
          setJumlah(jumlahRef.current);
          db.runAsync('INSERT OR REPLACE INTO tasbih_count (dzikir, total) VALUES (?, 0)', [
            nextKey,
          ]).catch(() => {});

          setIdxTasbih(nextIdx);
          setNotifTercapai(null);
          pilihanRef.current?.scrollTo({
            x: Math.max((posisiPil.current[nextIdx] ?? 0) - 16, 0),
            animated: true,
          });
          terkunci.current = false;
        }, 1200);
      } else {
        notifTimer.current = setTimeout(() => {
          setNotifTercapai(null);
        }, 3500);
      }
    }
  }

  function ulangiTasbih() {
    bersihkanTimer();
    setNotifTercapai(null);
    const key = tasbih.key;
    jumlahRef.current = { ...jumlahRef.current, [key]: 0 };
    setJumlah(jumlahRef.current);
    db.runAsync('INSERT OR REPLACE INTO tasbih_count (dzikir, total) VALUES (?, 0)', [
      key,
    ]).catch(() => {});
  }

  async function toggleFav(d: Dua) {
    const on = d.fav === 0;
    setDuas((prev) => prev.map((x) => (x.id === d.id ? { ...x, fav: on ? 1 : 0 } : x)));

    if (on) {
      await db.runAsync('INSERT OR IGNORE INTO favorites (dua_id) VALUES (?)', [d.id]);
    } else {
      await db.runAsync('DELETE FROM favorites WHERE dua_id = ?', [d.id]);
    }
    pushFavorite(d.id, on);
  }

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return duas.filter((d) => {
      const cocokFilter =
        filter === 'Semua' ? true : filter === 'Favorit' ? d.fav === 1 : d.category === filter;
      const cocokCari = q === '' || d.title.toLowerCase().includes(q);
      return cocokFilter && cocokCari;
    });
  }, [duas, filter, cari]);

  const jumlahFav = duas.filter((d) => d.fav === 1).length;

  const hariKe = Math.floor(
    Date.UTC(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate()) / 86400000,
  );

  const inspirasiHariIni = useMemo(
    () => INSPIRASI_HARIAN[hariKe % INSPIRASI_HARIAN.length],
    [hariKe],
  );

  // ===== KARTU TASBIH DIGITAL (dipakai di kolom kiri Desktop atau tumpukan HP) =====
  const renderTasbih = () => (
    <View style={s.kartuTasbih}>
      <Pressable style={s.tasbihHead} onPress={() => setTasbihBuka(!tasbihBuka)}>
        <View style={s.tasbihTitleWrap}>
          <View style={s.tasbihBadgeIcon}>
            <Ionicons name="sparkles" size={16} color={C.goldSoft} />
          </View>
          <View>
            <Text style={s.tasbihJudul}>Tasbih Digital</Text>
            <Text style={s.tasbihSub}>
              {target > 0 ? `Target ${target}x` : 'Mode Bebas'} •{' '}
              {getar ? 'Getar Aktif' : 'Getar Mati'}
            </Text>
          </View>
        </View>
        <Ionicons
          name={tasbihBuka ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={C.green}
        />
      </Pressable>

      {tasbihBuka && (
        <View style={s.tasbihIsi}>
          {/* Pilih Dzikir */}
          <ScrollView
            ref={pilihanRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.tasbihPilihan}
          >
            {TASBIH.map((t, i) => {
              const aktif = i === idxTasbih;
              return (
                <Pressable
                  key={t.key}
                  onLayout={(e) => {
                    posisiPil.current[i] = e.nativeEvent.layout.x;
                  }}
                  onPress={() => pilihDzikirManual(i)}
                  style={[s.pil, aktif && s.pilAktif]}
                >
                  <Text style={[s.pilTeks, aktif && s.pilTeksAktif]}>
                    {t.latin}
                    {(jumlah[t.key] ?? 0) > 0 ? ` · ${jumlah[t.key]}` : ''}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={s.tasbihArab}>{tasbih.arab}</Text>
          <Text style={s.tasbihLatin}>{tasbih.latin}</Text>
          <Text style={s.tasbihArti}>{tasbih.arti}</Text>

          {/* Notifikasi Target Tercapai */}
          {!!notifTercapai && (
            <View style={s.notifBanner}>
              <Ionicons name="checkmark-circle" size={18} color={C.goldSoft} />
              <Text style={s.notifBannerText}>{notifTercapai}</Text>
            </View>
          )}

          {/* Tombol Hitung Medallion */}
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <Pressable
              onPress={ketukTasbih}
              style={({ pressed }) => [
                s.tombolHitung,
                tercapai && s.tombolTercapai,
                pressed && { transform: [{ scale: 0.96 }] },
              ]}
            >
              <View style={[s.tombolRingDalam, tercapai && s.tombolRingDalamTercapai]}>
                <Text style={s.angka}>{hitung}</Text>
                <Text style={s.angkaSub}>
                  {target > 0 ? `dari ${target}` : 'ketuk hitung'}
                </Text>
              </View>
            </Pressable>
          </Animated.View>

          {/* Progress Bar */}
          {target > 0 && (
            <View style={s.progressWrap}>
              <View style={s.bar}>
                <View style={[s.barIsi, { width: `${Math.round(persen * 100)}%` }]} />
              </View>
              <Text style={s.progressLabel}>{Math.round(persen * 100)}%</Text>
            </View>
          )}

          {tercapai && !notifTercapai && (
            <Text style={s.tercapai}>✓ Target {target}x tercapai</Text>
          )}

          {/* Pilihan Target */}
          <View style={s.baris}>
            {TARGET_PILIHAN.map((t) => {
              const aktif = target === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => {
                    bersihkanTimer();
                    setNotifTercapai(null);
                    setTarget(t);
                  }}
                  style={[s.pil, aktif && s.pilAktif]}
                >
                  <Text style={[s.pilTeks, aktif && s.pilTeksAktif]}>
                    {t === 0 ? 'Bebas ∞' : `${t}x`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Kontrol Ulangi, Getar, Auto-Lanjut */}
          <View style={s.baris}>
            <Pressable onPress={ulangiTasbih} style={s.pil}>
              <View style={s.pilIconRow}>
                <Ionicons name="refresh" size={14} color={C.green} />
                <Text style={s.pilTeks}>Ulangi</Text>
              </View>
            </Pressable>

            <Pressable onPress={() => setGetar(!getar)} style={[s.pil, getar && s.pilAktif]}>
              <View style={s.pilIconRow}>
                <Ionicons
                  name="phone-portrait-outline"
                  size={14}
                  color={getar ? C.white : C.green}
                />
                <Text style={[s.pilTeks, getar && s.pilTeksAktif]}>
                  {getar ? 'Getar: On' : 'Getar: Off'}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => setAutoLanjut(!autoLanjut)}
              style={[s.pil, autoLanjut && s.pilAktif]}
            >
              <View style={s.pilIconRow}>
                <Ionicons
                  name="arrow-forward-circle-outline"
                  size={14}
                  color={autoLanjut ? C.white : C.green}
                />
                <Text style={[s.pilTeks, autoLanjut && s.pilTeksAktif]}>
                  {autoLanjut ? 'Auto: On' : 'Auto: Off'}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );

  // ===== KARTU PENCARIAN + DAFTAR DOA =====
  const renderDaftarDoa = () => (
    <View style={s.doaSection}>
      {/* Pencarian */}
      <View style={s.kartuCari}>
        <Ionicons name="search-outline" size={18} color={C.muted} style={{ marginLeft: 8 }} />
        <TextInput
          style={s.input}
          placeholder="Cari doa atau dzikir..."
          placeholderTextColor={C.placeholder}
          value={cari}
          onChangeText={setCari}
          returnKeyType="search"
        />
        {cari.length > 0 && (
          <Pressable onPress={() => setCari('')} style={{ paddingHorizontal: 6 }}>
            <Ionicons name="close-circle" size={18} color={C.muted} />
          </Pressable>
        )}
      </View>

      {/* Filter Chips */}
      <View style={s.chips}>
        {FILTER.map((f) => {
          const aktif = filter === f;
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[s.chip, aktif && s.chipAktif]}
            >
              <Text style={[s.chipTeks, aktif && { color: C.white }]}>
                {f === 'Favorit' ? `Favorit (${jumlahFav})` : f}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Daftar Doa */}
      {duas.length === 0 && (
        <View style={s.kosong}>
          <Text style={s.kosongTeks}>
            Data doa belum ada. Pastikan database/initDatabase.ts sudah terpasang, lalu buka ulang
            aplikasi.
          </Text>
        </View>
      )}

      {duas.length > 0 && daftar.length === 0 && (
        <View style={s.kosong}>
          <Text style={s.kosongTeks}>
            {filter === 'Favorit'
              ? 'Belum ada favorit. Ketuk ikon hati pada doa untuk menyimpannya.'
              : 'Tidak ada doa yang cocok.'}
          </Text>
        </View>
      )}

      {daftar.map((d) => {
        const buka = terbuka === d.id;
        const ikon = IKON_KATEGORI[d.category ?? ''] ?? 'book-outline';
        return (
          <View key={d.id} style={s.kartu}>
            <Pressable style={s.kepala} onPress={() => setTerbuka(buka ? null : d.id)}>
              <View style={s.lingkaran}>
                <Ionicons name={ikon} size={20} color={C.green} />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={s.judul}>{d.title}</Text>
                <Text style={s.kategori}>{d.category ?? 'Umum'}</Text>
              </View>

              <Pressable onPress={() => toggleFav(d)} hitSlop={12} style={s.bintangTombol}>
                <Ionicons
                  name={d.fav === 1 ? 'heart' : 'heart-outline'}
                  size={22}
                  color={d.fav === 1 ? C.goldDark : C.borderStrong}
                />
              </Pressable>
            </Pressable>

            {buka && (
              <View style={s.isi}>
                {!!d.arabic && <Text style={s.arabBesar}>{d.arabic}</Text>}
                {!!d.latin && <Text style={s.latin}>{d.latin}</Text>}
                {!!d.translation && (
                  <>
                    <View style={s.pemisah} />
                    <Text style={s.arti}>{d.translation}</Text>
                  </>
                )}
              </View>
            )}
          </View>
        );
      })}

      <Text style={s.catatan}>
        Periksa kembali bacaan dengan sumber atau ustadz terpercaya.
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <ScrollView
        style={s.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* HEADER */}
        <View style={[s.header, s.headerSampul]}>
          <SampulMasjid />
          <Text style={s.arab}>الأذكار والأدعية</Text>
          <View style={s.ornamen}>
            <View style={s.garis} />
            <Text style={s.bintang}>✦</Text>
            <View style={s.garis} />
          </View>
          <Text style={s.title}>Doa & Dzikir</Text>
          <Text style={s.sub}>Bacaan harian & tasbih digital, siap dipakai kapan saja</Text>
        </View>

        <View style={[s.body, { maxWidth: isDesktop ? 1040 : MAX_WIDTH }]}>
          {/* BARIS ATAS: SHOLAT BERIKUTNYA + INSPIRASI HARI INI */}
          <View style={[s.topGrid, isTablet && s.topGridWide]}>
            <View style={[s.kartuSholat, isTablet && { flex: 1 }]}>
              <View>
                <Text style={s.sholatLabel}>Sholat berikutnya</Text>
                <Text style={s.sholatNama}>
                  {sholatNext.nama} · {jamTeks(sholatNext.waktu)}
                </Text>
              </View>
              <View style={s.sholatRight}>
                <Text style={s.sholatLabel}>Tersisa</Text>
                <Text style={s.sholatSisa}>{sisaTeks(sholatNext.waktu, sekarang)}</Text>
              </View>
            </View>

            <View style={[s.kartuInspirasi, isTablet && { flex: 1.4 }]}>
              <View style={s.inspirasiHeader}>
                <View style={s.inspirasiIkon}>
                  <Ionicons name="sunny-outline" size={18} color={C.goldDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.inspirasiJudul}>Inspirasi Hari Ini</Text>
                  <Text style={s.inspirasiSub}>Pengingat kebaikan harian</Text>
                </View>
              </View>
              <Text style={s.inspirasiIsi}>
                {'"'}
                {inspirasiHariIni}
                {'"'}
              </Text>
            </View>
          </View>

          {/* KONTEN UTAMA: 2 KOLOM DI DESKTOP, BERTUMPUK DI HP */}
          {isDesktop ? (
            <View style={s.desktopSplit}>
              <View style={s.desktopLeft}>{renderTasbih()}</View>
              <View style={s.desktopRight}>{renderDaftarDoa()}</View>
            </View>
          ) : (
            <View style={s.mobileStack}>
              {renderTasbih()}
              {renderDaftarDoa()}
            </View>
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
    paddingBottom: 76,
    paddingHorizontal: SPACE.xl,
    alignItems: 'center',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  headerSampul: { paddingBottom: 148, overflow: 'hidden' },
  sampul: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  arab: { fontSize: 26, color: C.goldSoft, textAlign: 'center' },
  ornamen: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACE.md,
    width: '56%',
    maxWidth: 240,
  },
  garis: { flex: 1, height: 1, backgroundColor: C.gold, opacity: 0.65 },
  bintang: { color: C.gold, marginHorizontal: SPACE.md, fontSize: 14 },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: C.white,
    letterSpacing: 1.5,
    marginTop: SPACE.md,
  },
  sub: {
    color: C.onDarkMuted,
    marginTop: SPACE.sm,
    fontSize: 13.5,
    textAlign: 'center',
  },

  body: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.xl,
    marginTop: -42,
  },

  topGrid: {
    gap: SPACE.md,
  },
  topGridWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },

  desktopSplit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACE.lg,
    marginTop: SPACE.lg,
  },
  desktopLeft: {
    flex: 5,
  },
  desktopRight: {
    flex: 7,
  },
  mobileStack: {
    gap: SPACE.lg,
    marginTop: SPACE.lg,
  },

  kartuSholat: {
    backgroundColor: C.deep,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(201,162,74,0.45)',
    padding: SPACE.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOW.elevated,
  },
  sholatRight: { alignItems: 'flex-end' },
  sholatLabel: { fontSize: 12, color: C.onDarkMuted, fontWeight: '600' },
  sholatNama: {
    fontSize: 18,
    fontWeight: '800',
    color: C.white,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  sholatSisa: {
    fontSize: 15.5,
    fontWeight: '800',
    color: C.goldSoft,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },

  kartuInspirasi: {
    backgroundColor: C.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: C.borderStrong,
    padding: SPACE.lg,
    justifyContent: 'center',
    ...SHADOW.card,
  },
  inspirasiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACE.sm,
  },
  inspirasiIkon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: C.goldTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACE.md,
  },
  inspirasiJudul: { ...TYPE.h3, fontWeight: '800', color: C.green },
  inspirasiSub: { fontSize: 11.5, color: C.muted },
  inspirasiIsi: {
    fontSize: 14.5,
    lineHeight: 22,
    color: C.text,
    fontWeight: '600',
  },

  // ===== TASBIH =====
  kartuTasbih: {
    backgroundColor: C.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: C.border,
    padding: SPACE.lg,
    ...SHADOW.card,
  },
  tasbihHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  tasbihTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  tasbihBadgeIcon: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: C.deep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tasbihJudul: { ...TYPE.h3, fontWeight: '800', color: C.text },
  tasbihSub: { fontSize: 11.5, color: C.muted, marginTop: 1 },
  tasbihIsi: { alignItems: 'center', marginTop: SPACE.xs },
  tasbihPilihan: { gap: SPACE.sm, paddingVertical: SPACE.md },
  pil: {
    minHeight: 38,
    paddingHorizontal: SPACE.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: C.cream,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pilAktif: { backgroundColor: C.green, borderColor: C.green },
  pilTeks: { fontSize: 12.5, fontWeight: '700', color: C.green },
  pilTeksAktif: { color: C.white },
  pilIconRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },

  tasbihArab: {
    fontSize: 30,
    lineHeight: 52,
    color: C.deep,
    textAlign: 'center',
    marginTop: SPACE.xs,
  },
  tasbihLatin: {
    fontSize: 16,
    fontWeight: '700',
    color: C.green,
    marginTop: 4,
    textAlign: 'center',
  },
  tasbihArti: {
    fontSize: 12.5,
    color: C.muted,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: SPACE.md,
    lineHeight: 18,
  },
  notifBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: C.deep,
    borderWidth: 1,
    borderColor: C.gold,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm,
    borderRadius: RADIUS.md,
    marginTop: SPACE.md,
    width: '100%',
  },
  notifBannerText: {
    flex: 1,
    color: C.goldSoft,
    fontSize: 12.5,
    fontWeight: '700',
  },
  tombolHitung: {
    width: 188,
    height: 188,
    borderRadius: 94,
    backgroundColor: C.green,
    borderWidth: 6,
    borderColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACE.lg,
    padding: 8,
    ...SHADOW.elevated,
  },
  tombolTercapai: { backgroundColor: C.goldDark, borderColor: C.goldSoft },
  tombolRingDalam: {
    width: '100%',
    height: '100%',
    borderRadius: 90,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tombolRingDalamTercapai: {
    borderColor: 'rgba(255,255,255,0.65)',
  },
  angka: {
    fontSize: 52,
    fontWeight: '800',
    color: C.white,
    fontVariant: ['tabular-nums'],
  },
  angkaSub: {
    fontSize: 12.5,
    color: C.white,
    opacity: 0.92,
    marginTop: 2,
    textAlign: 'center',
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    width: '100%',
    marginTop: SPACE.lg,
  },
  bar: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.creamDeep,
    overflow: 'hidden',
  },
  barIsi: { height: '100%', backgroundColor: C.gold, borderRadius: 4 },
  progressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: C.muted,
    minWidth: 36,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  tercapai: { marginTop: SPACE.sm, color: C.green, fontWeight: '700', fontSize: 13 },
  baris: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACE.sm,
    marginTop: SPACE.md,
  },

  // ===== DOA & DZIKIR =====
  doaSection: {
    gap: SPACE.md,
  },
  kartuCari: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: C.borderStrong,
    paddingHorizontal: SPACE.sm,
    minHeight: 50,
    ...SHADOW.card,
  },
  input: {
    flex: 1,
    paddingHorizontal: SPACE.sm,
    paddingVertical: SPACE.sm,
    color: C.text,
    fontSize: 14.5,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: SPACE.md + 4,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipAktif: { backgroundColor: C.green, borderColor: C.green },
  chipTeks: { fontWeight: '700', color: C.green, fontSize: 13 },

  kartu: {
    backgroundColor: C.card,
    borderRadius: RADIUS.lg - 4,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  kepala: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACE.md + 2,
    minHeight: 66,
  },
  lingkaran: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACE.md,
  },
  judul: { ...TYPE.h3, fontSize: 15.5, color: C.text },
  kategori: { fontSize: 12, color: C.muted, marginTop: 2, fontWeight: '600' },
  bintangTombol: {
    minWidth: 42,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },

  isi: { paddingHorizontal: SPACE.lg, paddingBottom: SPACE.lg },
  arabBesar: {
    ...TYPE.arabicLg,
    color: C.deep,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  latin: {
    fontSize: 14,
    fontStyle: 'italic',
    color: C.green,
    lineHeight: 22,
    marginTop: SPACE.md,
  },
  pemisah: { height: 1, backgroundColor: C.border, marginVertical: SPACE.md },
  arti: { fontSize: 14.5, color: C.text, lineHeight: 23 },

  kosong: {
    padding: SPACE.xl,
    borderRadius: RADIUS.lg - 4,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    ...SHADOW.card,
  },
  kosongTeks: { color: C.muted, textAlign: 'center', lineHeight: 20, fontSize: 13.5 },

  catatan: {
    textAlign: 'center',
    color: C.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: SPACE.xs,
    paddingHorizontal: SPACE.lg,
  },
});