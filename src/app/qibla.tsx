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

import QiblaMap from '../components/QiblaMap';
import { useHeading } from '../hooks/use-heading';
import { searchCity as cariKota, getUserLocation } from '../services/locationService';
import { arahMataAngin, hitungKiblat, jarakKeKabah } from '../services/qiblaService';

/* ⚠️ Simpan foto masjid kamu di sini (ubah path/nama file jika berbeda) */
const FOTO_MASJID = require('../../assets/images/masjid.jpg');

const WARNA = {
  hijauGelap: '#072A20',
  hijauTua: '#0B3D2E',
  hijau: '#14573F',
  hijauMuda: '#E6F0EA',
  emas: '#C9A24B',
  emasMuda: '#E8D3A0',
  krem: '#FAF6EC',
  putih: '#FFFFFF',
  teks: '#12352A',
  teksLembut: '#5F7A6E',
  error: '#B3382C',
  lurus: '#1FA85A',
  belum: '#D64545',
  diam: '#9DB5A9',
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
              backgroundColor: WARNA.krem,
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
          <Bintang size={11} warna={WARNA.emas} />
          <View style={s.garisEmas} />
        </View>

        <Text style={s.judul}>Arah Kiblat</Text>

        <View style={s.chip}>
          <View
            style={[s.titik, { backgroundColor: namaLokasi ? '#3FD28A' : WARNA.emasMuda }]}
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
    { l: 'U', a: 0, c: WARNA.error },
    { l: 'T', a: 90, c: WARNA.teks },
    { l: 'S', a: 180, c: WARNA.teks },
    { l: 'B', a: 270, c: WARNA.teks },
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
                backgroundColor: i % 9 === 0 ? WARNA.emas : '#C9D8CF',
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
                backgroundColor: WARNA.putih,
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
          borderTopColor: WARNA.hijauTua,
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
          backgroundColor: WARNA.hijauTua,
          borderWidth: 3,
          borderColor: WARNA.putih,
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

  const warna = delta === null ? WARNA.diam : lurus ? WARNA.lurus : WARNA.belum;
  const latar = delta === null ? WARNA.putih : lurus ? '#EAFBF1' : '#FFF1F0';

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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
        <HeaderMasjid namaLokasi={lokasi?.nama} />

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
                <ActivityIndicator color={WARNA.putih} />
              ) : (
                <Text style={s.teksTombol}>📍 Lokasi Saya</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {!!error && <Text style={s.error}>{error}</Text>}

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
            placeholderTextColor="#8AA398"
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

        <View style={s.footer}>
          <Text style={s.ornamen}>✦ ۞ ✦</Text>
          <Text style={s.footerText}>Semoga ibadah kita diterima</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: WARNA.krem },

  /* ---- header foto ---- */
  header: { width: '100%', justifyContent: 'flex-start', backgroundColor: WARNA.hijauTua },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7,42,32,0.55)',
  },
  overlayAtas: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
    backgroundColor: 'rgba(7,42,32,0.35)',
  },
  fadeWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  headerIsi: { alignItems: 'center', paddingHorizontal: 24 },
  arab: {
    fontSize: 36,
    color: WARNA.emasMuda,
    textAlign: 'center',
    lineHeight: 56,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  ornamenBaris: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '52%',
    marginTop: 2,
    gap: 10,
  },
  garisEmas: { flex: 1, height: 1, backgroundColor: WARNA.emas, opacity: 0.8 },
  judul: {
    fontSize: 30,
    fontWeight: '800',
    color: WARNA.putih,
    letterSpacing: 3,
    marginTop: 12,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    maxWidth: '92%',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  titik: { width: 8, height: 8, borderRadius: 4 },
  chipTeks: { color: WARNA.putih, fontSize: 13, fontWeight: '600', flexShrink: 1 },

  /* ---- kartu kompas ---- */
  kartuLuar: {
    marginHorizontal: 20,
    marginTop: -64,
    padding: 2.5,
    borderRadius: 32,
    backgroundColor: WARNA.emas,
    elevation: 10,
    shadowColor: WARNA.hijauGelap,
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  kartuKompas: {
    backgroundColor: WARNA.putih,
    paddingVertical: 28,
    paddingHorizontal: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  statusPil: {
    marginTop: 26,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
  },
  statusTeks: { color: WARNA.putih, fontWeight: '800', fontSize: 15, textAlign: 'center' },
  kalibrasi: { color: WARNA.teksLembut, fontSize: 12, marginTop: 12, textAlign: 'center' },
  tombolLokasi: {
    backgroundColor: WARNA.hijau,
    paddingVertical: 15,
    paddingHorizontal: 32,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 20,
    minWidth: 200,
  },
  teksTombol: { color: WARNA.putih, fontWeight: '700', letterSpacing: 0.5 },

  error: { color: WARNA.error, marginHorizontal: 24, marginTop: 14, fontSize: 13, textAlign: 'center' },

  /* ---- info ---- */
  infoBaris: { flexDirection: 'row', marginHorizontal: 20, marginTop: 18, gap: 10 },
  info: {
    flex: 1,
    backgroundColor: WARNA.putih,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EFE7D2',
    elevation: 2,
    shadowColor: WARNA.hijauGelap,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  infoLabel: { fontSize: 11, color: WARNA.teksLembut, fontWeight: '600', textAlign: 'center' },
  infoNilai: { fontSize: 20, color: WARNA.hijau, fontWeight: '800', marginTop: 6 },
  infoKet: { fontSize: 11, color: WARNA.teksLembut, marginTop: 2 },

  /* ---- kartu umum ---- */
  kartu: {
    backgroundColor: WARNA.putih,
    marginHorizontal: 20,
    marginTop: 18,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: WARNA.emasMuda,
    elevation: 2,
    shadowColor: WARNA.hijauGelap,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  judulKartu: { fontSize: 16, fontWeight: '700', color: WARNA.teks, marginBottom: 12 },
  input: {
    backgroundColor: WARNA.krem,
    borderWidth: 1,
    borderColor: WARNA.emasMuda,
    borderRadius: 14,
    padding: 13,
    color: WARNA.teks,
    fontSize: 15,
  },
  tombolCari: {
    backgroundColor: WARNA.hijau,
    padding: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  koordinat: { color: WARNA.teksLembut, fontSize: 12, marginTop: 12 },
  catatan: { color: WARNA.teksLembut, fontSize: 12, marginTop: 10, lineHeight: 18 },
  petaKosong: {
    height: 160,
    borderRadius: 18,
    backgroundColor: WARNA.hijauMuda,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  petaKosongTeks: { color: WARNA.teksLembut, fontSize: 13 },
  tips: { color: WARNA.teks, fontSize: 13, lineHeight: 20, marginTop: 4 },

  footer: { paddingVertical: 30, alignItems: 'center' },
  ornamen: { color: WARNA.emas, fontSize: 14 },
  footerText: { color: WARNA.teksLembut, marginTop: 8, fontSize: 13 },
});