import { Link, useLocation } from 'react-router'
import { useSession } from './session-context'
export function ConnectionStatus() {
  const { state, connectionSlow } = useSession()
  const { pathname } = useLocation()
  if (pathname === '/') return null
  if (connectionSlow) return <div className="connection-notice" role="status">Máy chủ đang phản hồi chậm. Yêu cầu vẫn đang được xử lý.</div>
  const learning = /^\/(learn|alphabet|textbook|grammar|vocab|review)(\/|$)/.test(pathname)
  if (learning && (state.status === 'signed_out' || (state.status === 'ready' && state.user.isGuest))) return <div className="progress-signin"><span>Bạn đang xem với tư cách khách.</span> <Link to="/account">Đăng nhập để lưu và xem tiến độ →</Link></div>
  return null
}
