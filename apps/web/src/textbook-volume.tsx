import { useStudy } from './study-context'
import { STUDY_MODE_LABELS } from '@haru/learning'
import {
  createGetTextbookOverview,
  type TextbookVolumeSummary,
} from '@haru/learning'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiRequestError, createHttpTextbookRepository } from './api'
import { textbookUnits, textbookVolumes } from './catalog'
import { useSession } from './session-context'

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'unauthenticated' }
  | { readonly status: 'error'; readonly errorMessage: string }
  | { readonly status: 'ready'; readonly summary: TextbookVolumeSummary }

export function TextbookVolumePage() {
  const {entries,entriesStatus,refreshEntries}=useStudy()
  useEffect(()=>{void refreshEntries().catch(()=>{})},[refreshEntries])
  const { volume: volumeSlug } = useParams()
  const volume = useMemo(
    () => textbookVolumes.find((entry) => entry.slug === volumeSlug),
    [volumeSlug],
  )
  const { state: sessionState, apiClient, retryConnection, startGuestSession, handleUnauthorized } = useSession()
  const repository = useMemo(() => createHttpTextbookRepository(apiClient), [apiClient])
  const getOverview = useMemo(
    () => createGetTextbookOverview(textbookVolumes, textbookUnits, repository),
    [repository],
  )

  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })

  const refresh = useCallback(async () => {
    if (!volume) return
    if (sessionState.status === 'loading') {
      setLoadState({ status: 'loading' })
      return
    }
    if (sessionState.status === 'error') {
      setLoadState({ status: 'error', errorMessage: sessionState.errorMessage })
      return
    }
    if (sessionState.status === 'signed_out') {
      setLoadState({ status: 'unauthenticated' })
      return
    }

    setLoadState({ status: 'loading' })
    try {
      const summaries = await getOverview.execute()
      const matched = summaries.find((entry) => entry.volume.id === volume.id)
      if (!matched) {
        setLoadState({ status: 'error', errorMessage: 'Không tải được dữ liệu quyển giáo trình.' })
        return
      }
      setLoadState({ status: 'ready', summary: matched })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setLoadState({
        status: 'error',
        errorMessage: error instanceof Error ? error.message : 'Không tải được tiến độ giáo trình.',
      })
    }
  }, [volume, sessionState, getOverview, handleUnauthorized])

  useEffect(() => {
    void refresh()
  }, [refresh])

  async function handleRetry() {
    if (sessionState.status === 'error') {
      await retryConnection()
      return
    }
    await refresh()
  }

  if (!volume) {
    return (
      <section className="page-content not-found" aria-labelledby="missing-volume-title">
        <h1 id="missing-volume-title">Không tìm thấy quyển giáo trình</h1>
        <p>Quyển giáo trình bạn chọn không tồn tại trong hệ thống Haru.</p>
        <Link className="button" to="/">Về trang chủ</Link>
      </section>
    )
  }

  const summary = loadState.status === 'ready' ? loadState.summary : undefined
  const totalLabel = volume.plannedUnitCount > 0 ? volume.plannedUnitCount : (summary?.units.length ?? 0)

  return (
    <section className="page-content textbook-volume-page" aria-labelledby="volume-heading">
      <Link className="back-link" to="/">&lt; Danh sách sách</Link>

      <header className="lesson-header textbook-volume-header">
        <div className="stage-card-top">
          <span className="pill pill-ready">Quyển {volume.number} · {volume.levelLabel}</span>
          <span className="sample-label">{volume.plannedUnitCount} bài theo lộ trình</span>
        </div>
        <h1 id="volume-heading">{volume.titleVi}</h1>
        <p className="page-lead">{volume.subtitleVi}</p>
      </header>

      {loadState.status === 'loading' && (
        <p className="status-inline" role="status">Đang tải tiến độ giáo trình…</p>
      )}

      {loadState.status === 'error' && (
        <div className="status-panel error" role="alert">
          <p>⚠ {loadState.errorMessage}</p>
          <button type="button" className="button button-compact" onClick={() => { void handleRetry() }}>
            Thử lại
          </button>
        </div>
      )}

      {loadState.status === 'unauthenticated' && (
        <div className="status-panel">
          <p>Hãy bật phiên khách hoặc đăng nhập để lưu tiến độ bài học trong giáo trình theo tài khoản.</p>
          <div className="status-actions">
            <button type="button" className="button button-compact" onClick={() => { void startGuestSession() }}>
              Học thử ngay (Khách)
            </button>
            <Link className="button button-secondary button-compact" to="/account">Đăng nhập</Link>
          </div>
        </div>
      )}

      {entriesStatus==='error'&&<div className="status-panel" role="status"><p>Chưa tải được vị trí đang học của các bài.</p><button className="button button-secondary" onClick={()=>{void refreshEntries().catch(()=>{})}}>Tải lại vị trí bài học</button></div>}
      {summary && (
        <>
          <div className="study-summary-progress">
            <div className="study-progress-meta">
              <span>Tiến độ học</span>
              <strong>{summary.completedUnitCount}/{totalLabel} bài ({summary.completionPercent}% hoàn thành)</strong>
            </div>
            <progress
              className="progress-meter"
              value={summary.completedUnitCount}
              max={totalLabel || 1}
              aria-label={`Tiến độ ${volume.titleVi}`}
            />
          </div>

          {volume.status === 'upcoming' || summary.units.length === 0 ? (
            <div className="status-panel">
              <p>
                <strong>Quyển {volume.number} ({volume.levelLabel})</strong> đang được biên soạn nội dung tự soạn sạch bản quyền và bài tập. Bạn có thể học trước Sơ cấp 1 (Quyển 1).
              </p>
              <div className="status-actions">
                <Link className="button" to="/textbook/so-cap-1">Mở Quyển 1 (Sơ cấp 1)</Link>
                <Link className="button button-secondary" to="/">Về trang chủ</Link>
              </div>
            </div>
          ) : (
            <ol className="textbook-units-grid">
              {summary.units.map(({ unit, vocabCount, knownVocabCount, completed, hasVocabActivity }) => (
                <li key={unit.id}>
                  <Link
                    to={`/textbook/${volume.slug}/${unit.slug}`}
                    className={completed ? 'textbook-unit-card is-completed' : 'textbook-unit-card'}
                  >
                    <span className="textbook-unit-num" aria-hidden="true">{unit.order}</span>
                    <div className="textbook-unit-body">
                      <div className="stage-card-top">
                        <span className="textbook-unit-ko" lang="ko">{unit.titleKo}</span>
                        <span className={completed ? 'badge badge-done' : 'sample-label'}>
                          {completed?'✓ Hoàn thành':(hasVocabActivity||entries.some((c)=>c.module==='textbook'&&c.lessonId===unit.id))?'Đang học':entriesStatus==='ready'?'Chưa học':entriesStatus==='error'?'Chưa tải vị trí':'Đang tải vị trí…'}
                        </span>
                      </div>
                      <h2 className="textbook-unit-vi">{unit.titleVi}</h2>{(()=>{const cp=entries.find((c)=>c.module==='textbook'&&c.lessonId===unit.id);return cp?<p className="lesson-note">{STUDY_MODE_LABELS[cp.mode]}</p>:null})()}
                      {unit.status === 'draft' && <p className="lesson-note">Nội dung đang được biên soạn</p>}
                      <p className="lesson-note">
                        {vocabCount} từ vựng · {unit.grammar.length} ngữ pháp · Đã thuộc {knownVocabCount}/{vocabCount}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  )
}
