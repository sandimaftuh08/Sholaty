import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { T } from '@/constants/tema';

type Props = {
  ikon: keyof typeof Ionicons.glyphMap;
  nilai: string;
  onUbah: (v: string) => void;
  placeholder: string;
  rahasia?: boolean;
  onKirim?: () => void;
};

export default function KolomIsian({
  ikon,
  nilai,
  onUbah,
  placeholder,
  rahasia,
  onKirim,
}: Props) {
  const [tampil, setTampil] = useState(false);

  return (
    <View style={s.baris}>
      <Ionicons name={ikon} size={20} color={T.hijau} />
      <TextInput
        style={s.input}
        value={nilai}
        onChangeText={onUbah}
        placeholder={placeholder}
        placeholderTextColor={T.placeholder}
        secureTextEntry={!!rahasia && !tampil}
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={onKirim}
        returnKeyType={onKirim ? 'go' : 'next'}
        accessibilityLabel={placeholder}
      />
      {rahasia && (
        <TouchableOpacity onPress={() => setTampil(!tampil)} hitSlop={10}>
          <Ionicons
            name={tampil ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={T.teksLembut}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  baris: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    paddingHorizontal: 14,
    backgroundColor: T.krem,
    borderRadius: 14,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: T.teks,
    paddingVertical: 12,
  },
});