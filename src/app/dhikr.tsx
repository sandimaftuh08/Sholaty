import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// ===== BARU: import sampul masjid & jadwal sholat =====
import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import FooterSholaty from '@/components/FooterSholaty';
import { C, MAX_WIDTH } from '@/constants/palette';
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

const FILTER = ['Semua', 'Dzikir', 'Sholat', 'Harian', 'Favorit'] as const;
type Filter = (typeof FILTER)[number];

const IKON: Record<string, string> = { Dzikir: '📿', Sholat: '🕌', Harian: '🌿' };

// ===== TASBIH: daftar dzikir yang bisa dihitung =====
const TASBIH = [
  { key: 'subhanallah', latin: 'Subhanallah', arab: 'سُبْحَانَ ٱللَّٰهِ', arti: 'Maha Suci Allah' },
  { key: 'alhamdulillah', latin: 'Alhamdulillah', arab: 'ٱلْحَمْدُ لِلَّٰهِ', arti: 'Segala puji bagi Allah' },
  { key: 'allahuakbar', latin: 'Allahu Akbar', arab: 'ٱللَّٰهُ أَكْبَرُ', arti: 'Allah Maha Besar' },
  { key: 'lailaha', latin: 'La ilaha illallah', arab: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', arti: 'Tiada Tuhan selain Allah' },
  { key: 'istighfar', latin: 'Astaghfirullah', arab: 'أَسْتَغْفِرُ ٱللَّٰهَ', arti: 'Aku memohon ampun kepada Allah' },
  { key: 'sholawat', latin: 'Allahumma shalli ala Muhammad', arab: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', arti: 'Ya Allah, limpahkan shalawat kepada Nabi Muhammad' },
];
const TARGET_PILIHAN = [33, 99, 100, 0]; // 0 = tanpa batas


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

// ===== BARU: pengaturan jadwal sholat =====
// Ganti koordinat sesuai kota Anda (default: Jakarta)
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
  params.fajrAngle = 20; // sudut Subuh (acuan Kemenag RI)
  params.ishaAngle = 18; // sudut Isya

  const hariIni = new PrayerTimes(koor, now, params);
  const next = hariIni.nextPrayer(now);
  const kode = String(next);

  if (kode === 'none') {
    // sudah lewat Isya -> Subuh besok
    const besok = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const pt = new PrayerTimes(koor, besok, params);
    return { nama: NAMA_SHOLAT.fajr, waktu: pt.fajr };
  }
  return {
    nama: NAMA_SHOLAT[kode] ?? kode,
    waktu: hariIni.timeForPrayer(next) ?? now,
  };
}

// ===== BARU: gambar sampul masjid (siluet + bulan sabit + bintang) =====
function SampulMasjid() {
  return (
    <View pointerEvents="none" style={s.sampul}>
      <Svg width="100%" height="100%" viewBox="0 0 340 250" preserveAspectRatio="xMidYMax slice">
        {/* bintang */}
        <Circle cx="30" cy="30" r="1.5" fill={C.goldSoft} />
        <Circle cx="70" cy="58" r="1" fill={C.goldSoft} />
        <Circle cx="120" cy="22" r="1.2" fill={C.goldSoft} />
        <Circle cx="200" cy="40" r="1" fill={C.goldSoft} />
        <Circle cx="245" cy="18" r="1.5" fill={C.goldSoft} />
        <Circle cx="320" cy="70" r="1" fill={C.goldSoft} />
        <Circle cx="15" cy="90" r="1" fill={C.goldSoft} />

        {/* bulan sabit */}
        <Circle cx="292" cy="44" r="15" fill={C.goldSoft} />
        <Circle cx="299" cy="39" r="13" fill={C.deep} />

        {/* lapisan belakang (lebih terang) */}
        <G fill="#FFFFFF" opacity={0.08}>
          <Path d="M20 250 L20 200 Q45 160 70 200 L70 250 Z" />
          <Path d="M270 250 L270 200 Q295 160 320 200 L320 250 Z" />
          <Rect x="30" y="170" width="8" height="80" />
          <Path d="M29 170 L34 154 L39 170 Z" />
          <Rect x="302" y="170" width="8" height="80" />
          <Path d="M301 170 L306 154 L311 170 Z" />
        </G>

        {/* lapisan depan (lebih gelap) */}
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

        {/* hiasan emas */}
        <Circle cx="170" cy="128" r="4" fill={C.gold} />
        <Circle cx="60.5" cy="124" r="3" fill={C.gold} />
        <Circle cx="279.5" cy="124" r="3" fill={C.gold} />

        {/* jendela bercahaya */}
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

  const [duas, setDuas] = useState<Dua[]>([]);
  const [filter, setFilter] = useState<Filter>('Semua');
  const [cari, setCari] = useState('');
  const [terbuka, setTerbuka] = useState<number | null>(null);

  // ===== TASBIH: state (tambahan) =====
 const [tasbihBuka, setTasbihBuka] = useState(true);
  const [idxTasbih, setIdxTasbih] = useState(0);
  const [target, setTarget] = useState<number>(33);
  const [jumlah, setJumlah] = useState<Record<string, number>>({});
  const [getar, setGetar] = useState(true);
  const jumlahRef = useRef<Record<string, number>>({});
const pilihanRef = useRef<ComponentRef<typeof ScrollView>>(null);
const posisiPil = useRef<number[]>([]);
const pindahTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
const terkunci = useRef(false); // cegah ketukan saat transisi

useEffect(() => {
  return () => {
    if (pindahTimer.current) clearTimeout(pindahTimer.current);
  };
}, []);

  // ===== BARU: waktu sekarang (diperbarui tiap 30 detik) untuk jadwal sholat =====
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

  // ===== TASBIH: buat tabel (jika belum ada) lalu muat hitungan tersimpan =====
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
      // kalau gagal, tasbih tetap jalan (hanya tidak tersimpan)
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadTasbih();
    }, [loadTasbih]),
  );

  function ketukTasbih() {
  if (terkunci.current) return;

  const key = tasbih.key;
  const next = (jumlahRef.current[key] ?? 0) + 1;
  jumlahRef.current = { ...jumlahRef.current, [key]: next };
  setJumlah(jumlahRef.current);

  if (getar) {
    if (target > 0 && next === target) {
      Vibration.vibrate([0, 120, 80, 120]);
    } else {
      Vibration.vibrate(15);
    }
  }

  db.runAsync('INSERT OR REPLACE INTO tasbih_count (dzikir, total) VALUES (?, ?)', [
    key,
    next,
  ]).catch(() => {});

  // Target tercapai -> pindah otomatis ke dzikir berikutnya, mulai dari 0
  if (target > 0 && next === target && idxTasbih < TASBIH.length - 1) {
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
      pilihanRef.current?.scrollTo({
        x: Math.max((posisiPil.current[nextIdx] ?? 0) - 16, 0),
        animated: true,
      });
      terkunci.current = false;
    }, 700); // jeda 0,7 detik supaya "target tercapai" sempat terlihat
  }
}

  // ===== TASBIH: ulangi dari 0 =====
  function ulangiTasbih() {
    const key = tasbih.key;
    jumlahRef.current = { ...jumlahRef.current, [key]: 0 };
    setJumlah(jumlahRef.current);
    db.runAsync('INSERT OR REPLACE INTO tasbih_count (dzikir, total) VALUES (?, 0)', [
      key,
    ]).catch(() => {});
  }

  // Simpan ke SQLite dulu, lalu kirim ke Supabase (jika gagal, data HP tetap aman)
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

  
  // ===== INSPIRASI HARI INI =====
  const hariKe = Math.floor(
    Date.UTC(
      sekarang.getFullYear(),
      sekarang.getMonth(),
      sekarang.getDate()
    ) / 86400000
  );

  const inspirasiHariIni = useMemo(
    () => INSPIRASI_HARIAN[hariKe % INSPIRASI_HARIAN.length],
    [hariKe]
  );


  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <ScrollView
        style={s.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {/* HEADER (BARU: ditambah s.headerSampul + gambar masjid) */}
        <View style={[s.header, s.headerSampul]}>
          <SampulMasjid />
          <Text style={s.arab}>الأذكار والأدعية</Text>
          <View style={s.ornamen}>
            <View style={s.garis} />
            <Text style={s.bintang}>✦</Text>
            <View style={s.garis} />
          </View>
          <Text style={s.title}>Doa & Dzikir</Text>
          <Text style={s.sub}>Bacaan harian, bisa dibuka tanpa internet</Text>
        </View>

        <View style={s.body}>
          {/* PENCARIAN */}
          <View style={s.kartuCari}>
            <TextInput
              style={s.input}
              placeholder="Cari doa atau dzikir..."
              placeholderTextColor="#8AA398"
              value={cari}
              onChangeText={setCari}
              returnKeyType="search"
            />
          </View>

          {/* ===== BARU: SHOLAT BERIKUTNYA ===== */}
          <View style={s.kartuSholat}>
            <View>
              <Text style={s.sholatLabel}>Sholat berikutnya</Text>
              <Text style={s.sholatNama}>
                {sholatNext.nama} · {jamTeks(sholatNext.waktu)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={s.sholatLabel}>Tersisa</Text>
              <Text style={s.sholatSisa}>{sisaTeks(sholatNext.waktu, sekarang)}</Text>
            </View>
          </View>

          
          {/* ===== INSPIRASI HARI INI ===== */}
          <View style={s.kartuInspirasi}>
            <View style={s.inspirasiHeader}>
              <View style={s.inspirasiIkon}>
                <Text style={s.inspirasiBintang}>✦</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={s.inspirasiJudul}>
                  Inspirasi Hari Ini
                </Text>
                <Text style={s.inspirasiSub}>
                  Pengingat kebaikan untuk setiap hari
                </Text>
              </View>

              <Text style={s.inspirasiHiasan}>❋</Text>
            </View>

            <View style={s.inspirasiGaris} />

            <Text style={s.inspirasiIsi}>
              {'"'}{inspirasiHariIni}{'"'}
            </Text>

            <View style={s.inspirasiFooter}>
              <Text style={s.inspirasiFooterTeks}>
                ✨ Semangat memperbaiki diri
              </Text>
              <Text style={s.inspirasiFooterTeks}>
                SHOLATY
              </Text>
            </View>
          </View>


          {/* ===== TASBIH DIGITAL (tambahan) ===== */}
          <View style={s.kartuTasbih}>
            <Pressable style={s.tasbihHead} onPress={() => setTasbihBuka(!tasbihBuka)}>
              <Text style={s.tasbihJudul}>📿 Tasbih Digital</Text>
              <Text style={s.tasbihPanah}>{tasbihBuka ? '▴' : '▾'}</Text>
            </Pressable>

            {tasbihBuka && (
              <View style={s.tasbihIsi}>
                {/* pilih dzikir */}
                <ScrollView
                ref={pilihanRef}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={s.tasbihPilihan}>
                  {TASBIH.map((t, i) => {
                    const aktif = i === idxTasbih;
                    return (
                      <Pressable
                        key={t.key}
                        onLayout={(e) => {
  posisiPil.current[i] = e.nativeEvent.layout.x;
}}
                        onPress={() => setIdxTasbih(i)}
                        style={[s.pil, aktif && s.pilAktif]}>
                        <Text style={[s.pilTeks, aktif && { color: '#FFFFFF' }]}>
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

                {/* tombol hitung besar */}
                <Pressable
                  onPress={ketukTasbih}
                  style={({ pressed }) => [
                    s.tombolHitung,
                    tercapai && s.tombolTercapai,
                    pressed && { transform: [{ scale: 0.96 }] },
                  ]}>
                  <Text style={s.angka}>{hitung}</Text>
                  <Text style={s.angkaSub}>
                    {target > 0 ? `dari ${target}` : 'ketuk untuk menghitung'}
                  </Text>
                </Pressable>

                {target > 0 && (
                  <View style={s.bar}>
                    <View style={[s.barIsi, { width: `${Math.round(persen * 100)}%` }]} />
                  </View>
                )}

                {tercapai && <Text style={s.tercapai}>✓ Alhamdulillah, target tercapai</Text>}

                {/* target + ulangi + getar */}
                <View style={s.baris}>
                  {TARGET_PILIHAN.map((t) => {
                    const aktif = target === t;
                    return (
                      <Pressable
                        key={t}
                        onPress={() => setTarget(t)}
                        style={[s.pil, aktif && s.pilAktif]}>
                        <Text style={[s.pilTeks, aktif && { color: '#FFFFFF' }]}>
                          {t === 0 ? 'Bebas ∞' : `${t}x`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={s.baris}>
                  <Pressable onPress={ulangiTasbih} style={s.pil}>
                    <Text style={s.pilTeks}>↺ Ulangi</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setGetar(!getar)}
                    style={[s.pil, getar && s.pilAktif]}>
                    <Text style={[s.pilTeks, getar && { color: '#FFFFFF' }]}>
                      {getar ? 'Getar: On' : 'Getar: Off'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          {/* FILTER */}
          <View style={s.chips}>
            {FILTER.map((f) => {
              const aktif = filter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[s.chip, aktif && s.chipAktif]}>
                  <Text style={[s.chipTeks, aktif && { color: '#FFFFFF' }]}>
                    {f === 'Favorit' ? `★ Favorit (${jumlahFav})` : f}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* DAFTAR */}
          {duas.length === 0 && (
            <View style={s.kosong}>
              <Text style={s.kosongTeks}>
                Data doa belum ada. Pastikan database/initDatabase.ts sudah diganti, lalu tutup dan
                buka ulang aplikasi.
              </Text>
            </View>
          )}

          {duas.length > 0 && daftar.length === 0 && (
            <View style={s.kosong}>
              <Text style={s.kosongTeks}>
                {filter === 'Favorit'
                  ? 'Belum ada favorit. Ketuk ☆ pada doa untuk menyimpannya.'
                  : 'Tidak ada doa yang cocok.'}
              </Text>
            </View>
          )}

          {daftar.map((d) => {
            const buka = terbuka === d.id;
            return (
              <View key={d.id} style={s.kartu}>
                <Pressable
                  style={s.kepala}
                  onPress={() => setTerbuka(buka ? null : d.id)}>
                  <View style={s.lingkaran}>
                    <Text style={{ fontSize: 20 }}>{IKON[d.category ?? ''] ?? '📖'}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={s.judul}>{d.title}</Text>
                    <Text style={s.kategori}>{d.category ?? 'Umum'}</Text>
                  </View>

                  <Pressable onPress={() => toggleFav(d)} hitSlop={12} style={s.bintangTombol}>
                    <Text style={[s.bintangTeks, d.fav === 1 && { color: C.gold }]}>
                      {d.fav === 1 ? '★' : '☆'}
                    </Text>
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
    paddingTop: 22,
    paddingBottom: 76,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  arab: { fontSize: 24, color: C.goldSoft, textAlign: 'center' },
  ornamen: { flexDirection: 'row', alignItems: 'center', marginTop: 12, width: '60%' },
  garis: { flex: 1, height: 1, backgroundColor: C.gold, opacity: 0.6 },
  bintang: { color: C.gold, marginHorizontal: 10, fontSize: 14 },
  title: { fontSize: 28, fontWeight: '800', color: '#FFFFFF', letterSpacing: 2, marginTop: 14 },
  sub: { color: '#BFD6CB', marginTop: 8, fontSize: 13, textAlign: 'center' },

  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingBottom: 32 },

  kartuCari: {
    marginHorizontal: 20,
    marginTop: -34,
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  input: {
    backgroundColor: C.cream,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: C.text,
    fontSize: 15,
  },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: 20, marginVertical: 18 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipAktif: { backgroundColor: C.green, borderColor: C.green },
  chipTeks: { fontWeight: '700', color: C.green, fontSize: 13 },

  kartu: {
    backgroundColor: C.card,
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  kepala: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  lingkaran: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  judul: { fontSize: 15, fontWeight: '700', color: C.text },
  kategori: { fontSize: 12, color: C.muted, marginTop: 2, fontWeight: '600' },
  bintangTombol: { paddingHorizontal: 6 },
  bintangTeks: { fontSize: 26, color: C.border },

  isi: { paddingHorizontal: 18, paddingBottom: 20 },
  arabBesar: {
    fontSize: 28,
    lineHeight: 52,
    color: C.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  latin: { fontSize: 14, fontStyle: 'italic', color: C.green, lineHeight: 22, marginTop: 10 },
  pemisah: { height: 1, backgroundColor: C.border, marginVertical: 12 },
  arti: { fontSize: 14, color: C.text, lineHeight: 22 },

  kosong: {
    marginHorizontal: 20,
    padding: 24,
    borderRadius: 20,
    backgroundColor: C.creamDeep,
    alignItems: 'center',
  },
  kosongTeks: { color: C.muted, textAlign: 'center', lineHeight: 20, fontSize: 13 },

  catatan: { textAlign: 'center', color: C.muted, fontSize: 12, marginTop: 8, paddingHorizontal: 30 },
  footer: { textAlign: 'center', color: C.gold, marginTop: 16, fontSize: 16 },

  // ===== TASBIH: style tambahan =====
  kartuTasbih: {
    marginHorizontal: 20,
    marginTop: 14,
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  tasbihHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tasbihJudul: { fontSize: 16, fontWeight: '800', color: C.text },
  tasbihPanah: { fontSize: 18, color: C.green, fontWeight: '800' },
  tasbihIsi: { alignItems: 'center' },
  tasbihPilihan: { gap: 8, paddingVertical: 14 },
  pil: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: C.cream,
    borderWidth: 1,
    borderColor: C.border,
  },
  pilAktif: { backgroundColor: C.green, borderColor: C.green },
  pilTeks: { fontSize: 12, fontWeight: '700', color: C.green },
  tasbihArab: { fontSize: 30, lineHeight: 52, color: C.text, textAlign: 'center' },
  tasbihLatin: { fontSize: 15, fontWeight: '700', color: C.green, marginTop: 2, textAlign: 'center' },
  tasbihArti: { fontSize: 12, color: C.muted, marginTop: 2, textAlign: 'center', paddingHorizontal: 10 },
  tombolHitung: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: C.green,
    borderWidth: 6,
    borderColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  tombolTercapai: { backgroundColor: C.gold, borderColor: C.goldSoft },
  angka: { fontSize: 56, fontWeight: '800', color: '#FFFFFF' },
  angkaSub: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.85,
    marginTop: 2,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  bar: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: C.creamDeep,
    marginTop: 18,
    overflow: 'hidden',
  },
  barIsi: { height: '100%', backgroundColor: C.gold, borderRadius: 4 },
  tercapai: { marginTop: 10, color: C.green, fontWeight: '700', fontSize: 13 },
  baris: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },

  // ===== BARU: style sampul masjid =====
  headerSampul: { paddingBottom: 170, overflow: 'hidden' },
  sampul: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },

  // ===== BARU: style sholat berikutnya =====
  kartuSholat: {
    marginHorizontal: 20,
    marginTop: 14,
    backgroundColor: C.deep,
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sholatLabel: { fontSize: 12, color: '#BFD6CB' },
  sholatNama: { fontSize: 17, fontWeight: '800', color: '#FFFFFF', marginTop: 2 },
  sholatSisa: { fontSize: 15, fontWeight: '800', color: C.goldSoft, marginTop: 2 },

  
  // ===== STYLE INSPIRASI HARI INI =====
  kartuInspirasi: {
    marginHorizontal: 20,
    marginTop: 14,
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.gold,
    padding: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  inspirasiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inspirasiIkon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  inspirasiBintang: {
    fontSize: 25,
    color: C.gold,
  },
  inspirasiJudul: {
    fontSize: 16,
    fontWeight: '800',
    color: C.green,
  },
  inspirasiSub: {
    fontSize: 11,
    color: C.muted,
    marginTop: 3,
  },
  inspirasiHiasan: {
    fontSize: 27,
    color: C.gold,
    opacity: 0.8,
  },
  inspirasiGaris: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 14,
  },
  inspirasiIsi: {
    fontSize: 15,
    lineHeight: 25,
    color: C.text,
    fontWeight: '600',
  },
  inspirasiFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  inspirasiFooterTeks: {
    fontSize: 10,
    color: C.muted,
    fontWeight: '600',
  },
});