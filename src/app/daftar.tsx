import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from 'react-native';
import { gaya, warna } from '../components/authStyles';
import { supabase } from '../lib/supabase';

export default function DaftarScreen() {
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [tampilPassword, setTampilPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const daftar = async () => {
    setError('');
    setInfo('');

    if (!nama.trim() || !email.trim() || !password) {
      setError('Semua kolom wajib diisi.');
      return;
    }
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== konfirmasi) {
      setError('Konfirmasi kata sandi tidak sama.');
      return;
    }

    setLoading(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { nama: nama.trim() } },
    });
    setLoading(false);

    if (err) {
      if (err.message.toLowerCase().includes('already registered')) {
        setError('Email ini sudah terdaftar. Silakan masuk.');
      } else {
        setError(err.message);
      }
      return;
    }

    // Jika konfirmasi email aktif di Supabase, session masih null
    if (!data.session) {
      setInfo('Pendaftaran berhasil. Cek email Anda untuk konfirmasi, lalu masuk.');
    }
    // Jika konfirmasi email nonaktif, AuthGate otomatis memindahkan ke halaman utama
  };

  return (
    <KeyboardAvoidingView
      style={gaya.layar}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
        <View style={gaya.kartu}>
          <View style={gaya.ornamenBaris}>
            <View style={gaya.ornamenGaris} />
            <Text style={gaya.ornamenSimbol}>✦ ۞ ✦</Text>
            <View style={gaya.ornamenGaris} />
          </View>

          <Text style={gaya.judul}>Buat Akun</Text>
          <Text style={gaya.subjudul}>Daftar untuk mulai menggunakan Sholaty</Text>

          <Text style={gaya.label}>Nama</Text>
          <TextInput
            style={gaya.input}
            value={nama}
            onChangeText={setNama}
            placeholder="Nama lengkap"
            placeholderTextColor="rgba(244,230,193,0.45)"
          />

          <Text style={gaya.label}>Email</Text>
          <TextInput
            style={gaya.input}
            value={email}
            onChangeText={setEmail}
            placeholder="nama@email.com"
            placeholderTextColor="rgba(244,230,193,0.45)"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />

          <Text style={gaya.label}>Kata sandi</Text>
          <View style={gaya.barisPassword}>
            <TextInput
              style={[gaya.input, { paddingRight: 50 }]}
              value={password}
              onChangeText={setPassword}
              placeholder="Minimal 6 karakter"
              placeholderTextColor="rgba(244,230,193,0.45)"
              secureTextEntry={!tampilPassword}
              autoCapitalize="none"
            />
            <Pressable style={gaya.mata} onPress={() => setTampilPassword((v) => !v)}>
              <Ionicons
                name={tampilPassword ? 'eye-off' : 'eye'}
                size={20}
                color={warna.emasMuda}
              />
            </Pressable>
          </View>

          <Text style={gaya.label}>Ulangi kata sandi</Text>
          <TextInput
            style={gaya.input}
            value={konfirmasi}
            onChangeText={setKonfirmasi}
            placeholder="Ulangi kata sandi"
            placeholderTextColor="rgba(244,230,193,0.45)"
            secureTextEntry={!tampilPassword}
            autoCapitalize="none"
            onSubmitEditing={daftar}
          />

          {!!error && <Text style={gaya.pesanError}>{error}</Text>}
          {!!info && <Text style={gaya.pesanInfo}>{info}</Text>}

          <Pressable style={gaya.tombol} onPress={daftar} disabled={loading}>
            {loading ? (
              <ActivityIndicator color={warna.langit} />
            ) : (
              <Text style={gaya.tombolTeks}>Daftar</Text>
            )}
          </Pressable>

          <View style={gaya.barisBawah}>
            <Text style={gaya.teksBawah}>Sudah punya akun?</Text>
            <Link href="/login" style={gaya.tautan}>
              Masuk
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}