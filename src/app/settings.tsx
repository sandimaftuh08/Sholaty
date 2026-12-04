import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import FooterSholaty from '@/components/FooterSholaty';
import { C, MAX_WIDTH, RADIUS, SHADOW, SPACE, TYPE } from '@/constants/palette';
import { useAuth } from '@/context/AuthContext';
import {
    CALC_METHODS,
    DEFAULT_SETTINGS,
    getSettings,
    saveSettings,
    type Settings,
} from '@/services/settingsStore';
import { loadJson, saveJson } from '@/services/storage';
import { pullSettings, pushSettings } from '@/services/sync';

type SyncState = 'idle' | 'syncing' | 'synced' | 'offline';
type NamaIkon = keyof typeof Ionicons.glyphMap;

const KEY_SYNCED = 'sholaty:settings_synced';

const SYNC_INFO: Record<SyncState, { teks: string; warna: string }> = {
  idle: { teks: 'Siap', warna: C.muted },
  syncing: { teks: 'Menyinkron…', warna: C.gold },
  synced: { teks: 'Tersinkron', warna: C.green },
  offline: { teks: 'Belum tersinkron', warna: C.danger },
};

function gabung(local: Settings, cloud: Record<string, unknown>): Settings {
  const c = cloud as Partial<Settings>;
  return { ...local, ...c, prayers: { ...local.prayers, ...(c.prayers ?? {}) } };
}

/* ---------- Komponen kecil ---------- */

function Seksi({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <View style={s.seksi}>
      <Text style={s.seksiJudul}>{judul}</Text>
      <View style={s.grup}>{children}</View>
    </View>
  );
}

function Baris({
  ikon,
  judul,
  ket,
  nilai,
  onPress,
  terakhir,
  kanan,
}: {
  ikon: NamaIkon;
  judul: string;
  ket?: string;
  nilai?: string;
  onPress?: () => void;
  terakhir?: boolean;
  kanan?: React.ReactNode;
}) {
  const isi = (
    <View style={[s.baris, !terakhir && s.barisGaris]}>
      <View style={s.ikonKotak}>
        <Ionicons name={ikon} size={19} color={C.green} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.barisJudul}>{judul}</Text>
        {!!ket && <Text style={s.barisKet}>{ket}</Text>}
      </View>
      {!!nilai && <Text style={s.barisNilai}>{nilai}</Text>}
      {kanan}
      {onPress && !kanan && <Ionicons name="chevron-forward" size={18} color={C.muted} />}
    </View>
  );

  if (!onPress) return isi;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.7 }}>
      {isi}
    </Pressable>
  );
}

/* ---------- Layar ---------- */

export default function SettingsScreen() {
  const db = useSQLiteContext();

  const { session, signOut } = useAuth();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [sync, setSync] = useState<SyncState>('idle');
  const [info, setInfo] = useState('');
  const [stat, setStat] = useState({ sholat: 0, favorit: 0 });
  const [bukaMetode, setBukaMetode] = useState(false);

  const loadStat = useCallback(async () => {
    const a = await db.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM prayer_logs WHERE is_completed = 1',
    );
    const b = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM favorites');
    setStat({ sholat: a?.n ?? 0, favorit: b?.n ?? 0 });
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      let aktif = true;

      (async () => {
        const local = await getSettings();
        if (aktif) setSettings(local);
        loadStat();

        const sudah = await loadJson<boolean>(KEY_SYNCED, false);
        if (sudah) return;

        setSync('syncing');
        const cloud = await pullSettings();
        if (cloud) {
          const merged = gabung(local, cloud);
          await saveSettings(merged);
          if (aktif) setSettings(merged);
          await saveJson(KEY_SYNCED, true);
          if (aktif) setSync('synced');
        } else {
          const ok = await pushSettings({ ...local });
          if (ok) await saveJson(KEY_SYNCED, true);
          if (aktif) setSync(ok ? 'synced' : 'offline');
        }
      })();

      return () => {
        aktif = false;
      };
    }, [loadStat]),
  );

  async function pilihMetode(id: number) {
    if (id === settings.method) {
      setBukaMetode(false);
      return;
    }
    const next: Settings = { ...settings, method: id };
    setSettings(next);
    setBukaMetode(false);
    await saveSettings(next);

    setSync('syncing');
    const ok = await pushSettings({ ...next });
    if (ok) await saveJson(KEY_SYNCED, true);
    setSync(ok ? 'synced' : 'offline');
    setInfo('');
  }

  async function kirimKeCloud() {
    setSync('syncing');
    setInfo('');
    const ok = await pushSettings({ ...settings });
    if (ok) await saveJson(KEY_SYNCED, true);
    setSync(ok ? 'synced' : 'offline');
    setInfo(ok ? 'Pengaturan HP sudah dikirim ke cloud.' : 'Gagal mengirim. Periksa internet.');
  }

  async function ambilDariCloud() {
    setSync('syncing');
    setInfo('');
    const cloud = await pullSettings();
    if (!cloud) {
      setSync('offline');
      setInfo('Belum ada pengaturan di cloud, atau tidak ada koneksi.');
      return;
    }
    const merged = gabung(settings, cloud);
    setSettings(merged);
    await saveSettings(merged);
    await saveJson(KEY_SYNCED, true);
    setSync('synced');
    setInfo('Pengaturan dari cloud sudah diterapkan.');
  }

  async function lakukanKeluar() {
  try {
    await signOut();
    await saveJson(KEY_SYNCED, false);
  } catch {
    if (Platform.OS === 'web') window.alert('Gagal keluar. Coba lagi.');
    else Alert.alert('Gagal keluar', 'Coba lagi beberapa saat.');
  }
}

function konfirmasiKeluar() {
  if (Platform.OS === 'web') {
    if (window.confirm('Keluar dari akun? Pengaturan di HP tetap tersimpan.')) {
      lakukanKeluar();
    }
    return;
  }
  Alert.alert('Keluar dari akun?', 'Pengaturan di HP tetap tersimpan.', [
    { text: 'Batal', style: 'cancel' },
    { text: 'Keluar', style: 'destructive', onPress: lakukanKeluar },
  ]);
}

  async function gantiAkun() {
    try {
      await signOut();
      await saveJson(KEY_SYNCED, false);
      router.push('/login');
    } catch {
      if (Platform.OS === 'web') window.alert('Gagal ganti akun. Coba lagi.');
      else Alert.alert('Gagal ganti akun', 'Coba lagi beberapa saat.');
    }
  }

  function konfirmasiGanti() {
    if (Platform.OS === 'web') {
      if (window.confirm('Ganti akun? Kamu akan keluar dari akun ini lebih dulu.')) {
        gantiAkun();
      }
      return;
    }
    Alert.alert('Ganti akun?', 'Kamu akan keluar dari akun ini lebih dulu.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Lanjut', onPress: gantiAkun },
    ]);
  }


  const status = SYNC_INFO[sync];
  const metodeAktif = CALC_METHODS.find((m) => m.id === settings.method);
  const namaMetode = metodeAktif ? metodeAktif.nama : `Metode ${settings.method}`;

  const email = session?.user.email ?? '';
  const nama: string =
    session?.user.user_metadata?.nama ?? (email ? email.split('@')[0] : 'Pengguna');
  const inisial = nama.trim().charAt(0).toUpperCase() || '?';
  const versi = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
        {/* HEADER */}
        <View style={s.header}>
          <Text style={s.arab}>الإعدادات</Text>
          <View style={s.ornamen}>
            <View style={s.garisEmas} />
            <Text style={s.bintang}>✦</Text>
            <View style={s.garisEmas} />
          </View>
          <Text style={s.title}>Pengaturan</Text>
        </View>

        <View style={s.body}>
          {/* KARTU PROFIL */}
          <View style={s.profilLuar}>
            <View style={s.profil}>
              {session ? (
                <>
                  <View style={s.profilAtas}>
                    <View style={s.avatar}>
                      <Text style={s.avatarTeks}>{inisial}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.masukSebagai}>MASUK SEBAGAI</Text>
                      <Text style={s.profilNama} numberOfLines={1}>
                        {nama}
                      </Text>
                      <Text style={s.profilEmail} numberOfLines={1}>
                        {email}
                      </Text>
                    </View>
                    <View style={s.badgeAktif}>
                      <Ionicons name="checkmark-circle" size={14} color={C.goldSoft} />
                      <Text style={s.badgeAktifTeks}>Aktif</Text>
                    </View>
                  </View>

                  <View style={s.ringkas}>
                    <View style={s.ringkasItem}>
                      <Text style={s.ringkasAngka}>{stat.sholat}</Text>
                      <Text style={s.ringkasLabel}>Sholat tercatat</Text>
                    </View>
                    <View style={s.ringkasGaris} />
                    <View style={s.ringkasItem}>
                      <Text style={s.ringkasAngka}>{stat.favorit}</Text>
                      <Text style={s.ringkasLabel}>Doa favorit</Text>
                    </View>
                  </View>
                </>
              ) : (
                <View style={{ alignItems: 'center' }}>
                  <View style={[s.avatar, { marginBottom: 10 }]}>
                    <Ionicons name="person-outline" size={28} color={C.goldSoft} />
                  </View>
                  <Text style={s.profilNama}>Belum masuk</Text>
                  <Text style={[s.profilEmail, { textAlign: 'center', marginTop: 4 }]}>
                    Login untuk menyimpan pengaturan di cloud.
                  </Text>
                  <Pressable
                    onPress={() => router.push('/login')}
                    style={({ pressed }) => [s.tombolMasuk, pressed && { opacity: 0.85 }]}>
                    <Text style={s.tombolMasukTeks}>Login / Daftar</Text>
                    <Ionicons name="arrow-forward" size={16} color={C.deep} />
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          {/* AKUN */}
          {session && (
            <Seksi judul="AKUN">
              <Baris ikon="person-outline" judul="Nama" nilai={nama} />
              <Baris ikon="mail-outline" judul="Email" nilai={email} />
              <Baris
                ikon="swap-horizontal-outline"
               judul="Ganti akun"
                ket="Keluar lalu masuk dengan akun lain"
                 onPress={konfirmasiGanti}
                terakhir
                          />
            </Seksi>
          )}


          {/* JADWAL SHOLAT */}
          <Seksi judul="JADWAL SHOLAT">
            <Baris
              ikon="calculator-outline"
              judul="Metode perhitungan"
              ket={namaMetode}
              onPress={() => setBukaMetode(!bukaMetode)}
              terakhir={!bukaMetode}
              kanan={
                <Ionicons
                  name={bukaMetode ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={C.muted}
                />
              }
            />

            {bukaMetode &&
              CALC_METHODS.map((m, i) => {
                const aktif = settings.method === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => pilihMetode(m.id)}
                    style={({ pressed }) => [
                      s.metode,
                      aktif && s.metodeAktif,
                      i === CALC_METHODS.length - 1 && { borderBottomWidth: 0 },
                      pressed && { opacity: 0.8 },
                    ]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.metodeNama, aktif && { color: C.green }]}>{m.nama}</Text>
                      <Text style={s.metodeKet}>{m.ket}</Text>
                    </View>
                    <View style={[s.radio, aktif && s.radioAktif]}>
                      {aktif && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                    </View>
                  </Pressable>
                );
              })}
          </Seksi>

          {/* SINKRONISASI */}
          <Seksi judul="SINKRONISASI">
            <Baris
              ikon="cloud-outline"
              judul="Database Supabase"
              ket="Otomatis dikirim setiap pengaturan diubah"
              terakhir
              kanan={
                <View
                  style={[
                    s.badge,
                    { borderColor: status.warna, backgroundColor: status.warna + '1A' },
                  ]}>
                  <Text style={[s.badgeTeks, { color: status.warna }]}>{status.teks}</Text>
                </View>
              }
            />
            <View style={s.duaTombol}>
              <Pressable
                onPress={kirimKeCloud}
                disabled={sync === 'syncing'}
                style={({ pressed }) => [s.tombol, pressed && { opacity: 0.85 }]}>
                <Ionicons name="cloud-upload-outline" size={17} color="#FFFFFF" />
                <Text style={s.tombolTeks}>Kirim</Text>
              </Pressable>
              <Pressable
                onPress={ambilDariCloud}
                disabled={sync === 'syncing'}
                style={({ pressed }) => [s.tombolLuar, pressed && { opacity: 0.85 }]}>
                <Ionicons name="cloud-download-outline" size={17} color={C.green} />
                <Text style={s.tombolLuarTeks}>Ambil</Text>
              </Pressable>
            </View>
            {!!info && <Text style={s.info}>{info}</Text>}
          </Seksi>

          {/* DATA */}
          <Seksi judul="DATA">
            <Baris
              ikon="checkmark-done-outline"
              judul="Sholat tercatat"
              nilai={String(stat.sholat)}
            />
            <Baris
              ikon="heart-outline"
              judul="Doa favorit"
              nilai={String(stat.favorit)}
              terakhir
            />
          </Seksi>

          {/* TENTANG */}
          <Seksi judul="TENTANG">
            <Baris ikon="information-circle-outline" judul="Versi aplikasi" nilai={versi} />
            <View style={s.tentang}>
              <Text style={s.catatan}>
                Jadwal sholat dihitung berdasarkan koordinat lokasi dan metode yang dipilih.
                Aplikasi ini tidak menggantikan jadwal resmi otoritas keagamaan setempat, jadi
                bandingkan dengan jadwal masjid terdekat.
              </Text>
            </View>
          </Seksi>

          {/* KELUAR */}
          {session && (
            <Pressable
              onPress={konfirmasiKeluar}
              style={({ pressed }) => [s.tombolKeluar, pressed && { opacity: 0.85 }]}>
              <Ionicons name="log-out-outline" size={19} color={C.danger} />
              <Text style={s.tombolKeluarTeks}>Keluar</Text>
            </Pressable>
          )}

                  </View>

        <FooterSholaty />
      </ScrollView>
    </SafeAreaView>
  );

}


const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.deep },
  scroll: { backgroundColor: C.cream },

  /* Header */
  header: {
    backgroundColor: C.deep,
    paddingTop: SPACE.xl - 2,
    paddingBottom: 88,
    paddingHorizontal: SPACE.xl,
    alignItems: 'center',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  arab: { fontSize: 22, color: C.goldSoft, textAlign: 'center' },
  ornamen: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACE.sm + 2,
    width: '50%',
    maxWidth: 220,
  },
  garisEmas: { flex: 1, height: 1, backgroundColor: C.gold, opacity: 0.65 },
  bintang: { color: C.gold, marginHorizontal: SPACE.sm + 2, fontSize: 13 },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: C.white,
    letterSpacing: 1.5,
    marginTop: SPACE.md,
  },

  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingBottom: SPACE.xl },

  /* Profil */
  profilLuar: {
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: -62,
    padding: 2.5,
    borderRadius: RADIUS.xl,
    backgroundColor: C.gold,
    ...SHADOW.elevated,
  },
  profil: {
    backgroundColor: C.green,
    borderRadius: RADIUS.xl - 2,
    padding: SPACE.lg + 2,
  },
  profilAtas: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md + 2 },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: C.deep,
    borderWidth: 2,
    borderColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTeks: { fontSize: 26, fontWeight: '800', color: C.goldSoft },
  masukSebagai: {
    fontSize: 10.5,
    color: C.goldSoft,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  profilNama: { fontSize: 19, fontWeight: '800', color: C.white, marginTop: 2 },
  profilEmail: { fontSize: 12.5, color: C.onDarkMuted, marginTop: 2 },
  badgeAktif: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: C.goldTint,
    borderWidth: 1,
    borderColor: C.gold,
  },
  badgeAktifTeks: { fontSize: 11, fontWeight: '700', color: C.goldSoft },

  ringkas: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACE.lg + 2,
    paddingTop: SPACE.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  ringkasItem: { flex: 1, alignItems: 'center' },
  ringkasGaris: { width: 1, height: 34, backgroundColor: 'rgba(255,255,255,0.2)' },
  ringkasAngka: {
    fontSize: 26,
    fontWeight: '800',
    color: C.white,
    fontVariant: ['tabular-nums'],
  },
  ringkasLabel: { fontSize: 11.5, color: C.goldSoft, fontWeight: '600', marginTop: 2 },

  tombolMasuk: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACE.sm,
    backgroundColor: C.goldSoft,
    minHeight: 46,
    paddingVertical: SPACE.md,
    paddingHorizontal: SPACE.xl,
    borderRadius: RADIUS.sm + 2,
    marginTop: SPACE.lg,
    alignSelf: 'stretch',
  },
  tombolMasukTeks: { color: C.deep, fontWeight: '800', fontSize: 14.5 },

  /* Seksi */
  seksi: { marginHorizontal: SPACE.lg + SPACE.xs, marginTop: SPACE.xl },
  seksiJudul: {
    ...TYPE.label,
    fontWeight: '800',
    color: C.muted,
    letterSpacing: 1.5,
    marginBottom: SPACE.sm,
    marginLeft: 6,
  },
  grup: {
    backgroundColor: C.card,
    borderRadius: RADIUS.lg - 2,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    ...SHADOW.card,
  },

  /* Baris */
  baris: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    minHeight: 56,
    paddingHorizontal: SPACE.md + 2,
    paddingVertical: SPACE.md,
  },
  barisGaris: { borderBottomWidth: 1, borderBottomColor: C.border },
  ikonKotak: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barisJudul: { fontSize: 15, fontWeight: '600', color: C.text },
  barisKet: { fontSize: 12, color: C.muted, marginTop: 2, lineHeight: 17 },
  barisNilai: { fontSize: 14, color: C.muted, fontWeight: '600', maxWidth: '45%' },

  /* Metode */
  metode: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md + 1,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    backgroundColor: C.card,
  },
  metodeAktif: { backgroundColor: C.greenSoft },
  metodeNama: { fontSize: 14.5, fontWeight: '700', color: C.text },
  metodeKet: { fontSize: 12, color: C.muted, marginTop: 2, lineHeight: 17 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: C.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACE.sm,
  },
  radioAktif: { backgroundColor: C.green, borderColor: C.green },

  /* Sinkronisasi */
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.pill, borderWidth: 1 },
  badgeTeks: { fontSize: 11, fontWeight: '700' },
  duaTombol: {
    flexDirection: 'row',
    gap: SPACE.sm + 2,
    paddingHorizontal: SPACE.md + 2,
    paddingVertical: SPACE.md + 2,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  tombol: {
    flex: 1,
    flexDirection: 'row',
    gap: SPACE.sm,
    backgroundColor: C.green,
    minHeight: 46,
    paddingVertical: SPACE.md,
    borderRadius: RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tombolTeks: { color: C.white, fontWeight: '700', fontSize: 14 },
  tombolLuar: {
    flex: 1,
    flexDirection: 'row',
    gap: SPACE.sm,
    minHeight: 46,
    paddingVertical: SPACE.md,
    borderRadius: RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: C.green,
  },
  tombolLuarTeks: { color: C.green, fontWeight: '700', fontSize: 14 },
  info: {
    color: C.green,
    fontSize: 12.5,
    fontWeight: '600',
    paddingHorizontal: SPACE.lg,
    paddingBottom: SPACE.md + 2,
  },

  /* Tentang */
  tentang: { paddingHorizontal: SPACE.lg, paddingBottom: SPACE.lg },
  catatan: { color: C.muted, fontSize: 12.5, lineHeight: 19 },

  /* Keluar */
  tombolKeluar: {
    flexDirection: 'row',
    gap: SPACE.sm,
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: SPACE.xl,
    minHeight: 50,
    paddingVertical: SPACE.md + 2,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: C.danger,
    backgroundColor: C.card,
    ...SHADOW.card,
  },
  tombolKeluarTeks: { color: C.danger, fontWeight: '800', fontSize: 15 },
});