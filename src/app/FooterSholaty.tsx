import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { C, MAX_WIDTH, SPACE } from '@/constants/palette';

const FITUR = [
  { ikon: 'time-outline', teks: 'Tepat Waktu' },
  { ikon: 'notifications-outline', teks: 'Adzan' },
  { ikon: 'location-outline', teks: 'Sesuai Lokasi' },
] as const;

export default function FooterSholaty() {
  return (
    <View style={styles.footer}>
      <View style={styles.inner}>
        <View style={styles.ornamen}>
          <View style={styles.garis} />
          <Text style={styles.bintang}>✦ ۞ ✦</Text>
          <View style={styles.garis} />
        </View>

        <Text style={styles.arab}>
          إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا
        </Text>
        <Text style={styles.terjemah}>
          “Sesungguhnya salat itu adalah kewajiban yang waktunya telah ditentukan bagi
          orang-orang yang beriman.”
        </Text>
        <Text style={styles.sumber}>QS. An-Nisa: 103</Text>

        <View style={styles.fiturRow}>
          {FITUR.map((f) => (
            <View key={f.teks} style={styles.fitur}>
              <View style={styles.fiturIkon}>
                <Ionicons name={f.ikon} size={20} color={C.goldSoft} />
              </View>
              <Text style={styles.fiturTeks}>{f.teks}</Text>
            </View>
          ))}
        </View>

        <View style={styles.pemisah} />

        <Text style={styles.merek}>SHOLATY</Text>
        <Text style={styles.tagline}>Teman ibadahmu setiap waktu</Text>
        <Text style={styles.copy}>
          © {new Date().getFullYear()} Sholaty · Semoga hari ini penuh berkah
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: SPACE.xxl,
    backgroundColor: C.deep,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    borderTopWidth: 1.5,
    borderColor: C.gold,
    paddingTop: SPACE.xl + SPACE.sm,
    paddingBottom: SPACE.xxl + SPACE.sm,
    paddingHorizontal: SPACE.xl,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignItems: 'center',
  },
  ornamen: { flexDirection: 'row', alignItems: 'center', width: '68%', maxWidth: 320 },
  garis: { flex: 1, height: 1, backgroundColor: C.gold, opacity: 0.55 },
  bintang: { color: C.gold, marginHorizontal: SPACE.md, fontSize: 14 },
  arab: {
    fontSize: 22,
    color: C.goldSoft,
    textAlign: 'center',
    marginTop: SPACE.xl,
    lineHeight: 38,
  },
  terjemah: {
    color: C.onDarkMuted,
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 20,
    marginTop: SPACE.sm + 2,
    maxWidth: 480,
  },
  sumber: {
    color: C.gold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: SPACE.sm,
  },
  fiturRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 460,
    marginTop: SPACE.xl,
  },
  fitur: { flex: 1, alignItems: 'center' },
  fiturIkon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: C.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(197, 155, 59, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fiturTeks: {
    color: C.white,
    fontSize: 12,
    fontWeight: '600',
    marginTop: SPACE.sm,
  },
  pemisah: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginTop: SPACE.xl,
  },
  merek: {
    color: C.white,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 6,
    paddingLeft: 6,
    marginTop: SPACE.xl,
  },
  tagline: {
    color: C.goldSoft,
    fontSize: 12,
    marginTop: SPACE.xs + 2,
    letterSpacing: 0.5,
  },
  copy: {
    color: C.onDarkMuted,
    opacity: 0.78,
    fontSize: 11,
    marginTop: SPACE.md,
    textAlign: 'center',
  },
});