import { StyleSheet } from 'react-native';

export const warna = {
  emas: '#C9A24B',
  emasMuda: '#E8D3A0',
  langit: '#0B3D2E',
  putih: '#FFFFFF',
  error: '#FF6B6B',
};

export const gaya = StyleSheet.create({
  layar: { flex: 1, backgroundColor: warna.langit },
  isi: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  judul: { fontSize: 30, fontWeight: '800', color: warna.emas, textAlign: 'center' },
  subjudul: {
    fontSize: 14,
    color: warna.emasMuda,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 28,
  },
  label: { color: warna.emasMuda, fontSize: 13, marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(201,162,75,0.5)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: warna.putih,
    fontSize: 15,
  },
  barisPassword: { position: 'relative', justifyContent: 'center' },
  mata: { position: 'absolute', right: 14 },
  tombol: {
    backgroundColor: warna.emas,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  tombolTeks: { color: warna.langit, fontWeight: '800', fontSize: 16 },
  pesanError: { color: warna.error, marginTop: 14, textAlign: 'center' },
  pesanInfo: { color: warna.emasMuda, marginTop: 14, textAlign: 'center' },
  tautan: { color: warna.emas, fontWeight: '700' },
  barisBawah: { flexDirection: 'row', justifyContent: 'center', marginTop: 22, gap: 6 },
  teksBawah: { color: warna.emasMuda },
});