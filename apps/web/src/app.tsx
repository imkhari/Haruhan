import { AlphabetPage } from './alphabet'
import { Link, Route, Routes, useParams } from 'react-router'
import { AccountScreen } from './account'
import { AppShell } from './app-shell'
import { lessonCatalog } from './catalog'
import { HomePage } from './home'
import { LearnPathPage } from './learn-path'
import { LearningProvider } from './learning-context'
import { LessonScreen } from './lesson'
import { ModulePlaceholderPage } from './module-placeholder'
import { PreferencesProvider } from './preferences-context'
import { SessionProvider, useSession } from './session-context'

function LessonRoute() {
  const { slug } = useParams()
  const lesson = slug ? lessonCatalog.findBySlug(slug) : undefined

  if (!lesson) {
    return (
      <section className="page-content not-found" aria-labelledby="missing-lesson-title">
        <h1 id="missing-lesson-title">Không tìm thấy bài học</h1>
        <p>Bài học bạn tìm hiện chưa có trong lộ trình hoặc đã được chuyển tên.</p>
        <Link className="button" to="/learn">
          Về lộ trình học
        </Link>
      </section>
    )
  }

  return <LessonScreen key={lesson.id} lesson={lesson} />
}

function NotFound() {
  return (
    <section className="page-content not-found" aria-labelledby="not-found-title">
      <h1 id="not-found-title">Không tìm thấy trang</h1>
      <p>Đường dẫn này chưa tồn tại trên Haru.</p>
      <div className="status-actions">
        <Link className="button" to="/">
          Về trang chủ
        </Link>
        <Link className="button button-secondary" to="/learn">
          Mở lộ trình
        </Link>
      </div>
    </section>
  )
}

function ScopedLearningApp() {
  const { state: sessionState } = useSession()
  const sessionKey = sessionState.status === 'ready' ? sessionState.user.id : sessionState.status

  return (
    <PreferencesProvider>
      <LearningProvider>
        <AppShell>
          <Routes key={sessionKey}>
            <Route path="/" element={<HomePage />} />
            <Route path="/learn" element={<LearnPathPage />} />
            <Route path="/learn/hangeul/:slug" element={<LessonRoute />} />
            <Route path="/alphabet" element={<AlphabetPage />} />
            <Route
              path="/vocab"
              element={(
                <ModulePlaceholderPage
                  title="Từ vựng theo chủ đề"
                  subtitle="Kho từ vựng nền tảng TOPIK I chia theo chủ đề đời sống và ví dụ tiếng Việt."
                  plannedFocus="Nội dung từ vựng đang được biên soạn và gắn bản ghi phát âm. Bạn có thể hoàn thành Hangeul cơ bản trước."
                />
              )}
            />
            <Route
              path="/grammar"
              element={(
                <ModulePlaceholderPage
                  title="Ngữ pháp tiếng Hàn"
                  subtitle="Hệ thống mẫu câu cơ bản, tiểu từ và hướng dẫn tránh nhầm lẫn cho người Việt."
                  plannedFocus="Chặng ngữ pháp sẽ kết nối với vốn từ vựng TOPIK I sau khi hoàn thiện bảng chữ cái Hangeul."
                />
              )}
            />
            <Route
              path="/review"
              element={(
                <ModulePlaceholderPage
                  title="Ôn tập thông minh"
                  subtitle="Tổng hợp nhanh những ký tự, từ vựng và câu quiz bạn cần củng cố."
                  plannedFocus="Hệ thống nhắc ôn sẽ dựa trực tiếp trên lịch sử hoàn thành và kết quả quiz lưu trong PostgreSQL."
                />
              )}
            />
            <Route
              path="/dictionary"
              element={(
                <ModulePlaceholderPage
                  title="Tra từ điển Hàn – Việt"
                  subtitle="Tìm nghĩa tiếng Việt, cách chia cơ bản và ví dụ sử dụng thực tế."
                  plannedFocus="Mục tra từ điển sẽ sẵn sàng ở chặng mở rộng dữ liệu máy chủ."
                />
              )}
            />
            <Route path="/account" element={<AccountScreen />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppShell>
      </LearningProvider>
    </PreferencesProvider>
  )
}

export function App() {
  return (
    <SessionProvider>
      <ScopedLearningApp />
    </SessionProvider>
  )
}
