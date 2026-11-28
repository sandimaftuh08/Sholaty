import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { C } from '@/constants/palette';
import { g } from '@/constants/sunnahStyles';
import { fardhuList, fm, type Sunnah, type Times } from '@/services/prayerTimes';

type Props = {
  times: Times;
  sunnah: Sunnah[];
  done: Record<string, boolean>;
  nowMin: number;
  onToggle: (key: string) => void;
};

type NamaIkon = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

/* ikon dipilih otomatis dari nama sholat */
function pilihIkon(nama: string): NamaIkon {
  const n = nama.toLowerCase();
  if (n.includes('tahajud')) return 'moon-waning-crescent';
  if (n.includes('subuh') || n.includes('fajar')) return 'weather-sunset-up';
  if (n.includes('isyraq') || n.includes('syuruq')) return 'white-balance-sunny';
  if (n.includes('dhuha') || n.includes('duha')) return 'weather-sunny';
  if (n.includes('dzuhur') || n.includes('zuhur')) return 'weather-sunny-alert';
  if (n.includes('ashar') || n.includes('asar')) return 'weather-sunset-down';
  if (n.includes('maghrib') || n.includes('magrib')) return 'weather-sunset';
  if (n.includes('isya')) return 'weather-night';
  if (n.includes('witir')) return 'star-crescent';
  if (n.includes('rawatib')) return 'mosque';
  return 'star-four-points-outline';
}

export default function JadwalTab({ times, sunnah, done, nowMin, onToggle }: Props) {
  const jumlah = sunnah.filter((x) => done[x.key]).length;
  const persen = sunnah.length ? (jumlah / sunnah.length) * 100 : 0;

  return (
    <>
      <View style={g.barisJudulBagian}>
        <Text style={g.judulBagian}>Sholat sunah hari ini</Text>
        <Text style={g.totalMinggu}>
          {jumlah} / {sunnah.length}
        </Text>
      </View>

      {/* progres harian */}
      <View style={s.progresLuar}>
        <View style={[s.progresIsi, { width: `${persen}%` }]} />
      </View>

      {[...sunnah]
        .sort((a, b) => a.start - b.start)
        .map((p) => {
          const selesai = !!done[p.key];
          const sedang = nowMin >= p.start && nowMin <= p.end;
          const aktifSedang = sedang && !selesai;

          return (
            <Pressable
              key={p.key}
              onPress={() => onToggle(p.key)}
              style={({ pressed }) => [
                g.baris,
                s.kartu,
                selesai && g.barisSelesai,
                selesai && s.kartuSelesai,
                aktifSedang && g.barisSedang,
                aktifSedang && s.kartuSedang,
                pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
              ]}>
              {/* garis aksen di kiri */}
              {(selesai || aktifSedang) && (
                <View
                  style={[s.aksen, { backgroundColor: aktifSedang ? C.gold : C.green }]}
                />
              )}

              {/* ikon bulat dengan cincin emas */}
              <View style={[s.cincin, selesai && s.cincinSelesai]}>
                <View style={[g.lingkaran, s.ikonBulat, selesai && { backgroundColor: C.green }]}>
                  <MaterialCommunityIcons
                    name={pilihIkon(p.nama)}
                    size={26}
                    color={selesai ? C.goldSoft : C.green}
                  />
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <View style={g.rowWrap}>
                  <Text style={[g.nama, s.nama]}>{p.nama}</Text>
                  {aktifSedang && (
                    <View style={s.pill}>
                      <View style={s.titikPill} />
                      <Text style={s.pillTeks}>SEKARANG</Text>
                    </View>
                  )}
                </View>

                <Text style={[g.arabKecil, s.arab]}>{p.arab}</Text>

                {/* chip waktu dan rakaat */}
                <View style={s.chipBaris}>
                  <View style={s.chip}>
                    <MaterialCommunityIcons name="clock-outline" size={13} color={C.green} />
                    <Text style={s.chipTeks}>
                      {fm(p.start)} – {fm(p.end)}
                    </Text>
                  </View>
                  <View style={[s.chip, s.chipEmas]}>
                    <MaterialCommunityIcons name="hands-pray" size={13} color="#8A6D1F" />
                    <Text style={[s.chipTeks, { color: '#8A6D1F' }]}>{p.rakaat}</Text>
                  </View>
                </View>

                <Text style={[g.ket, s.ket]}>
                  {p.tipe} · {p.ket}
                </Text>
              </View>

              <View style={[g.centang, s.centang, selesai && g.centangAktif]}>
                {selesai && <MaterialCommunityIcons name="check" size={18} color="#FFFFFF" />}
              </View>
            </Pressable>
          );
        })}

      <View style={g.kartu}>
        <Text style={g.judulKartu}>Waktu sholat fardhu</Text>
        <View style={s.fardhuRow}>
          {fardhuList(times).map((f) => (
            <View key={f.nama} style={s.fardhuItem}>
              <Text style={s.fardhuNama}>{f.nama}</Text>
              <Text style={s.fardhuJam}>{fm(f.t)}</Text>
            </View>
          ))}
        </View>
        <Text style={g.catatan}>
          Metode Kemenag RI (via Aladhan), menyesuaikan lokasi Anda. Ketuk sholat sunah untuk
          menandai sudah dikerjakan.
        </Text>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  /* progres */
  progresLuar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EADFC4',
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 2,
    overflow: 'hidden',
  },
  progresIsi: { height: 6, borderRadius: 3, backgroundColor: C.green },

  /* kartu */
  kartu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 14,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#0B3D2E',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  kartuSelesai: { backgroundColor: '#E3EEE7' },
  kartuSedang: {
    backgroundColor: '#FFFBEF',
    borderColor: C.gold,
    borderWidth: 1.5,
    shadowColor: C.gold,
    shadowOpacity: 0.35,
    elevation: 5,
  },
  aksen: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },

  /* ikon */
  cincin: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1.5,
    borderColor: '#E8D3A0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cincinSelesai: { borderColor: C.gold },
  ikonBulat: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#E6F0EA' },

  /* teks */
  nama: { fontSize: 17 },
  arab: { color: '#A8852F', fontSize: 15, marginTop: 1 },
  ket: { marginTop: 8 },

  chipBaris: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#E6F0EA',
  },
  chipEmas: { backgroundColor: '#F6ECD0' },
  chipTeks: { fontSize: 11, fontWeight: '700', color: C.green },

  /* lencana "sekarang" */
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.green,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  titikPill: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#3FD28A' },
  pillTeks: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },

  /* centang */
  centang: { width: 34, height: 34, borderRadius: 17 },

  /* fardhu */
  fardhuRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  fardhuItem: { alignItems: 'center', flex: 1 },
  fardhuNama: { fontSize: 11, color: C.muted, fontWeight: '600' },
  fardhuJam: { fontSize: 14, color: C.green, fontWeight: '800', marginTop: 4 },
});