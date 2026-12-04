import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { C, RADIUS } from '../constants/palette';
import { buatHtmlPeta } from '../services/mapHtml';

type Props = { latitude: number; longitude: number };

// Versi Android / iOS (Expo Go)
export default function QiblaMap({ latitude, longitude }: Props) {
  const html = useMemo(() => buatHtmlPeta(latitude, longitude), [latitude, longitude]);

  return (
    <View style={styles.wrap}>
      <WebView
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://localhost' }}
        style={{ flex: 1, backgroundColor: C.greenSoft }}
        javaScriptEnabled
        domStorageEnabled
        nestedScrollEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 300,
    borderRadius: RADIUS.md + 2,
    overflow: 'hidden',
    backgroundColor: C.greenSoft,
    borderWidth: 1,
    borderColor: C.border,
  },
});