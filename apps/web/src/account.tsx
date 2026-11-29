import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useSession } from './session-context'

type AuthMode = 'register' | 'login'

export function AccountScreen() {
  const {
    state,
    retryConnection,
    startGuestSession,
    registerAccount,
    loginAccount,
    logoutAccount,
  } = useSession()

  const [mode, setMode] = useState<AuthMode>('register')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ error: boolean; text: string } | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy) return

    setBusy(true)
    setStatusMessage(null)
    try {
      if (mode === 'register') {
        await registerAccount(email, password)
        setStatusMessage({
          error: false,
          text: 'Đã đăng ký và đồng bộ tài khoản với PostgreSQL.',
        })
      } else {
        await loginAccount(email, password)
        setStatusMessage({
          error: false,
          text: 'Đăng nhập thành công. Tiến độ từ PostgreSQL đã được tải.',
        })
      }
      setPassword('')
    } catch (error) {
      setStatusMessage({
        error: true,
        text: error instanceof Error ? error.message : 'Không xử lý được yêu cầu tài khoản.',
      })
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    if (busy) return
    setBusy(true)
    setStatusMessage(null)
    try {
      await logoutAccount()
      setStatusMessage({
        error: false,
        text: 'Đã đăng xuất khỏi tài khoản.',
      })
    } catch (error) {
      setStatusMessage({
        error: true,
        text: error instanceof Error ? error.message : 'Chưa thể đăng xuất lúc này.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page-content account-page" aria-labelledby="account-heading">
      <p className="eyebrow">Đồng bộ PostgreSQL</p>
      <h1 id="account-heading">Tài khoản Haru</h1>

      {state.status === 'loading' && (
        <p role="status">Đang kiểm tra phiên đăng nhập với máy chủ…</p>
      )}

      {state.status === 'error' && (
        <div className="status-panel error" role="alert">
          <p>⚠ {state.errorMessage}</p>
          <button type="button" className="button" onClick={() => { void retryConnection() }}>
            Thử lại
          </button>
        </div>
      )}

      {state.status === 'ready' && !state.user.isGuest && (
        <div className="status-panel success account-panel">
          <p>
            ✓ Đang đăng nhập bằng <strong>{state.user.email}</strong>.
          </p>
          <p>Tiến độ học và cài đặt học tập được lưu trực tiếp trên cơ sở dữ liệu PostgreSQL.</p>
          <div className="status-actions">
            <Link className="button" to="/learn">
              Tiếp tục học
            </Link>
            <button
              type="button"
              className="button button-secondary"
              disabled={busy}
              onClick={() => { void handleLogout() }}
            >
              {busy ? 'Đang đăng xuất…' : 'Đăng xuất'}
            </button>
          </div>
        </div>
      )}

      {(state.status === 'signed_out' || (state.status === 'ready' && state.user.isGuest)) && (
        <div className="status-panel account-panel">
          {state.status === 'ready' && state.user.isGuest ? (
            <p className="account-note">
              Bạn đang học bằng <strong>phiên khách trên máy chủ PostgreSQL</strong>. Khi đăng ký tài khoản ở dưới, toàn bộ tiến độ và cài đặt hiện tại sẽ được gắn vào tài khoản mới của bạn.
            </p>
          ) : (
            <div className="account-signed-out">
              <p>Bạn đang ở trạng thái đăng xuất. Hãy đăng nhập, tạo tài khoản mới hoặc tiếp tục bằng phiên khách.</p>
              <button
                type="button"
                className="button button-secondary"
                disabled={busy}
                onClick={() => { void startGuestSession() }}
              >
                Tiếp tục học thử (Khách)
              </button>
            </div>
          )}

          <div className="auth-mode-switch" role="group" aria-label="Chọn thao tác tài khoản">
            <button
              type="button"
              className={mode === 'register' ? 'segmented-btn is-selected' : 'segmented-btn'}
              aria-pressed={mode === 'register'}
              onClick={() => {
                setMode('register')
                setStatusMessage(null)
              }}
            >
              {state.status === 'ready' && state.user.isGuest ? 'Nâng cấp thành tài khoản' : 'Đăng ký'}
            </button>
            <button
              type="button"
              className={mode === 'login' ? 'segmented-btn is-selected' : 'segmented-btn'}
              aria-pressed={mode === 'login'}
              onClick={() => {
                setMode('login')
                setStatusMessage(null)
              }}
            >
              Đăng nhập tài khoản có sẵn
            </button>
          </div>

          <form className="account-form" onSubmit={(event) => { void handleSubmit(event) }}>
            <div className="field-group">
              <label htmlFor="account-email">Email</label>
              <input
                id="account-email"
                type="email"
                autoComplete="email"
                required
                disabled={busy}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ban@example.com"
              />
            </div>

            <div className="field-group">
              <label htmlFor="account-password">Mật khẩu (tối thiểu 8 ký tự)</label>
              <input
                id="account-password"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                minLength={8}
                required
                disabled={busy}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </div>

            <button className="button" type="submit" disabled={busy}>
              {busy
                ? 'Đang xử lý…'
                : mode === 'register'
                  ? 'Tạo tài khoản Haru'
                  : 'Đăng nhập'}
            </button>
          </form>
        </div>
      )}

      {statusMessage && (
        <div
          className={statusMessage.error ? 'status-panel error' : 'status-panel success'}
          role={statusMessage.error ? 'alert' : 'status'}
        >
          <p>{statusMessage.text}</p>
        </div>
      )}

      <Link className="back-link" to="/learn">
        ← Về lộ trình học
      </Link>
    </section>
  )
}
