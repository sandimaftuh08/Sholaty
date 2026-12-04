import { StyleSheet, Text, View } from 'react-native';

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
    <View style={s.luar}>
      <View style={s.dalam}>
        <Text style={s.label}>SHOLAT FARDHU BERIKUTNYA</Text>
        <Text style={s.nama}>{nama}</Text>
        <Text style={s.jam}>{fm(waktu)}</Text>
        <View style={s.sisaPil}>
          <View style={s.sisaDot} />
          <Text style={s.sisa}>{sisaTeks} lagi</Text>
        </View>
        {perkiraan && <Text style={s.perkiraan}>* waktu perkiraan (offline)</Text>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  luar: {
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginTop: -68,
    padding: 2.5,
    borderRadius: RADIUS.xl,
    backgroundColor: C.gold,
    ...SHADOW.elevated,
  },
  dalam: {
    backgroundColor: C.green,
    paddingVertical: SPACE.xl,
    paddingHorizontal: SPACE.xl,
    borderRadius: RADIUS.xl - 2,
    alignItems: 'center',
  },
  label: {
    ...TYPE.label,
    color: C.goldSoft,
    letterSpacing: 1.8,
  },
  nama: {
    fontSize: 32,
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
    backgroundColor: 'rgba(7,46,34,0.38)',
    borderWidth: 1,
    borderColor: 'rgba(244,230,193,0.35)',
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.xs + 2,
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