import { ResumeCard } from './resume-card'
import { resolveStudyResume } from '@haru/learning'
import { useStudy } from './study-context'
import { textbookUnits, textbookVolumes } from './catalog'
import { useId } from 'react'
import { Link } from 'react-router'
import { lessonCatalog } from './catalog'
import { useLearning } from './learning-context'
import { useSession } from './session-context'

export function StudySummary({ page }: { page: 'home' | 'path' }) {
  const { state, refresh } = useLearning()
  const { startGuestSession, state: sessionState } = useSession()
  const headingId = useId()
  const isGuest = sessionState.status !== 'ready' || sessionState.user.isGuest
  const isHome = page === 'home'
  const Heading = isHome ? 'h1' : 'h3'
  const {resume}=useStudy()
  const hasResume=!isGuest&&Boolean(resolveStudyResume(resume.checkpoint,lessonCatalog.list(),textbookUnits,textbookVolumes))
  const path = state.status === 'ready' ? state.path : undefined
  const nextLesson = path?.nextLesson
  const reviewLesson = path?.isCompletedAll ? path.items[0]?.lesson : undefined
  const suggestedLesson = nextLesson ?? reviewLesson
  const lessonAction = nextLesson
    ? (path?.completedCount ? 'Tiếp tục học' : 'Bắt đầu học')
    : 'Ôn lại'
  const hasLessons = lessonCatalog.list().length > 0

  return (
    <section className="study-summary" aria-labelledby={headingId}>
      <div className="study-summary-intro">
        <span className="study-summary-mark" aria-hidden="true" lang="ko">한</span>
        <div className="study-summary-heading">
          <p className="eyebrow">{isHome ? 'Chặng 1' : 'Hành trình học'}</p>
          <Heading id={headingId}>{isHome ? 'Học tiếng Hàn, từng bước mỗi ngày.' : 'Học tiếp mỗi ngày'}</Heading>
          <p className="study-summary-current">{isHome ? 'Học theo giáo trình, luyện tập và ôn lại cùng Haru.' : 'Chặng 1 · Hangeul cơ bản'}</p>
        </div>
      </div>

      <div className="study-summary-progress">
        {isHome && isGuest ? <div className="study-summary-action"><p>Chọn giáo trình và bắt đầu theo nhịp của bạn.</p><Link className="button" to="/learn">Bắt đầu học →</Link></div> : null}
        {!(isHome && isGuest) && <>{state.status === 'loading' && <p role="status">Đang tải tiến độ…</p>}

        {state.status === 'error' && (
          <div className="study-summary-message">
            <p className="study-summary-error" role="alert">⚠ {state.errorMessage}</p>
            <button type="button" className="button button-secondary button-compact" onClick={() => { void refresh() }}>
              Thử lại
            </button>
          </div>
        )}

        {state.status === 'unauthenticated' && (
          <>
            <p>Bạn chưa đăng nhập. Đăng nhập để khôi phục tiến độ.</p>
            <div className="status-actions">
              <button type="button" className="button" onClick={() => { void startGuestSession() }}>
                Học thử ngay
              </button>
              <Link className="button button-secondary" to="/account">Đăng nhập</Link>
            </div>
          </>
        )}

        {path && path.totalCount > 0 && (
          <>
            <div className="study-progress-meta">
              <span>Tiến độ chặng</span>
              <strong>{path.completedCount}/{path.totalCount} bài ({Math.round(path.completedCount / path.totalCount * 100)}%)</strong>
            </div>
            <progress
              className="progress-meter"
              value={path.completedCount}
              max={path.totalCount}
              aria-label="Tiến độ chặng Hangeul cơ bản"
            />
            {hasResume && <ResumeCard />}
            {suggestedLesson && !hasResume && (
              <div className="study-summary-action">
                <div>
                  <span className="study-summary-action-label">{nextLesson ? 'Bài kế tiếp' : 'Bài ôn tập'}</span>
                  <strong>{suggestedLesson.titleVi}</strong>
                </div>
                <Link className="button" to={`/learn/hangeul/${suggestedLesson.slug}`}>
                  {lessonAction}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            )}
          </>
        )}

        {!hasLessons && <p>Đang chuẩn bị bài học.</p>}</> }
      </div>
    </section>
  )
}
