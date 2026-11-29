import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { LEARNING_NAV_ITEMS, type NavIconName } from './navigation'
import { usePreferences } from './preferences-context'
import { useSession } from './session-context'
import { SettingsDialog } from './settings-dialog'

function NavIcon({ name }: { name: NavIconName }) {
  const paths: Record<NavIconName, ReactNode> = {
    home: <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
    map: <path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4Zm0 0v13m6-10.5v13" />,
    alphabet: <path d="M5 7h8M9 7v11m-4 0h8m3-11h3v11m-3-5h3" />,
    vocab: <path d="M5 4h11a3 3 0 0 1 3 3v13H7a2 2 0 0 0-2 2V4Zm0 14h14" />,
    grammar: <path d="M4 6h16M4 12h10M4 18h14" />,
    review: <path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.7L4 15.5M4 20v-4.5h4.5" />,
    dictionary: <path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.3-4.3" />,
    settings: <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-2.1 1.6.9-2 3.4-1.8-.5a7.3 7.3 0 0 1-1.9 1.1l-.4 1.8h-4l-.4-1.8a7.3 7.3 0 0 1-1.9-1.1l-1.8.5-2-3.4 1.6-.9a6.8 6.8 0 0 1 0-2.2L4.8 9.8l2-3.4 1.8.5a7.3 7.3 0 0 1 1.9-1.1l.4-1.8h4l.4 1.8a7.3 7.3 0 0 1 1.9 1.1l1.8-.5 2 3.4-1.6.9a6.8 6.8 0 0 1 0 2.2Z" />,
    account: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />,
  }

  return (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function SidebarNavContent({
  onNavigate,
  onOpenSettings,
}: {
  onNavigate?: () => void
  onOpenSettings(): void
}) {
  const { state: sessionState } = useSession()

  const sessionSummary =
    sessionState.status === 'ready'
      ? sessionState.user.isGuest
        ? 'Phiên khách'
        : (sessionState.user.email ?? 'Tài khoản Haru')
      : sessionState.status === 'error'
        ? 'Mất kết nối'
        : sessionState.status === 'signed_out'
          ? 'Chưa đăng nhập'
          : 'Đang kết nối…'

  return (
    <>
      <div className="sidebar-brand">
        <Link className="brand-lockup" to="/" onClick={onNavigate}>
          <span className="brand-mark" aria-hidden="true">ㅎ</span>
          <span>
            <span className="brand-name">Haru</span>
            <span className="brand-tagline">Học tiếng Hàn mỗi ngày</span>
          </span>
        </Link>
      </div>

      <div className="nav-group">
        <p className="nav-group-label" id="nav-group-learning">HỌC TẬP</p>
        <ul className="nav-list" aria-labelledby="nav-group-learning">
          {LEARNING_NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}
                onClick={onNavigate}
              >
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>

      <div className="nav-group">
        <p className="nav-group-label" id="nav-group-system">HỆ THỐNG</p>
        <ul className="nav-list" aria-labelledby="nav-group-system">
          <li>
            <button
              type="button"
              className="nav-link nav-action"
              onClick={() => {
                onNavigate?.()
                onOpenSettings()
              }}
            >
              <NavIcon name="settings" />
              <span>Cài đặt học tập</span>
            </button>
          </li>
          <li>
            <NavLink
              to="/account"
              className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}
              onClick={onNavigate}
            >
              <NavIcon name="account" />
              <span>Tài khoản</span>
            </NavLink>
          </li>
        </ul>
      </div>

      <div className="sidebar-footer">
        <p className="session-pill">{sessionSummary}</p>
      </div>
    </>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const { state: preferencesState } = usePreferences()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const drawerRef = useRef<HTMLDialogElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const settingsTriggerRef = useRef<HTMLElement | null>(null)
  const wasDrawerOpen = useRef(false)
  const drawerTitleId = useId()

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = () => {
      if (media.matches) setDrawerOpen(false)
    }
    closeOnDesktop()
    media.addEventListener('change', closeOnDesktop)
    return () => media.removeEventListener('change', closeOnDesktop)
  }, [])

  useEffect(() => {
    const dialog = drawerRef.current
    if (!dialog) return

    if (drawerOpen && !dialog.open) {
      wasDrawerOpen.current = true
      dialog.showModal()
    } else if (!drawerOpen && dialog.open) {
      dialog.close()
    } else if (!drawerOpen && wasDrawerOpen.current) {
      wasDrawerOpen.current = false
      if (!settingsOpen) {
        menuButtonRef.current?.focus()
      }
    }
  }, [drawerOpen, settingsOpen])

  function handleOpenSettings() {
    settingsTriggerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSettingsOpen(true)
  }

  function handleCloseSettings() {
    setSettingsOpen(false)
    const trigger = settingsTriggerRef.current
    settingsTriggerRef.current = null
    if (trigger && trigger.isConnected) {
      window.requestAnimationFrame(() => trigger.focus())
    }
  }

  const shellClass =
    preferencesState.preferences.textScale === 'large'
      ? 'app-shell text-scale-large'
      : 'app-shell'

  return (
    <div className={shellClass}>
      <a className="skip-link" href="#main-content">
        Bỏ qua tới nội dung chính
      </a>

      <aside className="desktop-sidebar" aria-label="Điều hướng Haru">
        <nav className="sidebar-nav" aria-label="Thanh bên Haru">
          <SidebarNavContent onOpenSettings={handleOpenSettings} />
        </nav>
      </aside>

      <div className="shell-body">
        <header className="mobile-header">
          <button
            ref={menuButtonRef}
            type="button"
            className="menu-button"
            aria-label="Mở menu điều hướng"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
            </svg>
          </button>
          <Link className="mobile-brand" to="/">
            <span className="brand-mark brand-mark-small" aria-hidden="true">ㅎ</span>
            <span>Haru</span>
          </Link>
          <button
            type="button"
            className="mobile-settings-btn"
            onClick={handleOpenSettings}
          >
            Cài đặt
          </button>
        </header>

        <main id="main-content" className="page-main" tabIndex={-1}>
          {children}
        </main>
      </div>

      <dialog
        ref={drawerRef}
        className="nav-drawer-dialog"
        aria-labelledby={drawerTitleId}
        onClose={() => {
          setDrawerOpen(false)
          if (!settingsOpen) {
            window.requestAnimationFrame(() => menuButtonRef.current?.focus())
          }
        }}
        onClick={(event) => {
          if (event.target === drawerRef.current) {
            setDrawerOpen(false)
          }
        }}
      >
        <div className="nav-drawer-panel">
          <div className="nav-drawer-top">
            <h1 id={drawerTitleId} className="nav-drawer-title">Menu Haru</h1>
            <button
              type="button"
              className="button button-secondary button-compact"
              onClick={() => setDrawerOpen(false)}
            >
              Đóng
            </button>
          </div>
          <nav className="sidebar-nav" aria-label="Điều hướng di động">
            <SidebarNavContent
              onNavigate={() => setDrawerOpen(false)}
              onOpenSettings={handleOpenSettings}
            />
          </nav>
        </div>
      </dialog>

      <SettingsDialog
        open={settingsOpen}
        onClose={handleCloseSettings}
      />
    </div>
  )
}
