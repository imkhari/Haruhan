import { Stack } from 'expo-router'
import { StatusBar } from 'react-native'
import { colors } from '../src/ui'

export default function Layout() {
  return (
    <>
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
        <Stack.Screen name="+not-found" options={{ title: 'Haru' }} />
      </Stack>
    </>
  )
}
