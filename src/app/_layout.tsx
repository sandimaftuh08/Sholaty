import { C } from '@/constants/palette';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import type { ColorValue } from 'react-native';
import { ActivityIndicator, Platform, useWindowDimensions, View } from 'react-native';
import { initDatabase } from '../../database/initDatabase';
import CustomTabBar from '../components/CustomTabBar';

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
  const { width } = useWindowDimensions();

  // Web + layar lebar => menu di sisi kiri. Android selalu false.
  const menuSamping = Platform.OS === 'web' && width >= 900;

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: C.deep,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={C.goldSoft} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <StatusBar style="light" />

      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: C.cream },
          ...(menuSamping ? { tabBarPosition: 'left' as const } : {}),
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

        <Tabs.Screen
          name="quran"
          options={{
            headerShown: false,
            tabBarButton: () => null,
            tabBarItemStyle: { display: 'none' },
          }}
        />

        <Tabs.Screen
          name="chat-ai"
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