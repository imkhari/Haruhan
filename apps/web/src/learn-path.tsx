import { Link } from 'react-router'
import { groupHangeulItems, type HangeulLesson } from '@haru/learning'
import { lessonCatalog, lessonGroups } from './catalog'
import { useLearning } from './learning-context'
import { STUDY_STAGES } from './navigation'
import { StudySummary } from './study-summary'

export function LearnPathPage() {
  const { state } = useLearning()
  const items: readonly { lesson: HangeulLesson; completed: boolean | undefined; isNext: boolean }[] =
    state.status === 'ready'
    ? state.path.items
    : lessonCatalog.list().map((lesson) => ({ lesson, completed: undefined, isNext: false }))

  const groupedLessons = groupHangeulItems(lessonGroups, items)

  return (
    <div className="learn-page">
      <StudySummary page="path" />
      <ol className="stage-timeline" aria-label="Các chặng học">
        {STUDY_STAGES.map((stage) => {
          const isActive = stage.status === 'active'
          const isHangeul = stage.to === '/learn'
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
                    {isActive ? 'Đang mở' : 'Sắp ra mắt'}
                  </span>
                </div>
                <p className="card-description">{stage.description}</p>
                {isHangeul && groupedLessons.map((group) => (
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
                  </section>
                ))}
                {!isHangeul && (
                  <Link className="timeline-link" to={stage.to}>{stage.ctaLabel}</Link>
                )}
              </section>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
