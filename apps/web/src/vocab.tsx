import {
  createGetVocabProgress,
  createMarkVocabLearned,
  type VocabPartOfSpeech,
  type VocabProgressSummary,
} from '@haru/learning'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ApiRequestError, createHttpVocabRepository } from './api'
import { vocabItems, vocabTopics, findAudio } from './catalog'
import { usePreferences } from './preferences-context'
import { Pronunciation, stopPronunciation } from './pronunciation'
import { useSession } from './session-context'

type VocabLoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'unauthenticated' }
  | { readonly status: 'error'; readonly errorMessage: string }
  | { readonly status: 'ready'; readonly summary: VocabProgressSummary }

const PART_OF_SPEECH_VI: Record<VocabPartOfSpeech, string> = {
  noun: 'Danh từ',
  verb: 'Động từ',
  adjective: 'Tính từ',
  adverb: 'Phó từ',
  phrase: 'Cụm từ',
  number: 'Số từ',
}

export function VocabPage() {
  const { state: sessionState, apiClient, retryConnection, startGuestSession, handleUnauthorized } = useSession()
  const { state: preferencesState } = usePreferences()
  const showRomanization = preferencesState.preferences.showRomanization

  const repository = useMemo(() => createHttpVocabRepository(apiClient), [apiClient])
  const getVocabProgress = useMemo(
    () => createGetVocabProgress(vocabTopics, vocabItems, repository),
    [repository],
  )
  const markVocabLearned = useMemo(() => createMarkVocabLearned(repository), [repository])

  const [loadState, setLoadState] = useState<VocabLoadState>({ status: 'loading' })
  const [selectedTopicId, setSelectedTopicId] = useState<string>(vocabTopics[0]?.id ?? '')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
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
    setSaveError(null)
    try {
      const summary = await getVocabProgress.execute()
      setLoadState({ status: 'ready', summary })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setLoadState({
        status: 'error',
        errorMessage:
          error instanceof Error
            ? error.message
            : 'Không tải được tiến độ từ vựng từ PostgreSQL.',
      })
    }
  }, [sessionState, getVocabProgress, handleUnauthorized])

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

  async function handleMarkLearned(vocabId: string) {
    if (savingId) return
    setSavingId(vocabId)
    setSaveError(null)
    try {
      await markVocabLearned.execute(vocabId)
      const summary = await getVocabProgress.execute()
      setLoadState({ status: 'ready', summary })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Không lưu được trạng thái từ vựng lên PostgreSQL.',
      )
    } finally {
      setSavingId(null)
    }
  }

  const activeTopics = loadState.status === 'ready' ? loadState.summary.topics : []
  const activeTopic =
    activeTopics.find((entry) => entry.topic.id === selectedTopicId) ?? activeTopics[0]

  return (
    <section className="page-content vocab-page" aria-labelledby="vocab-heading">
      <header className="lesson-header">
        <p className="eyebrow">Chặng 3 · TOPIK I</p>
        <h1 id="vocab-heading">Từ vựng theo chủ đề</h1>
        <p className="page-lead">
          Học từ vựng cơ bản theo ngữ cảnh câu tiếng Việt và lưu tiến độ trực tiếp trên PostgreSQL.
        </p>
      </header>

      {loadState.status === 'loading' && (
        <p className="status-inline" role="status">
          Đang tải danh sách từ vựng và tiến độ từ PostgreSQL…
        </p>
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
          <p>Bạn đang đăng xuất. Hãy bật phiên khách hoặc đăng nhập để lưu tiến độ từ vựng.</p>
          <div className="status-actions">
            <button type="button" className="button button-compact" onClick={() => { void startGuestSession() }}>
              Học thử ngay (Khách)
            </button>
            <Link className="button button-secondary button-compact" to="/account">
              Đăng nhập
            </Link>
          </div>
        </div>
      )}

      {loadState.status === 'ready' && vocabItems.length === 0 && (
        <div className="status-panel">
          <p>Nội dung từ vựng TOPIK I đang chờ duyệt xuất bản.</p>
          <div className="status-actions">
            <Link className="button" to="/learn">Học lộ trình Hangeul</Link>
            <Link className="button button-secondary" to="/">Về trang chủ</Link>
          </div>
        </div>
      )}

      {loadState.status === 'ready' && loadState.summary.totalCount > 0 && (
        <>
          <div className="study-summary-progress">
            <div className="study-progress-meta">
              <span>Tiến độ từ vựng</span>
              <strong>{loadState.summary.learnedCount}/{loadState.summary.totalCount} từ đã nhớ</strong>
            </div>
            <progress
              className="progress-meter"
              value={loadState.summary.learnedCount}
              max={loadState.summary.totalCount}
              aria-label="Tiến độ từ vựng TOPIK I"
            />
          </div>

          <div className="mode-tablist vocab-topics" role="group" aria-label="Chủ đề từ vựng">
            {activeTopics.map(({ topic, learnedCount, totalCount }) => {
              const selected = activeTopic?.topic.id === topic.id
              return (
                <button
                  key={topic.id}
                  type="button"
                  className={selected ? 'mode-tab is-active' : 'mode-tab'}
                  aria-pressed={selected}
                  onClick={() => {
                    stopPronunciation()
                    setSelectedTopicId(topic.id)
                  }}
                >
                  {topic.titleVi} ({learnedCount}/{totalCount})
                </button>
              )
            })}
          </div>

          {saveError && (
            <div className="status-panel error" role="alert">
              <p>⚠ {saveError}</p>
            </div>
          )}

          {activeTopic && (
            <section className="vocab-topic-section" aria-labelledby="active-vocab-topic">
              <div className="vocab-topic-header">
                <h2 id="active-vocab-topic">{activeTopic.topic.titleVi}</h2>
                <p className="page-lead">{activeTopic.topic.descriptionVi}</p>
              </div>

              <ul className="vocab-grid">
                {activeTopic.items.map((entry) => (
                  <li key={entry.item.id}>
                    <article className={entry.learned ? 'vocab-card is-learned' : 'vocab-card'}>
                      <div className="vocab-card-top">
                        <span className="pill pill-upcoming">
                          {PART_OF_SPEECH_VI[entry.item.partOfSpeech]}
                        </span>
                        {entry.learned ? (
                          <span className="badge badge-done">✓ Đã nhớ</span>
                        ) : (
                          <span className="sample-label">Chưa học</span>
                        )}
                      </div>

                      <h3 className="vocab-korean" lang="ko">{entry.item.korean}</h3>
                      <p className="vocab-meaning"><strong>{entry.item.meaningVi}</strong></p>

                      {showRomanization && entry.item.romanization ? (
                        <p className="vocab-roman">Phiên âm: <strong>{entry.item.romanization}</strong></p>
                      ) : entry.item.romanization ? (
                        <p className="lesson-note">Phiên âm Latinh đang tắt trong Cài đặt học tập.</p>
                      ) : null}

                      <p className="vocab-example">
                        <span lang="ko">{entry.item.exampleKo}</span> — {entry.item.exampleVi}
                      </p>

                      {(() => {
                        const audio = entry.item.audio
                          ? findAudio(entry.item.audio.src, entry.item.audio.creditId)
                          : undefined
                        return audio ? (
                          <Pronunciation
                            uri={audio.uri}
                            credit={audio.credit}
                            glyph={entry.item.korean}
                          />
                        ) : (
                          <p className="lesson-note">Chưa có bản ghi phát âm.</p>
                        )
                      })()}

                      <div className="vocab-card-actions">
                        {!entry.learned && (
                          <button
                            type="button"
                            className="button button-compact"
                            disabled={savingId === entry.item.id}
                            onClick={() => { void handleMarkLearned(entry.item.id) }}
                          >
                            {savingId === entry.item.id ? 'Đang lưu…' : 'Đánh dấu đã nhớ'}
                          </button>
                        )}
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  )
}
