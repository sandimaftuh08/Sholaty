import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Stepper from '@/components/Stepper';
import { C } from '@/constants/palette';
import { g } from '@/constants/sunnahStyles';
import { fm, type HasilJadwal, type Slot } from '@/services/prayerTimes';

type Props = {
  slots: Slot[];
  jadwal: HasilJadwal[];
  onAdd: (mulai: number, selesai: number) => void;
  onDelete: (id: number) => void;
};

type NamaIkon = React.ComponentProps<typeof Ionicons>['name'];

/* ikon dipilih otomatis dari nama sholat (sama dengan JadwalTab) */
function pilihIkon(nama: string): NamaIkon {
  const n = nama.toLowerCase();
  if (n.includes('tahajud')) return 'moon-outline';
  if (n.includes('subuh') || n.includes('fajar')) return 'partly-sunny-outline';
  if (n.includes('isyraq') || n.includes('syuruq')) return 'sunny-outline';
  if (n.includes('dhuha') || n.includes('duha')) return 'sunny-outline';
  if (n.includes('dzuhur') || n.includes('zuhur')) return 'sunny-outline';
  if (n.includes('ashar') || n.includes('asar')) return 'partly-sunny-outline';
  if (n.includes('maghrib') || n.includes('magrib')) return 'contrast-outline';
  if (n.includes('isya')) return 'cloudy-night-outline';
  if (n.includes('witir')) return 'star-outline';
  return 'sparkles-outline';
}

const CEPAT = [
  { l: 'Pagi 08:00–10:00', a: 480, b: 600 },
  { l: 'Siang 12:00–13:00', a: 720, b: 780 },
  { l: 'Sore 15:30–17:00', a: 930, b: 1020 },
  { l: 'Malam 19:30–21:00', a: 1170, b: 1260 },
];

export default function LuangTab({ slots, jadwal, onAdd, onDelete }: Props) {
  const [mulai, setMulai] = useState(9 * 60);
  const [selesai, setSelesai] = useState(10 * 60);

  const valid = selesai - mulai >= 5;
  const cocok = jadwal.filter((j) => j.mulai !== null).length;

  return (
    <>
      <Text style={g.judulBagian}>Kapan Anda luang?</Text>

      {/* Form tambah */}
      <View style={g.kartu}>
        <Text style={g.judulKartu}>Tambah waktu luang</Text>

        <View style={s.stepperRow}>
          <Stepper label="Mulai" value={mulai} onChange={setMulai} />
          <Ionicons name="arrow-forward" size={22} color={C.gold} style={s.panah} />
          <Stepper label="Selesai" value={selesai} onChange={setSelesai} />
        </View>

        {!valid && <Text style={s.peringatan}>Jam selesai harus setelah jam mulai.</Text>}

        <Pressable
          onPress={() => onAdd(mulai, selesai)}
          disabled={!valid}
          style={({ pressed }) => [
            g.tombol,
            s.tombolIsi,
            !valid && { opacity: 0.4 },
            pressed && { opacity: 0.85 },
          ]}>
          <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
          <Text style={g.tombolTeks}>Simpan waktu luang</Text>
        </Pressable>

        <Text style={s.labelChip}>Pilih cepat</Text>
        <View style={s.chipWrap}>
          {CEPAT.map((c) => (
            <Pressable key={c.l} onPress={() => onAdd(c.a, c.b)} style={[g.chip, s.chipIsi]}>
              <Ionicons name="flash-outline" size={14} color={C.green} />
              <Text style={g.chipTeks}>{c.l}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Daftar waktu luang */}
      {slots.length > 0 && (
        <View style={g.kartu}>
          <Text style={g.judulKartu}>Waktu luang Anda</Text>
          {slots.map((sl) => (
            <View key={sl.id} style={s.slotRow}>
              <View style={s.slotIkon}>
                <Ionicons name="hourglass-outline" size={16} color={C.green} />
              </View>
              <Text style={s.slotJam}>
                {fm(sl.start_min)} – {fm(sl.end_min)}
              </Text>
              <Text style={s.slotDur}>{sl.end_min - sl.start_min} mnt</Text>
              <Pressable onPress={() => onDelete(sl.id)} style={s.hapus}>
                <Ionicons name="close" size={16} color={C.danger} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {/* Hasil penjadwalan */}
      <Text style={g.judulBagian}>Jadwal sholat sunah untuk Anda</Text>

      {slots.length === 0 ? (
        <View style={g.kosong}>
          <Ionicons name="calendar-outline" size={40} color={C.gold} />
          <Text style={g.kosongTeks}>
            Tambahkan waktu luang di atas, lalu sholat sunah akan otomatis diatur ke jam yang pas.
          </Text>
        </View>
      ) : (
        <>
          <View style={s.ringkasLuar}>
            <View style={s.ringkas}>
              <Text style={s.ringkasAngka}>
                {cocok}
                <Text style={s.ringkasKecil}> / {jadwal.length}</Text>
              </Text>
              <Text style={s.ringkasTeks}>sunah berhasil dijadwalkan</Text>
            </View>
          </View>

          {jadwal.map(({ s: p, mulai: m, slot }) => {
            const berhasil = m !== null;
            return (
              <View key={p.key} style={[g.baris, !berhasil && g.barisGagal]}>
                <View style={[g.lingkaran, berhasil && { backgroundColor: C.green }]}>
                  <Ionicons
                    name={berhasil ? pilihIkon(p.nama) : 'close-circle-outline'}
                    size={24}
                    color={berhasil ? C.goldSoft : C.muted}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={g.nama}>{p.nama}</Text>
                  {m !== null && slot ? (
                    <>
                      <Text style={s.jamJadwal}>
                        {fm(m)} – {fm(m + p.dur)}
                      </Text>
                      <Text style={g.ket}>
                        Di waktu luang {fm(slot.start_min)}–{fm(slot.end_min)}
                      </Text>
                    </>
                  ) : (
                    <Text style={s.ketGagal}>
                      Tidak ada waktu luang yang cocok. Waktunya {fm(p.start)}–{fm(p.end)}.
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </>
      )}
    </>
  );
}

const s = StyleSheet.create({
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  panah: { marginTop: 18, marginHorizontal: 4 },
  peringatan: { color: C.danger, fontSize: 12, textAlign: 'center', marginTop: 10 },
  tombolIsi: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  labelChip: { fontSize: 12, color: C.muted, fontWeight: '700', marginTop: 18 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chipIsi: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.creamDeep,
  },
  slotIkon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E6F0EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  slotJam: { flex: 1, fontSize: 15, fontWeight: '700', color: C.text },
  slotDur: { fontSize: 12, color: C.muted, marginRight: 12 },
  hapus: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: C.creamDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },

  ringkasLuar: {
    marginHorizontal: 20,
    marginBottom: 14,
    padding: 2,
    borderRadius: 22,
    backgroundColor: C.gold,
  },
  ringkas: {
    backgroundColor: C.green,
    paddingVertical: 14,
    borderRadius: 20,
    alignItems: 'center',
  },
  ringkasAngka: { fontSize: 32, fontWeight: '800', color: '#FFFFFF' },
  ringkasKecil: { fontSize: 22, fontWeight: '700', color: C.goldSoft },
  ringkasTeks: { color: C.goldSoft, fontWeight: '600', fontSize: 12, marginTop: 2 },

  jamJadwal: { fontSize: 18, color: C.green, fontWeight: '800', marginTop: 3 },
  ketGagal: { fontSize: 12, color: C.danger, marginTop: 3 },
});