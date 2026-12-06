import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  ImageBackground,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';

import FooterSholaty from '../components/FooterSholaty';
import HeaderMasjid from '../components/HeaderMasjid';
import { C, MAX_WIDTH, RADIUS, SHADOW, SPACE, TYPE } from '../constants/palette';
import { jadwalkanAdzan, siapkanAdzan } from '../services/adzanNotif';
import { searchCity as cariKota, getUserLocation } from '../services/locationService';
import {
  getPrayerTimes,
  getPrayerTimesByCoordinates,
  PrayerTimes,
} from '../services/prayerApi';

const daftarSholat = [
  { nama: 'Subuh', arab: 'الفجر', key: 'Fajr', ikon: 'star' },
  { nama: 'Dzuhur', arab: 'الظهر', key: 'Dhuhr', ikon: 'sunny' },
  { nama: 'Ashar', arab: 'العصر', key: 'Asr', ikon: 'partly-sunny' },
  { nama: 'Maghrib', arab: 'المغرب', key: 'Maghrib', ikon: 'cloudy-night' },
  { nama: 'Isya', arab: 'العشاء', key: 'Isha', ikon: 'moon' },
] as const;

const menuLayanan = [
  {
    judul: 'Al-Qur’an',
    sub: 'Baca & Terjemahan',
    ikon: 'book',
    route: '/quran' as const,
    tag: '114 SURAH',
    foto: require('../../assets/images/quran.jpg'),
    overlay: 'rgba(16, 90, 67, 0.42)',
  },
  {
    judul: 'Arah Kiblat',
    sub: 'Kompas Ka’bah',
    ikon: 'compass',
    route: '/qibla' as const,
    tag: 'AKURAT',
    foto: require('../../assets/images/kiblat.jpg'),
    overlay: 'rgba(7, 41, 30, 0.45)',
  },
  {
    judul: 'Jadwal Sholat',
    sub: 'Atur Lokasi Salat',
    ikon: 'calendar',
    route: '/jadwal' as const,
    tag: 'LOKASI',
    foto: require('../../assets/images/jadwal.jpg'),
    overlay: 'rgba(16, 90, 67, 0.38)',
  },
  {
    judul: 'Dzikir & Doa',
    sub: 'Pagi & Petang',
    ikon: 'sparkles',
    route: '/dhikr' as const,
    tag: 'HARIAN',
    foto: require('../../assets/images/masjid.jpg'),
    overlay: 'rgba(7, 41, 30, 0.48)',
  },
] as const;


const daftarHikmah = [
  {
    arab: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    arti: 'Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram.',
    sumber: 'Q.S. Ar-Ra’d : 28',
  },
  {
    arab: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    arti: 'Maka sesungguhnya bersama kesulitan ada kemudahan.',
    sumber: 'Q.S. Al-Insyirah : 5',
  },
  {
    arab: 'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ',
    arti: 'Mohonlah pertolongan kepada Allah dengan sabar dan sholat.',
    sumber: 'Q.S. Al-Baqarah : 45',
  },
  {
    arab: 'خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ',
    arti: 'Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia lainnya.',
    sumber: 'H.R. Ahmad & Ath-Thabrani',
  },
] as const;

// "04:32" atau "04:32 (WIB)" -> menit sejak tengah malam
function keMenit(jam?: string | null): number | null {
  if (!jam) return null;
  const m = jam.match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function hitungBerikutnya(times: PrayerTimes | null, now: Date) {
  if (!times) return null;
  const sekarang = now.getHours() * 60 + now.getMinutes();

  const jadwal = daftarSholat
    .map((s) => ({ ...s, menit: keMenit(times[s.key]) }))
    .filter((s): s is typeof s & { menit: number } => s.menit !== null);

  if (jadwal.length === 0) return null;

  const targetIdx = jadwal.findIndex((s) => s.menit > sekarang);
  let target = jadwal[0];
  let selisih: number;
  let progres = 0;

  if (targetIdx !== -1) {
    target = jadwal[targetIdx];
    selisih = target.menit - sekarang;

    const prevMenit =
      targetIdx > 0
        ? jadwal[targetIdx - 1].menit
        : jadwal[jadwal.length - 1].menit - 24 * 60;
    const totalDurasi = Math.max(1, target.menit - prevMenit);
    progres = Math.min(1, Math.max(0, (sekarang - prevMenit) / totalDurasi));
  } else {
    target = jadwal[0];
    selisih = 24 * 60 - sekarang + target.menit;

    const prevMenit = jadwal[jadwal.length - 1].menit;
    const totalDurasi = Math.max(1, target.menit + 24 * 60 - prevMenit);
    progres = Math.min(1, Math.max(0, (sekarang - prevMenit) / totalDurasi));
  }

  const jam = Math.floor(selisih / 60);
  const menit = selisih % 60;
  const teks = jam > 0 ? `${jam} jam ${menit} menit lagi` : `${menit} menit lagi`;

  return { ...target, teks, progres };
}

function formatTanggalHijriah(date: Date): string {
  try {
    return new Intl.DateTimeFormat('id-ID-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return '';
  }
}

export default function HomeScreen() {
  const { session } = useAuth();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 540;
  // Khusus web layar lebar (menu samping). Android tidak terpengaruh.
  const isDesktop = Platform.OS === 'web' && width >= 900;
  // Desktop: header setinggi layar, kartu sholat duduk di atas foto
  const tinggiHeader = Math.max(620, height);

  const [city, setCity] = useState('Pekalongan');
  const [searchCity, setSearchCity] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(new Date());
  const [koordinat, setKoordinat] = useState<{ lat: number; lon: number } | null>(null);
  const [hikmahIdx, setHikmahIdx] = useState(() => new Date().getDate() % daftarHikmah.length);

  // Micro-interactions: animasi masuk, denyut indikator live, dan transisi hikmah
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const hikmahFade = useRef(new Animated.Value(1)).current;

  const mainScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const bodyY = useRef(0);
  const lokasiY = useRef(0);

  const scrollKeLokasi = () => {
    mainScrollRef.current?.scrollTo({
      y: Math.max(0, bodyY.current + lokasiY.current - 16),
      animated: true,
    });
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    return () => pulseLoop.stop();
  }, [fadeAnim, slideAnim, pulseAnim]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const berikutnya = useMemo(
    () => hitungBerikutnya(prayerTimes, now),
    [prayerTimes, now]
  );

  const hijriah = useMemo(() => formatTanggalHijriah(now), [now]);
  const menitSekarang = now.getHours() * 60 + now.getMinutes();

  const gantiHikmah = () => {
    Animated.timing(hikmahFade, {
      toValue: 0,
      duration: 160,
      useNativeDriver: true,
    }).start(() => {
      setHikmahIdx((prev) => (prev + 1) % daftarHikmah.length);
      Animated.timing(hikmahFade, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }).start();
    });
  };

  async function handleSearch() {
    const keyword = searchCity.trim();

    if (!keyword) {
      setError('Masukkan nama kota atau kabupaten terlebih dahulu');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const kota = await cariKota(keyword);
      const result = await getPrayerTimesByCoordinates(
        kota.latitude,
        kota.longitude
      );
      setPrayerTimes(result);
      setCity(kota.region ? `${kota.name}, ${kota.region}` : kota.name);
      setKoordinat({ lat: kota.latitude, lon: kota.longitude });
      setSearchCity('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencari lokasi');
    } finally {
      setLoading(false);
    }
  }

  async function handleGPS() {
    try {
      setLoading(true);
      setError('');

      const location = await getUserLocation();
      const result = await getPrayerTimesByCoordinates(
        location.latitude,
        location.longitude
      );
      setPrayerTimes(result);
      setCity(location.city);
      setKoordinat({ lat: location.latitude, lon: location.longitude });
      setSearchCity('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendeteksi lokasi');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let aktif = true;

    getPrayerTimes('Pekalongan', 'Indonesia')
      .then((result) => {
        if (aktif) setPrayerTimes(result);
      })
      .catch((err: unknown) => {
        if (aktif) {
          setError(
            err instanceof Error ? err.message : 'Gagal mengambil jadwal salat'
          );
        }
      })
      .finally(() => {
        if (aktif) setLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, []);

  useEffect(() => {
    if (!prayerTimes) return;
    siapkanAdzan().then((ok) => {
      if (ok) jadwalkanAdzan(prayerTimes, city);
    });
  }, [prayerTimes, city]);

  const cariDiGoogleMaps = (kata: string) => {
    const q = encodeURIComponent(kata);
    const url = koordinat
      ? `https://www.google.com/maps/search/${q}/@${koordinat.lat},${koordinat.lon},15z`
      : `https://www.google.com/maps/search/?api=1&query=${q}`;
    Linking.openURL(url).catch(() => setError('Google Maps tidak dapat dibuka.'));
  };

  const tanggal = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const hikmahAktif = daftarHikmah[hikmahIdx];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        ref={mainScrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* HEADER */}
        {isDesktop ? (
          <View style={styles.headerDesktop}>
            <HeaderMasjid tanggal={tanggal} kartu tinggi={tinggiHeader} />
          </View>
        ) : (
          <HeaderMasjid tanggal={tanggal} />
        )}

        <Animated.View
          onLayout={(e) => {
            bodyY.current = e.nativeEvent.layout.y;
          }}
          style={[
            styles.body,
            isWide && styles.bodyWide,
            isDesktop && styles.bodyDesktop,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View
            style={
              isDesktop
                ? [styles.barisAtas, { marginTop: -(tinggiHeader - 300) }]
                : undefined
            }
          >
          {/* KARTU UTAMA (HERO PRAYER CARD) */}
          <View style={[styles.kartuUtamaLuar, isDesktop && styles.heroDesktop]}>
            <View style={styles.kartuUtama}>
              <View style={styles.heroGlowTop} pointerEvents="none" />
              <View style={styles.heroGlowBottom} pointerEvents="none" />
              <View style={styles.heroGeoRingLeft} pointerEvents="none" />
              <View style={styles.heroGeoRingRight} pointerEvents="none" />

              <View style={styles.heroTopRow}>
                <View style={styles.heroLabelBadge}>
                  <Text style={styles.ornamenKecil}>۞</Text>
                  <Text style={styles.label}>SHOLAT BERIKUTNYA</Text>
                </View>

                <View style={styles.kotaBadge}>
                  <Ionicons name="location" size={12} color={C.goldSoft} />
                  <Text style={styles.kotaKartu} numberOfLines={1}>
                    {city}
                  </Text>
                </View>
              </View>

              {!!hijriah && (
                <View style={styles.hijriahWrap}>
                  <Ionicons name="calendar-outline" size={12} color={C.goldSoft} />
                  <Text style={styles.hijriahText}>{hijriah}</Text>
                </View>
              )}

              <View style={styles.heroTitleWrap}>
                <Text style={styles.namaSholat}>
                  {berikutnya ? berikutnya.nama : '—'}
                </Text>
                {!!berikutnya?.arab && (
                  <Text style={styles.namaArab}>{berikutnya.arab}</Text>
                )}
              </View>

              <Text style={[styles.waktuBesar, isWide && styles.waktuBesarWide]}>
                {berikutnya
                  ? prayerTimes?.[berikutnya.key]?.slice(0, 5) || '--:--'
                  : '--:--'}
              </Text>

              <View style={styles.pil}>
                <Animated.View style={[styles.pilDot, { opacity: pulseAnim }]} />
                <Text style={styles.pilTeks}>
                  {berikutnya ? berikutnya.teks : 'Memuat jadwal...'}
                </Text>
              </View>

              <View style={styles.progressSection}>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.round((berikutnya?.progres ?? 0) * 100)}%`,
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.heroTimeline}>
                {daftarSholat.map((item) => {
                  const isNext = berikutnya?.key === item.key;
                  const itemMenit = keMenit(prayerTimes?.[item.key]);
                  const sudahLewat =
                    itemMenit !== null && itemMenit <= menitSekarang && !isNext;

                  return (
                    <View key={item.key} style={styles.timelineItem}>
                      <View
                        style={[
                          styles.timelineDot,
                          isNext && styles.timelineDotAktif,
                          sudahLewat && styles.timelineDotLewat,
                        ]}
                      />
                      <Text
                        style={[
                          styles.timelineLabel,
                          isNext && styles.timelineLabelAktif,
                        ]}
                        numberOfLines={1}
                      >
                        {item.nama}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>

          {/* PENCARIAN LOKASI (DI ATAS CHAT AI) */}
          <View
            style={[styles.kartuLokasi, isDesktop && styles.lokasiDesktop]}
            onLayout={(e) => {
              lokasiY.current = e.nativeEvent.layout.y;
            }}
          >
            <View style={styles.lokasiHeader}>
              <View style={styles.lokasiIkonWrap}>
                <Ionicons name="compass-outline" size={21} color={C.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.judulLokasi}>Lokasi Jadwal Salat</Text>
                <Text style={styles.lokasiAktif} numberOfLines={1}>
                  Wilayah aktif: <Text style={styles.lokasiAktifBold}>{city}</Text>
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.inputWrap,
                searchFocused && styles.inputWrapFocused,
              ]}
            >
              <Ionicons
                name="search-outline"
                size={18}
                color={searchFocused ? C.green : C.muted}
              />
              <TextInput
                style={styles.input}
                placeholder="Cari kota atau kabupaten..."
                placeholderTextColor={C.placeholder}
                value={searchCity}
                onChangeText={setSearchCity}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              {searchCity.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchCity('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close-circle" size={18} color={C.muted} />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.lokasiActionsRow}>
              <TouchableOpacity
                style={[styles.tombolCari, loading && styles.tombolDisabled]}
                onPress={handleSearch}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Ionicons name="search" size={16} color={C.white} />
                <Text style={styles.teksTombol}>Cari Lokasi</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tombolGPS, loading && styles.tombolDisabled]}
                onPress={handleGPS}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Ionicons name="locate" size={17} color={C.green} />
                <Text style={styles.teksTombolGPS}>GPS Saya</Text>
              </TouchableOpacity>
            </View>

            {loading && (
              <View style={styles.loadingWrap}>
                <ActivityIndicator size="small" color={C.green} />
                <Text style={styles.loadingText}>Memuat jadwal salat...</Text>
              </View>
            )}

            {!!error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={C.danger} />
                <Text style={styles.error}>{error}</Text>
              </View>
            )}
          </View>

          </View>

          {/* LAYANAN IBADAH & TOMBOL MENCOLOK CHAT AI */}
          <View style={styles.menuSection}>
            <View style={styles.menuHeaderRow}>
              <Text style={styles.menuSectionTitle}>Layanan Ibadah</Text>
              <Text style={styles.menuSectionSub}>Pilih fitur unggulan</Text>
            </View>

            {/* SPOTLIGHT TOMBOL CHAT AI YANG SANGAT MENCOLOK */}
            <TouchableOpacity
              style={styles.aiHeroWrap}
              onPress={() => router.push('/chat-ai' as never)}
              activeOpacity={0.88}
            >
              <View style={[styles.aiHeroCard, isWide && styles.aiHeroCardWide]}>
                <View style={styles.aiGlowOrb} pointerEvents="none" />
                <View style={styles.aiTopLine} pointerEvents="none" />

                <View style={[styles.aiLeft, isWide && styles.aiLeftWide]}>
                  <View style={styles.aiIconOuter}>
                    <Ionicons name="sparkles" size={23} color={C.deep} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.aiBadgeRow}>
                      <View style={styles.aiPill}>
                        <Animated.View
                          style={[styles.aiLiveDot, { opacity: pulseAnim }]}
                        />
                        <Text style={styles.aiPillText}>SHOLATYAI</Text>
                      </View>
                      <Text style={styles.aiTagFree}>24/7 AKTIF</Text>
                    </View>
                    <Text style={styles.aiTitle}>Tanya Ustadz & Asisten AI</Text>
                    <Text style={styles.aiSub} numberOfLines={2}>
                      Konsultasi doa, fiqih harian, & tafsir ayat secara instan.
                    </Text>
                  </View>
                </View>

                <View style={[styles.aiCtaBtn, isWide && styles.aiCtaBtnWide]}>
                  <Text style={styles.aiCtaText}>Chat AI</Text>
                  <Ionicons name="arrow-forward" size={16} color={C.deep} />
                </View>
              </View>
            </TouchableOpacity>

              {/* GRID 2x2 BERKELAS DENGAN HEADER FOTO */}
            <View style={styles.bentoGrid}>
              {menuLayanan.map((item) => (
                <TouchableOpacity
                  key={item.route}
                  style={[styles.bentoCard, isDesktop && styles.bentoCardDesktop]}
                  onPress={() => {
                    if (item.route === '/jadwal') {
                      scrollKeLokasi();
                    } else {
                      router.push(item.route as never);
                    }
                  }}
                  activeOpacity={0.88}
                >
                  <ImageBackground
                    source={item.foto}
                    style={[styles.bentoPhoto, isWide && styles.bentoPhotoWide]}
                  >
                    <View
                      style={[
                        styles.bentoPhotoOverlay,
                        { backgroundColor: item.overlay },
                      ]}
                    />
                    <View style={styles.bentoTagPill}>
                      <Text style={styles.bentoTagText}>{item.tag}</Text>
                    </View>
                  </ImageBackground>

                  <View style={styles.bentoBody}>
                    <View style={styles.bentoIconWrap}>
                      <Ionicons name={item.ikon} size={18} color={C.goldSoft} />
                    </View>

                    <Text style={styles.bentoTitle} numberOfLines={1}>
                      {item.judul}
                    </Text>
                    <Text style={styles.bentoSub} numberOfLines={1}>
                      {item.sub}
                    </Text>

                    <View style={styles.bentoFooter}>
                      <Text style={styles.bentoLink}>Buka Menu</Text>
                      <View style={styles.bentoArrow}>
                        <Ionicons name="chevron-forward" size={13} color={C.green} />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
           
            
          </View>

          {/* PENAWARAN LOGIN */}
          {!session && (
            <View style={styles.kartuLogin}>
              <View style={styles.loginAccentBar} />
              <View style={styles.loginGlow} pointerEvents="none" />
              <View style={styles.barisLogin}>
                <View style={styles.ikonLogin}>
                  <Ionicons
                    name="person-circle-outline"
                    size={24}
                    color={C.goldSoft}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.judulLogin}>
                    Bergabung dengan Sholaty
                  </Text>
                  <Text style={styles.subLogin}>
                    Simpan preferensi ibadah & nikmati pengalaman Sholaty yang lebih personal.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.tombolLogin}
                onPress={() => router.push('/login')}
                activeOpacity={0.85}
              >
                <Text style={styles.teksTombolLogin}>Login / Daftar</Text>
                <Ionicons name="arrow-forward" size={16} color={C.deep} />
              </TouchableOpacity>

              <Text style={styles.catatanLogin}>
                Belum ingin login? Tetap gunakan Sholaty seperti biasa.
              </Text>
            </View>
          )}

          {/* IBADAH DI SEKITAR ANDA */}
          <View style={styles.judulBaris}>
            <View style={styles.garisJudul} />
            <View style={styles.judulTag}>
              <Text style={styles.judulOrnamen}>✦</Text>
              <Text style={styles.judul}>Ibadah di Sekitar Anda</Text>
              <Text style={styles.judulOrnamen}>✦</Text>
            </View>
            <View style={styles.garisJudul} />
          </View>

          <View style={styles.terdekatRow}>
            <TouchableOpacity
              style={styles.terdekatKartu}
              onPress={() => cariDiGoogleMaps('masjid terdekat')}
              activeOpacity={0.9}
            >
              <ImageBackground
                source={require('../../assets/images/masjid.jpg')}
                style={[styles.terdekatFoto, isWide && styles.terdekatFotoWide]}
              >
                <View style={styles.terdekatOverlay} />
                <View style={styles.terdekatTag}>
                  <Text style={styles.terdekatTagText}>TERDEKAT</Text>
                </View>
              </ImageBackground>

              <View style={styles.terdekatIsi}>
                <View style={styles.terdekatIkon}>
                  <Ionicons name="business" size={20} color={C.goldSoft} />
                </View>
                <Text style={styles.terdekatJudul}>Masjid Terdekat</Text>
                <Text style={styles.terdekatDesc} numberOfLines={1}>
                  Temukan masjid di sekitar
                </Text>
                <View style={styles.terdekatFoot}>
                  <Text style={styles.terdekatSub}>Google Maps</Text>
                  <View style={styles.terdekatArrow}>
                    <Ionicons name="arrow-forward" size={14} color={C.green} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.terdekatKartu}
              onPress={() => cariDiGoogleMaps('musholla terdekat')}
              activeOpacity={0.9}
            >
              <ImageBackground
                source={require('../../assets/images/mushola.jpg')}
                style={[styles.terdekatFoto, isWide && styles.terdekatFotoWide]}
              >
                <View style={styles.terdekatOverlay} />
                <View style={styles.terdekatTag}>
                  <Text style={styles.terdekatTagText}>TERDEKAT</Text>
                </View>
              </ImageBackground>

              <View style={styles.terdekatIsi}>
                <View style={styles.terdekatIkon}>
                  <Ionicons name="moon" size={20} color={C.goldSoft} />
                </View>
                <Text style={styles.terdekatJudul}>Musola Terdekat</Text>
                <Text style={styles.terdekatDesc} numberOfLines={1}>
                  Temukan musola di sekitar
                </Text>
                <View style={styles.terdekatFoot}>
                  <Text style={styles.terdekatSub}>Google Maps</Text>
                  <View style={styles.terdekatArrow}>
                    <Ionicons name="arrow-forward" size={14} color={C.green} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </View>

          {/* DAFTAR JADWAL */}
          <View style={styles.judulBaris}>
            <View style={styles.garisJudul} />
            <View style={styles.judulTag}>
              <Text style={styles.judulOrnamen}>✦</Text>
              <Text style={styles.judul}>Jadwal Sholat Hari Ini</Text>
              <Text style={styles.judulOrnamen}>✦</Text>
            </View>
            <View style={styles.garisJudul} />
          </View>

          <View style={[styles.jadwalListWrap, isDesktop && styles.jadwalListDesktop]}>
            {daftarSholat.map((item) => {
              const aktif = berikutnya?.key === item.key;
              const itemMenit = keMenit(prayerTimes?.[item.key]);
              const sudahLewat =
                itemMenit !== null && itemMenit <= menitSekarang && !aktif;

              return (
                <View
                  style={[
                    styles.kartuSholat,
                    isDesktop && styles.kartuSholatDesktop,
                    aktif && styles.kartuSholatAktif,
                    sudahLewat && styles.kartuSholatLewat,
                  ]}
                  key={item.nama}
                >
                  <View
                    style={[
                      styles.lingkaran,
                      aktif && styles.lingkaranAktif,
                      sudahLewat && styles.lingkaranLewat,
                    ]}
                  >
                    <Ionicons
                      name={item.ikon}
                      size={20}
                      color={aktif ? C.goldSoft : sudahLewat ? C.muted : C.green}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.namaRow}>
                      <Text
                        style={[
                          styles.namaKecil,
                          aktif && styles.teksAktif,
                          sudahLewat && styles.teksLewat,
                        ]}
                      >
                        {item.nama}
                      </Text>
                      {aktif && (
                        <View style={styles.badgeBerikutnya}>
                          <Text style={styles.badgeBerikutnyaTeks}>BERIKUTNYA</Text>
                        </View>
                      )}
                      {sudahLewat && (
                        <View style={styles.badgeSelesai}>
                          <Ionicons
                            name="checkmark-circle"
                            size={14}
                            color={C.green}
                          />
                        </View>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.arabKecil,
                        aktif && styles.arabAktif,
                        sudahLewat && styles.teksLewat,
                      ]}
                    >
                      {item.arab}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.jamPill,
                      aktif && styles.jamPillAktif,
                      sudahLewat && styles.jamPillLewat,
                    ]}
                  >
                    <Text
                      style={[
                        styles.jam,
                        aktif && styles.jamAktif,
                        sudahLewat && styles.teksLewat,
                      ]}
                    >
                      {prayerTimes?.[item.key]?.slice(0, 5) || '--:--'}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* HIKMAH HARIAN */}
          <View style={styles.hikmahCard}>
            <View style={styles.hikmahAccentLeft} />
            <View style={styles.hikmahHeader}>
              <View style={styles.hikmahLabelRow}>
                <Ionicons name="book-outline" size={14} color={C.gold} />
                <Text style={styles.hikmahLabel}>HIKMAH HARIAN</Text>
              </View>
              <TouchableOpacity
                onPress={gantiHikmah}
                style={styles.hikmahRefreshBtn}
                activeOpacity={0.75}
              >
                <Ionicons name="refresh" size={13} color={C.green} />
                <Text style={styles.hikmahRefreshText}>Lainnya</Text>
              </TouchableOpacity>
            </View>

            <Animated.View style={{ opacity: hikmahFade }}>
              <Text style={styles.hikmahArab}>{hikmahAktif.arab}</Text>
              <Text style={styles.hikmahArti}>“{hikmahAktif.arti}”</Text>
              <Text style={styles.hikmahSumber}>— {hikmahAktif.sumber}</Text>
            </Animated.View>
          </View>

          {/* FOOTER SHOLATY */}
          <FooterSholaty />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.deep,
  },
  scrollView: {
    flex: 1,
    backgroundColor: C.cream,
  },
  scrollContent: {
    flexGrow: 1,
  },
  body: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingBottom: SPACE.xl + SPACE.sm,
  },
  bodyWide: {
    paddingHorizontal: SPACE.md,
  },

  /* Khusus web layar lebar (tidak dipakai di Android) */
  headerDesktop: {
    width: '100%',
  },
  bodyDesktop: {
    maxWidth: 1180,
    paddingHorizontal: SPACE.sm,
  },
  barisAtas: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'center',
    marginTop: -58,
  },
  heroDesktop: {
    width: 560,
    maxWidth: '100%',
    alignSelf: 'center',
    marginTop: 0,
    marginHorizontal: 0,
  },
  lokasiDesktop: {
    width: 560,
    maxWidth: '100%',
    alignSelf: 'center',
    flexGrow: 0,
    flexShrink: 0,
    marginTop: SPACE.md,
    marginHorizontal: 0,
  },
  bentoCardDesktop: {
    flexBasis: '22%',
  },
  jadwalListDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  kartuSholatDesktop: {
    flexBasis: '48.5%',
    flexGrow: 0,
  },

  /* Kartu Utama (Hero) */
  kartuUtamaLuar: {
    marginHorizontal: SPACE.xl,
    marginTop: -44,
    padding: 1.5,
    borderRadius: RADIUS.xl + 2,
    backgroundColor: C.gold,
    ...SHADOW.elevated,
  },
  kartuUtama: {
    backgroundColor: C.green,
    paddingTop: SPACE.md,
    paddingBottom: SPACE.md,
    paddingHorizontal: SPACE.md + 2,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    overflow: 'hidden',
  },
  heroGlowTop: {
    position: 'absolute',
    top: -65,
    width: 260,
    height: 130,
    borderRadius: 130,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroGlowBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 68,
    backgroundColor: 'rgba(7, 41, 30, 0.28)',
  },
  heroGeoRingLeft: {
    position: 'absolute',
    top: -28,
    left: -28,
    width: 96,
    height: 96,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.14)',
    transform: [{ rotate: '45deg' }],
  },
  heroGeoRingRight: {
    position: 'absolute',
    bottom: -34,
    right: -28,
    width: 110,
    height: 110,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.18)',
    transform: [{ rotate: '45deg' }],
  },
  heroTopRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
  },
  heroLabelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ornamenKecil: {
    fontSize: 15,
    color: C.goldSoft,
  },
  label: {
    ...TYPE.label,
    color: C.goldSoft,
    letterSpacing: 1.8,
  },
  kotaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACE.md,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(7, 41, 30, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.2)',
    maxWidth: '52%',
  },
  kotaKartu: {
    color: C.goldSoft,
    fontSize: 11.5,
    fontWeight: '600',
  },
  hijriahWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: SPACE.xs + 1,
    paddingHorizontal: SPACE.md,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(7, 41, 30, 0.4)',
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.12)',
  },
  hijriahText: {
    color: C.onDarkMuted,
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  heroTitleWrap: {
    alignItems: 'center',
    marginTop: SPACE.xs,
  },
  namaSholat: {
    fontSize: 20,
    color: C.white,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  namaArab: {
    fontSize: 15,
    color: C.goldSoft,
    marginTop: 1,
    opacity: 0.94,
  },
  waktuBesar: {
    fontSize: 34,
    fontWeight: '800',
    color: C.white,
    marginTop: 2,
    letterSpacing: 1.5,
    fontVariant: ['tabular-nums'],
  },
  waktuBesarWide: {
    fontSize: 56,
  },
  pil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: 'rgba(7, 41, 30, 0.48)',
    borderColor: 'rgba(245, 231, 196, 0.35)',
    borderWidth: 1,
    paddingHorizontal: SPACE.md + 2,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    marginTop: SPACE.xs + 1,
  },
  pilDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#4EE198',
  },
  pilTeks: {
    color: C.goldSoft,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  progressSection: {
    width: '100%',
    marginTop: SPACE.sm + 2,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: C.goldSoft,
  },
  heroTimeline: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACE.sm,
    paddingTop: SPACE.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(245, 231, 196, 0.16)',
  },
  timelineItem: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  timelineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  timelineDotAktif: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.goldSoft,
    borderWidth: 2,
    borderColor: C.gold,
  },
  timelineDotLewat: {
    backgroundColor: 'rgba(78, 225, 152, 0.6)',
  },
  timelineLabel: {
    fontSize: 11,
    color: C.onDarkMuted,
    fontWeight: '600',
    opacity: 0.78,
  },
  timelineLabelAktif: {
    color: C.goldSoft,
    fontWeight: '800',
    opacity: 1,
  },

  /* Layanan Ibadah & Spotlight Chat AI */
  menuSection: {
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.lg + 2,
  },
  menuHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: SPACE.md,
    paddingHorizontal: 2,
  },
  menuSectionTitle: {
    ...TYPE.h3,
    color: C.text,
  },
  menuSectionSub: {
    ...TYPE.caption,
    color: C.muted,
  },
  aiHeroWrap: {
    padding: 1.5,
    borderRadius: RADIUS.lg + 2,
    backgroundColor: C.gold,
    marginBottom: SPACE.md,
    ...SHADOW.elevated,
  },
  aiHeroCard: {
    backgroundColor: C.deep,
    borderRadius: RADIUS.lg,
    padding: SPACE.md + 4,
    overflow: 'hidden',
    gap: SPACE.md,
  },
  aiHeroCardWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACE.lg,
    paddingHorizontal: SPACE.lg + 2,
  },
  aiGlowOrb: {
    position: 'absolute',
    top: -45,
    right: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(201, 162, 74, 0.16)',
  },
  aiTopLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: C.goldSoft,
    opacity: 0.7,
  },
  aiLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  aiLeftWide: {
    flex: 1,
    paddingRight: SPACE.md,
  },
  aiIconOuter: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.md,
    backgroundColor: C.goldSoft,
    borderWidth: 2,
    borderColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginBottom: 4,
  },
  aiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(201, 162, 74, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.4)',
    paddingHorizontal: SPACE.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  aiLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4EE198',
  },
  aiPillText: {
    color: C.goldSoft,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
  aiTagFree: {
    color: '#4EE198',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  aiTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: C.white,
    letterSpacing: 0.2,
  },
  aiSub: {
    fontSize: 12,
    color: C.onDarkMuted,
    marginTop: 2,
    lineHeight: 17,
  },
  aiCtaBtn: {
    backgroundColor: C.goldSoft,
    borderRadius: RADIUS.md,
    paddingVertical: SPACE.sm + 3,
    paddingHorizontal: SPACE.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
  },
  aiCtaBtnWide: {
    minWidth: 132,
    paddingVertical: SPACE.md,
  },
  aiCtaText: {
    color: C.deep,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  /* Grid Bento 2x2 dengan Header Foto */
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.md,
  },
  bentoCard: {
    flexBasis: '46%',
    flexGrow: 1,
    backgroundColor: C.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  bentoPhoto: {
    height: 78,
    width: '100%',
    padding: SPACE.sm,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
  },
  bentoPhotoWide: {
    height: 96,
  },
  bentoPhotoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bentoTagPill: {
    backgroundColor: 'rgba(7, 41, 30, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.4)',
    paddingHorizontal: SPACE.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  bentoTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: C.goldSoft,
    letterSpacing: 0.7,
  },
  bentoBody: {
    paddingHorizontal: SPACE.md + 2,
    paddingBottom: SPACE.md,
  },
  bentoIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.green,
    borderWidth: 2.5,
    borderColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -19,
    marginBottom: SPACE.xs + 2,
    ...SHADOW.card,
  },
  bentoTitle: {
    ...TYPE.h3,
    fontSize: 15.5,
    color: C.text,
  },
  bentoSub: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  bentoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACE.sm + 4,
    paddingTop: SPACE.sm,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  bentoLink: {
    fontSize: 12,
    fontWeight: '700',
    color: C.green,
  },
  bentoArrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Kartu Login */
  kartuLogin: {
    backgroundColor: C.deep,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.lg,
    padding: SPACE.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.45)',
    overflow: 'hidden',
    ...SHADOW.elevated,
  },
  loginAccentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: C.gold,
  },
  loginGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  barisLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  ikonLogin: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm + 2,
    backgroundColor: C.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  judulLogin: {
    ...TYPE.h3,
    color: C.white,
    letterSpacing: 0.2,
  },
  subLogin: {
    ...TYPE.caption,
    color: C.onDarkMuted,
    marginTop: 3,
  },
  tombolLogin: {
    backgroundColor: C.goldSoft,
    borderWidth: 1,
    borderColor: C.gold,
    minHeight: 46,
    paddingVertical: SPACE.md - 1,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.md,
    marginTop: SPACE.md + 2,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  teksTombolLogin: {
    color: C.deep,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  catatanLogin: {
    color: C.onDarkMuted,
    fontSize: 11.5,
    textAlign: 'center',
    marginTop: SPACE.sm + 2,
    opacity: 0.85,
  },

  /* Pencarian Lokasi */
  kartuLokasi: {
    backgroundColor: C.card,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.md,
    padding: SPACE.md + 2,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW.card,
  },
  lokasiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm + 2,
    marginBottom: SPACE.md,
  },
  lokasiIkonWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: C.greenSoft,
    borderWidth: 1,
    borderColor: 'rgba(16, 90, 67, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  judulLokasi: {
    ...TYPE.h3,
    color: C.text,
  },
  lokasiAktif: {
    ...TYPE.caption,
    color: C.muted,
    marginTop: 2,
  },
  lokasiAktifBold: {
    color: C.green,
    fontWeight: '700',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm + 2,
    backgroundColor: C.cream,
    borderWidth: 1.2,
    borderColor: C.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    minHeight: 42,
  },
  inputWrapFocused: {
    borderColor: C.borderStrong,
    backgroundColor: C.white,
  },
  input: {
    flex: 1,
    color: C.text,
    fontSize: 13.5,
    paddingVertical: SPACE.sm,
  },
  lokasiActionsRow: {
    flexDirection: 'row',
    gap: SPACE.sm + 2,
    marginTop: SPACE.sm + 2,
  },
  tombolCari: {
    flex: 1.35,
    flexDirection: 'row',
    gap: SPACE.sm,
    backgroundColor: C.green,
    minHeight: 40,
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  teksTombol: {
    color: C.white,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  tombolGPS: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: C.greenSoft,
    minHeight: 40,
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(16, 90, 67, 0.22)',
  },
  teksTombolGPS: {
    color: C.green,
    fontSize: 12.5,
    fontWeight: '700',
  },
  tombolDisabled: {
    opacity: 0.65,
  },
  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    marginTop: SPACE.md + 2,
  },
  loadingText: {
    ...TYPE.caption,
    color: C.muted,
    fontWeight: '600',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginTop: SPACE.md,
    padding: SPACE.md,
    borderRadius: RADIUS.sm,
    backgroundColor: C.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(192, 57, 43, 0.25)',
  },
  error: {
    flex: 1,
    color: C.danger,
    ...TYPE.caption,
    fontWeight: '600',
  },

  /* Section Header */
  judulBaris: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.xl + 4,
    marginBottom: SPACE.md + 2,
  },
  garisJudul: {
    flex: 1,
    height: 1,
    backgroundColor: C.borderStrong,
    opacity: 0.7,
  },
  judulTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.xs + 2,
    marginHorizontal: SPACE.md,
  },
  judulOrnamen: {
    color: C.gold,
    fontSize: 11,
  },
  judul: {
    ...TYPE.h3,
    color: C.text,
    letterSpacing: 0.2,
  },

  /* Ibadah di Sekitar Anda */
  terdekatRow: {
    flexDirection: 'row',
    gap: SPACE.md,
    marginHorizontal: SPACE.lg,
  },
  terdekatKartu: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  terdekatFoto: {
    height: 116,
    width: '100%',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    padding: SPACE.sm + 2,
  },
  terdekatFotoWide: {
    height: 146,
  },
  terdekatOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 41, 30, 0.34)',
  },
  terdekatTag: {
    backgroundColor: 'rgba(7, 41, 30, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.35)',
    paddingHorizontal: SPACE.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  terdekatTagText: {
    color: C.goldSoft,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  terdekatIsi: {
    paddingHorizontal: SPACE.md + 2,
    paddingBottom: SPACE.md + 2,
  },
  terdekatIkon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.green,
    borderWidth: 2.5,
    borderColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    marginBottom: SPACE.sm,
    ...SHADOW.card,
  },
  terdekatJudul: {
    ...TYPE.h3,
    color: C.text,
  },
  terdekatDesc: {
    fontSize: 12,
    color: C.muted,
    marginTop: 2,
  },
  terdekatFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACE.md,
    paddingTop: SPACE.sm + 2,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  terdekatSub: {
    fontSize: 12,
    fontWeight: '700',
    color: C.green,
  },
  terdekatArrow: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Daftar Jadwal */
  jadwalListWrap: {
    marginHorizontal: SPACE.lg,
    gap: SPACE.sm + 2,
  },
  kartuSholat: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    paddingHorizontal: SPACE.md + 4,
    paddingVertical: SPACE.md + 1,
    minHeight: 74,
    borderRadius: RADIUS.md + 4,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW.card,
  },
  kartuSholatAktif: {
    backgroundColor: C.green,
    borderColor: C.gold,
    borderWidth: 1.5,
    ...SHADOW.elevated,
  },
  kartuSholatLewat: {
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    borderColor: C.border,
    opacity: 0.85,
  },
  lingkaran: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm + 2,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACE.md,
  },
  lingkaranAktif: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.4)',
  },
  lingkaranLewat: {
    backgroundColor: C.cream,
  },
  namaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  namaKecil: {
    ...TYPE.h3,
    color: C.text,
  },
  badgeBerikutnya: {
    backgroundColor: C.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.45)',
    paddingHorizontal: SPACE.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  badgeBerikutnyaTeks: {
    color: C.goldSoft,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  badgeSelesai: {
    backgroundColor: C.greenSoft,
    borderRadius: RADIUS.pill,
    padding: 2,
  },
  arabKecil: {
    fontSize: 13.5,
    color: C.muted,
    marginTop: 2,
  },
  teksAktif: {
    color: C.white,
  },
  arabAktif: {
    color: C.goldSoft,
  },
  teksLewat: {
    color: C.muted,
  },
  jamPill: {
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs + 3,
    borderRadius: RADIUS.sm,
    backgroundColor: C.cream,
    borderWidth: 1,
    borderColor: C.border,
  },
  jamPillAktif: {
    backgroundColor: 'rgba(7, 41, 30, 0.48)',
    borderColor: 'rgba(245, 231, 196, 0.32)',
  },
  jamPillLewat: {
    backgroundColor: C.cream,
    borderColor: 'transparent',
  },
  jam: {
    fontSize: 18,
    color: C.green,
    fontWeight: '800',
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  jamAktif: {
    color: C.goldSoft,
  },

  /* Kartu Hikmah Harian */
  hikmahCard: {
    backgroundColor: C.card,
    marginHorizontal: SPACE.lg,
    marginTop: SPACE.xl,
    padding: SPACE.lg,
    paddingLeft: SPACE.lg + 6,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  hikmahAccentLeft: {
    position: 'absolute',
    top: SPACE.md,
    bottom: SPACE.md,
    left: 0,
    width: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: C.gold,
  },
  hikmahHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACE.md,
  },
  hikmahLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hikmahLabel: {
    ...TYPE.label,
    color: C.gold,
  },
  hikmahRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.greenSoft,
    paddingHorizontal: SPACE.md,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  hikmahRefreshText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: C.green,
  },
  hikmahArab: {
    fontSize: 20,
    lineHeight: 34,
    color: C.green,
    textAlign: 'right',
    marginBottom: SPACE.sm,
  },
  hikmahArti: {
    fontSize: 14.5,
    lineHeight: 22,
    color: C.text,
    fontStyle: 'italic',
  },
  hikmahSumber: {
    ...TYPE.caption,
    color: C.muted,
    fontWeight: '700',
    marginTop: SPACE.sm,
  },
});