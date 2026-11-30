import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

const WARNA = {
  hijauTua: '#0B3D2E',
  emas: '#C9A24B',
  emasMuda: '#E8D3A0',
  putih: '#FFFFFF',
};

const FITUR = [
  { ikon: 'time-outline', teks: 'Tepat Waktu' },
  { ikon: 'notifications-outline', teks: 'Adzan' },
  { ikon: 'location-outline', teks: 'Sesuai Lokasi' },
] as const;

export default function FooterSholaty() {
  return (
    <View style={styles.footer}>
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
              <Ionicons name={f.ikon} size={20} color={WARNA.emasMuda} />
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
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: 36,
    backgroundColor: WARNA.hijauTua,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    borderTopWidth: 2,
    borderColor: WARNA.emas,
    paddingTop: 30,
    paddingBottom: 40,
    paddingHorizontal: 26,
    alignItems: 'center',
  },
  ornamen: { flexDirection: 'row', alignItems: 'center', width: '70%' },
  garis: { flex: 1, height: 1, backgroundColor: WARNA.emas, opacity: 0.6 },
  bintang: { color: WARNA.emas, marginHorizontal: 10, fontSize: 14 },
  arab: {
    fontSize: 22,
    color: WARNA.emasMuda,
    textAlign: 'center',
    marginTop: 22,
    lineHeight: 38,
  },
  terjemah: {
    color: '#BFD6CB',
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 20,
    marginTop: 10,
  },
  sumber: {
    color: WARNA.emas,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 8,
  },
  fiturRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 26,
  },
  fitur: { flex: 1, alignItems: 'center' },
  fiturIkon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(201,162,75,0.15)',
    borderWidth: 1,
    borderColor: WARNA.emas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fiturTeks: {
    color: WARNA.putih,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 8,
  },
  pemisah: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
    marginTop: 26,
  },
  merek: {
    color: WARNA.putih,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 6,
    marginTop: 22,
  },
  tagline: {
    color: WARNA.emasMuda,
    fontSize: 12,
    marginTop: 6,
    letterSpacing: 0.5,
  },
  copy: {
    color: '#7F9F90',
    fontSize: 10,
    marginTop: 14,
    textAlign: 'center',
  },
});