// Gaya yang dipakai bersama oleh semua tab.

import { StyleSheet } from 'react-native';

import { C } from '@/constants/palette';

export const g = StyleSheet.create({
  judulBagian: {
    fontSize: 16,
    fontWeight: '700',
    color: C.text,
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 14,
  },
  barisJudulBagian: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 24,
  },
  totalMinggu: { fontSize: 14, fontWeight: '800', color: C.green, marginTop: 10 },

  baris: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
  },
  barisSelesai: { backgroundColor: C.greenSoft, borderColor: C.gold, borderWidth: 1.5 },
  barisSedang: { borderColor: C.green, borderWidth: 1.5 },
  barisGagal: { opacity: 0.7, borderStyle: 'dashed' },
  lingkaran: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  rowWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nama: { fontSize: 16, fontWeight: '700', color: C.text, flexShrink: 1 },
  arabKecil: { fontSize: 14, color: C.muted, marginTop: 1 },
  waktuTeks: { fontSize: 12, color: C.green, fontWeight: '700', marginTop: 3 },
  ket: { fontSize: 11, color: C.muted, marginTop: 2 },

  centang: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  centangAktif: { backgroundColor: C.green, borderColor: C.green },
  centangTeks: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },

  kartu: {
    backgroundColor: C.card,
    marginHorizontal: 20,
    marginTop: 14,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
  },
  judulKartu: { fontSize: 16, fontWeight: '700', color: C.text },
  catatan: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 12 },

  tombol: {
    backgroundColor: C.green,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  tombolTeks: { color: '#FFFFFF', fontWeight: '700', letterSpacing: 0.5 },

  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  chipAktif: { backgroundColor: C.green, borderColor: C.green },
  chipTeks: { fontSize: 12, fontWeight: '700', color: C.text },
  chipTeksAktif: { color: '#FFFFFF' },

  kosong: {
    marginHorizontal: 20,
    padding: 26,
    borderRadius: 22,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  kosongIcon: { fontSize: 34, marginBottom: 8 },
  kosongTeks: { color: C.muted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
});