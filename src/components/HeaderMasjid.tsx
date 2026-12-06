import { Ionicons } from '@expo/vector-icons';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';

import { C, MAX_WIDTH, RADIUS, SPACE } from '@/constants/palette';

// Bayangan netral tipis (bukan hijau) agar foto tetap jernih
const BAYANGAN_ATAS = 0.14;

/* Foto header masjid */
const FOTO_HEADER = require('../../assets/images/quran.jpg');

// kartu = true hanya dikirim oleh web layar lebar (desktop)
type Props = { tanggal: string; kartu?: boolean; tinggi?: number };

/* Header khusus web desktop: foto penuh selebar layar, jernih dan elegan */
function HeaderLebar({ tanggal, tinggi }: { tanggal: string; tinggi?: number }) {
  return (
    <ImageBackground
      source={FOTO_HEADER}
      resizeMode="cover"
            style={[
        styles.lebar,
        tinggi
          ? {
              height: tinggi,
              minHeight: tinggi,
              paddingBottom: 0,
              justifyContent: 'flex-start' as const,
            }
          : null,
      ]}
      imageStyle={{ objectPosition: 'center 70%' } as object}
    >
      <View style={styles.lebarGradasi} pointerEvents="none" />

      <View style={styles.lebarTeks}>
        <Text style={styles.lebarBismillah}>بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ</Text>

        <View style={styles.ornamenBaris}>
          <View style={styles.garisEmas} />
          <Text style={styles.ornamen}>✦</Text>
          <View style={styles.garisEmas} />
        </View>

        <Text style={styles.lebarLogo}>SHOLATY</Text>
        <Text style={styles.lebarSapaan}>Assalamu&apos;alaikum, yuk jaga sholat</Text>

        <View style={styles.pilTanggal}>
          <Ionicons name="calendar-outline" size={14} color={C.goldSoft} />
          <Text style={styles.pilTanggalTeks}>{tanggal}</Text>
        </View>
      </View>
    </ImageBackground>
  );
}
export default function HeaderMasjid({ tanggal, kartu, tinggi }: Props) {
    if (kartu) return <HeaderLebar tanggal={tanggal} tinggi={tinggi} />;

  return (
    <ImageBackground
      source={FOTO_HEADER}
      resizeMode="cover"
      style={styles.header}
      imageStyle={{ objectPosition: 'center 75%' } as object}
    >
      {/* semburat hijau tipis */}
      <View style={styles.warnaHijau} pointerEvents="none" />

      {/* 1. bayangan tipis merata (netral) */}
      <View style={styles.bayanganAtas} pointerEvents="none" />

      {/* 2. gradasi gelap lembut di bagian bawah (tempat tulisan) */}
      <View style={styles.gradasi} pointerEvents="none">
        <View style={[styles.pita, { opacity: 0.12 }]} />
        <View style={[styles.pita, { opacity: 0.22 }]} />
        <View style={[styles.pita, { opacity: 0.34 }]} />
        <View style={[styles.pita, { opacity: 0.48 }]} />
        <View style={[styles.pita, { opacity: 0.64 }]} />
      </View>

      {/* bingkai emas ganda, tipis dan elegan */}
      <View style={styles.bingkaiWrap} pointerEvents="none">
        <View style={styles.bingkaiLuar} />
        <View style={styles.bingkaiDalam} />
      </View>

      <View style={styles.teks}>
        <Text style={styles.bismillah}>بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ</Text>

        <View style={styles.ornamenBaris}>
          <View style={styles.garisEmas} />
          <Text style={styles.ornamen}>✦</Text>
          <View style={styles.garisEmas} />
        </View>

        <Text style={styles.logo}>SHOLATY</Text>
        <Text style={styles.sapaan}>Assalamu&apos;alaikum, yuk jaga sholat</Text>

        <View style={styles.pilTanggal}>
          <Ionicons name="calendar-outline" size={14} color={C.goldSoft} />
          <Text style={styles.pilTanggalTeks}>{tanggal}</Text>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: C.deep,
    paddingTop: 34,
    paddingBottom: 78,
    minHeight: 280,
    overflow: 'hidden',
    justifyContent: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  warnaHijau: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.deep,
    opacity: 0.24,
  },
  bayanganAtas: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: `rgba(0,0,0,${BAYANGAN_ATAS})`,
  },
  gradasi: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '76%',
  },
  pita: {
    flex: 1,
    backgroundColor: '#041A12',
  },
  bingkaiWrap: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    bottom: 66,
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    width: '100%',
  },
  bingkaiLuar: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    bottom: 0,
    borderWidth: 1,
    borderColor: 'rgba(245,231,196,0.38)',
    borderRadius: RADIUS.lg,
  },
  bingkaiDalam: {
    position: 'absolute',
    top: 6,
    left: 20,
    right: 20,
    bottom: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(245,231,196,0.2)',
    borderRadius: RADIUS.md + 2,
  },
  teks: {
    alignItems: 'center',
    paddingHorizontal: SPACE.xl,
    maxWidth: MAX_WIDTH,
    width: '100%',
    alignSelf: 'center',
  },
  bismillah: {
    fontSize: 20,
    color: C.goldSoft,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  ornamenBaris: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACE.sm + 2,
    width: '40%',
    maxWidth: 200,
  },
  garisEmas: {
    flex: 1,
    height: 1,
    backgroundColor: C.gold,
    opacity: 0.75,
  },
  ornamen: {
    color: C.gold,
    marginHorizontal: SPACE.sm + 2,
    fontSize: 13,
  },
  logo: {
    fontSize: 32,
    fontWeight: '300',
    color: C.white,
    letterSpacing: 11,
    marginTop: SPACE.md,
    paddingLeft: 11,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  sapaan: {
    fontSize: 13.5,
    color: C.goldSoft,
    marginTop: SPACE.sm + 2,
    fontWeight: '500',
    letterSpacing: 1,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  pilTanggal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    marginTop: SPACE.md + 2,
    paddingHorizontal: SPACE.lg,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(201,162,74,0.45)',
    backgroundColor: 'rgba(7,41,30,0.68)',
  },
  pilTanggalTeks: {
    color: C.goldSoft,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },

  /* Header web desktop (hanya dipakai saat kartu = true) */
  lebar: {
    width: '100%',
    minHeight: 400,
    backgroundColor: C.deep,
    paddingTop: 52,
    paddingBottom: 124,
    overflow: 'hidden',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201,162,74,0.6)',
  },
  lebarGradasi: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(4,26,18,0.12)',
    // CSS khusus web: gradasi halus + pinggiran gelap tipis agar foto tetap terlihat
    ...({
      backgroundImage:
        'linear-gradient(to bottom, rgba(4,26,18,0.5) 0%, rgba(4,26,18,0.05) 32%, rgba(4,26,18,0.12) 60%, rgba(4,26,18,0.85) 100%), radial-gradient(ellipse at center, rgba(4,26,18,0) 45%, rgba(4,26,18,0.5) 100%)',
    } as object),
  },
  lebarTeks: {
    alignItems: 'center',
    paddingHorizontal: SPACE.xl,
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
  },
  lebarBismillah: {
    fontSize: 28,
    color: C.goldSoft,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  lebarLogo: {
    fontSize: 46,
    fontWeight: '300',
    color: C.white,
    letterSpacing: 18,
    marginTop: SPACE.lg,
    paddingLeft: 18,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 16,
  },
  lebarSapaan: {
    fontSize: 15,
    color: C.goldSoft,
    marginTop: SPACE.md,
    fontWeight: '500',
    letterSpacing: 1.5,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
});