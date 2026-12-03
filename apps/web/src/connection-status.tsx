import { Link } from 'react-router'
import { useSession } from './session-context'

export function ConnectionStatus() {
  const { state, connectionSlow } = useSession()
  if (connectionSlow) return <div className="status-panel" role="status"><p>Máy chủ đang phản hồi chậm, có thể đang khởi động. Hãy giữ trang mở; thao tác của bạn vẫn đang được xử lý.</p></div>
  if (state.status === 'signed_out') return <div className="status-panel" role="status"><p>Bạn đã đăng xuất hoặc phiên đã hết hạn. <Link to="/account">Đăng nhập lại</Link> để tiếp tục với tiến độ tài khoản.</p></div>
  return null
}
