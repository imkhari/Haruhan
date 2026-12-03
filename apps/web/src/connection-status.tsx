import { useLocation } from 'react-router'
import { useSession } from './session-context'
export function ConnectionStatus() {
  const { connectionSlow } = useSession()
  const { pathname } = useLocation()
  if (pathname === '/') return null
  if (connectionSlow) return <div className="connection-notice" role="status">Máy chủ đang phản hồi chậm. Yêu cầu vẫn đang được xử lý.</div>
  return null
}
