import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { C } from '@/constants/palette';
import { fmJarak, type Masjid } from '@/services/masjid';
import { fmDurasi, type Mode } from '@/services/rute';

type Props = {
  m: Masjid;
  no: number;
  mode: Mode;
  aktif: boolean;
  onPilih: () => void;
};

function hitung(m: Masjid, mode: Mode) {
  const w = mode === 'mobil' ? m.mobil : m.jalan;
  if (w === undefined) return { teks: 'menghitung…', meter: m.jarak };
  if (w) return { teks: fmDurasi(w.detik), meter: w.meter || m.jarak * 1.35 };
  const meter = m.jarak * 1.35; // perkiraan jika server rute gagal
  return { teks: '≈ ' + fmDurasi(meter / (mode === 'mobil' ? 6.9 : 1.35)), meter };
}

export default function MasjidCard({ m, no, mode, aktif, onPilih }: Props) {
  const [fotoGagal, setFotoGagal] = useState(false);
  const mobil = hitung(m, 'mobil');
  const jalan = hitung(m, 'jalan');
  const utama = mode === 'mobil' ? mobil : jalan;

  const bukaGoogleMaps = () =>
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lon}&travelmode=${
        mode === 'mobil' ? 'driving' : 'walking'
      }`,
    );

  return (
    <Pressable onPress={onPilih} style={[s.kartu, aktif && s.kartuAktif]}>
      {/* FOTO */}
      <View style={s.fotoWrap}>
        {m.foto && !fotoGagal ? (
          <Image
            source={{ uri: m.foto }}
            style={s.foto}
            resizeMode="cover"
            onError={() => setFotoGagal(true)}
          />
        ) : (
          <View style={s.fotoKosong}>
            <Text style={s.fotoIcon}>🕌</Text>
            <Text style={s.fotoKet}>Foto belum tersedia</Text>
          </View>
        )}
        <View style={s.nomor}>
          <Text style={s.nomorTeks}>{no}</Text>
        </View>
        <View style={s.jarakBadge}>
          <Text style={s.jarakTeks}>{fmJarak(utama.meter)}</Text>
        </View>
      </View>

      {/* ISI */}
      <View style={s.isi}>
        <Text style={s.nama} numberOfLines={2}>
          {m.nama}
        </Text>
        <Text style={s.jenis}>{m.jenis}</Text>

        <View style={s.waktuRow}>
          <View style={[s.pill, mode === 'mobil' && s.pillAktif]}>
            <Text style={[s.pillTeks, mode === 'mobil' && s.pillTeksAktif]}>🚗 {mobil.teks}</Text>
          </View>
          <View style={[s.pill, mode === 'jalan' && s.pillAktif]}>
            <Text style={[s.pillTeks, mode === 'jalan' && s.pillTeksAktif]}>🚶 {jalan.teks}</Text>
          </View>
        </View>

        <View style={s.tombolRow}>
          <Pressable onPress={onPilih} style={s.tombolUtama}>
            <Text style={s.tombolUtamaTeks}>{aktif ? '✓ Rute ditampilkan' : '➤ Lihat rute'}</Text>
          </Pressable>
          <Pressable onPress={bukaGoogleMaps} style={s.tombolLuar}>
            <Text style={s.tombolLuarTeks}>Google Maps</Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  kartu: {
    backgroundColor: C.card,
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  kartuAktif: { borderColor: C.gold, borderWidth: 2 },

  fotoWrap: { height: 150, backgroundColor: C.greenSoft },
  foto: { width: '100%', height: '100%' },
  fotoKosong: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.greenSoft },
  fotoIcon: { fontSize: 44 },
  fotoKet: { fontSize: 11, color: C.muted, marginTop: 4 },

  nomor: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: C.green,
    borderWidth: 2,
    borderColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nomorTeks: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  jarakBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(11,61,46,0.9)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  jarakTeks: { color: C.goldSoft, fontWeight: '800', fontSize: 12 },

  isi: { padding: 16 },
  nama: { fontSize: 17, fontWeight: '800', color: C.text },
  jenis: { fontSize: 12, color: C.muted, marginTop: 2 },

  waktuRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: C.creamDeep,
  },
  pillAktif: { backgroundColor: C.green },
  pillTeks: { fontSize: 12, fontWeight: '700', color: C.text },
  pillTeksAktif: { color: '#FFFFFF' },

  tombolRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  tombolUtama: {
    flex: 1,
    backgroundColor: C.green,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  tombolUtamaTeks: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  tombolLuar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.green,
    alignItems: 'center',
  },
  tombolLuarTeks: { color: C.green, fontWeight: '700', fontSize: 13 },
});