import { useEffect, useRef } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router'
import { getLessonPreview, introductoryHangeul } from '@haru/learning'

const lessonPath = `/learn/hangeul/${introductoryHangeul.slug}`

function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Học tiếng Hàn<br />mỗi ngày.</h1>
          <p>Mỗi ngày một chút, bắt đầu từ bảng chữ cái Hangeul.</p>
          <Link className="button" to="/learn">Khám phá lộ trình</Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="hero-orbit" />
          <span className="hero-tile hero-tile-back" lang="ko">ㅎ</span>
          <span className="hero-tile hero-tile-front" lang="ko">ㅏ</span>
        </div>
      </section>
      <section className="home-lesson" aria-labelledby="first-lesson">
        <h2 id="first-lesson">Bài đầu tiên</h2>
        <LessonCard />
      </section>
    </>
  )
}

function LessonCard() {
  return (
    <Link to={lessonPath} className="lesson-card">
      <span className="lesson-icon" lang="ko" aria-hidden="true">한</span>
      <span className="lesson-summary">
        <strong>{introductoryHangeul.title}</strong>
        <span>{introductoryHangeul.objective}</span>
      </span>
      <span className="sample-label">Bài mẫu</span>
    </Link>
  )
}

function LearningPath() {
  return (
    <section className="page-content">
      <h1>Lộ trình Hangeul</h1>
      <p>Bắt đầu nhận diện chữ Hàn, từng nhóm ký tự một.</p>
      <LessonCard />
    </section>
  )
}

function Lesson() {
  const { slug } = useParams()
  const lesson = slug ? getLessonPreview(slug) : undefined

  if (!lesson) return <NotFound />

  return (
    <section className="page-content">
      <Link className="back-link" to="/learn">Về lộ trình</Link>
      <h1>{lesson.title}</h1>
      <p>{lesson.objective}</p>
      <ul className="glyph-grid" aria-label="Nguyên âm trong bài mẫu">
        {lesson.glyphs.map((glyph) => <li key={glyph} lang="ko">{glyph}</li>)}
      </ul>
      <p className="lesson-note">Đây là bài mẫu. Nội dung học và phần nghe đang được chuẩn bị.</p>
    </section>
  )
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
    <>
      <a className="skip-link" href="#main">Chuyển đến nội dung</a>
      <header className="site-header">
        <div className="site-width header-inner">
          <Link to="/" className="wordmark" aria-label="Haru, trang chủ">haru.</Link>
          <nav aria-label="Điều hướng chính" className="flex items-center gap-1 sm:gap-3">
            <NavLink end to="/">Trang chủ</NavLink>
            <NavLink to="/learn">Lộ trình</NavLink>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} ref={main} className="site-width main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/learn" element={<LearningPath />} />
          <Route path="/learn/hangeul/:slug" element={<Lesson />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  )
}
