
import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { gaya, warna } from '../components/authStyles';
import { supabase } from '../lib/supabase';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [lihatPassword, setLihatPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const masuk = async () => {
    if (!email.trim() || !password) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        setError(
          error.message.includes('Invalid login credentials')
            ? 'Email atau kata sandi salah.'
            : error.message.includes('Email not confirmed')
              ? 'Email belum dikonfirmasi.'
              : error.message
        );
        return;
      }

      router.replace('/');
    } catch {
      setError('Gagal menghubungi server. Periksa internet Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={gaya.layar}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={gaya.isi}
        keyboardShouldPersistTaps="handled"
      >
        <View style={gaya.kartu}>
          <View style={gaya.ornamenBaris}>
            <View style={gaya.ornamenGaris} />
            <Text style={gaya.ornamenSimbol}>✦ ۞ ✦</Text>
            <View style={gaya.ornamenGaris} />
          </View>

          <Text style={gaya.judul}>Sholaty</Text>
          <Text style={gaya.subjudul}>Masuk ke akun Anda</Text>

          <Text style={gaya.label}>Email</Text>
          <TextInput
            style={gaya.input}
            value={email}
            onChangeText={setEmail}
            placeholder="nama@email.com"
            placeholderTextColor="rgba(244,230,193,0.45)"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          <Text style={gaya.label}>Kata sandi</Text>

          <View style={gaya.barisPassword}>
            <TextInput
              style={[gaya.input, { paddingRight: 50 }]}
              value={password}
              onChangeText={setPassword}
              placeholder="Kata sandi"
              placeholderTextColor="rgba(244,230,193,0.45)"
              secureTextEntry={!lihatPassword}
              autoCapitalize="none"
              onSubmitEditing={masuk}
            />

            <TouchableOpacity
              style={gaya.mata}
              onPress={() => setLihatPassword(!lihatPassword)}
            >
              <Ionicons
                name={lihatPassword ? 'eye-off' : 'eye'}
                size={20}
                color={warna.emasMuda}
              />
            </TouchableOpacity>
          </View>

          {!!error && (
            <Text style={gaya.pesanError}>{error}</Text>
          )}

          <TouchableOpacity
            style={gaya.tombol}
            onPress={masuk}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={warna.langit} />
            ) : (
              <Text style={gaya.tombolTeks}>Masuk</Text>
            )}
          </TouchableOpacity>

          <View style={gaya.barisBawah}>
            <Text style={gaya.teksBawah}>Belum punya akun? </Text>
            <Link href="/daftar" style={gaya.tautan}>
              Daftar
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
