import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Linking,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import MasjidCard from '@/components/MasjidCard';
import MasjidMap from '@/components/MasjidMap';
import { C, RADIUS as R, SHADOW, SPACE } from '@/constants/palette';
import { g } from '@/constants/sunnahStyles';
import { fmJarak, type Masjid } from '@/services/masjid';
import { ambilRute, fmDurasi, type Mode } from '@/services/rute';

type Props = {
  masjid: Masjid[];
  loading: boolean;
  error: string | null;
  radius: number;
  coords: { lat: number; lon: number } | null;
  onRadius: (r: number) => void;
  onReload: () => void;
  onFokusPeta?: (yDalamBody: number) => void;
};

const RADIUS = [5000, 10000, 15000, 20000, 25000];

type Rute = {
  garis: [number, number][];
  detik: number;
  meter: number;
};

type HasilRute = {
  key: string;
  rute: Rute | null;
  error: string | null;
};

type Filter = 'semua' | 'masjid' | 'musholla';

function cocokDenganFilter(m: Masjid, kata: string, filter: Filter) {
  const query = kata.trim().toLowerCase();
  const cocokNama =
    !query || m.nama.toLowerCase().includes(query) || m.jenis.toLowerCase().includes(query);
  const cocokJenis =
    filter === 'semua' ||
    (filter === 'masjid' && m.jenis.toLowerCase() === 'masjid') ||
    (filter === 'musholla' && m.jenis.toLowerCase() === 'musholla');

  return cocokNama && cocokJenis;
}

export default function MasjidTab({
  masjid,
  loading,
  error,
  radius,
  coords,
  onRadius,
  onReload,
  onFokusPeta,
}: Props) {
  const [terpilih, setTerpilih] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('mobil');
  const [filter, setFilter] = useState<Filter>('semua');
  const [cari, setCari] = useState('');
  const [hasilRute, setHasilRute] = useState<HasilRute | null>(null);
  const [mapY, setMapY] = useState(0);

  const hasilFilter = useMemo(() => {
    return masjid.filter((m) => cocokDenganFilter(m, cari, filter));
  }, [masjid, cari, filter]);

  const tujuan = masjid.find((x) => x.id === terpilih);
  const routeKey = `${tujuan?.id ?? ''}|${tujuan?.lat ?? ''}|${tujuan?.lon ?? ''}|${coords?.lat ?? ''}|${coords?.lon ?? ''}|${mode}`;
  const hasilRuteAktif = hasilRute?.key === routeKey ? hasilRute : null;
  const rute = hasilRuteAktif?.rute ?? null;
  const ruteLoading = Boolean(tujuan && coords && !hasilRuteAktif);
  const ruteErr = hasilRuteAktif?.error ?? null;

  useEffect(() => {
    if (!tujuan || !coords) {
      return;
    }

    let batal = false;
    const key = routeKey;

    ambilRute(coords, { lat: tujuan.lat, lon: tujuan.lon }, mode)
      .then((hasil) => {
        if (!batal) setHasilRute({ key, rute: hasil, error: null });
      })
      .catch(() => {
        if (!batal) {
          setHasilRute({
            key,
            rute: null,
            error: 'Rute belum bisa dimuat. Coba lagi.',
          });
        }
      });

    return () => {
      batal = true;
    };
  }, [tujuan, mode, coords, routeKey]);

  const pilih = (id: string) => {
    setTerpilih(id);
    onFokusPeta?.(mapY);
  };

  const ubahCari = (value: string) => {
    setCari(value);
    if (
      terpilih &&
      !masjid.some((m) => m.id === terpilih && cocokDenganFilter(m, value, filter))
    ) {
      setTerpilih(null);
    }
  };

  const ubahFilter = (value: Filter) => {
    setFilter(value);
    if (
      terpilih &&
      !masjid.some((m) => m.id === terpilih && cocokDenganFilter(m, cari, value))
    ) {
      setTerpilih(null);
    }
  };

  const ubahRadius = (value: number) => {
    if (value === radius) return;
    setTerpilih(null);
    onRadius(value);
  };

  const muatUlang = () => {
    setTerpilih(null);
    onReload();
  };

  const m = hasilFilter.find((x) => x.id === terpilih);

  const bukaNavigasi = async () => {
    if (!m) return;

    const tujuan = `${m.lat},${m.lon}`;
    const asal = coords ? `${coords.lat},${coords.lon}` : '';

    const url =
      `https://www.google.com/maps/dir/?api=1` +
      `${asal ? `&origin=${asal}` : ''}` +
      `&destination=${tujuan}` +
      `&travelmode=${mode === 'mobil' ? 'driving' : 'walking'}`;

    try {
      await Linking.openURL(url);
    } catch {
      setHasilRute({
        key: routeKey,
        rute,
        error: 'Google Maps tidak dapat dibuka.',
      });
    }
  };

  const cariDiGoogleMaps = (kata: string) => {
    const q = encodeURIComponent(kata);
    const url = coords
      ? `https://www.google.com/maps/search/${q}/@${coords.lat},${coords.lon},15z`
      : `https://www.google.com/maps/search/?api=1&query=${q}`;
    Linking.openURL(url).catch(() =>
      setHasilRute({
        key: routeKey,
        rute,
        error: 'Google Maps tidak dapat dibuka.',
      }),
    );
  };

  return (
    <>
      <Text style={g.judulBagian}>Masjid terdekat</Text>

      {/* PENCARIAN LANGSUNG DI GOOGLE MAPS */}
      <View style={s.gmapRow}>
        <Pressable onPress={() => cariDiGoogleMaps('masjid terdekat')} style={s.gmapTombol}>
          <View style={s.gmapIkonBulat}>
            <Ionicons name="business-outline" size={24} color={C.goldSoft} />
          </View>
          <Text style={s.gmapTeks}>Masjid terdekat</Text>
          <Text style={s.gmapSub}>Buka di Google Maps</Text>
        </Pressable>
        <Pressable onPress={() => cariDiGoogleMaps('musholla terdekat')} style={s.gmapTombol}>
          <View style={s.gmapIkonBulat}>
            <Ionicons name="home-outline" size={24} color={C.goldSoft} />
          </View>
          <Text style={s.gmapTeks}>Musola terdekat</Text>
          <Text style={s.gmapSub}>Buka di Google Maps</Text>
        </Pressable>
      </View>

      {/* PENCARIAN */}
      <View style={s.searchBox}>
        <Ionicons name="search-outline" size={20} color={C.green} style={s.searchIcon} />
        <TextInput
          value={cari}
          onChangeText={ubahCari}
          placeholder="Cari nama masjid atau musholla..."
          placeholderTextColor={C.muted}
          style={s.searchInput}
          returnKeyType="search"
        />
        {cari.length > 0 && (
          <Pressable onPress={() => ubahCari('')} hitSlop={8}>
            <Ionicons name="close-circle" size={20} color={C.muted} />
          </Pressable>
        )}
      </View>

      {/* FILTER JENIS */}
      <View style={s.chipRow}>
        {([
          ['semua', 'Semua'],
          ['masjid', 'Masjid'],
          ['musholla', 'Musholla'],
        ] as [Filter, string][]).map(([value, label]) => (
          <Pressable
            key={value}
            onPress={() => ubahFilter(value)}
            style={[g.chip, filter === value && g.chipAktif]}
          >
            <Text style={[g.chipTeks, filter === value && g.chipTeksAktif]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {/* RADIUS */}
      <Text style={s.label}>Jarak pencarian</Text>
      <View style={s.chipRow}>
        {RADIUS.map((r) => (
          <Pressable
            key={r}
            onPress={() => ubahRadius(r)}
            style={[g.chip, radius === r && g.chipAktif]}
          >
            <Text style={[g.chipTeks, radius === r && g.chipTeksAktif]}>{r / 1000} km</Text>
          </Pressable>
        ))}
      </View>

      {/* MODE PERJALANAN */}
      <Text style={s.label}>Mode perjalanan</Text>
      <View style={s.chipRow}>
        <Pressable
          onPress={() => setMode('mobil')}
          style={[g.chip, s.chipIkon, mode === 'mobil' && g.chipAktif]}
        >
          <Ionicons
            name="car-outline"
            size={16}
            color={mode === 'mobil' ? '#FFFFFF' : C.green}
          />
          <Text style={[g.chipTeks, mode === 'mobil' && g.chipTeksAktif]}>Kendaraan</Text>
        </Pressable>

        <Pressable
          onPress={() => setMode('jalan')}
          style={[g.chip, s.chipIkon, mode === 'jalan' && g.chipAktif]}
        >
          <Ionicons
            name="walk-outline"
            size={16}
            color={mode === 'jalan' ? '#FFFFFF' : C.green}
          />
          <Text style={[g.chipTeks, mode === 'jalan' && g.chipTeksAktif]}>Jalan kaki</Text>
        </Pressable>
      </View>

      {/* PETA */}
      {coords && !loading && (
        <View onLayout={(e) => setMapY(e.nativeEvent.layout.y)}>
          <MasjidMap
            lat={coords.lat}
            lon={coords.lon}
            masjid={hasilFilter}
            terpilih={terpilih}
            rute={rute?.garis ?? null}
          />
        </View>
      )}

      {/* RINGKASAN RUTE */}
      {m && (
        <View style={s.ringkas}>
          <View style={{ flex: 1 }}>
            <Text style={s.ringkasNama} numberOfLines={1}>
              {m.nama}
            </Text>

            {ruteLoading ? (
              <Text style={s.ringkasKet}>Menghitung rute...</Text>
            ) : rute ? (
              <View style={s.ringkasBaris}>
                <Ionicons
                  name={mode === 'mobil' ? 'car-outline' : 'walk-outline'}
                  size={16}
                  color={C.goldSoft}
                />
                <Text style={s.ringkasKetTanpaJarak}>
                  {fmDurasi(rute.detik)} · {fmJarak(rute.meter)}
                </Text>
              </View>
            ) : (
              <Text style={s.ringkasGagal}>{ruteErr ?? 'Rute belum tersedia'}</Text>
            )}
          </View>

          <Pressable onPress={bukaNavigasi} style={s.ringkasTombol}>
            <Ionicons name="navigate" size={14} color={C.deep} />
            <Text style={s.ringkasTombolTeks}>Navigasi</Text>
          </Pressable>
        </View>
      )}

      {/* PERBARUI LOKASI */}
      <Pressable onPress={muatUlang} disabled={loading} style={s.reloadButton}>
        <Ionicons name="locate-outline" size={16} color="#FFFFFF" />
        <Text style={s.reloadText}>
          {loading ? 'Memuat lokasi...' : 'Perbarui lokasi dan pencarian'}
        </Text>
      </Pressable>

      {/* LOADING */}
      {loading && (
        <View style={g.kosong}>
          <ActivityIndicator color={C.green} />
          <Text style={[g.kosongTeks, { marginTop: 10 }]}>
            Mencari masjid di sekitar Anda...
          </Text>
        </View>
      )}

      {/* ERROR */}
      {!loading && error && (
        <View style={g.kosong}>
          <Ionicons name="warning-outline" size={36} color={C.gold} />
          <Text style={g.kosongTeks}>{error}</Text>
        </View>
      )}

      {/* JUMLAH HASIL */}
      {!loading && !error && (
        <Text style={s.hitung}>
          {hasilFilter.length} tempat ditemukan · radius {radius / 1000} km
        </Text>
      )}

      {/* DAFTAR MASJID */}
      {!loading &&
        hasilFilter.length > 0 &&
        hasilFilter.map((x, i) => (
          <MasjidCard
            key={x.id}
            m={x}
            no={i + 1}
            mode={mode}
            aktif={x.id === terpilih}
            onPilih={() => pilih(x.id)}
          />
        ))}

      {/* HASIL KOSONG */}
      {!loading && !error && hasilFilter.length === 0 && (
        <View style={s.empty}>
          <Ionicons name="search-outline" size={36} color={C.gold} />
          <Text style={s.emptyTitle}>Masjid tidak ditemukan</Text>
          <Text style={s.emptyDesc}>Coba kata kunci lain atau ubah radius pencarian.</Text>
        </View>
      )}

      <Text style={s.catatan}>
        Data dari OpenStreetMap. Waktu perjalanan merupakan perkiraan dan tidak memperhitungkan
        kemacetan langsung.
      </Text>
    </>
  );
}

const s = StyleSheet.create({
  gmapRow: {
    flexDirection: 'row',
    gap: SPACE.md,
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginBottom: SPACE.lg,
  },
  gmapTombol: {
    flex: 1,
    backgroundColor: C.green,
    borderRadius: R.lg - 2,
    borderWidth: 1.5,
    borderColor: C.gold,
    paddingVertical: SPACE.lg,
    paddingHorizontal: SPACE.sm + 2,
    alignItems: 'center',
    ...SHADOW.card,
  },
  gmapIkonBulat: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244,230,193,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gmapTeks: { color: C.white, fontWeight: '800', fontSize: 14, marginTop: SPACE.sm + 2 },
  gmapSub: { color: C.goldSoft, fontSize: 11.5, marginTop: 3 },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.sm,
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginBottom: SPACE.md,
  },
  chipIkon: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: {
    color: C.text,
    fontSize: 12.5,
    fontWeight: '800',
    marginHorizontal: SPACE.lg + SPACE.xs + 2,
    marginBottom: SPACE.sm,
    marginTop: SPACE.xs,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginBottom: SPACE.md + 2,
    paddingHorizontal: SPACE.md + 2,
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: R.md,
    backgroundColor: C.card,
    minHeight: 48,
    ...SHADOW.card,
  },
  searchIcon: { marginRight: 9 },
  searchInput: {
    flex: 1,
    color: C.text,
    fontSize: 14,
    paddingVertical: SPACE.md,
  },
  reloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginBottom: SPACE.md + 2,
    minHeight: 48,
    paddingVertical: SPACE.md,
    paddingHorizontal: SPACE.lg,
    borderRadius: R.md,
    backgroundColor: C.green,
    ...SHADOW.card,
  },
  reloadText: {
    color: C.white,
    fontSize: 13.5,
    fontWeight: '700',
  },
  ringkas: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginBottom: SPACE.md + 2,
    padding: SPACE.lg,
    borderRadius: R.lg - 4,
    backgroundColor: C.green,
    borderWidth: 1,
    borderColor: C.gold,
    gap: SPACE.md,
    ...SHADOW.elevated,
  },
  ringkasNama: {
    color: C.white,
    fontWeight: '800',
    fontSize: 15,
  },
  ringkasBaris: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  ringkasKet: {
    color: C.goldSoft,
    fontWeight: '700',
    fontSize: 13,
    marginTop: 4,
  },
  ringkasKetTanpaJarak: {
    color: C.goldSoft,
    fontWeight: '700',
    fontSize: 13,
  },
  ringkasGagal: {
    color: '#FFD5D2',
    fontSize: 12,
    marginTop: 4,
  },
  ringkasTombol: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: C.goldSoft,
    minHeight: 44,
    paddingHorizontal: SPACE.md + 2,
    paddingVertical: SPACE.sm + 2,
    borderRadius: R.sm,
  },
  ringkasTombolTeks: {
    color: C.deep,
    fontWeight: '800',
    fontSize: 12.5,
  },
  hitung: {
    color: C.muted,
    fontSize: 12.5,
    fontWeight: '600',
    marginHorizontal: SPACE.xl,
    marginBottom: SPACE.md,
  },
  empty: {
    alignItems: 'center',
    padding: SPACE.xl + 4,
    marginHorizontal: SPACE.lg + SPACE.xs,
    borderRadius: R.lg,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    ...SHADOW.card,
  },
  emptyTitle: {
    color: C.text,
    fontSize: 15,
    fontWeight: '800',
    marginTop: SPACE.sm + 2,
  },
  emptyDesc: {
    color: C.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: SPACE.xs + 2,
    lineHeight: 19,
  },
  catatan: {
    color: C.muted,
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 17,
    marginTop: SPACE.md,
    marginHorizontal: SPACE.xl + 6,
  },
});