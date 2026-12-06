import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { C, RADIUS, SHADOW, SPACE, TYPE } from '@/constants/palette';
import { fm } from '@/services/prayerTimes';

type Props = {
  nama: string;
  waktu: number;
  sisaTeks: string;
  perkiraan: boolean;
};

export default function NextPrayerCard({ nama, waktu, sisaTeks, perkiraan }: Props) {
  return (
    <Animated.View entering={FadeInDown.duration(360)} style={s.luar}>
      <View style={s.dalam}>
        <View style={s.aksenAtas} />
        <Text style={s.label}>SHOLAT FARDHU BERIKUTNYA</Text>
        <Text style={s.nama}>{nama}</Text>
        <Text style={s.jam}>{fm(waktu)}</Text>
        <View style={s.sisaPil}>
          <View style={s.sisaDot} />
          <Text style={s.sisa}>{sisaTeks} lagi</Text>
        </View>
        {perkiraan && <Text style={s.perkiraan}>* waktu perkiraan (offline)</Text>}
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  luar: {
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: -56,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.55)',
    backgroundColor: C.deep,
    overflow: 'hidden',
    ...SHADOW.elevated,
  },
  dalam: {
    backgroundColor: C.deepAlt,
    paddingTop: SPACE.lg + 4,
    paddingBottom: SPACE.lg + 2,
    paddingHorizontal: SPACE.xl,
    borderRadius: RADIUS.xl - 1,
    alignItems: 'center',
  },
  aksenAtas: {
    position: 'absolute',
    top: 0,
    left: '28%',
    right: '28%',
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: C.gold,
  },
  label: {
    ...TYPE.label,
    color: C.goldSoft,
    letterSpacing: 1.8,
  },
  nama: {
    fontSize: 30,
    fontWeight: '800',
    color: C.white,
    marginTop: SPACE.xs + 2,
  },
  jam: {
    fontSize: 48,
    fontWeight: '800',
    color: C.goldSoft,
    marginTop: 2,
    letterSpacing: 1.5,
    fontVariant: ['tabular-nums'],
  },
  sisaPil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: 'rgba(201, 162, 74, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.35)',
    paddingHorizontal: SPACE.lg,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    marginTop: SPACE.sm,
  },
  sisaDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#4EE198',
  },
  sisa: {
    color: C.white,
    fontWeight: '700',
    fontSize: 13,
  },
  perkiraan: {
    color: C.goldSoft,
    fontSize: 11,
    marginTop: SPACE.sm + 2,
    opacity: 0.9,
  },
});