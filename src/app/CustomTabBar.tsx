import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Tabs } from 'expo-router';
import { router } from 'expo-router';
import { useEffect, type ComponentProps } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, MAX_WIDTH, RADIUS, SHADOW, SPACE } from '@/constants/palette';

type BottomTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

const UKURAN = 46;

const IKON: Record<string, { mati: keyof typeof Ionicons.glyphMap; hidup: keyof typeof Ionicons.glyphMap }> = {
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
  lebarAktif,
  onPress,
  onLongPress,
}: {
  fokus: boolean;
  ikon: { mati: keyof typeof Ionicons.glyphMap; hidup: keyof typeof Ionicons.glyphMap };
  label: string;
  lebarAktif: number;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const progress = useSharedValue(fokus ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(fokus ? 1 : 0, {
      damping: 16,
      stiffness: 180,
      mass: 0.8,
    });
  }, [fokus, progress]);

  const animatedPill = useAnimatedStyle(() => ({
    width: interpolate(progress.value, [0, 1], [UKURAN, lebarAktif]),
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      ['rgba(244, 230, 193, 0.08)', C.greenLight],
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      ['rgba(197, 155, 59, 0.25)', C.gold],
    ),
  }));

  const animatedLabel = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.45, 1], [0, 1]),
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => pressed && { transform: [{ scale: 0.94 }] }}
      accessibilityRole="button"
      accessibilityState={{ selected: fokus }}
      accessibilityLabel={label}
    >
      <Animated.View style={[styles.item, animatedPill]}>
        <Ionicons
          name={fokus ? ikon.hidup : ikon.mati}
          size={21}
          color={fokus ? C.white : C.goldSoft}
        />
        {fokus && (
          <Animated.Text numberOfLines={1} style={[styles.label, animatedLabel]}>
            {label}
          </Animated.Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

export default function CustomTabBar({ state, descriptors }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const lebarAktif = width < 380 ? 104 : 118;

  return (
    <View style={[styles.luar, { paddingBottom: Math.max(insets.bottom, SPACE.md) }]}>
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
              router.navigate((route.name === 'index' ? '/' : `/${route.name}`) as never);
            }
          };

          const onLongPress = () => {};

          return (
            <ItemTab
              key={route.key}
              fokus={fokus}
              ikon={ikon}
              label={label}
              lebarAktif={lebarAktif}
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
    backgroundColor: C.cream,
    paddingHorizontal: SPACE.md + 2,
    paddingTop: SPACE.sm,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  bar: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    backgroundColor: C.deep,
    borderRadius: RADIUS.xl + 2,
    borderWidth: 1,
    borderColor: 'rgba(197, 155, 59, 0.35)',
    padding: SPACE.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...SHADOW.floating,
  },
  item: {
    minWidth: UKURAN,
    height: UKURAN,
    borderRadius: UKURAN / 2,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: SPACE.md,
    gap: 6,
  },
  label: {
    color: C.white,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});