import { Link, usePathname } from 'expo-router'
import { Text, View } from 'react-native'
import { useSession } from './session-context'
export function ConnectionStatus() {
  const { connectionSlow, state } = useSession()
  const pathname = usePathname()
  if (pathname === '/') return null
  if (connectionSlow) return <View style={{ padding: 12 }}><Text accessibilityLiveRegion="polite">Máy chủ phản hồi chậm. Yêu cầu vẫn đang được xử lý.</Text></View>
  if (/^\/(learn|alphabet|textbook|grammar|vocab|review)(\/|$)/.test(pathname) && (state.status === 'signed_out' || (state.status === 'ready' && state.user.isGuest))) return <View style={{ padding: 12, backgroundColor: '#ECFEFF', borderRadius: 6 }}><Text style={{ color: '#155E75' }}>Bạn đang xem với tư cách khách. <Link href="/account">Đăng nhập để lưu và xem tiến độ →</Link></Text></View>
  return null
}
