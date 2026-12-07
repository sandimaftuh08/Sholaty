import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { C, RADIUS, SHADOW, SPACE } from '@/constants/palette';

interface JadwalKalender {
  id: number;
  tanggal: string; // YYYY-MM-DD
  judul: string;
  waktu: string;
  kategori: KategoriKey;
}

const BULAN_NAMA = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const BULAN_SINGKAT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

const KATEGORI = [
  { key: 'Pribadi', warna: C.green, bg: C.greenSoft },
  { key: 'Ibadah', warna: C.goldDark, bg: C.goldTint },
  { key: 'Keluarga', warna: '#2563EB', bg: '#EFF6FF' },
  { key: 'Kerja', warna: '#7C3AED', bg: '#F5F3FF' },
] as const;

type KategoriKey = (typeof KATEGORI)[number]['key'];

function formatKeyTanggal(tahun: number, bulan: number, hari: number): string {
  const mm = String(bulan + 1).padStart(2, '0');
  const dd = String(hari).padStart(2, '0');
  return `${tahun}-${mm}-${dd}`;
}

function formatTanggalLengkap(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getHijriah(key: string): string {
  try {
    const [y, m, d] = key.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return new Intl.DateTimeFormat('id-ID-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dt);
  } catch {
    return '';
  }
}

export default function KalenderTab() {
  const db = useSQLiteContext();
  const today = useMemo(() => new Date(), []);
  const todayKey = formatKeyTanggal(today.getFullYear(), today.getMonth(), today.getDate());

  const [tahun, setTahun] = useState(today.getFullYear());
  const [bulan, setBulan] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const [semuaJadwal, setSemuaJadwal] = useState<JadwalKalender[]>([]);
  const [judul, setJudul] = useState('');
  const [waktu, setWaktu] = useState('');
  const [kategori, setKategori] = useState<KategoriKey>('Pribadi');

  /* Inisialisasi tabel & muat jadwal dari SQLite */
  const muatJadwal = useCallback(async () => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS kalender_jadwal (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tanggal TEXT NOT NULL,
        judul TEXT NOT NULL,
        waktu TEXT DEFAULT '',
        kategori TEXT DEFAULT 'Pribadi'
      );
    `);
    const rows = await db.getAllAsync<JadwalKalender>(
      'SELECT id, tanggal, judul, waktu, kategori FROM kalender_jadwal ORDER BY tanggal ASC, waktu ASC, id DESC;'
    );
    setSemuaJadwal(rows);
  }, [db]);

  useEffect(() => {
    void muatJadwal();
  }, [muatJadwal]);

  /* Peta tanggal -> jumlah jadwal */
  const mapTanggal = useMemo(() => {
    const map: Record<string, JadwalKalender[]> = {};
    for (const item of semuaJadwal) {
      if (!map[item.tanggal]) map[item.tanggal] = [];
      map[item.tanggal].push(item);
    }
    return map;
  }, [semuaJadwal]);

  /* Peta bulan (YYYY-MM) -> jumlah jadwal pada tahun aktif */
  const jumlahPerBulan = useMemo(() => {
    const counts = Array(12).fill(0) as number[];
    const prefix = `${tahun}-`;
    for (const item of semuaJadwal) {
      if (item.tanggal.startsWith(prefix)) {
        const m = Number(item.tanggal.slice(5, 7)) - 1;
        if (m >= 0 && m < 12) counts[m] += 1;
      }
    }
    return counts;
  }, [semuaJadwal, tahun]);

  /* Sel kalender untuk bulan & tahun aktif */
  const selBulan = useMemo(() => {
    const hariPertama = new Date(tahun, bulan, 1).getDay(); // 0 = Min
    const totalHari = new Date(tahun, bulan + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < hariPertama; i++) cells.push(null);
    for (let d = 1; d <= totalHari; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [tahun, bulan]);

  const jadwalTanggalIni = mapTanggal[selectedKey] ?? [];

  const jadwalBulanIni = useMemo(() => {
    const prefix = `${tahun}-${String(bulan + 1).padStart(2, '0')}-`;
    return semuaJadwal.filter((j) => j.tanggal.startsWith(prefix));
  }, [semuaJadwal, tahun, bulan]);

  async function simpanJadwal() {
    const teks = judul.trim();
    if (!teks) {
      Alert.alert('Judul kosong', 'Tulis nama jadwalnya dulu, misal: Saya ultah.');
      return;
    }
    await db.runAsync(
      'INSERT INTO kalender_jadwal (tanggal, judul, waktu, kategori) VALUES (?, ?, ?, ?);',
      [selectedKey, teks, waktu.trim(), kategori]
    );
    setJudul('');
    setWaktu('');
    await muatJadwal();
  }

  async function hapusJadwal(id: number) {
    await db.runAsync('DELETE FROM kalender_jadwal WHERE id = ?;', [id]);
    await muatJadwal();
  }

  function lompatKeHariIni() {
    setTahun(today.getFullYear());
    setBulan(today.getMonth());
    setSelectedKey(todayKey);
  }

  function geserBulan(delta: number) {
    const dt = new Date(tahun, bulan + delta, 1);
    setTahun(dt.getFullYear());
    setBulan(dt.getMonth());
  }

  const hijriah = getHijriah(selectedKey);

  return (
    <View style={s.wrap}>
      {/* KARTU NAVIGASI TAHUN & 12 BULAN */}
      <View style={s.card}>
        <View style={s.yearRow}>
          <Pressable style={s.navBtn} onPress={() => setTahun((t) => t - 1)}>
            <Ionicons name="chevron-back" size={18} color={C.green} />
          </Pressable>

          <View style={s.yearCenter}>
            <Text style={s.yearLabel}>Kalender Tahun {tahun}</Text>
            <Pressable style={s.todayPill} onPress={lompatKeHariIni}>
              <Ionicons name="today-outline" size={12} color={C.green} />
              <Text style={s.todayPillText}>Hari Ini</Text>
            </Pressable>
          </View>

          <Pressable style={s.navBtn} onPress={() => setTahun((t) => t + 1)}>
            <Ionicons name="chevron-forward" size={18} color={C.green} />
          </Pressable>
        </View>

        {/* Grid 12 Bulan */}
        <View style={s.monthGrid}>
          {BULAN_SINGKAT.map((nama, idx) => {
            const aktif = idx === bulan;
            const adaEvent = jumlahPerBulan[idx] > 0;
            return (
              <Pressable
                key={nama}
                onPress={() => setBulan(idx)}
                style={[s.monthChip, aktif && s.monthChipAktif]}
              >
                <Text style={[s.monthChipText, aktif && s.monthChipTextAktif]}>{nama}</Text>
                {adaEvent && (
                  <View style={[s.monthDot, aktif && { backgroundColor: C.goldSoft }]} />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* KARTU KALENDER BULAN AKTIF */}
      <View style={s.card}>
        <View style={s.monthHeader}>
          <Pressable style={s.navBtn} onPress={() => geserBulan(-1)}>
            <Ionicons name="chevron-back" size={18} color={C.green} />
          </Pressable>
          <Text style={s.monthTitle}>
            {BULAN_NAMA[bulan]} {tahun}
          </Text>
          <Pressable style={s.navBtn} onPress={() => geserBulan(1)}>
            <Ionicons name="chevron-forward" size={18} color={C.green} />
          </Pressable>
        </View>

        {/* Nama Hari */}
        <View style={s.weekRow}>
          {HARI_SINGKAT.map((h, i) => (
            <Text key={h} style={[s.weekText, i === 0 && { color: C.danger }]}>
              {h}
            </Text>
          ))}
        </View>

        {/* Grid Tanggal */}
        <View style={s.daysGrid}>
          {selBulan.map((hari, idx) => {
            if (hari === null) {
              return <View key={`empty-${idx}`} style={s.dayCell} />;
            }
            const key = formatKeyTanggal(tahun, bulan, hari);
            const terpilih = key === selectedKey;
            const hariIni = key === todayKey;
            const punyaJadwal = (mapTanggal[key]?.length ?? 0) > 0;
            const minggu = idx % 7 === 0;

            return (
              <Pressable
                key={key}
                onPress={() => setSelectedKey(key)}
                style={[
                  s.dayCell,
                  hariIni && !terpilih && s.dayToday,
                  terpilih && s.daySelected,
                ]}
              >
                <Text
                  style={[
                    s.dayNum,
                    minggu && !terpilih && { color: C.danger },
                    terpilih && s.dayNumSelected,
                  ]}
                >
                  {hari}
                </Text>
                {punyaJadwal && (
                  <View
                    style={[
                      s.eventDot,
                      terpilih && { backgroundColor: C.goldSoft },
                    ]}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* FORM TAMBAH JADWAL PADA TANGGAL TERPILIH */}
      <View style={s.card}>
        <View style={s.selectedHeader}>
          <View style={s.selectedBadge}>
            <Ionicons name="calendar" size={18} color={C.goldSoft} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.selectedTitle}>{formatTanggalLengkap(selectedKey)}</Text>
            {!!hijriah && <Text style={s.selectedHijri}>{hijriah}</Text>}
          </View>
        </View>

        <Text style={s.formLabel}>Tambah Jadwal Baru</Text>
        <TextInput
          style={s.input}
          placeholder="Contoh: Saya ultah, Rapat, Puasa Senin..."
          placeholderTextColor={C.placeholder}
          value={judul}
          onChangeText={setJudul}
        />

        <View style={s.formRow}>
          <TextInput
            style={[s.input, { flex: 1, marginBottom: 0 }]}
            placeholder="Jam (opsional, misal 08:00)"
            placeholderTextColor={C.placeholder}
            value={waktu}
            onChangeText={setWaktu}
          />
          <Pressable style={s.saveBtn} onPress={simpanJadwal}>
            <Ionicons name="add-circle-outline" size={18} color={C.white} />
            <Text style={s.saveBtnText}>Simpan</Text>
          </Pressable>
        </View>

        {/* Pilih Kategori */}
        <View style={s.katRow}>
          {KATEGORI.map((k) => {
            const aktif = kategori === k.key;
            return (
              <Pressable
                key={k.key}
                onPress={() => setKategori(k.key)}
                style={[
                  s.katChip,
                  { backgroundColor: aktif ? k.warna : k.bg, borderColor: k.warna },
                ]}
              >
                <Text style={[s.katText, { color: aktif ? C.white : k.warna }]}>{k.key}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Daftar Jadwal di Tanggal Terpilih */}
        <View style={s.listWrap}>
          <Text style={s.listHeading}>
            Jadwal Tanggal Ini ({jadwalTanggalIni.length})
          </Text>

          {jadwalTanggalIni.length === 0 ? (
            <Text style={s.emptyText}>Belum ada jadwal tersimpan pada tanggal ini.</Text>
          ) : (
            jadwalTanggalIni.map((item) => {
              const kat = KATEGORI.find((k) => k.key === item.kategori) ?? KATEGORI[0];
              return (
                <View key={item.id} style={s.eventRow}>
                  <View style={[s.eventBar, { backgroundColor: kat.warna }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.eventTitle}>{item.judul}</Text>
                    <View style={s.eventMetaRow}>
                      <View style={[s.eventTag, { backgroundColor: kat.bg }]}>
                        <Text style={[s.eventTagText, { color: kat.warna }]}>
                          {item.kategori}
                        </Text>
                      </View>
                      {!!item.waktu && (
                        <Text style={s.eventTime}>
                          <Ionicons name="time-outline" size={11} color={C.muted} /> {item.waktu}
                        </Text>
                      )}
                    </View>
                  </View>
                  <Pressable onPress={() => hapusJadwal(item.id)} style={s.deleteBtn}>
                    <Ionicons name="trash-outline" size={18} color={C.danger} />
                  </Pressable>
                </View>
              );
            })
          )}
        </View>
      </View>

      {/* RINGKASAN SEMUA JADWAL BULAN INI */}
      <View style={s.card}>
        <Text style={s.listHeading}>
          Semua Jadwal {BULAN_NAMA[bulan]} {tahun} ({jadwalBulanIni.length})
        </Text>
        {jadwalBulanIni.length === 0 ? (
          <Text style={s.emptyText}>Belum ada jadwal di bulan {BULAN_NAMA[bulan]}.</Text>
        ) : (
          jadwalBulanIni.map((item) => (
            <Pressable
              key={`sum-${item.id}`}
              onPress={() => setSelectedKey(item.tanggal)}
              style={s.summaryRow}
            >
              <View style={s.summaryDateBox}>
                <Text style={s.summaryDateNum}>{Number(item.tanggal.slice(8, 10))}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.eventTitle}>{item.judul}</Text>
                <Text style={s.summarySub}>
                  {formatTanggalLengkap(item.tanggal)}
                  {item.waktu ? ` • ${item.waktu}` : ''}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={C.muted} />
            </Pressable>
          ))
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    marginTop: SPACE.lg,
    marginHorizontal: SPACE.lg + SPACE.xs,
    gap: SPACE.md,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: RADIUS.lg,
    padding: SPACE.lg,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW.card,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACE.md,
  },
  yearCenter: {
    alignItems: 'center',
    gap: 4,
  },
  yearLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: C.deep,
  },
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACE.sm + 2,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: C.greenSoft,
  },
  todayPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: C.green,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: C.creamDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  monthChip: {
    width: '23%',
    flexGrow: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: C.cream,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  monthChipAktif: {
    backgroundColor: C.green,
    borderColor: C.green,
  },
  monthChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: C.text,
  },
  monthChipTextAktif: {
    color: C.white,
  },
  monthDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.goldDark,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACE.md,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.deep,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: SPACE.xs,
  },
  weekText: {
    width: '14.285%',
    textAlign: 'center',
    fontSize: 11.5,
    fontWeight: '700',
    color: C.muted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
    gap: 2,
  },
  dayToday: {
    borderWidth: 1.5,
    borderColor: C.gold,
    backgroundColor: C.goldTint,
  },
  daySelected: {
    backgroundColor: C.green,
  },
  dayNum: {
    fontSize: 13.5,
    fontWeight: '700',
    color: C.text,
  },
  dayNumSelected: {
    color: C.white,
  },
  eventDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: C.goldDark,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    marginBottom: SPACE.md,
    paddingBottom: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  selectedBadge: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: C.deep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: C.deep,
    textTransform: 'capitalize',
  },
  selectedHijri: {
    fontSize: 12,
    color: C.goldDark,
    fontWeight: '600',
    marginTop: 2,
  },
  formLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: C.textSecondary,
    marginBottom: SPACE.xs,
  },
  input: {
    backgroundColor: C.cream,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACE.md,
    paddingVertical: 10,
    fontSize: 14,
    color: C.text,
    marginBottom: SPACE.sm,
  },
  formRow: {
    flexDirection: 'row',
    gap: SPACE.sm,
    alignItems: 'center',
    marginBottom: SPACE.sm,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.green,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 11,
    borderRadius: RADIUS.sm,
  },
  saveBtnText: {
    color: C.white,
    fontWeight: '700',
    fontSize: 13.5,
  },
  katRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACE.xs + 2,
    marginBottom: SPACE.md,
  },
  katChip: {
    paddingHorizontal: SPACE.md,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  katText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  listWrap: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingTop: SPACE.md,
    gap: SPACE.sm,
  },
  listHeading: {
    fontSize: 13.5,
    fontWeight: '800',
    color: C.deep,
    marginBottom: 2,
  },
  emptyText: {
    fontSize: 12.5,
    color: C.muted,
    fontStyle: 'italic',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm + 2,
    backgroundColor: C.cream,
    padding: SPACE.sm + 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: C.border,
  },
  eventBar: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: 4,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: C.text,
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginTop: 4,
  },
  eventTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  eventTagText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  eventTime: {
    fontSize: 11.5,
    color: C.muted,
    fontWeight: '600',
  },
  deleteBtn: {
    padding: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    paddingVertical: SPACE.sm,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  summaryDateBox: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryDateNum: {
    fontSize: 13.5,
    fontWeight: '800',
    color: C.green,
  },
  summarySub: {
    fontSize: 11.5,
    color: C.muted,
    marginTop: 1,
  },
});