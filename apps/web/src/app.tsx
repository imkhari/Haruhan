import { AccountProvider, useAccount } from '@haru/account'
import { authClient } from './auth-client'
import { AccountScreen } from './account'
import { useEffect, useId, useRef } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router'
import type { LearningPathLesson } from '@haru/learning'
import { lessonCatalog } from './catalog'
import { LearningProvider, useLearning } from './learning-context'
import { LessonScreen } from './lesson'

function ProgressSummary({ completedCount, totalCount }: { completedCount: number; totalCount: number }) {
  const progressId = useId()
  return (
    <div className="progress-summary">
      <div className="progress-header">
        <label htmlFor={progressId}>Tiến độ lộ trình</label>
        <span>{completedCount}/{totalCount} bài đã hoàn thành</span>
      </div>
      <progress id={progressId} value={completedCount} max={totalCount} />
    </div>
  )
}

function LessonStatusBadge({ item, completedCount }: { item: LearningPathLesson; completedCount: number }) {
  if (item.completed) {
    return <span className="status-badge status-done">✓ Đã hoàn thành</span>
  }
  if (item.isNext) {
    return (
      <span className="status-badge status-next">
        {completedCount > 0 ? '→ Đang học' : '→ Tiếp theo'}
      </span>
    )
  }
  return <span className="status-badge status-todo">Chưa học</span>
}

function LessonCard({ item, completedCount }: { item: LearningPathLesson; completedCount: number }) {
  const { lesson } = item
  return (
    <Link to={`/learn/hangeul/${lesson.slug}`} className="lesson-card">
      <span className="lesson-icon" lang="ko" aria-hidden="true">한</span>
      <span className="lesson-summary">
        <strong>{lesson.titleVi}</strong>
        <span>{lesson.objectiveVi}</span>
      </span>
      <span className="lesson-meta">
        <LessonStatusBadge item={item} completedCount={completedCount} />
        {lesson.status === 'draft' && <span className="sample-label">Bản xem trước</span>}
      </span>
    </Link>
  )
}

function EmptyCatalog() {
  return <p className="catalog-empty">Bài Hangeul đầu tiên đang được chuẩn bị.</p>
}

function Home() {
  const { state, refresh } = useLearning()
  const fallbackLessons = lessonCatalog.list()
  const firstFallback = fallbackLessons[0]

  function renderHeroAction() {
    if (state.status === 'loading') {
      return (
        <p className="hero-status" role="status">
          Đang tải tiến độ…
        </p>
      )
    }

    if (state.status === 'error') {
      return (
        <div className="hero-actions">
          <Link className="button" to="/learn">Khám phá lộ trình</Link>
          <button type="button" className="button button-hero-retry" onClick={() => { void refresh() }}>
            Thử lại tải tiến độ
          </button>
        </div>
      )
    }

    const { path } = state
    if (path.totalCount === 0) {
      return <Link className="button" to="/learn">Khám phá lộ trình</Link>
    }
    if (path.nextLesson) {
      return (
        <Link className="button" to={`/learn/hangeul/${path.nextLesson.slug}`}>
          {path.completedCount > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
        </Link>
      )
    }
    return <Link className="button" to="/learn">Xem lộ trình</Link>
  }

  function renderHomeLesson() {
    if (state.status === 'loading') {
      return (
        <p className="catalog-empty" role="status">
          Đang tải tiến độ học…
        </p>
      )
    }

    if (state.status === 'error') {
      return (
        <div className="status-panel status-panel-error" role="alert">
          <p>⚠ {state.errorMessage}</p>
          <div className="status-actions">
            <button type="button" className="button" onClick={() => { void refresh() }}>
              Thử lại
            </button>
            {firstFallback && (
              <Link className="button button-secondary" to={`/learn/hangeul/${firstFallback.slug}`}>
                Mở bài đầu tiên
              </Link>
            )}
          </div>
        </div>
      )
    }

    const { path } = state
    if (path.totalCount === 0) {
      return <EmptyCatalog />
    }

    const featuredItem = path.items.find((item) => item.lesson.id === path.nextLesson?.id) ?? path.items[0]

    return (
      <div className="home-progress-stack">
        <ProgressSummary completedCount={path.completedCount} totalCount={path.totalCount} />
        {featuredItem && <LessonCard item={featuredItem} completedCount={path.completedCount} />}
      </div>
    )
  }

  const sectionTitle = state.status === 'ready' && state.path.isCompletedAll
    ? 'Lộ trình đã hoàn thành'
    : state.status === 'ready' && state.path.completedCount > 0
      ? 'Bài tiếp theo'
      : 'Bài đầu tiên'

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Học tiếng Hàn<br />mỗi ngày.</h1>
          <p>Mỗi ngày một chút, bắt đầu từ bảng chữ cái Hangeul.</p>
          {renderHeroAction()}
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="hero-orbit" />
          <span className="hero-tile hero-tile-back" lang="ko">ㅎ</span>
          <span className="hero-tile hero-tile-front" lang="ko">ㅏ</span>
        </div>
      </section>
      <section className="home-lesson" aria-labelledby="first-lesson">
        <h2 id="first-lesson">{sectionTitle}</h2>
        {renderHomeLesson()}
      </section>
    </>
  )
}

function LearningPathScreen() {
  const { state, refresh } = useLearning()
  const fallbackLessons = lessonCatalog.list()

  return (
    <section className="page-content">
      <h1>Lộ trình Hangeul</h1>
      <p>Bắt đầu nhận diện chữ Hàn, từng nhóm ký tự một.</p>
      {state.status === 'loading' && (
        <p className="catalog-empty path-state" role="status">Đang tải tiến độ…</p>
      )}
      {state.status === 'error' && (
        <div className="status-panel status-panel-error path-state" role="alert">
          <p>⚠ {state.errorMessage}</p>
          <button type="button" className="button" onClick={() => { void refresh() }}>
            Thử lại
          </button>
        </div>
      )}
      {state.status === 'ready' && state.path.totalCount > 0 && (
        <div className="path-overview">
          <ProgressSummary
            completedCount={state.path.completedCount}
            totalCount={state.path.totalCount}
          />
          {state.path.nextLesson && (
            <Link className="button" to={`/learn/hangeul/${state.path.nextLesson.slug}`}>
              {state.path.completedCount > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
            </Link>
          )}
        </div>
      )}
      {state.status === 'ready' ? (
        state.path.items.length > 0 ? (
          <ol className="catalog-list">
            {state.path.items.map((item) => (
              <li key={item.lesson.id}>
                <LessonCard item={item} completedCount={state.path.completedCount} />
              </li>
            ))}
          </ol>
        ) : <EmptyCatalog />
      ) : fallbackLessons.length > 0 ? (
        <ol className="catalog-list">
          {fallbackLessons.map((lesson, index) => (
            <li key={lesson.id}>
              <LessonCard
                item={{ lesson, completed: false, isNext: index === 0 }}
                completedCount={0}
              />
            </li>
          ))}
        </ol>
      ) : <EmptyCatalog />}
    </section>
  )
}

function Lesson() {
  const { slug } = useParams()
  const lesson = slug ? lessonCatalog.findBySlug(slug) : undefined
  return lesson ? <LessonScreen key={lesson.id} lesson={lesson} /> : <NotFound />
}

function NotFound() {
  return (
    <section className="page-content">
      <h1>Không tìm thấy trang</h1>
      <p>Bạn có thể chọn một bài từ lộ trình Hangeul.</p>
      <Link className="button" to="/learn">Về lộ trình</Link>
    </section>
  )
}

export function App() {
  return (
    <AccountProvider client={authClient} fallback={<main className="site-width main-content" role="status">Đang khôi phục phiên đăng nhập…</main>}>
      <AppContent />
    </AccountProvider>
  )
}

function AppContent() {
  const { account } = useAccount()
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)

  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname
      main.current?.focus()
      window.scrollTo(0, 0)
    }
  }, [pathname])

  return (
    <LearningProvider key={account?.id ?? 'guest'}>
      <a className="skip-link" href="#main">Chuyển đến nội dung</a>
      <header className="site-header">
        <div className="site-width header-inner">
          <Link to="/" className="wordmark" aria-label="Haru, trang chủ">haru.</Link>
          <nav aria-label="Điều hướng chính" className="flex items-center gap-1 sm:gap-3">
            <NavLink end to="/">Trang chủ</NavLink>
            <NavLink to="/learn">Lộ trình</NavLink>
            <NavLink to="/account">Tài khoản</NavLink>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} ref={main} className="site-width main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/learn" element={<LearningPathScreen />} />
          <Route path="/account" element={<AccountScreen />} />
          <Route path="/learn/hangeul/:slug" element={<Lesson />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </LearningProvider>
  )
}
