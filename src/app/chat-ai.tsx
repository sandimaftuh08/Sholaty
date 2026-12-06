import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { ComponentRef, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, MAX_WIDTH, RADIUS, SHADOW, SPACE, TYPE } from '../constants/palette';

type AiProvider = 'auto' | 'gemini' | 'muhammadiyah';

interface AttachmentItem {
  uri: string;
  name: string;
  type: 'image' | 'file';
  mimeType: string;
  base64?: string | null;
  teks?: string | null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  waktu: string;
  providerLabel?: string;
  attachment?: AttachmentItem;
}

interface RiwayatItem {
  role: 'user' | 'assistant';
  text: string;
}

const GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';

// Model dicoba berurutan; kalau satu gagal, lanjut ke berikutnya.
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.6-flash'];
const GEMINI_PAKAI_CARI = false;
const MAKS_UKURAN_FILE = 10 * 1024 * 1024;

const daftarProvider: { id: AiProvider; label: string; ikon: string }[] = [
  { id: 'auto', label: 'Sholaty-MultyAI', ikon: 'moon' },
];
const saranCepat = [
  'Doa iftitah Muhammadiyah',
  'Doa sebelum tidur',
  'Niat sholat dhuha',
  'Ayat Kursi & artinya',
  'Hisab wujudul hilal',
  'Tips khusyuk sholat',
];

function tanggalHariIni(): string {
  return new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const ATURAN_JAWABAN = `Aturan menjawab:
1. Jawab dalam bahasa Indonesia yang santun, jelas, dan langsung ke inti. Jika pengguna memakai bahasa lain, ikuti bahasa pengguna.
2. Untuk doa atau ayat: tulis teks Arab, transliterasi Latin, lalu artinya. Sebutkan sumbernya (nama surah dan nomor ayat, atau nama perawi hadis).
3. JANGAN mengarang ayat, hadis, nomor hadis, atau nama ulama. Jika tidak yakin, katakan terus terang bahwa kamu kurang yakin dan sarankan memeriksa mushaf atau kitab hadis.
4. Untuk masalah fiqih yang diperselisihkan, jelaskan pendapat utama secara adil dan sebutkan bahwa ulama berbeda pendapat. Untuk fatwa atau kasus pribadi yang rumit, sarankan bertanya kepada ulama atau lembaga terpercaya.
5. Untuk jadwal sholat dan arah kiblat, arahkan pengguna memakai menu Jadwal dan Kiblat di aplikasi Sholaty karena lebih akurat.
6. Pertanyaan di luar ibadah (pengetahuan umum, belajar, menulis, coding, dan lainnya) tetap dijawab dengan baik dan akurat.
7. Perhatikan riwayat percakapan: jika pertanyaan lanjutan singkat (misalnya "artinya?" atau "dalilnya mana?"), jawab sesuai topik sebelumnya.
8. Jika pertanyaan kurang jelas, ajukan satu pertanyaan klarifikasi singkat.
9. Jika pengguna melampirkan dokumen atau PDF, baca isinya dengan teliti dan jawab berdasarkan isi dokumen itu.
10. Tampilan chat berupa teks biasa, jadi JANGAN memakai markdown (tanpa tanda ** atau #, tanpa tabel). Gunakan paragraf pendek dan daftar bernomor untuk langkah-langkah.`;

const SYSTEM_UMUM =
  `Kamu adalah Asisten Sholaty AI, asisten Islami di aplikasi Sholaty untuk pengguna di Indonesia. Kamu cerdas, teliti, santun, dan ringkas.\n\n${ATURAN_JAWABAN}`;

const SYSTEM_MUHAMMADIYAH =
  `Kamu adalah GPT Muhammadiyah di aplikasi Sholaty. Jawablah pertanyaan ibadah, doa, dan fiqih sesuai manhaj Tarjih dan Tajdid Muhammadiyah (Himpunan Putusan Tarjih / HPT), ` +
  `misalnya doa iftitah Allahumma baa'id baini wa baina khathayaya, sholat tarawih 11 rakaat (4-4-3 atau 2-2-2-2-2-1), ` +
  `tanpa qunut subuh, serta metode Hisab Hakiki Wujudul Hilal / Kalender Hijriah Global Tunggal. ` +
  `Sertakan dalil Al-Qur'an dan hadis shahih. Jika pertanyaan menyangkut perbedaan dengan pandangan lain, jelaskan pandangan Tarjih terlebih dahulu, lalu sebutkan pandangan lain dengan hormat dan toleran.\n\n${ATURAN_JAWABAN}`;

function buatSystem(mode: AiProvider): string {
  const dasar = mode === 'muhammadiyah' ? SYSTEM_MUHAMMADIYAH : SYSTEM_UMUM;
  return `${dasar}\n\nHari ini: ${tanggalHariIni()}.`;
}

function formatJamSekarang(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function punyaPdf(l?: AttachmentItem): boolean {
  return !!l && l.type === 'file' && !!l.base64 && l.mimeType === 'application/pdf';
}

async function bacaBase64(uri: string): Promise<string> {
  const res = await fetch(uri);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const hasil = String(reader.result ?? '');
      resolve(hasil.split(',')[1] ?? '');
    };
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.readAsDataURL(blob);
  });
}

async function bacaTeks(uri: string): Promise<string> {
  const res = await fetch(uri);
  return await res.text();
}

function jawabanLokal(pertanyaan: string, mode: AiProvider, lampiran?: AttachmentItem): string {
  const q = pertanyaan.toLowerCase();

  if (lampiran && !GEMINI_KEY) {
    return (
      `Lampiran "${lampiran.name}" sudah diterima.\n\n` +
      'Untuk membaca isi foto atau dokumen secara otomatis menggunakan AI, ' +
      'tambahkan API key Gemini di file .env proyek Anda.'
    );
  }

  if (q.includes('iftitah') || mode === 'muhammadiyah' && q.includes('doa')) {
    return (
      'Doa Iftitah sesuai Himpunan Putusan Tarjih Muhammadiyah:\n\n' +
      'اَللَّهُمَّ بَاعِدْ بَيْنِيْ وَبَيْنَ خَطَايَايَ كَمَا بَاعَدْتَ بَيْنَ الْمَشْرِقِ وَالْمَغْرِبِ، اَللَّهُمَّ نَقِّنِيْ مِنْ خَطَايَايَ كَمَا يُنَقَّى الثَّوْبُ الْأَبْيَضُ مِنَ الدَّنَسِ، اَللَّهُمَّ اغْسِلْنِيْ مِنْ خَطَايَايَ بِالْمَاءِ وَالثَّلْجِ وَالْبَرَدِ\n\n' +
      '“Allahumma baa‘id bainii wa baina khathaayaaya kamaa baa‘adta bainal-masyriqi wal-maghrib...” (H.R. Bukhari & Muslim).'
    );
  }

  if (q.includes('hilal') || q.includes('hisab') || q.includes('tarjih') || q.includes('muhammadiyah')) {
    return (
      'Pedoman Ibadah & Hisab Muhammadiyah:\n\n' +
      '• Penentuan awal bulan Hijriah menggunakan metode Hisab Hakiki (perhitungan astronomi) yang kini dikembangkan menuju Kalender Hijriah Global Tunggal (KHGT).\n' +
      '• Sholat Tarawih mengikuti tuntunan Nabi ﷺ yaitu 11 rakaat (4+4+3 atau 2+2+2+2+2+1).\n' +
      '• Rujukan utama ibadah mengacu pada Himpunan Putusan Tarjih (HPT) berdasarkan Al-Qur’an dan As-Sunnah Al-Maqbulah.'
    );
  }

  if (q.includes('tidur')) {
    return (
      'Doa sebelum tidur:\n\n' +
      'بِسْمِكَ اللَّهُمَّ أَحْيَا وَأَمُوتُ\n' +
      '“Bismika Allahumma ahyaa wa amuut.”\n\n' +
      'Artinya: Dengan nama-Mu ya Allah aku hidup dan aku mati. (H.R. Bukhari)'
    );
  }

  if (q.includes('dhuha')) {
    return (
      'Sholat Dhuha (minimal 2 rakaat, dilakukan saat matahari naik hingga menjelang Dzuhur):\n\n' +
      'Niat dalam hati ikhlas karena Allah Ta’ala. Tidak perlu melafalkan niat secara khusus menurut tuntunan Tarjih, cukup niat yang mantap di dalam hati saat takbiratul ihram.'
    );
  }

  if (q.includes('kursi')) {
    return (
      'Ayat Kursi (Q.S. Al-Baqarah : 255):\n\n' +
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ...\n\n' +
      'Disunnahkan dibaca setelah sholat fardhu dan sebelum tidur.'
    );
  }

  if (q.includes('khusyuk')) {
    return (
      'Tips agar sholat lebih khusyuk:\n' +
      '1. Sempurnakan wudhu dengan tenang.\n' +
      '2. Pahami arti bacaan sholat.\n' +
      '3. Tuma’ninah di setiap gerakan dan pandang tempat sujud.'
    );
  }

  return (
    `Pertanyaan Anda mengenai “${pertanyaan.trim()}” telah diterima.\n\n` +
    'Saat ini berjalan di Mode Lokal karena AI online belum aktif (API Key Gemini belum diisi di .env atau sedang gagal terhubung).'
  );
}

async function ambilError(res: Response, nama: string): Promise<Error> {
  let detail = '';
  try {
    const j = await res.json();
    detail = j?.error?.message ?? '';
  } catch {
    // abaikan
  }
  return new Error(`${nama} ${res.status}${detail ? `: ${detail}` : ''}`);
}

async function panggilGemini(
  prompt: string,
  systemPrompt: string,
  lampiran?: AttachmentItem,
  riwayat: RiwayatItem[] = []
): Promise<string> {
  const parts: Record<string, unknown>[] = [{ text: prompt }];
  if (lampiran?.base64 && (lampiran.type === 'image' || punyaPdf(lampiran))) {
    parts.push({
      inlineData: {
        mimeType: lampiran.mimeType || 'image/jpeg',
        data: lampiran.base64,
      },
    });
  }

  const contents = [
    ...riwayat.map((r) => ({
      role: r.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: r.text }],
    })),
    { role: 'user', parts },
  ];

  const gagal: string[] = [];

  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': GEMINI_KEY,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            ...(GEMINI_PAKAI_CARI ? { tools: [{ google_search: {} }] } : {}),
          }),
        }
      );
      if (!res.ok) throw await ambilError(res, `Gemini (${model})`);
      const data = await res.json();
      const teks = ((data?.candidates?.[0]?.content?.parts ?? []) as { text?: string }[])
        .map((p) => p?.text ?? '')
        .join('')
        .trim();
      if (!teks) throw new Error(`Gemini (${model}) memberi jawaban kosong`);
      return teks;
    } catch (e) {
      const pesan = e instanceof Error ? e.message : String(e);
      gagal.push(pesan.slice(0, 90));
    }
  }
  throw new Error(gagal.join(' || '));
}

async function prosesGabunganAI(
  mode: AiProvider,
  prompt: string,
  lampiran?: AttachmentItem,
  riwayat: RiwayatItem[] = []
): Promise<{ text: string; label: string }> {
  const sys = buatSystem(mode);

  let promptFinal = prompt;
  if (lampiran?.type === 'file') {
    if (lampiran.teks) {
      promptFinal = `${prompt}\n\n[Isi dokumen "${lampiran.name}":]\n${lampiran.teks}`;
    } else if (punyaPdf(lampiran)) {
      promptFinal = `${prompt}\n\n[Pengguna melampirkan dokumen PDF "${lampiran.name}" (terlampir). Bacalah isinya untuk menjawab.]`;
    }
  }

  const masalah: string[] = [];

  if (!GEMINI_KEY) {
    masalah.push('API key Gemini belum diisi di .env');
  } else {
    try {
      const text = await panggilGemini(promptFinal, sys, lampiran, riwayat);
      const label =
        mode === 'muhammadiyah'
          ? 'GPT Muhammadiyah'
          : mode === 'auto'
            ? 'Gabungan • Gemini'
            : 'Gemini';
      return { text, label };
    } catch (e) {
      masalah.push(e instanceof Error ? e.message : 'Error tidak dikenal');
    }
  }

  const info = masalah.length ? `\n\n(Info teknis: ${masalah.join(' | ')})` : '';
  return {
    text: jawabanLokal(prompt, mode, lampiran) + info,
    label: mode === 'muhammadiyah' ? 'GPT Muhammadiyah (Lokal)' : 'Sholaty Lokal',
  };
}

const pesanAwal: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text:
    'Assalamu’alaikum warahmatullahi wabarakatuh. Selamat datang di Sholaty AI, asisten ibadah Anda.\n\n' +
    'Silakan ajukan pertanyaan seputar sholat, doa, dan ibadah harian. Anda juga dapat melampirkan foto atau dokumen PDF melalui tombol +.',
  waktu: formatJamSekarang(),
  providerLabel: 'Sholaty AI',
};



export default function ChatAiScreen() {
  const [provider, setProvider] = useState<AiProvider>('auto');
  const [messages, setMessages] = useState<ChatMessage[]>([pesanAwal]);
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<AttachmentItem | null>(null);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  async function bukaKamera() {
    setShowAttachMenu(false);
    const izin = await ImagePicker.requestCameraPermissionsAsync();
    if (!izin.granted) {
      Alert.alert('Izin Diperlukan', 'Aktifkan izin kamera untuk mengambil foto.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      setAttachment({
        uri: asset.uri,
        name: asset.fileName || 'foto-kamera.jpg',
        type: 'image',
        mimeType: asset.mimeType || 'image/jpeg',
        base64: asset.base64,
      });
    }
  }

  async function bukaGaleri() {
    setShowAttachMenu(false);
    const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!izin.granted) {
      Alert.alert('Izin Diperlukan', 'Aktifkan izin galeri untuk memilih foto.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      setAttachment({
        uri: asset.uri,
        name: asset.fileName || 'gambar.jpg',
        type: 'image',
        mimeType: asset.mimeType || 'image/jpeg',
        base64: asset.base64,
      });
    }
  }

  async function bukaDokumen() {
    setShowAttachMenu(false);
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'text/*', 'application/json'],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets[0]) return;

    const doc = res.assets[0];
    const nama = doc.name;
    const mime =
      doc.mimeType || (nama.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'text/plain');

    if (doc.size && doc.size > MAKS_UKURAN_FILE) {
      Alert.alert('File terlalu besar', 'Ukuran maksimal file adalah 10 MB.');
      return;
    }

    try {
      if (mime === 'application/pdf') {
        const b64 = await bacaBase64(doc.uri);
        setAttachment({
          uri: doc.uri,
          name: nama,
          type: 'file',
          mimeType: 'application/pdf',
          base64: b64,
        });
      } else {
        const teks = await bacaTeks(doc.uri);
        setAttachment({
          uri: doc.uri,
          name: nama,
          type: 'file',
          mimeType: mime,
          teks: teks.slice(0, 30000),
        });
      }
    } catch {
      Alert.alert('Gagal membaca file', 'File tidak dapat dibaca. Coba file PDF atau teks lain.');
    }
  }

  async function kirimPesan(teks?: string) {
    const pesan = (teks ?? input).trim() || (attachment ? 'Tolong jelaskan lampiran ini.' : '');
    if (!pesan || typing) return;

    const lampiranKirim = attachment ?? undefined;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: pesan,
      waktu: formatJamSekarang(),
      attachment: lampiranKirim,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!teks) setInput('');
    setAttachment(null);
    setShowAttachMenu(false);
    setTyping(true);

    const riwayat: RiwayatItem[] = messages
      .filter((m) => m.id !== 'welcome' && !m.providerLabel?.includes('Lokal'))
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));
    while (riwayat.length && riwayat[0].role === 'assistant') riwayat.shift();

    const hasil = await prosesGabunganAI(provider, pesan, lampiranKirim, riwayat);
    const botMsg: ChatMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: hasil.text,
      waktu: formatJamSekarang(),
      providerLabel: hasil.label,
    };
    setMessages((prev) => [...prev, botMsg]);
    setTyping(false);

    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={C.goldSoft} />
        </TouchableOpacity>

        <View style={styles.aiAvatar}>
          <Ionicons name="sparkles" size={18} color={C.deep} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Sholaty Multi-AI</Text>
          <Text style={styles.headerSub}>
             Sholaty_multiaAI(Created by Sandi Maftuh)
          </Text>
        </View>

        <TouchableOpacity
          style={styles.resetBtn}
          onPress={() => setMessages([{ ...pesanAwal, waktu: formatJamSekarang() }])}
        >
          <Ionicons name="refresh" size={17} color={C.goldSoft} />
        </TouchableOpacity>
      </View>

      {/* Pemilih Model AI */}
      <View style={styles.providerBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.providerRow}
        >
          {daftarProvider.map((p) => {
            const aktif = provider === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                style={[styles.providerChip, aktif && styles.providerChipAktif]}
                onPress={() => setProvider(p.id)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={p.ikon as keyof typeof Ionicons.glyphMap}
                  size={13}
                  color={aktif ? C.deep : C.goldSoft}
                />
                <Text
                  style={[
                    styles.providerText,
                    aktif && styles.providerTextAktif,
                  ]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <KeyboardAvoidingView
        style={styles.chatArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          onContentSizeChange={() =>
            scrollRef.current?.scrollToEnd({ animated: true })
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inner}>
            {/* Quick Prompts */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {saranCepat.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={styles.chip}
                  onPress={() => kirimPesan(item)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="sparkles-outline" size={13} color={C.green} />
                  <Text style={styles.chipText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Daftar Pesan */}
            <View style={styles.msgList}>
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubble,
                      isUser ? styles.bubbleUser : styles.bubbleAi,
                    ]}
                  >
                    {!isUser && (
                      <View style={styles.aiTagRow}>
                        <Ionicons name="sparkles" size={12} color={C.gold} />
                        <Text style={styles.aiTagText}>
                          {msg.providerLabel || 'SHOLATY AI'}
                        </Text>
                      </View>
                    )}

                    {msg.attachment?.type === 'image' && (
                      <Image
                        source={{ uri: msg.attachment.uri }}
                        style={styles.msgImage}
                        resizeMode="cover"
                      />
                    )}

                    {msg.attachment?.type === 'file' && (
                      <View style={styles.msgFileBadge}>
                        <Ionicons name="document-text" size={16} color={C.goldSoft} />
                        <Text style={styles.msgFileText} numberOfLines={1}>
                          {msg.attachment.name}
                        </Text>
                      </View>
                    )}

                    <Text
                      selectable
                      style={[
                        styles.bubbleText,
                        isUser ? styles.textUser : styles.textAi,
                      ]}
                    >
                      {msg.text}
                    </Text>

                    <Text
                      style={[
                        styles.msgTime,
                        isUser ? styles.msgTimeUser : styles.msgTimeAi,
                      ]}
                    >
                      {msg.waktu}
                    </Text>
                  </View>
                );
              })}

              {typing && (
                <View style={[styles.bubble, styles.bubbleAi]}>
                  <Text style={styles.typingText}>Menghubungi AI...</Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        {/* Menu Lampiran (Kamera, Galeri, File) */}
        {showAttachMenu && (
          <View style={styles.attachMenu}>
            <TouchableOpacity style={styles.attachOption} onPress={bukaKamera}>
              <View style={styles.attachIcon}>
                <Ionicons name="camera" size={20} color={C.green} />
              </View>
              <Text style={styles.attachLabel}>Kamera</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.attachOption} onPress={bukaGaleri}>
              <View style={styles.attachIcon}>
                <Ionicons name="images" size={20} color={C.green} />
              </View>
              <Text style={styles.attachLabel}>Galeri</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.attachOption} onPress={bukaDokumen}>
              <View style={styles.attachIcon}>
                <Ionicons name="document-attach" size={20} color={C.green} />
              </View>
              <Text style={styles.attachLabel}>Upload File</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Preview Lampiran Sebelum Dikirim */}
        {attachment && (
          <View style={styles.previewBar}>
            {attachment.type === 'image' ? (
              <Image source={{ uri: attachment.uri }} style={styles.previewThumb} />
            ) : (
              <Ionicons name="document-text" size={20} color={C.green} />
            )}
            <Text style={styles.previewName} numberOfLines={1}>
              {attachment.name}
            </Text>
            <TouchableOpacity onPress={() => setAttachment(null)}>
              <Ionicons name="close-circle" size={20} color={C.danger} />
            </TouchableOpacity>
          </View>
        )}

        {/* Input Bar */}
        <View style={styles.inputBarOuter}>
          <View style={styles.inputBar}>
            <TouchableOpacity
              style={styles.plusBtn}
              onPress={() => setShowAttachMenu((v) => !v)}
            >
              <Ionicons
                name={showAttachMenu ? 'close' : 'add'}
                size={21}
                color={C.green}
              />
            </TouchableOpacity>

            <TextInput
              style={styles.textInput}
              placeholder="Tulis pertanyaan atau kirim foto/file..."
              placeholderTextColor={C.placeholder}
              value={input}
              onChangeText={setInput}
              onSubmitEditing={() => kirimPesan()}
              returnKeyType="send"
            />

            <TouchableOpacity
              style={[
                styles.sendBtn,
                (!input.trim() && !attachment) || typing ? styles.sendBtnDisabled : null,
              ]}
              onPress={() => kirimPesan()}
              disabled={(!input.trim() && !attachment) || typing}
              activeOpacity={0.85}
            >
              <Ionicons name="send" size={17} color={C.deep} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.deep,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.md,
    backgroundColor: C.deep,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiAvatar: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm + 2,
    backgroundColor: C.goldSoft,
    borderWidth: 1.5,
    borderColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...TYPE.h3,
    color: C.white,
  },
  headerSub: {
    fontSize: 11.5,
    color: C.goldSoft,
    marginTop: 1,
  },
  providerBar: {
    backgroundColor: C.deep,
    paddingBottom: SPACE.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 162, 74, 0.3)',
  },
  providerRow: {
    paddingHorizontal: SPACE.lg,
    gap: SPACE.sm,
  },
  providerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACE.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(245, 231, 196, 0.25)',
  },
  providerChipAktif: {
    backgroundColor: C.goldSoft,
    borderColor: C.gold,
  },
  providerText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.goldSoft,
  },
  providerTextAktif: {
    color: C.deep,
  },
  chatArea: {
    flex: 1,
    backgroundColor: C.cream,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACE.lg,
  },
  inner: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
  },
  chipRow: {
    gap: SPACE.sm,
    paddingBottom: SPACE.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.borderStrong,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs + 3,
    borderRadius: RADIUS.pill,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: C.green,
  },
  msgList: {
    gap: SPACE.md,
  },
  bubble: {
    maxWidth: '88%',
    padding: SPACE.md + 2,
    borderRadius: RADIUS.lg,
    ...SHADOW.card,
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: C.green,
    borderBottomRightRadius: 4,
  },
  bubbleAi: {
    alignSelf: 'flex-start',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderLeftWidth: 3.5,
    borderLeftColor: C.gold,
    borderBottomLeftRadius: 4,
  },
  aiTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  aiTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: C.gold,
    letterSpacing: 0.7,
  },
  msgImage: {
    width: 210,
    height: 150,
    borderRadius: RADIUS.sm,
    marginBottom: SPACE.sm,
  },
  msgFileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(7, 41, 30, 0.35)',
    paddingHorizontal: SPACE.sm + 2,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    marginBottom: SPACE.sm,
  },
  msgFileText: {
    color: C.goldSoft,
    fontSize: 12,
    fontWeight: '600',
    maxWidth: 180,
  },
  bubbleText: {
    fontSize: 14.5,
    lineHeight: 23,
  },
  textUser: {
    color: C.white,
  },
  textAi: {
    color: C.text,
  },
  msgTime: {
    fontSize: 10,
    marginTop: SPACE.xs + 2,
    alignSelf: 'flex-end',
  },
  msgTimeUser: {
    color: C.onDarkMuted,
  },
  msgTimeAi: {
    color: C.muted,
  },
  typingText: {
    ...TYPE.caption,
    color: C.muted,
    fontStyle: 'italic',
  },
  attachMenu: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingVertical: SPACE.md,
    paddingHorizontal: SPACE.lg,
  },
  attachOption: {
    alignItems: 'center',
    gap: 6,
  },
  attachIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: C.greenSoft,
    borderWidth: 1,
    borderColor: C.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: C.text,
  },
  previewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: C.greenSoft,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  previewThumb: {
    width: 34,
    height: 34,
    borderRadius: 6,
  },
  previewName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: C.text,
  },
  inputBarOuter: {
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderTopColor: C.border,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.md,
  },
  inputBar: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
    backgroundColor: C.cream,
    borderWidth: 1,
    borderColor: C.borderStrong,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 6,
    paddingVertical: 5,
  },
  plusBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    color: C.text,
    fontSize: 14.5,
    paddingVertical: SPACE.xs + 2,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.goldSoft,
    borderWidth: 1,
    borderColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});