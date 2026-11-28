import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { T } from '@/constants/tema';

export default function PemandanganPagi() {
  const insets = useSafeAreaInsets();

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('dark');
      return () => setStatusBarStyle('light');
    }, [])
  );

  return (
    <View style={{ backgroundColor: T.langit, paddingTop: insets.top }}>
      <View style={s.adegan}>
        <Svg width="100%" height="100%" viewBox="0 0 280 170">
          <Rect width="280" height="170" fill={T.langit} />
          <Circle cx="140" cy="118" r="70" fill={T.matahari} />
          <Circle cx="140" cy="118" r="48" fill={T.emas} />

          {/* awan */}
          <Rect x="196" y="40" width="46" height="12" rx="6" fill={T.awan} />
          <Rect x="210" y="32" width="26" height="12" rx="6" fill={T.awan} />
          <Rect x="34" y="70" width="40" height="11" rx="5.5" fill={T.awan} />
          <Rect x="46" y="63" width="22" height="11" rx="5.5" fill={T.awan} />

          {/* kubah kecil di tepi */}
          <Path d="M0 150 V132 Q0 122 12 122 Q24 122 24 132 V150 Z" fill={T.hijau} />
          <Path d="M256 150 V132 Q256 122 268 122 Q280 122 280 132 V150 Z" fill={T.hijau} />

          {/* badan masjid */}
          <Rect x="30" y="136" width="220" height="34" fill={T.hijauTua} />

          {/* menara kiri */}
          <Rect x="40" y="96" width="8" height="40" fill={T.hijauTua} />
          <Path d="M40 96 L44 78 L48 96 Z" fill={T.hijauTua} />
          <Circle cx="44" cy="75" r="2.4" fill={T.emas} />

          {/* menara kanan */}
          <Rect x="232" y="96" width="8" height="40" fill={T.hijauTua} />
          <Path d="M232 96 L236 78 L240 96 Z" fill={T.hijauTua} />
          <Circle cx="236" cy="75" r="2.4" fill={T.emas} />

          {/* kubah utama dan bulan sabit */}
          <Path d="M96 136 Q96 98 140 98 Q184 98 184 136 Z" fill={T.hijauTua} />
          <Rect x="139.4" y="86" width="1.2" height="12" fill={T.hijauTua} />
          <Circle cx="140" cy="84" r="4" fill={T.hijauTua} />
          <Circle cx="141.6" cy="83" r="3.3" fill={T.emas} />
        </Svg>

        <View style={s.sapaan}>
          <Text style={s.kecil}>Selamat datang</Text>
          <Text style={s.besar}>Assalamu&apos;alaikum</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  adegan: { width: '100%', aspectRatio: 280 / 170 },
  sapaan: { position: 'absolute', left: 18, top: 16 },
  kecil: { fontSize: 13, color: T.teksLembut },
  besar: { fontSize: 22, fontWeight: '700', color: T.hijauTua, marginTop: 2 },
});