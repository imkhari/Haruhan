import { ApiRequestError } from './api'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSession } from './session-context'

export function DeleteAccount() {
  const { deleteAccount, checkSession } = useSession()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const errorRef = useRef<HTMLParagraphElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { if (open) inputRef.current?.focus() }, [open])
  useEffect(() => { if (error) errorRef.current?.focus() }, [error])
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    try { await deleteAccount(password, confirmation) }
    catch (e) { if (e instanceof ApiRequestError && e.status === 401) { await checkSession(); return }; setError(e instanceof Error ? e.message : 'Chưa xác minh được kết quả xóa.') }
    finally { setBusy(false) }
  }
  async function check() {
    setBusy(true)
    try { await checkSession(); setError('Đã kiểm tra phiên. Nếu phiên còn hoạt động, tài khoản vẫn có thể truy cập. Bạn có thể thử lại yêu cầu xóa.') }
    catch { setError('Chưa thể kiểm tra trạng thái. Hãy kiểm tra kết nối rồi thử lại; chưa thể xác nhận tài khoản đã xóa.') }
    finally { setBusy(false) }
  }
  return <section className="status-panel account-panel" aria-labelledby="delete-heading">
    <h2 id="delete-heading">Xóa tài khoản</h2>
    <p>Xóa vĩnh viễn tài khoản, tiến độ, cài đặt và lịch ôn tập liên quan. Bạn sẽ không thể khôi phục dữ liệu này.</p>
    {!open ? <button className="button button-secondary" onClick={() => setOpen(true)}>Tôi muốn xóa tài khoản</button> : <form className="account-form" onSubmit={(e) => { void submit(e) }}>
      <div className="field-group"><label htmlFor="delete-password">Mật khẩu để xóa tài khoản</label><input ref={inputRef} id="delete-password" type="password" autoComplete="current-password" required minLength={8} maxLength={128} disabled={busy} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      <div className="field-group"><label htmlFor="delete-confirmation">Gõ XÓA để xác nhận</label><input id="delete-confirmation" autoComplete="off" required pattern="XÓA" disabled={busy} value={confirmation} onChange={(e) => setConfirmation(e.target.value)} /></div>
      <button type="submit" className="button" disabled={busy}>{busy ? 'Đang xử lý…' : 'Xóa vĩnh viễn tài khoản'}</button>
      <button type="button" className="button button-secondary" disabled={busy} onClick={() => { setOpen(false); setPassword(''); setConfirmation(''); setError('') }}>Hủy xóa tài khoản</button>
    </form>}
    {error && <><p ref={errorRef} tabIndex={-1} role="alert">{error}</p><button className="button button-secondary" disabled={busy} onClick={() => { void check() }}>Kiểm tra trạng thái tài khoản</button></>}
  </section>
}
