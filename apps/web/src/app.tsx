import { StudyProvider } from './study-context'
import { ConnectionStatus } from './connection-status'
import { AlphabetPage } from './alphabet'
import { Link, Route, Routes, useParams } from 'react-router'
import { AccountScreen } from './account'
import { AppShell } from './app-shell'
import { lessonCatalog } from './catalog'
import { GrammarPage } from './grammar'
import { HomePage } from './home'
import { LearnPathPage } from './learn-path'
import { LearningProvider } from './learning-context'
import { LessonScreen } from './lesson'
import { ModulePlaceholderPage } from './module-placeholder'
import { PreferencesProvider } from './preferences-context'
import { ReviewPage } from './review'
import { SessionProvider, useSession } from './session-context'
import { TextbookUnitPage } from './textbook-unit'
import { TextbookVolumePage } from './textbook-volume'
import { VocabPage } from './vocab'
import { SupportPage } from './support'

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

function TextbookUnitRoute(){
 const {volume,unitSlug}=useParams()
 return <TextbookUnitPage key={`${volume}/${unitSlug}`}/>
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
    <PreferencesProvider key={sessionKey}>
      <StudyProvider key={sessionState.status === 'ready' ? sessionState.token : sessionState.status}><LearningProvider>
        <AppShell>
          <ConnectionStatus />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/learn" element={<LearnPathPage />} />
            <Route path="/learn/hangeul/:slug" element={<LessonRoute />} />
            <Route path="/alphabet" element={<AlphabetPage />} />
            <Route path="/vocab" element={<VocabPage />} />
            <Route path="/textbook/:volume" element={<TextbookVolumePage />} />
            <Route path="/textbook/:volume/:unitSlug" element={<TextbookUnitRoute />} />
            <Route path="/grammar" element={<GrammarPage />} />
            <Route path="/grammar/:volume" element={<GrammarPage />} />
            <Route path="/grammar/:volume/:unit" element={<GrammarPage />} />
            <Route path="/grammar/:volume/:unit/:point" element={<GrammarPage />} />
            <Route path="/coming/:feature" element={<ModulePlaceholderPage title="Tính năng đang được chuẩn bị" subtitle="Haru đang phát triển tính năng này." plannedFocus="Bạn có thể tiếp tục học với giáo trình hiện có." />} />
            <Route path="/review" element={<ReviewPage />} />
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
            <Route path="/support" element={<SupportPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AppShell>
      </LearningProvider></StudyProvider>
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
