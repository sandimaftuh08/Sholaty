import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import FooterSholaty from '../components/FooterSholaty';
import QiblaMap from '../components/QiblaMap';
import { C, MAX_WIDTH, RADIUS, SHADOW, SPACE, TYPE } from '../constants/palette';
import { useHeading } from '../hooks/use-heading';
import { searchCity as cariKota, getUserLocation } from '../services/locationService';
import { arahMataAngin, hitungKiblat, jarakKeKabah } from '../services/qiblaService';

/* ⚠️ Simpan foto masjid kamu di sini (ubah path/nama file jika berbeda) */
const FOTO_MASJID = require('../../assets/images/masjid.jpg');

const KOMPAS_WARNA = {
  lurus: '#179953',
  belum: '#C9413B',
  diam: '#8AA397',
};

type Lokasi = { latitude: number; longitude: number; nama: string };

/* ---------------- BINTANG 8 SUDUT ---------------- */
function Bintang({ size, warna, opacity = 1 }: { size: number; warna: string; opacity?: number }) {
  const kotak = {
    position: 'absolute' as const,
    width: size,
    height: size,
    borderWidth: 1.5,
    borderColor: warna,
  };
  return (
    <View style={{ width: size, height: size, opacity }} pointerEvents="none">
      <View style={kotak} />
      <View style={[kotak, { transform: [{ rotate: '45deg' }] }]} />
    </View>
  );
}

/* ---------------- HEADER FOTO MASJID ---------------- */
const TINGGI_HEADER = 330;
const JUMLAH_FADE = 14;

function HeaderMasjid({ namaLokasi }: { namaLokasi?: string | null }) {
  const insets = useSafeAreaInsets();

  return (
    <ImageBackground
      source={FOTO_MASJID}
      resizeMode="cover"
      style={[s.header, { height: TINGGI_HEADER + insets.top }]}
    >
      {/* lapisan hijau gelap di atas foto agar teks terbaca */}
      <View style={s.overlay} pointerEvents="none" />
      <View style={s.overlayAtas} pointerEvents="none" />

      {/* gradasi pudar ke warna latar halaman */}
      <View style={s.fadeWrap} pointerEvents="none">
        {Array.from({ length: JUMLAH_FADE }).map((_, i) => (
          <View
            key={i}
            style={{
              height: 14,
              backgroundColor: C.cream,
              opacity: Math.pow((i + 1) / JUMLAH_FADE, 1.6),
            }}
          />
        ))}
      </View>

      {/* isi header */}
      <View style={[s.headerIsi, { paddingTop: insets.top + 22 }]}>
        <Text style={s.arab}>اتجاه القبلة</Text>

        <View style={s.ornamenBaris}>
          <View style={s.garisEmas} />
          <Bintang size={11} warna={C.gold} />
          <View style={s.garisEmas} />
        </View>

        <Text style={s.judul}>Arah Kiblat</Text>

        <View style={s.chip}>
          <View
            style={[s.titik, { backgroundColor: namaLokasi ? '#4EE198' : C.goldSoft }]}
          />
          <Text style={s.chipTeks} numberOfLines={1}>
            {namaLokasi ? namaLokasi : 'Aktifkan lokasi untuk memulai'}
          </Text>
        </View>
      </View>
    </ImageBackground>
  );
}

/* ---------------- KOMPAS ---------------- */
function Kompas({
  size,
  heading,
  bearing,
  warna,
  latar,
}: {
  size: number;
  heading: number | null;
  bearing: number | null;
  warna: string;
  latar: string;
}) {
  const r = size / 2;
  const rot = heading ?? 0;

  const huruf = [
    { l: 'U', a: 0, c: C.danger },
    { l: 'T', a: 90, c: C.text },
    { l: 'S', a: 180, c: C.text },
    { l: 'B', a: 270, c: C.text },
  ];

  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: r,
          borderWidth: 10,
          borderColor: warna,
          backgroundColor: latar,
        }}
      />

      <View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          transform: [{ rotate: `${-rot}deg` }],
        }}
      >
        {Array.from({ length: 36 }).map((_, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              width: size,
              height: size,
              alignItems: 'center',
              transform: [{ rotate: `${i * 10}deg` }],
            }}
          >
            <View
              style={{
                width: i % 9 === 0 ? 3 : 2,
                height: i % 3 === 0 ? 14 : 7,
                marginTop: 16,
                borderRadius: 1,
                backgroundColor: i % 9 === 0 ? C.gold : '#C9D8CF',
              }}
            />
          </View>
        ))}

        {huruf.map((h) => {
          const a = (h.a * Math.PI) / 180;
          const rad = r - 52;
          return (
            <Text
              key={h.l}
              style={{
                position: 'absolute',
                width: 28,
                height: 28,
                textAlign: 'center',
                fontSize: 18,
                fontWeight: '800',
                color: h.c,
                left: r + rad * Math.sin(a) - 14,
                top: r - rad * Math.cos(a) - 14,
              }}
            >
              {h.l}
            </Text>
          );
        })}

        {bearing !== null && (
          <View
            style={{
              position: 'absolute',
              width: size,
              height: size,
              transform: [{ rotate: `${bearing}deg` }],
            }}
          >
            <View
              style={{
                position: 'absolute',
                left: r - 2.5,
                top: 78,
                width: 5,
                height: r - 78,
                borderRadius: 3,
                backgroundColor: warna,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: r - 26,
                top: 22,
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: C.card,
                borderWidth: 3,
                borderColor: warna,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 26 }}>🕋</Text>
            </View>
          </View>
        )}
      </View>

      <View
        style={{
          position: 'absolute',
          top: -4,
          left: r - 12,
          width: 0,
          height: 0,
          borderLeftWidth: 12,
          borderRightWidth: 12,
          borderTopWidth: 20,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderTopColor: C.deep,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: r - 8,
          top: r - 8,
          width: 16,
          height: 16,
          borderRadius: 8,
          backgroundColor: C.deep,
          borderWidth: 3,
          borderColor: C.card,
        }}
      />
    </View>
  );
}

/* ---------------- HALAMAN ---------------- */
export default function QiblaScreen() {
  const { width } = useWindowDimensions();
  const size = Math.min(width - 90, 300);

  const [lokasi, setLokasi] = useState<Lokasi | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { heading, accuracy, error: sensorError } = useHeading(lokasi !== null);

  const bearing = lokasi ? hitungKiblat(lokasi.latitude, lokasi.longitude) : null;
  const jarak = lokasi ? jarakKeKabah(lokasi.latitude, lokasi.longitude) : null;

  const delta =
    bearing !== null && heading !== null ? ((bearing - heading + 540) % 360) - 180 : null;
  const lurus = delta !== null && Math.abs(delta) <= 5;

  const warna = delta === null ? KOMPAS_WARNA.diam : lurus ? KOMPAS_WARNA.lurus : KOMPAS_WARNA.belum;
  const latar = delta === null ? C.card : lurus ? C.successSoft : C.dangerSoft;

  let status = 'Tekan "Lokasi Saya" untuk mengaktifkan kompas';
  if (lokasi && heading === null)
    status = sensorError || 'Menunggu sensor kompas… gerakkan HP perlahan';
  if (delta !== null) {
    status = lurus
      ? 'Sudah menghadap kiblat ✓'
      : `Putar ke ${delta > 0 ? 'kanan' : 'kiri'} ${Math.abs(Math.round(delta))}°`;
  }

  const sebelumnya = useRef(false);
  useEffect(() => {
    if (lurus && !sebelumnya.current && Platform.OS !== 'web') Vibration.vibrate(80);
    sebelumnya.current = lurus;
  }, [lurus]);

  async function handleLokasi() {
    try {
      setLoading(true);
      setError('');
      const loc = await getUserLocation();
      setLokasi({
        latitude: loc.latitude,
        longitude: loc.longitude,
        nama: loc.city || 'Lokasi saya',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendeteksi lokasi');
    } finally {
      setLoading(false);
    }
  }

  async function handleCari() {
    const kata = query.trim();
    if (!kata) {
      setError('Masukkan nama kota atau kabupaten terlebih dahulu');
      return;
    }
    try {
      setLoading(true);
      setError('');
      const kota = await cariKota(kata);
      setLokasi({
        latitude: kota.latitude,
        longitude: kota.longitude,
        nama: kota.region ? `${kota.name}, ${kota.region}` : kota.name,
      });
      setQuery('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencari lokasi');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={s.container}>
      {/* status bar transparan agar foto tampil sampai ke atas layar */}
      <StatusBar style="light" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: SPACE.lg }}>
        <HeaderMasjid namaLokasi={lokasi?.nama} />

        <View style={s.body}>
          {/* KARTU KOMPAS */}
          <View style={s.kartuLuar}>
            <View style={s.kartuKompas}>
              <Kompas size={size} heading={heading} bearing={bearing} warna={warna} latar={latar} />

              <View style={[s.statusPil, { backgroundColor: warna }]}>
                <Text style={s.statusTeks}>{status}</Text>
              </View>

              {heading !== null && accuracy <= 1 && (
                <Text style={s.kalibrasi}>
                  Kompas kurang akurat. Gerakkan HP membentuk angka 8 untuk kalibrasi.
                </Text>
              )}

              <TouchableOpacity
                style={s.tombolLokasi}
                onPress={handleLokasi}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color={C.white} />
                ) : (
                  <View style={s.isiTombolLokasi}>
  <Ionicons name="locate" size={21} color={C.white} />
  <Text style={s.teksTombol}>Lokasi Saya</Text>
</View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {!!error && (
            <View style={s.errorBox}>
              <Text style={s.error}>{error}</Text>
            </View>
          )}

          {/* INFO */}
          <View style={s.infoBaris}>
            <View style={s.info}>
              <Text style={s.infoLabel}>Arah Kiblat</Text>
              <Text style={s.infoNilai}>{bearing !== null ? `${bearing.toFixed(1)}°` : '--'}</Text>
              <Text style={s.infoKet}>{bearing !== null ? arahMataAngin(bearing) : ' '}</Text>
            </View>
            <View style={s.info}>
              <Text style={s.infoLabel}>Jarak ke Ka&apos;bah</Text>
              <Text style={s.infoNilai}>
                {jarak !== null ? Math.round(jarak).toLocaleString('id-ID') : '--'}
              </Text>
              <Text style={s.infoKet}>kilometer</Text>
            </View>
            <View style={s.info}>
              <Text style={s.infoLabel}>Arah HP</Text>
              <Text style={s.infoNilai}>{heading !== null ? `${Math.round(heading)}°` : '--'}</Text>
              <Text style={s.infoKet}>{heading !== null ? arahMataAngin(heading) : ' '}</Text>
            </View>
          </View>

          {/* CARI KOTA MANUAL */}
          <View style={s.kartu}>
            <Text style={s.judulKartu}>Atau pilih kota manual</Text>
            <TextInput
              style={s.input}
              placeholder="Cari kota atau kabupaten..."
              placeholderTextColor={C.placeholder}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleCari}
              returnKeyType="search"
            />
            <TouchableOpacity
              style={s.tombolCari}
              onPress={handleCari}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Text style={s.teksTombol}>Cari Lokasi</Text>
            </TouchableOpacity>
            {lokasi && (
              <Text style={s.koordinat}>
                {lokasi.nama} • {lokasi.latitude.toFixed(4)}, {lokasi.longitude.toFixed(4)}
              </Text>
            )}
          </View>

          {/* PETA */}
          <View style={s.kartu}>
            <Text style={s.judulKartu}>Peta Arah Kiblat</Text>
            {lokasi ? (
              <>
                <QiblaMap latitude={lokasi.latitude} longitude={lokasi.longitude} />
                <Text style={s.catatan}>
                  Garis emas putus-putus adalah jalur terpendek menuju Ka&apos;bah. Peta membutuhkan internet.
                </Text>
              </>
            ) : (
              <View style={s.petaKosong}>
                <Text style={{ fontSize: 34 }}>🗺️</Text>
                <Text style={s.petaKosongTeks}>Peta tampil setelah lokasi ditemukan</Text>
              </View>
            )}
          </View>

          {/* TIPS */}
          <View style={s.kartu}>
            <Text style={s.judulKartu}>Tips akurasi</Text>
            <Text style={s.tips}>• Letakkan HP mendatar, jauhkan dari magnet dan benda logam.</Text>
            <Text style={s.tips}>• Merah = belum lurus, hijau = sudah menghadap kiblat (toleransi ±5°).</Text>
            <Text style={s.tips}>• Arah dihitung dari koordinat, bukan dari peta, jadi tetap bisa tanpa internet.</Text>
            <Text style={s.tips}>• Pastikan juga dengan arah kiblat masjid setempat.</Text>
          </View>
        </View>

        <FooterSholaty />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.cream },
  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },

  /* ---- header foto ---- */
  header: { width: '100%', justifyContent: 'flex-start', backgroundColor: C.deep },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7,46,34,0.56)',
  },
  overlayAtas: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
    backgroundColor: 'rgba(7,46,34,0.36)',
  },
  fadeWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  headerIsi: {
    alignItems: 'center',
    paddingHorizontal: SPACE.xl,
    maxWidth: MAX_WIDTH,
    width: '100%',
    alignSelf: 'center',
  },
  arab: {
    fontSize: 34,
    color: C.goldSoft,
    textAlign: 'center',
    lineHeight: 52,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  ornamenBaris: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    maxWidth: 220,
    marginTop: 2,
    gap: 10,
  },
  garisEmas: { flex: 1, height: 1, backgroundColor: C.gold, opacity: 0.8 },
  judul: {
    fontSize: 28,
    fontWeight: '800',
    color: C.white,
    letterSpacing: 2,
    marginTop: SPACE.md,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginTop: SPACE.lg,
    maxWidth: '92%',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm + 1,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(7,46,34,0.58)',
    borderWidth: 1,
    borderColor: 'rgba(244,230,193,0.35)',
  },
  titik: { width: 8, height: 8, borderRadius: 4 },
  chipTeks: { color: C.white, fontSize: 13, fontWeight: '600', flexShrink: 1 },

  /* ---- kartu kompas ---- */
  kartuLuar: {
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: -64,
    padding: 2.5,
    borderRadius: RADIUS.xl + 2,
    backgroundColor: C.gold,
    ...SHADOW.elevated,
  },
  kartuKompas: {
    backgroundColor: C.card,
    paddingVertical: SPACE.xl + 4,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
  },
  statusPil: {
    marginTop: SPACE.xl,
    paddingHorizontal: SPACE.lg + 4,
    paddingVertical: SPACE.sm + 2,
    borderRadius: RADIUS.pill,
  },
  statusTeks: { color: C.white, fontWeight: '800', fontSize: 15, textAlign: 'center' },
  kalibrasi: { color: C.muted, fontSize: 12.5, marginTop: SPACE.md, textAlign: 'center', lineHeight: 18 },
  tombolLokasi: {
    backgroundColor: C.green,
    minHeight: 48,
    paddingVertical: SPACE.md + 1,
    paddingHorizontal: SPACE.xl + 8,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACE.lg + 4,
    minWidth: 200,
  },
  teksTombol: { color: C.white, fontWeight: '700', fontSize: 15, letterSpacing: 0.3 },

  errorBox: {
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: SPACE.md + 2,
    padding: SPACE.md,
    borderRadius: RADIUS.sm,
    backgroundColor: C.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(192, 57, 43, 0.25)',
  },
  error: { color: C.danger, fontSize: 13, fontWeight: '600', textAlign: 'center' },

  /* ---- info ---- */
  infoBaris: {
    flexDirection: 'row',
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: SPACE.lg + 2,
    gap: SPACE.sm + 2,
  },
  info: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: RADIUS.lg - 4,
    paddingVertical: SPACE.md + 2,
    paddingHorizontal: SPACE.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW.card,
  },
  infoLabel: { fontSize: 11, color: C.muted, fontWeight: '700', textAlign: 'center' },
  infoNilai: {
    fontSize: 20,
    color: C.green,
    fontWeight: '800',
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  infoKet: { fontSize: 11.5, color: C.muted, marginTop: 2 },

  /* ---- kartu umum ---- */
  kartu: {
    backgroundColor: C.card,
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: SPACE.lg + 2,
    padding: SPACE.lg + 2,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW.card,
  },
  judulKartu: { ...TYPE.h3, color: C.text, marginBottom: SPACE.md },
  input: {
    backgroundColor: C.cream,
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: RADIUS.sm + 2,
    minHeight: 48,
    paddingHorizontal: SPACE.md + 2,
    paddingVertical: SPACE.md,
    color: C.text,
    fontSize: 15,
  },
  tombolCari: {
    backgroundColor: C.green,
    minHeight: 48,
    paddingVertical: SPACE.md + 1,
    borderRadius: RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACE.md,
  },
  koordinat: { color: C.muted, fontSize: 12, marginTop: SPACE.md },
  catatan: { color: C.muted, fontSize: 12, marginTop: SPACE.md, lineHeight: 18 },
  petaKosong: {
    height: 160,
    borderRadius: RADIUS.md + 2,
    backgroundColor: C.greenSoft,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
  },
  petaKosongTeks: { color: C.muted, fontSize: 13 },
  tips: { color: C.text, fontSize: 13.5, lineHeight: 21, marginTop: 4 },
isiTombolLokasi: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 9,
},

});