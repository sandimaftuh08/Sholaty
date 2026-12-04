import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Linking,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';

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

  let target = jadwal.find((s) => s.menit > sekarang);
  let selisih: number;

  if (target) {
    selisih = target.menit - sekarang;
  } else {
    target = jadwal[0];
    selisih = 24 * 60 - sekarang + target.menit;
  }

  const jam = Math.floor(selisih / 60);
  const menit = selisih % 60;
  const teks = jam > 0 ? `${jam} jam ${menit} menit lagi` : `${menit} menit lagi`;

  return { ...target, teks };
}



export default function HomeScreen() {
  const { session } = useAuth();
  const [city, setCity] = useState('Pekalongan');
  const [searchCity, setSearchCity] = useState('');
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(new Date());
    const [koordinat, setKoordinat] = useState<{ lat: number; lon: number } | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const berikutnya = useMemo(
    () => hitungBerikutnya(prayerTimes, now),
    [prayerTimes, now]
  );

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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={{ backgroundColor: C.cream }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* HEADER */}
        <HeaderMasjid tanggal={tanggal} />

        <View style={styles.body}>
          {/* KARTU UTAMA */}
          <View style={styles.kartuUtamaLuar}>
            <View style={styles.kartuUtama}>
              <Text style={styles.ornamenKecil}>۞</Text>
              <Text style={styles.label}>SHOLAT BERIKUTNYA</Text>

              <Text style={styles.namaSholat}>
                {berikutnya ? berikutnya.nama : '—'}
              </Text>
              {!!berikutnya?.arab && (
                <Text style={styles.namaArab}>{berikutnya.arab}</Text>
              )}

              <Text style={styles.waktuBesar}>
                {berikutnya
                  ? prayerTimes?.[berikutnya.key]?.slice(0, 5) || '--:--'
                  : '--:--'}
              </Text>

              <View style={styles.pil}>
                <View style={styles.pilDot} />
                <Text style={styles.pilTeks}>
                  {berikutnya ? berikutnya.teks : 'Memuat jadwal...'}
                </Text>
              </View>

              <View style={styles.kotaBadge}>
                <Ionicons name="location-outline" size={14} color={C.goldSoft} />
                <Text style={styles.kotaKartu} numberOfLines={1}>
                  {city}
                </Text>
              </View>
            </View>
          </View>

          {/* PENAWARAN LOGIN */}
          {!session && (
            <View style={styles.kartuLogin}>
              <View style={styles.barisLogin}>
                <View style={styles.ikonLogin}>
                  <Ionicons
                    name="person-circle-outline"
                    size={26}
                    color={C.goldSoft}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.judulLogin}>
                    Bergabung dengan Sholaty
                  </Text>
                  <Text style={styles.subLogin}>
                    Login untuk menikmati pengalaman Sholaty lebih lengkap.
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.tombolLogin}
                onPress={() => router.push('/login')}
                activeOpacity={0.85}
              >
                <Text style={styles.teksTombolLogin}>
                  Login / Daftar
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={17}
                  color={C.deep}
                />
              </TouchableOpacity>

              <Text style={styles.catatanLogin}>
                Belum ingin login? Tetap gunakan Sholaty seperti biasa.
              </Text>
            </View>
          )}

          {/* PENCARIAN LOKASI */}
          <View style={styles.kartuLokasi}>
            <View style={styles.lokasiHeader}>
              <View style={styles.lokasiIkonWrap}>
                <Ionicons name="compass-outline" size={20} color={C.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.judulLokasi}>Lokasi Jadwal Salat</Text>
                <Text style={styles.lokasiAktif} numberOfLines={1}>
                  Saat ini: {city}
                </Text>
              </View>
            </View>

            <View style={styles.inputWrap}>
              <Ionicons name="search-outline" size={18} color={C.muted} />
              <TextInput
                style={styles.input}
                placeholder="Cari kota atau kabupaten..."
                placeholderTextColor={C.placeholder}
                value={searchCity}
                onChangeText={setSearchCity}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
            </View>

            <TouchableOpacity
              style={styles.tombolCari}
              onPress={handleSearch}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Ionicons name="search" size={17} color={C.white} />
              <Text style={styles.teksTombol}>Cari Lokasi</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tombolGPS}
              onPress={handleGPS}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Ionicons name="locate-outline" size={18} color={C.green} />
              <Text style={styles.teksTombolGPS}>
                Gunakan Lokasi Saya (GPS)
              </Text>
            </TouchableOpacity>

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

          {/* IBADAH DI SEKITAR ANDA */}
          <View style={styles.judulBaris}>
            <View style={styles.garisJudul} />
            <Text style={styles.judul}>Ibadah di sekitar Anda</Text>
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
                style={styles.terdekatFoto}
              >
                <View style={styles.terdekatOverlay} />
              </ImageBackground>

              <View style={styles.terdekatIsi}>
                <View style={styles.terdekatIkon}>
                  <Ionicons name="business" size={22} color={C.goldSoft} />
                </View>
                <Text style={styles.terdekatJudul}>{'Masjid\nterdekat'}</Text>
                <View style={styles.terdekatFoot}>
                  <Text style={styles.terdekatSub}>Google Maps</Text>
                  <Ionicons name="arrow-forward-circle" size={22} color={C.gold} />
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
                style={styles.terdekatFoto}
              >
                <View style={styles.terdekatOverlay} />
              </ImageBackground>

              <View style={styles.terdekatIsi}>
                <View style={styles.terdekatIkon}>
                  <Ionicons name="moon" size={22} color={C.goldSoft} />
                </View>
                <Text style={styles.terdekatJudul}>{'Musola\nterdekat'}</Text>
                <View style={styles.terdekatFoot}>
                  <Text style={styles.terdekatSub}>Google Maps</Text>
                  <Ionicons name="arrow-forward-circle" size={22} color={C.gold} />
                </View>
              </View>
            </TouchableOpacity>
          </View>

          {/* DAFTAR JADWAL */}
          <View style={styles.judulBaris}>
            <View style={styles.garisJudul} />
            <Text style={styles.judul}>Jadwal Sholat Hari Ini</Text>
            <View style={styles.garisJudul} />
          </View>

          {daftarSholat.map((item) => {
            const aktif = berikutnya?.key === item.key;
            return (
              <View
                style={[styles.kartuSholat, aktif && styles.kartuSholatAktif]}
                key={item.nama}
              >
                <View style={[styles.lingkaran, aktif && styles.lingkaranAktif]}>
                  <Ionicons
                    name={item.ikon}
                    size={22}
                    color={aktif ? C.goldSoft : C.green}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.namaRow}>
                    <Text style={[styles.namaKecil, aktif && styles.teksAktif]}>
                      {item.nama}
                    </Text>
                    {aktif && (
                      <View style={styles.badgeBerikutnya}>
                        <Text style={styles.badgeBerikutnyaTeks}>BERIKUTNYA</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.arabKecil, aktif && styles.arabAktif]}>
                    {item.arab}
                  </Text>
                </View>

                <Text style={[styles.jam, aktif && styles.jamAktif]}>
                  {prayerTimes?.[item.key]?.slice(0, 5) || '--:--'}
                </Text>
              </View>
            );
          })}

          {/* FOOTER */}
          <View style={styles.footer}>
            <Text style={styles.ornamen}>✦ ۞ ✦</Text>
            <Text style={styles.footerArab}>
              إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا
            </Text>
            <Text style={styles.footerText}>
              Semoga hari ini penuh berkah
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.deep,
  },
  body: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingBottom: SPACE.lg,
  },

  /* Kartu utama */
  kartuUtamaLuar: {
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: -62,
    padding: 2.5,
    borderRadius: RADIUS.xl,
    backgroundColor: C.gold,
    ...SHADOW.elevated,
  },
  kartuUtama: {
    backgroundColor: C.green,
    paddingVertical: SPACE.xl,
    paddingHorizontal: SPACE.xl,
    borderRadius: RADIUS.xl - 2,
    alignItems: 'center',
  },
  ornamenKecil: {
    fontSize: 24,
    color: C.goldSoft,
  },
  label: {
    ...TYPE.label,
    color: C.goldSoft,
    letterSpacing: 2.4,
    marginTop: SPACE.xs + 2,
  },
  namaSholat: {
    fontSize: 28,
    color: C.white,
    fontWeight: '800',
    marginTop: SPACE.sm + 2,
    letterSpacing: 0.3,
  },
  namaArab: {
    fontSize: 20,
    color: C.goldSoft,
    marginTop: 2,
  },
  waktuBesar: {
    fontSize: 52,
    fontWeight: '800',
    color: C.white,
    marginTop: SPACE.xs + 2,
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  pil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: 'rgba(197,155,59,0.18)',
    borderColor: 'rgba(244,230,193,0.45)',
    borderWidth: 1,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm - 1,
    borderRadius: RADIUS.pill,
    marginTop: SPACE.sm + 2,
  },
  pilDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#4EE198',
  },
  pilTeks: {
    color: C.goldSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  kotaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: SPACE.md + 2,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs + 1,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(7,46,34,0.35)',
    maxWidth: '90%',
  },
  kotaKartu: {
    color: C.onDarkMuted,
    fontSize: 13,
    fontWeight: '600',
  },

  /* Kartu Login */
  kartuLogin: {
    backgroundColor: C.deep,
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: SPACE.lg,
    padding: SPACE.lg + SPACE.xs,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(197, 155, 59, 0.55)',
    ...SHADOW.card,
  },
  barisLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
  },
  ikonLogin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.green,
    borderWidth: 1,
    borderColor: 'rgba(244,230,193,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  judulLogin: {
    color: C.white,
    fontSize: 15,
    fontWeight: '800',
  },
  subLogin: {
    color: C.onDarkMuted,
    fontSize: 12.5,
    marginTop: 3,
    lineHeight: 18,
  },
  tombolLogin: {
    backgroundColor: C.goldSoft,
    minHeight: 46,
    paddingVertical: SPACE.md,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.sm + 2,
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
  },
  catatanLogin: {
    color: C.onDarkMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: SPACE.sm + 2,
    opacity: 0.85,
  },

  /* Lokasi */
  kartuLokasi: {
    backgroundColor: C.card,
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: SPACE.lg,
    padding: SPACE.lg + SPACE.xs,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW.card,
  },
  lokasiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    marginBottom: SPACE.md + 2,
  },
  lokasiIkonWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.greenSoft,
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
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm + 2,
    backgroundColor: C.cream,
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: RADIUS.sm + 2,
    paddingHorizontal: SPACE.md + 2,
    minHeight: 48,
  },
  input: {
    flex: 1,
    color: C.text,
    fontSize: 15,
    paddingVertical: SPACE.md,
  },
  tombolCari: {
    flexDirection: 'row',
    gap: SPACE.sm,
    backgroundColor: C.green,
    minHeight: 48,
    paddingVertical: SPACE.md,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACE.md,
  },
  teksTombol: {
    color: C.white,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  tombolGPS: {
    flexDirection: 'row',
    gap: SPACE.sm,
    backgroundColor: C.greenSoft,
    minHeight: 48,
    paddingVertical: SPACE.md,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACE.sm + 2,
    borderWidth: 1,
    borderColor: '#C9DFD2',
  },
  teksTombolGPS: {
    color: C.green,
    fontSize: 14,
    fontWeight: '700',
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
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },

  /* Ibadah di sekitar Anda */
  terdekatRow: {
    flexDirection: 'row',
    gap: SPACE.md,
    marginHorizontal: SPACE.lg + SPACE.xs,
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
    height: 112,
    width: '100%',
  },
  terdekatOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7,46,34,0.28)',
  },
  terdekatIsi: {
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.lg,
  },
  terdekatIkon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: C.green,
    borderWidth: 3,
    borderColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -23,
    marginBottom: SPACE.sm + 2,
  },
  terdekatJudul: {
    ...TYPE.h3,
    fontWeight: '800',
    color: C.text,
  },
  terdekatFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACE.md + 2,
    paddingTop: SPACE.md,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  terdekatSub: {
    fontSize: 12,
    fontWeight: '600',
    color: C.muted,
  },

  /* Daftar */
  judulBaris: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: SPACE.xl + SPACE.xs,
    marginBottom: SPACE.lg,
  },
  garisJudul: {
    flex: 1,
    height: 1,
    backgroundColor: C.gold,
    opacity: 0.45,
  },
  judul: {
    ...TYPE.h3,
    color: C.text,
    marginHorizontal: SPACE.md,
  },
  kartuSholat: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginBottom: SPACE.md,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md + 2,
    minHeight: 72,
    borderRadius: RADIUS.md + 2,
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
  lingkaran: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACE.md + 2,
  },
  lingkaranAktif: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(244,230,193,0.35)',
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
    borderColor: 'rgba(244,230,193,0.45)',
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
  arabKecil: {
    fontSize: 14,
    color: C.muted,
    marginTop: 2,
  },
  teksAktif: {
    color: C.white,
  },
  arabAktif: {
    color: C.goldSoft,
  },
  jam: {
    fontSize: 20,
    color: C.green,
    fontWeight: '800',
    letterSpacing: 0.8,
    fontVariant: ['tabular-nums'],
  },
  jamAktif: {
    color: C.goldSoft,
  },

  /* Footer */
  footer: {
    paddingVertical: SPACE.xl + SPACE.sm,
    paddingHorizontal: SPACE.xl,
    alignItems: 'center',
  },
  ornamen: {
    color: C.gold,
    marginHorizontal: SPACE.md,
    fontSize: 14,
  },
  footerArab: {
    fontSize: 17,
    color: C.green,
    textAlign: 'center',
    marginTop: SPACE.md,
    lineHeight: 28,
  },
  footerText: {
    color: C.muted,
    marginTop: SPACE.sm,
    fontSize: 13,
  },
});