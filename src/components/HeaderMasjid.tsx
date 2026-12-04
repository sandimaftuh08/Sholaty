import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';

import { C, MAX_WIDTH, RADIUS, SPACE } from '@/constants/palette';

// Bayangan netral tipis (bukan hijau) agar video tetap jernih
const BAYANGAN_ATAS = 0.14;

/* Video yang sama dengan halaman Jadwal, dan foto cadangan selagi video dimuat */
const VIDEO_HEADER = require('../../assets/videos/masjid3.mp4');
const FOTO_HEADER = require('../../assets/images/masjid_header.jpg');

type Props = { tanggal: string };

export default function HeaderMasjid({ tanggal }: Props) {
  /* video berulang terus, tanpa suara */
  const player = useVideoPlayer(VIDEO_HEADER, (p) => {
    p.loop = true;
    p.muted = true;
    p.playbackRate = 3;
    p.timeUpdateEventInterval = 0.1; // cek posisi video tiap 0,1 detik

    // lompat ke awal sebelum video benar-benar habis, jadi tanpa jeda
    p.addListener('timeUpdate', ({ currentTime }) => {
      if (p.duration > 0 && currentTime >= p.duration - 0.4) {
        p.currentTime = 0;
      }
    });

    p.play();
  });

  return (
    <ImageBackground
      source={FOTO_HEADER}
      resizeMode="cover"
      style={styles.header}
      imageStyle={{ objectPosition: 'center 75%' } as object}
    >
      {/* 0. video asli, tanpa filter warna */}
      <VideoView
        player={player}
        style={styles.video}
        contentFit="cover"
        nativeControls={false}
        pointerEvents="none"
      />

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
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
});