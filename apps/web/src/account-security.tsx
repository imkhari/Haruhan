import { ApiRequestError } from './api'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSession } from './session-context'

export function AccountSecurity() {
  const { apiClient, checkSession, handleUnauthorized } = useSession()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)
  const messageRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => { if (message) messageRef.current?.focus() }, [message])
  async function verifySession() {
    if (busy) return
    setBusy(true)
    try {
      await checkSession()
      setMessage({ error: false, text: 'Phiên này còn hoạt động. Nếu lần đổi mật khẩu bị mất phản hồi, hãy thử đăng nhập bằng mật khẩu mới trước khi đổi lại.' })
    } catch (error) {
      setMessage({ error: true, text: error instanceof Error ? error.message : 'Chưa kiểm tra được phiên.' })
    } finally { setBusy(false) }
  }
  async function perform(changePassword: boolean) {
    if (busy) return
    if (changePassword && newPassword !== confirmation) {
      setMessage({ error: true, text: 'Hai mật khẩu mới chưa khớp.' })
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      if (changePassword) await apiClient.changePassword(currentPassword, newPassword)
      else await apiClient.logoutOtherSessions()
      setCurrentPassword('')
      setNewPassword('')
      setConfirmation('')
      setMessage({ error: false, text: changePassword ? 'Đã đổi mật khẩu và đăng xuất các thiết bị khác. Thiết bị này vẫn đăng nhập.' : 'Đã đăng xuất các thiết bị khác.' })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) { handleUnauthorized(); return }
      setMessage({ error: true, text: error instanceof Error ? error.message : 'Chưa xử lý được yêu cầu.' })
    } finally { setBusy(false) }
  }
  function submit(event: FormEvent) { event.preventDefault(); void perform(true) }
  return (
    <section className="status-panel account-panel" aria-labelledby="security-heading">
      <h2 id="security-heading">Bảo mật tài khoản</h2>
      <p>Đổi mật khẩu sẽ đăng xuất các thiết bị khác và giữ nguyên tiến độ học của bạn.</p>
      <form className="account-form" onSubmit={submit}>
        <div className="field-group"><label htmlFor="current-password">Mật khẩu hiện tại</label><input id="current-password" type="password" autoComplete="current-password" required minLength={8} maxLength={128} disabled={busy} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></div>
        <div className="field-group"><label htmlFor="new-password">Mật khẩu mới</label><input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} disabled={busy} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div>
        <div className="field-group"><label htmlFor="confirm-new-password">Nhập lại mật khẩu mới</label><input id="confirm-new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} disabled={busy} value={confirmation} onChange={(e) => setConfirmation(e.target.value)} /></div>
        <button type="submit" className="button" disabled={busy}>{busy ? 'Đang xử lý…' : 'Đổi mật khẩu'}</button>
      </form>
      <button type="button" className="button button-secondary" disabled={busy} onClick={() => { void perform(false) }}>Đăng xuất các thiết bị khác</button>
      {message?.error && <button type="button" className="button button-secondary" disabled={busy} onClick={() => { void verifySession() }}>Kiểm tra phiên đăng nhập</button>}
    {message && <p ref={messageRef} tabIndex={-1} role={message.error ? 'alert' : 'status'}>{message.text}</p>}
    </section>
  )
}
