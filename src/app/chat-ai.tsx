import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ComponentRef, useRef, useState } from 'react';
import {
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

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const saranCepat = [
  'Doa sebelum tidur',
  'Niat sholat dhuha',
  'Tips khusyuk sholat',
  'Keutamaan dzikir pagi',
];

function buatJawabanIslami(pertanyaan: string): string {
  const q = pertanyaan.toLowerCase();

  if (q.includes('tidur')) {
    return (
      'Doa sebelum tidur yang diajarkan Rasulullah ﷺ:\n\n' +
      'بِسْمِكَ اللَّهُمَّ أَحْيَا وَأَمُوتُ\n' +
      '“Bismika Allahumma ahyaa wa amuut.”\n\n' +
      'Artinya: Dengan nama-Mu ya Allah aku hidup dan aku mati. (H.R. Bukhari)'
    );
  }

  if (q.includes('dhuha')) {
    return (
      'Niat Sholat Dhuha (2 rakaat):\n\n' +
      'أُصَلِّي سُنَّةَ الضُّحَى رَكْعَتَيْنِ لِلَّهِ تَعَالَى\n' +
      '“Ushalli sunnatadh-dhuhaa rak‘ataini lillaahi ta‘aalaa.”\n\n' +
      'Waktu utama pelaksanaannya adalah sejak matahari naik sekitar sepenggalah hingga menjelang Dzuhur.'
    );
  }

  if (q.includes('khusyuk')) {
    return (
      '3 langkah sederhana agar sholat lebih khusyuk:\n\n' +
      '1. Persiapkan wudhu dengan tenang dan tinggalkan sejenak aktivitas dunia.\n' +
      '2. Pahami arti bacaan sholat, terutama Al-Fatihah dan doa rukuk/sujud.\n' +
      '3. Tuma’ninah (tenang sejenak) di setiap gerakan sholat.'
    );
  }

  if (q.includes('dzikir')) {
    return (
      'Dzikir pagi & petang menjaga ketenangan hati dan menjadi perisai diri sepanjang hari.\n\n' +
      'Anda bisa membacanya langsung melalui menu "Dzikir & Doa" di halaman beranda Sholaty.'
    );
  }

  return (
    'Wa’alaikumussalam. Terima kasih atas pertanyaan Anda mengenai "' +
    pertanyaan.trim() +
    '".\n\n' +
    'Semoga Allah senantiasa memudahkan langkah ibadah Anda. Anda juga dapat membuka menu Al-Qur’an, Jadwal Sholat, atau Dzikir di beranda untuk pendalaman harian.'
  );
}

export default function ChatAiScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Assalamu’alaikum! Saya Asisten Sholaty AI. Silakan tanyakan seputar doa harian, tata cara sholat, atau amalan sunnah.',
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  function kirimPesan(teks?: string) {
    const pesan = (teks ?? input).trim();
    if (!pesan || typing) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: pesan,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!teks) setInput('');
    setTyping(true);

    setTimeout(() => {
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: buatJawabanIslami(pesan),
      };
      setMessages((prev) => [...prev, botMsg]);
      setTyping(false);
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 550);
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
          <Text style={styles.headerTitle}>Sholaty AI</Text>
          <Text style={styles.headerSub}>Asisten Ibadah • Aktif 24/7</Text>
        </View>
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
                        <Text style={styles.aiTagText}>SHOLATY AI</Text>
                      </View>
                    )}
                    <Text
                      style={[
                        styles.bubbleText,
                        isUser ? styles.textUser : styles.textAi,
                      ]}
                    >
                      {msg.text}
                    </Text>
                  </View>
                );
              })}

              {typing && (
                <View style={[styles.bubble, styles.bubbleAi]}>
                  <Text style={styles.typingText}>Sholaty AI sedang mengetik...</Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        {/* Input Bar */}
        <View style={styles.inputBarOuter}>
          <View style={styles.inputBar}>
            <TextInput
              style={styles.textInput}
              placeholder="Tulis pertanyaan seputar ibadah..."
              placeholderTextColor={C.placeholder}
              value={input}
              onChangeText={setInput}
              onSubmitEditing={() => kirimPesan()}
              returnKeyType="send"
            />
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={() => kirimPesan()}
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
    paddingVertical: SPACE.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 162, 74, 0.3)',
  },
  backBtn: {
    width: 40,
    height: 40,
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
    ...TYPE.caption,
    color: C.goldSoft,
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
    maxWidth: '86%',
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
    letterSpacing: 0.8,
  },
  bubbleText: {
    fontSize: 14.5,
    lineHeight: 22,
  },
  textUser: {
    color: C.white,
  },
  textAi: {
    color: C.text,
  },
  typingText: {
    ...TYPE.caption,
    color: C.muted,
    fontStyle: 'italic',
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
    paddingLeft: SPACE.lg,
    paddingRight: 6,
    paddingVertical: 5,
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
});