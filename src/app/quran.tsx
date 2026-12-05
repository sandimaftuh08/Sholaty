import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, MAX_WIDTH, RADIUS, SHADOW, SPACE, TYPE } from '../constants/palette';

interface SurahItem {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
}

interface AyatItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
}

interface SurahDetail extends SurahItem {
  ayat: AyatItem[];
}

export default function QuranScreen() {
  const [surahList, setSurahList] = useState<SurahItem[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<SurahDetail | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let aktif = true;
    fetch('https://equran.id/api/v2/surat')
      .then((res) => res.json())
      .then((json) => {
        if (aktif && Array.isArray(json?.data)) {
          setSurahList(json.data);
        }
      })
      .catch(() => {
        if (aktif) setError('Gagal memuat daftar surah. Periksa koneksi internet.');
      })
      .finally(() => {
        if (aktif) setLoading(false);
      });

    return () => {
      aktif = false;
    };
  }, []);

  const filteredSurah = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return surahList;
    return surahList.filter(
      (s) =>
        s.namaLatin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q) ||
        String(s.nomor) === q
    );
  }, [search, surahList]);

  async function bukaSurah(nomor: number) {
    try {
      setLoadingDetail(true);
      setError('');
      const res = await fetch(`https://equran.id/api/v2/surat/${nomor}`);
      const json = await res.json();
      if (json?.data) {
        setSelectedSurah(json.data);
      }
    } catch {
      setError('Gagal memuat ayat surah.');
    } finally {
      setLoadingDetail(false);
    }
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            if (selectedSurah) {
              setSelectedSurah(null);
            } else {
              router.back();
            }
          }}
        >
          <Ionicons name="arrow-back" size={20} color={C.goldSoft} />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>
            {selectedSurah ? selectedSurah.namaLatin : 'Al-Qur’an Digital'}
          </Text>
          <Text style={styles.headerSub}>
            {selectedSurah
              ? `${selectedSurah.arti} • ${selectedSurah.jumlahAyat} Ayat`
              : '114 Surah • Terjemahan Indonesia'}
          </Text>
        </View>

        <View style={styles.headerBadge}>
          <Ionicons name="book" size={18} color={C.goldSoft} />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={C.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {loading || loadingDetail ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={C.green} />
              <Text style={styles.loadingText}>
                {loadingDetail ? 'Membuka surah...' : 'Memuat daftar surah...'}
              </Text>
            </View>
          ) : selectedSurah ? (
            <View style={styles.ayatList}>
              <View style={styles.bismillahCard}>
                <Text style={styles.bismillahArab}>
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </Text>
                <Text style={styles.bismillahInfo}>
                  {selectedSurah.tempatTurun} • {selectedSurah.jumlahAyat} Ayat
                </Text>
              </View>

              {selectedSurah.ayat.map((ayat) => (
                <View key={ayat.nomorAyat} style={styles.ayatCard}>
                  <View style={styles.ayatTopRow}>
                    <View style={styles.ayatNumBadge}>
                      <Text style={styles.ayatNumText}>{ayat.nomorAyat}</Text>
                    </View>
                  </View>
                 <Text style={styles.ayatArab}>{ayat.teksArab}</Text>
                  <View style={styles.ayatDivider} />
                  <Text style={styles.ayatLatin}>{ayat.teksLatin}</Text>
                  <Text style={styles.ayatIndo}>{ayat.teksIndonesia}</Text>
                </View>
              ))}
            </View>
          ) : (
            <>
              <View style={styles.searchWrap}>
                <Ionicons name="search-outline" size={18} color={C.muted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Cari nama surah atau nomor..."
                  placeholderTextColor={C.placeholder}
                  value={search}
                  onChangeText={setSearch}
                />
                {search.length > 0 && (
                  <TouchableOpacity onPress={() => setSearch('')}>
                    <Ionicons name="close-circle" size={18} color={C.muted} />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.surahList}>
                {filteredSurah.map((surah) => (
                  <TouchableOpacity
                    key={surah.nomor}
                    style={styles.surahCard}
                    onPress={() => bukaSurah(surah.nomor)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.surahNumBox}>
                      <Text style={styles.surahNum}>{surah.nomor}</Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.surahName}>{surah.namaLatin}</Text>
                      <Text style={styles.surahMeta}>
                        {surah.arti} • {surah.jumlahAyat} Ayat
                      </Text>
                    </View>

                    <Text style={styles.surahArab}>{surah.nama}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: C.deep,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 162, 74, 0.25)',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...TYPE.h3,
    color: C.white,
  },
  headerSub: {
    ...TYPE.caption,
    color: C.goldSoft,
    marginTop: 1,
  },
  headerBadge: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: C.goldTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
    backgroundColor: C.cream,
  },
  scrollContent: {
    paddingVertical: SPACE.lg,
    paddingHorizontal: SPACE.lg,
  },
  inner: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACE.md,
    minHeight: 48,
    marginBottom: SPACE.lg,
    ...SHADOW.card,
  },
  searchInput: {
    flex: 1,
    color: C.text,
    fontSize: 14.5,
    paddingVertical: SPACE.sm,
  },
  surahList: {
    gap: SPACE.sm + 2,
  },
  surahCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: C.card,
    padding: SPACE.md + 2,
    borderRadius: RADIUS.md + 2,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW.card,
  },
  surahNumBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surahNum: {
    color: C.green,
    fontWeight: '800',
    fontSize: 14,
  },
  surahName: {
    ...TYPE.h3,
    color: C.text,
  },
  surahMeta: {
    ...TYPE.caption,
    color: C.muted,
    marginTop: 2,
  },
  surahArab: {
    fontSize: 20,
    color: C.green,
    fontWeight: '700',
  },
  bismillahCard: {
    backgroundColor: C.green,
    padding: SPACE.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: C.gold,
    alignItems: 'center',
    marginBottom: SPACE.md,
    ...SHADOW.elevated,
  },
  bismillahArab: {
    fontSize: 24,
    color: C.white,
    lineHeight: 40,
  },
  bismillahInfo: {
    ...TYPE.caption,
    color: C.goldSoft,
    marginTop: SPACE.xs,
  },
  ayatList: {
    gap: SPACE.md,
  },
  ayatCard: {
    backgroundColor: C.card,
    padding: SPACE.lg + 2,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: C.border,
    ...SHADOW.card,
  },
  ayatTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACE.sm,
  },
  ayatNumBadge: {
    paddingHorizontal: SPACE.md,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: C.greenSoft,
  },
  ayatNumText: {
    color: C.green,
    fontWeight: '800',
    fontSize: 12,
  },
  ayatArab: {
    fontSize: 29,
    lineHeight: 56,
    fontWeight: '400',
    color: C.deep,
    textAlign: 'right',
    letterSpacing: 0.4,
    marginBottom: SPACE.md,
  },
  ayatDivider: {
    height: 1,
    backgroundColor: C.border,
    marginBottom: SPACE.md,
  },
  ayatLatin: {
    fontSize: 14,
    color: C.green,
    fontWeight: '600',
    marginBottom: SPACE.xs + 2,
    lineHeight: 22,
  },
  ayatIndo: {
    fontSize: 15,
    color: C.text,
    lineHeight: 24,
  },
  loadingWrap: {
    paddingVertical: SPACE.xl * 2,
    alignItems: 'center',
    gap: SPACE.md,
  },
  loadingText: {
    ...TYPE.caption,
    color: C.muted,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    padding: SPACE.md,
    borderRadius: RADIUS.sm,
    backgroundColor: C.dangerSoft,
    marginBottom: SPACE.md,
  },
  errorText: {
    flex: 1,
    color: C.danger,
    ...TYPE.caption,
  },
});