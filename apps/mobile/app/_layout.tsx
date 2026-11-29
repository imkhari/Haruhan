import { Stack } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { NavigationMenu } from '../src/navigation-menu'
import { LearningProvider } from '../src/learning-context'
import { PreferencesProvider } from '../src/preferences-context'
import { SessionProvider } from '../src/session-context'
import { colors } from '../src/ui'

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <PreferencesProvider>
          <LearningProvider>
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.background },
                headerTintColor: colors.ink,
                headerShadowVisible: false,
                headerRight: () => <NavigationMenu />,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="index" options={{ title: 'Haru' }} />
              <Stack.Screen name="learn/index" options={{ title: 'Lộ trình' }} />
              <Stack.Screen name="learn/hangeul/[slug]" options={{ title: 'Bài học Hangeul' }} />
              <Stack.Screen name="alphabet" options={{ title: 'Bảng chữ cái' }} />
              <Stack.Screen name="vocab" options={{ title: 'Từ vựng' }} />
              <Stack.Screen name="textbook/[volume]" options={{ title: 'Giáo trình' }} />
              <Stack.Screen name="textbook/[volume]/[slug]" options={{ title: 'Bài giáo trình' }} />
              <Stack.Screen name="grammar" options={{ title: 'Ngữ pháp' }} />
              <Stack.Screen name="review" options={{ title: 'Ôn tập' }} />
              <Stack.Screen name="dictionary" options={{ title: 'Tra từ điển' }} />
              <Stack.Screen name="settings" options={{ title: 'Cài đặt học tập', presentation: 'modal' }} />
              <Stack.Screen name="account" options={{ title: 'Tài khoản' }} />
            </Stack>
          </LearningProvider>
        </PreferencesProvider>
      </SessionProvider>
    </SafeAreaProvider>
  )
}
