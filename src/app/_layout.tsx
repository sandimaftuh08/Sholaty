import { C } from '@/constants/palette';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import type { ColorValue } from 'react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { initDatabase } from '../../database/initDatabase';

type NamaIcon = keyof typeof Ionicons.glyphMap;

const ikon = (aktif: NamaIcon, mati: NamaIcon) =>
  function TabIcon({
    color,
    focused,
  }: {
    color: ColorValue;
    focused: boolean;
  }) {
    return (
      <Ionicons
        name={focused ? aktif : mati}
        size={24}
        color={color as string}
      />
    );
  };

function IsiAplikasi() {
  const { loading } = useAuth();
  const insets = useSafeAreaInsets();
  const bawah = Math.max(insets.bottom, 8);

  if (loading) {
    return <View style={{ flex: 1, backgroundColor: C.deep }} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="light" />

      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: C.gold,
          tabBarInactiveTintColor: C.goldSoft,
          tabBarStyle: {
            backgroundColor: C.deep,
            borderTopColor: C.gold,
            borderTopWidth: 1,
            height: 56 + bawah,
            paddingTop: 6,
            paddingBottom: bawah,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '700',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Beranda',
            tabBarIcon: ikon('home', 'home-outline'),
          }}
        />

        <Tabs.Screen
          name="qibla"
          options={{
            title: 'Kiblat',
            tabBarIcon: ikon('compass', 'compass-outline'),
          }}
        />

        <Tabs.Screen
          name="dhikr"
          options={{
            title: 'Dzikir',
            tabBarIcon: ikon('sparkles', 'sparkles-outline'),
          }}
        />

        <Tabs.Screen
          name="jadwal"
          options={{
            title: 'Jadwal',
            tabBarIcon: ikon('time', 'time-outline'),
          }}
        />

        <Tabs.Screen
          name="settings"
          options={{
            title: 'Pengaturan',
            tabBarIcon: ikon('settings', 'settings-outline'),
          }}
        />

        <Tabs.Screen
          name="login"
          options={{
            headerShown: false,
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
          }}
        />

        <Tabs.Screen
          name="daftar"
          options={{
            headerShown: false,
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
          }}
        />

        <Tabs.Screen
          name="explore"
          options={{
            headerShown: false,
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
          }}
        />
      </Tabs>
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <SQLiteProvider databaseName="sholaty.db" onInit={initDatabase}>
        <IsiAplikasi />
      </SQLiteProvider>
    </AuthProvider>
  );
}