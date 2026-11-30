import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Tabs } from 'expo-router';
import { router } from 'expo-router';
import { useEffect, useRef, type ComponentProps } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type BottomTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];
const WARNA = {
  bar: '#0F4A33',
  aktif: '#1E8A5A',
    putih: '#FAF6EC',
  latar: '#FAF6EC',
  emas: '#C9A24B',
  emasMuda: '#E8D3A0',
};

const UKURAN = 46;
const LEBAR_AKTIF = 124;

const IKON: Record<string, { mati: string; hidup: string }> = {
  index: { mati: 'home-outline', hidup: 'home' },
  qibla: { mati: 'compass-outline', hidup: 'compass' },
  dhikr: { mati: 'sparkles-outline', hidup: 'sparkles' },
  jadwal: { mati: 'time-outline', hidup: 'time' },
  settings: { mati: 'settings-outline', hidup: 'settings' },
};

function ItemTab({
  fokus,
  ikon,
  label,
  onPress,
  onLongPress,
}: {
  fokus: boolean;
  ikon: { mati: string; hidup: string };
  label: string;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const p = useRef(new Animated.Value(fokus ? 1 : 0)).current;
  const skala = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(p, {
      toValue: fokus ? 1 : 0,
      friction: 7,
      tension: 90,
      useNativeDriver: false,
    }).start();
  }, [fokus, p]);

  const lebar = p.interpolate({
    inputRange: [0, 1],
    outputRange: [UKURAN, LEBAR_AKTIF],
  });
  const latar = p.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(201,162,75,0.15)', 'rgba(30,138,90,1)'],
  });
  const opasitasLabel = p.interpolate({
    inputRange: [0.5, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const tekan = (nilai: number) =>
    Animated.spring(skala, {
      toValue: nilai,
      friction: 6,
      tension: 200,
      useNativeDriver: true,
    }).start();

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => tekan(0.9)}
      onPressOut={() => tekan(1)}
      accessibilityRole="button"
      accessibilityState={{ selected: fokus }}
      accessibilityLabel={label}
    >
      <Animated.View style={{ transform: [{ scale: skala }] }}>
        <Animated.View style={[styles.item, { width: lebar, backgroundColor: latar }]}>
          <Ionicons
            name={(fokus ? ikon.hidup : ikon.mati) as any}
            size={22}
            color={fokus ? WARNA.putih : WARNA.emasMuda}
          />
          <Animated.Text
            numberOfLines={1}
            style={[styles.label, { opacity: opasitasLabel }]}
          >
            {label}
          </Animated.Text>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

export default function CustomTabBar({ state, descriptors }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.luar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const ikon = IKON[route.name];
          if (!ikon) return null;

          const { options } = descriptors[route.key];
          const fokus = state.index === index;
          const label =
            typeof options.title === 'string' ? options.title : route.name;

                   const onPress = () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            if (!fokus) {
              router.navigate((route.name === 'index' ? '/' : `/${route.name}`) as any);
            }
          };

          const onLongPress = () => {};

          return (
            <ItemTab
              key={route.key}
              fokus={fokus}
              ikon={ikon}
              label={label}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  luar: {
    backgroundColor: WARNA.latar,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  bar: {
    backgroundColor: WARNA.bar,
    borderRadius: 30,
    padding: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  item: {
    height: UKURAN,
    borderRadius: UKURAN / 2,
    borderWidth: 1,
    borderColor: WARNA.emas,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 11,
    gap: 7,
  },
  label: {
    color: WARNA.putih,
    fontSize: 12,
    fontWeight: '700',
  },
});