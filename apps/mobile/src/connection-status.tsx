import { usePathname } from 'expo-router'
import { Text, View } from 'react-native'
import { useSession } from './session-context'
export function ConnectionStatus() {
  const { connectionSlow } = useSession()
  const pathname = usePathname()
  if (pathname === '/') return null
  if (connectionSlow) return <View style={{ padding: 12 }}><Text accessibilityLiveRegion="polite">Máy chủ phản hồi chậm. Yêu cầu vẫn đang được xử lý.</Text></View>
  return null
}
