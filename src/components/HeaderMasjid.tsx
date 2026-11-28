import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';

const EMAS = '#C9A24B';
const EMAS_MUDA = '#E8D3A0';
const LANGIT = '#0B3D2E';

// Bayangan netral tipis (bukan hijau) agar video tetap jernih
const BAYANGAN_ATAS = 0.12;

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
      imageStyle={{ objectPosition: 'center 75%' } as any}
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
        <View style={[styles.pita, { opacity: 0.1 }]} />
        <View style={[styles.pita, { opacity: 0.2 }]} />
        <View style={[styles.pita, { opacity: 0.32 }]} />
        <View style={[styles.pita, { opacity: 0.46 }]} />
        <View style={[styles.pita, { opacity: 0.6 }]} />
      </View>

      {/* bingkai emas ganda, tipis dan elegan */}
      <View style={styles.bingkaiLuar} pointerEvents="none" />
      <View style={styles.bingkaiDalam} pointerEvents="none" />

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
          <Ionicons name="calendar-outline" size={14} color={EMAS_MUDA} />
          <Text style={styles.pilTanggalTeks}>{tanggal}</Text>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: LANGIT,
    paddingTop: 64,
    paddingBottom: 120,
    minHeight: 420,
    overflow: 'hidden',
    justifyContent: 'center',
    borderBottomLeftRadius: 44,
    borderBottomRightRadius: 44,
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
  backgroundColor: '#1B6B4E',
  opacity: 0.08,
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
    height: '70%',
  },
  pita: {
    flex: 1,
    backgroundColor: '#000000',
  },
  bingkaiLuar: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    bottom: 100,
    borderWidth: 1,
    borderColor: 'rgba(232,211,160,0.6)',
    borderRadius: 26,
  },
  bingkaiDalam: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    bottom: 106,
    borderWidth: 0.5,
    borderColor: 'rgba(232,211,160,0.35)',
    borderRadius: 21,
  },
  teks: {
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  bismillah: {
    fontSize: 22,
    color: EMAS_MUDA,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  ornamenBaris: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    width: '46%',
  },
  garisEmas: {
    flex: 1,
    height: 1,
    backgroundColor: EMAS,
    opacity: 0.9,
  },
  ornamen: {
    color: EMAS,
    marginHorizontal: 12,
    fontSize: 14,
  },
  logo: {
    fontSize: 38,
    fontWeight: '300',
    color: '#FFFFFF',
    letterSpacing: 12,
    marginTop: 18,
    paddingLeft: 12, // menyeimbangkan letterSpacing agar tetap di tengah
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  sapaan: {
    fontSize: 14,
    color: EMAS_MUDA,
    marginTop: 12,
    fontWeight: '500',
    letterSpacing: 1.5,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  pilTanggal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(201,162,75,0.6)',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  pilTanggalTeks: {
    color: EMAS_MUDA,
    fontSize: 12,
    letterSpacing: 1,
  },
});