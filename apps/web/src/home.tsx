import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { textbookVolumes } from './catalog'
import { STUDY_STAGES, STUDY_TOPICS } from './navigation'
import { StudySummary } from './study-summary'

type StudyViewMode = 'path' | 'topic'

function TextbookShelf() {
  return (
    <section className="textbook-shelf" id="tieng-han-tong-hop" aria-labelledby="textbook-heading">
      <header className="textbook-heading">
        <h3 id="textbook-heading">Tiếng Hàn tổng hợp</h3>
        <p>Chọn quyển giáo trình để học từ vựng, ngữ pháp, flashcard và ôn tập theo từng bài.</p>
      </header>
      <ol className="textbook-grid" aria-label="Sáu quyển Tiếng Hàn tổng hợp">
        {textbookVolumes.map((volume) => (
          <li key={volume.id} className="textbook-cover" data-volume={volume.number}>
            <Link className="textbook-cover-link" to={`/textbook/${volume.slug}`}>
              <p className="textbook-volume">Quyển {volume.number}</p>
              <span className="textbook-glyph" lang="ko" aria-hidden="true">{volume.glyph}</span>
              <h4>{volume.levelLabel}</h4>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function HomePage() {
  const [viewMode, setViewMode] = useState<StudyViewMode>('path')
  const pathTabRef = useRef<HTMLButtonElement>(null)
  const topicTabRef = useRef<HTMLButtonElement>(null)
  const pathTabId = useId()
  const topicTabId = useId()
  const panelId = useId()

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: StudyViewMode) {
    let next: StudyViewMode
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        next = current === 'path' ? 'topic' : 'path'
        break
      case 'Home':
        next = 'path'
        break
      case 'End':
        next = 'topic'
        break
      default:
        return
    }

    event.preventDefault()
    setViewMode(next)
    const tabRef = next === 'path' ? pathTabRef : topicTabRef
    tabRef.current?.focus()
  }

  return (
    <div className="dashboard-page">
      <StudySummary page="home" />

      <section className="curriculum-section" aria-labelledby="curriculum-heading">
        <div className="curriculum-header">
          <h2 id="curriculum-heading">Chương trình học</h2>

          <div className="mode-tablist" role="tablist" aria-label="Chế độ xem chương trình học">
            <button
              ref={pathTabRef}
              id={pathTabId}
              type="button"
              role="tab"
              aria-selected={viewMode === 'path'}
              aria-controls={panelId}
              tabIndex={viewMode === 'path' ? 0 : -1}
              className={viewMode === 'path' ? 'mode-tab is-active' : 'mode-tab'}
              onClick={() => setViewMode('path')}
              onKeyDown={(event) => handleTabKeyDown(event, 'path')}
            >
              <span aria-hidden="true">{viewMode === 'path' ? '●' : '○'}</span> Theo lộ trình
            </button>
            <button
              ref={topicTabRef}
              id={topicTabId}
              type="button"
              role="tab"
              aria-selected={viewMode === 'topic'}
              aria-controls={panelId}
              tabIndex={viewMode === 'topic' ? 0 : -1}
              className={viewMode === 'topic' ? 'mode-tab is-active' : 'mode-tab'}
              onClick={() => setViewMode('topic')}
              onKeyDown={(event) => handleTabKeyDown(event, 'topic')}
            >
              <span aria-hidden="true">{viewMode === 'topic' ? '●' : '○'}</span> Theo chủ đề
            </button>
          </div>
        </div>

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={viewMode === 'path' ? pathTabId : topicTabId}
        >
          {viewMode === 'path' ? (
            <div className="curriculum-path">
              <div className="cards-grid stage-grid">
                {STUDY_STAGES.map((stage) => {
                  const isStageActive = stage.status === 'active'
                  return (
                    <article
                      key={stage.id}
                      data-stage={stage.id}
                      className={isStageActive ? 'stage-card is-active-stage' : 'stage-card'}
                    >
                      <div className="stage-card-top">
                        <span className="stage-label">{stage.stageLabel}</span>
                        <span className={isStageActive ? 'pill pill-ready' : 'pill pill-upcoming'}>
                          {isStageActive ? 'Đang mở' : 'Sắp ra mắt'}
                        </span>
                      </div>
                      <span className="stage-glyph" aria-hidden="true" lang="ko">{stage.glyph}</span>
                      <h3>{stage.title}</h3>
                      <p className="card-description">{stage.description}</p>
                      <div className="stage-card-actions">
                        <Link
                          className={isStageActive ? 'button button-compact' : 'button button-secondary button-compact'}
                          to={stage.to}
                        >
                          {stage.ctaLabel}
                        </Link>
                      </div>
                    </article>
                  )
                })}
              </div>
              <TextbookShelf />
            </div>
          ) : (
            <div className="cards-grid">
              {STUDY_TOPICS.map((topic) => {
                const isTopicActive = topic.status === 'active'
                return (
                  <article
                    key={topic.id}
                    className={isTopicActive ? 'stage-card is-active-stage' : 'stage-card'}
                  >
                    <div className="stage-card-top">
                      <span className="stage-label">Kỹ năng</span>
                      <span className={isTopicActive ? 'pill pill-ready' : 'pill pill-upcoming'}>
                        {isTopicActive ? 'Sẵn sàng' : 'Sắp ra mắt'}
                      </span>
                    </div>
                    <h3>{topic.title}</h3>
                    <p className="card-description">{topic.description}</p>
                    <div className="stage-card-actions">
                      <Link
                        className={isTopicActive ? 'button button-compact' : 'button button-secondary button-compact'}
                        to={topic.to}
                      >
                        {isTopicActive ? 'Vào học ngay' : 'Xem thông tin'}
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
