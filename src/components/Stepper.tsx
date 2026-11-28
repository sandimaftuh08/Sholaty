import { Pressable, StyleSheet, Text, View } from 'react-native';

import { C } from '@/constants/palette';
import { fm } from '@/services/prayerTimes';

type Props = {
  label: string;
  value: number; // menit sejak 00:00
  onChange: (v: number) => void;
};

export default function Stepper({ label, value, onChange }: Props) {
  const ubah = (d: number) => onChange(Math.min(1439, Math.max(0, value + d)));

  return (
    <View style={s.stepper}>
      <Text style={s.label}>{label}</Text>
      <View style={s.row}>
        <Pressable onPress={() => ubah(-15)} style={s.btn}>
          <Text style={s.btnTeks}>−</Text>
        </Pressable>
        <Text style={s.nilai}>{fm(value)}</Text>
        <Pressable onPress={() => ubah(15)} style={s.btn}>
          <Text style={s.btnTeks}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  stepper: { flex: 1, alignItems: 'center' },
  label: { fontSize: 12, color: C.muted, fontWeight: '700', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  btn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnTeks: { fontSize: 20, fontWeight: '800', color: C.green, marginTop: -2 },
  nilai: { fontSize: 22, fontWeight: '800', color: C.text, minWidth: 62, textAlign: 'center' },
});