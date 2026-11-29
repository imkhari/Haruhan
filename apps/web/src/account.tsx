import { Link, useLocation } from 'react-router'
import { useAccount, useAccountActions } from '@haru/account'
import { useLearning } from './learning-context'

export function AccountScreen() {
  const auth = useAccount()
  const { importGuestProgress } = useLearning()
  const { search, hash } = useLocation()
  const callbackParams = new URLSearchParams(search)
  const googleCallbackFailed = callbackParams.has('error') || callbackParams.has('code') || new URLSearchParams(hash.slice(1)).has('error')
  const googleEnabled = import.meta.env.VITE_SUPABASE_GOOGLE_ENABLED === 'true'
  const actions = useAccountActions(async () => {
    window.location.assign(await auth.startGoogle(new URL('/account', window.location.origin).href))
  }, importGuestProgress)

  return (
    <section className="page-content account-page">
      <h1>Tài khoản Haru</h1>
      {!auth.client ? (
        <p>Bạn có thể học với tư cách khách. Đăng nhập sẽ khả dụng khi cấu hình Supabase.</p>
      ) : auth.account ? (
        <div className="status-panel account-panel">
          <p>Đã đăng nhập{auth.account.email ? ` bằng ${auth.account.email}` : ''}.</p>
          <p>Tiến độ mới được lưu vào tài khoản này.</p>
          {actions.confirmImport ? (
            <>
              <p>Chỉ nhập nếu tiến độ khách trên thiết bị này là của bạn. Bản lưu khách sẽ được giữ lại.</p>
              <div className="status-actions">
                <button className="button" type="button" disabled={actions.busy} onClick={() => void actions.importProgress()}>
                  Xác nhận nhập
                </button>
                <button className="button button-secondary" type="button" disabled={actions.busy} onClick={() => actions.setConfirmImport(false)}>Hủy</button>
              </div>
            </>
          ) : <button className="button" type="button" disabled={actions.busy} onClick={() => actions.setConfirmImport(true)}>Nhập tiến độ khách</button>}
          <button className="button button-secondary" type="button" disabled={actions.busy} onClick={() => void actions.signOut()}>Đăng xuất</button>
        </div>
      ) : (
        <div className="status-panel account-panel">
          <p>Đăng nhập để xem tiến độ trên các thiết bị của bạn.</p>
          {googleEnabled && <button className="button button-secondary" type="button" disabled={actions.busy} onClick={() => void actions.startGoogle()}>Tiếp tục với Google</button>}
          <form className="account-panel" onSubmit={(event) => {
            event.preventDefault()
            void (actions.sentTo ? actions.verifyCode() : actions.sendCode())
          }}>
            {actions.sentTo ? (
              <>
                <p>Mã xác minh gửi đến {actions.sentTo}.</p>
                <label htmlFor="account-code">Mã xác minh</label>
                <input id="account-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={actions.code} onChange={(event) => actions.setCode(event.target.value)} disabled={actions.busy} required />
                <button className="button" disabled={actions.busy}>Đăng nhập</button>
                <div className="status-actions">
                  <button type="button" className="button button-secondary" disabled={actions.busy} onClick={() => void actions.sendCode()}>Gửi lại mã</button>
                  <button type="button" className="button button-secondary" disabled={actions.busy} onClick={actions.editEmail}>Đổi email</button>
                </div>
              </>
            ) : (
              <>
                <label htmlFor="account-email">Email</label>
                <input id="account-email" type="email" autoComplete="email" value={actions.email} onChange={(event) => actions.setEmail(event.target.value)} disabled={actions.busy} required />
                <button className="button" disabled={actions.busy}>Gửi mã đăng nhập</button>
              </>
            )}
          </form>
          {googleCallbackFailed && (
            <p role="alert">Không hoàn tất được đăng nhập Google. Vui lòng thử lại.</p>
          )}
        </div>
      )}
      {actions.status && <p role={actions.status.error ? 'alert' : 'status'}>{actions.status.text}</p>}
      <Link className="back-link" to="/learn">Về lộ trình</Link>
    </section>
  )
}
