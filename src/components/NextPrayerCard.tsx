import { StyleSheet, Text, View } from 'react-native';

import { C } from '@/constants/palette';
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
        <Text style={s.sisa}>{sisaTeks} lagi</Text>
        {perkiraan && <Text style={s.perkiraan}>* waktu perkiraan (offline)</Text>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  luar: {
    marginHorizontal: 20,
    marginTop: -76,
    padding: 3,
    borderRadius: 30,
    backgroundColor: C.gold,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  dalam: {
    backgroundColor: C.green,
    paddingVertical: 24,
    paddingHorizontal: 22,
    borderRadius: 27,
    alignItems: 'center',
  },
  label: { color: C.goldSoft, fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  nama: { fontSize: 34, fontWeight: '800', color: '#FFFFFF', marginTop: 6 },
  jam: { fontSize: 48, fontWeight: '800', color: C.goldSoft, marginTop: 2 },
  sisa: { color: '#FFFFFF', fontWeight: '600', marginTop: 4, fontSize: 14, opacity: 0.9 },
  perkiraan: { color: C.goldSoft, fontSize: 11, marginTop: 8 },
});