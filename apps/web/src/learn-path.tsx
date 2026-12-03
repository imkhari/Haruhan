import { useSession } from './session-context'
import { Link } from 'react-router'
import { groupHangeulItems, type HangeulLesson } from '@haru/learning'
import { lessonCatalog, lessonGroups } from './catalog'
import { useLearning } from './learning-context'
import { textbookVolumes, textbookUnits } from './catalog'
import { usePathOverview } from './use-path-overview'
import { useStudy } from './study-context'
import { resolveStudyResume } from '@haru/learning'
import { StudySummary } from './study-summary'

export function LearnPathPage() {
  const { state } = useLearning()
  const { state: sessionState } = useSession()
  const isMember = sessionState.status === 'ready' && !sessionState.user.isGuest
  const { summaries, error, refresh } = usePathOverview()
  const { resume } = useStudy()
  const target = resolveStudyResume(resume.checkpoint, lessonCatalog.list(), textbookUnits, textbookVolumes)
  const stages = [
    { id: 'stage-1-hangeul', glyph: '한글', title: 'Hangeul cơ bản', stageLabel: 'Nhập môn', description: 'Nền tảng: nguyên âm, phụ âm, ghép âm tiết, patchim và quy tắc phát âm.', to: '/learn', status: 'active', ctaLabel: 'Xem 7 bài Hangeul' },
    ...textbookVolumes.map((volume) => ({ id: volume.id, glyph: String(volume.number).padStart(2, '0'), title: volume.titleVi, stageLabel: `Quyển ${volume.number} · Tiếng Hàn tổng hợp`, description: volume.subtitleVi, to: `/textbook/${volume.slug}`, status: volume.status, ctaLabel: 'Vào học' })),
  ]
  const items: readonly { lesson: HangeulLesson; completed: boolean | undefined; isNext: boolean }[] =
    state.status === 'ready'
    ? state.path.items
    : lessonCatalog.list().map((lesson) => ({ lesson, completed: undefined, isNext: false }))

  const groupedLessons = groupHangeulItems(lessonGroups, items)

  return (
    <div className="learn-page">
      <header className="journey-heading"><span className="journey-title-icon" aria-hidden="true">↳</span><div><h1>Lộ trình học tiếng Hàn</h1><p>Từ Hangeul đến sáu quyển Tiếng Hàn tổng hợp. Chọn chặng phù hợp và học theo nhịp của bạn.</p></div></header>
      <div className="journey-summary"><h2>Hành trình của bạn <span aria-hidden="true">⚑</span></h2>
        {target && resume.status === 'ready' ? <p>Bạn đang học: <strong>{target.title}</strong> · {target.subtitle}</p> : null}
        <StudySummary page="path" />
      </div>
      {error && <div className="status-panel error" role="alert"><p>Chưa tải được tiến độ giáo trình. Bạn vẫn có thể chọn bài học.</p><button className="button button-secondary" onClick={() => { void refresh() }}>Thử lại tiến độ giáo trình</button></div>}
      <ol className="stage-timeline" aria-label="Các chặng học">
        {stages.map((stage) => {
          const isActive = stage.status === 'active'
          const isHangeul = stage.to === '/learn'
          const summary = summaries?.find((entry) => entry.volume.id === stage.id)
          const total = isHangeul ? lessonCatalog.list().length : textbookUnits.filter((unit) => unit.volumeId === stage.id).length
          const completed = !isMember ? undefined : isHangeul ? (state.status === 'ready' ? state.path.completedCount : undefined) : summary?.completedUnitCount
          const progressKnown = completed !== undefined

          return (
            <li key={stage.id} className="timeline-step" data-stage={stage.id}>
              <span className="timeline-mark" aria-hidden="true" lang="ko">{stage.glyph}</span>
              <section className="timeline-stage" aria-labelledby={stage.id}>
                <div className="timeline-stage-header">
                  <div>
                    <p className="stage-label">{stage.stageLabel}</p>
                    <h2 id={stage.id}>{stage.title}</h2>
                  </div>
                  <span className={isActive ? 'pill pill-ready' : 'pill pill-upcoming'}>
                    {!isActive ? 'Đang chuẩn bị' : completed === total && total > 0 ? 'Đã hoàn thành' : completed ? 'Đang học' : 'Đang mở'}
                  </span>
                </div>
                <p className="card-description">{stage.description}</p>
                <div className="journey-skills"><span>Từ vựng</span><span>{isHangeul ? 'Phát âm' : 'Ngữ pháp'}</span><span>{isHangeul ? 'Nhận diện chữ' : 'Luyện tập'}</span></div>
                {isActive && <div className="journey-progress">{progressKnown && <progress className="progress-meter" value={completed} max={total || 1} aria-label={`Tiến độ ${stage.title}`} />}<span>{progressKnown ? `${completed}/${total} bài hoàn thành` : error || (isHangeul && state.status === 'error') ? 'Chưa tải được tiến độ' : state.status === 'unauthenticated' ? 'Đăng nhập để xem tiến độ' : 'Đang tải tiến độ…'}</span></div>}
                {isHangeul && <details className="journey-lessons"><summary>Xem {total} bài Hangeul</summary>{groupedLessons.map((group) => (
                  <section className="hangeul-lesson-group" key={group.id} aria-labelledby={`group-${group.id}`}>
                    <h3 id={`group-${group.id}`}>Nhóm {group.order} · {group.titleVi}</h3>
                    <ol className="lesson-list" aria-label="Bài học Hangeul">
                      {group.items.map(({ lesson, completed, isNext }) => {
                        const hasStatus = completed !== undefined || lesson.status === 'draft'
                        return (
                          <li key={lesson.id}>
                            <Link
                              className={isNext ? 'lesson-card is-next-lesson' : 'lesson-card'}
                              to={`/learn/hangeul/${lesson.slug}`}
                            >
                              <span className="lesson-row-number" aria-hidden="true">
                                {String(lesson.order).padStart(2, '0')}
                              </span>
                              <div className="lesson-row-copy">
                                <h4>{lesson.titleVi}</h4>
                                <p>{lesson.objectiveVi}</p>
                              </div>
                              {hasStatus && (
                                <div className="lesson-badges">
                                  {completed !== undefined && (
                                    <span className={`badge ${completed ? 'badge-done' : isNext ? 'badge-next' : ''}`}>
                                      {completed ? '✓ Đã hoàn thành' : isNext ? 'Bài tiếp theo' : 'Chưa học'}
                                    </span>
                                  )}
                                  {lesson.status === 'draft' && <span className="sample-label">Bản xem trước</span>}
                                </div>
                              )}
                              <span className="lesson-row-arrow" aria-hidden="true">→</span>
                            </Link>
                          </li>
                        )
                      })}
                    </ol>
      <p className="journey-destination"><span aria-hidden="true">⚑</span> Học đều mỗi ngày · Tự tin sử dụng tiếng Hàn</p>
                  </section>
                ))}</details>}
                {!isHangeul && isActive && (
                  <Link className="timeline-link" to={stage.to}>{stage.ctaLabel} <span aria-hidden="true">→</span></Link>
                )}
              </section>
            </li>
          )
        })}
      </ol>
      <p className="journey-destination"><span aria-hidden="true">⚑</span> Học đều mỗi ngày · Tự tin sử dụng tiếng Hàn</p>
    </div>
  )
}
