import { Link } from 'expo-router'
import { Text, View } from 'react-native'
import { useSession } from './session-context'

export function ConnectionStatus() {
  const { connectionSlow, state } = useSession()
  if (!connectionSlow && state.status !== 'signed_out') return null
  return <View style={{ padding: 12, backgroundColor: '#ECFEFF', borderRadius: 12 }}><Text accessibilityLiveRegion="polite" style={{ color: '#155E75', fontSize: 16 }}>{connectionSlow ? 'Máy chủ phản hồi chậm, có thể đang khởi động. Hãy giữ màn hình mở; thao tác vẫn đang được xử lý.' : <>Bạn đã đăng xuất hoặc phiên đã hết hạn. <Link href="/account">Đăng nhập lại</Link> để tiếp tục với tiến độ tài khoản.</>}</Text></View>
}
