import { Stack } from 'expo-router'
import { useEffect } from 'react'
import { AccountProvider, useAccount } from '@haru/account'
import { authClient } from '../src/auth-client'
import { AppState, StatusBar, Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { LearningProvider } from '../src/learning-context'
import { colors } from '../src/ui'

export default function Layout() {
  useEffect(() => {
    const client = authClient
    if (!client) return
    const refreshSession = (state: string | null | undefined) => {
      if (state === 'active') void client.auth.startAutoRefresh()
      else void client.auth.stopAutoRefresh()
    }
    refreshSession(AppState.currentState)
    const subscription = AppState.addEventListener('change', refreshSession)
    return () => {
      subscription.remove()
      void client.auth.stopAutoRefresh()
    }
  }, [])

  return (
    <SafeAreaProvider>
      <AccountProvider client={authClient} fallback={<Text accessibilityLiveRegion="polite">Đang khôi phục phiên đăng nhập…</Text>}>
        <LearningLayout />
      </AccountProvider>
    </SafeAreaProvider>
  )
}

function LearningLayout() {
  const { account } = useAccount()
  return (
    <LearningProvider key={account?.id ?? 'guest'}>
      <StatusBar barStyle="dark-content" />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.brandDark,
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.background },
      }}>
        <Stack.Screen name="index" options={{ title: 'haru.' }} />
        <Stack.Screen name="learn/index" options={{ title: 'Lộ trình' }} />
        <Stack.Screen name="learn/hangeul/[slug]" options={{ title: 'Bài học' }} />
        <Stack.Screen name="account" options={{ title: 'Tài khoản' }} />
        <Stack.Screen name="auth/callback" options={{ title: 'Đăng nhập' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Haru' }} />
      </Stack>
    </LearningProvider>
  )
}
