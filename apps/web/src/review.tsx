import {
  createGetReviewQueue,
  createSubmitReviewAnswer,
  type ReviewQueue,
  type ReviewRecord,
} from '@haru/learning'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  ApiRequestError,
  createHttpProgressRepository,
  createHttpReviewRepository,
  createHttpVocabRepository,
} from './api'
import { lessonCatalog, textbookUnits, vocabItems } from './catalog'
import { usePreferences } from './preferences-context'
import { useSession } from './session-context'

type ReviewLoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'unauthenticated' }
  | { readonly status: 'error'; readonly errorMessage: string }
  | { readonly status: 'ready'; readonly queue: ReviewQueue }

interface AnswerOutcome {
  readonly isCorrect: boolean
  readonly saveStatus: 'saved' | 'error'
  readonly record?: ReviewRecord
  readonly errorMessage?: string
}

export function ReviewPage() {
  const { state: sessionState, apiClient, retryConnection, startGuestSession, handleUnauthorized } = useSession()
  const { state: preferencesState } = usePreferences()
  const showRomanization = preferencesState.preferences.showRomanization

  const progressRepo = useMemo(() => createHttpProgressRepository(apiClient), [apiClient])
  const vocabRepo = useMemo(() => createHttpVocabRepository(apiClient), [apiClient])
  const reviewRepo = useMemo(() => createHttpReviewRepository(apiClient), [apiClient])

  const textbookVocab = useMemo(() => textbookUnits.flatMap((unit) => unit.vocab), [])

  const getReviewQueue = useMemo(
    () =>
      createGetReviewQueue({
        lessons: lessonCatalog.list(),
        vocabItems,
        textbookVocab,
        progressRepository: progressRepo,
        vocabRepository: vocabRepo,
        reviewRepository: reviewRepo,
      }),
    [textbookVocab, progressRepo, vocabRepo, reviewRepo],
  )
  const submitReviewAnswer = useMemo(() => createSubmitReviewAnswer(reviewRepo), [reviewRepo])

  const [loadState, setLoadState] = useState<ReviewLoadState>({ status: 'loading' })
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOptionId, setSelectedOptionId] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<AnswerOutcome | null>(null)
  const [completedSession, setCompletedSession] = useState(false)

  const refreshQueue = useCallback(async () => {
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
    setCurrentIndex(0)
    setSelectedOptionId('')
    setOutcome(null)
    setValidationError(null)
    setCompletedSession(false)
    try {
      const queue = await getReviewQueue.execute()
      setLoadState({ status: 'ready', queue })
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
            : 'Không tải được hàng đợi ôn tập từ PostgreSQL.',
      })
    }
  }, [sessionState, getReviewQueue, handleUnauthorized])

  useEffect(() => {
    void refreshQueue()
  }, [refreshQueue])

  async function handleRetryLoad() {
    if (sessionState.status === 'error') {
      await retryConnection()
      return
    }
    await refreshQueue()
  }

  const questions = loadState.status === 'ready' ? loadState.queue.dueQuestions : []
  const currentQuestion = !completedSession ? questions[currentIndex] : undefined

  async function handleSubmitAnswer(event: FormEvent) {
    event.preventDefault()
    if (!currentQuestion || submitting || outcome?.saveStatus === 'saved') return

    if (!selectedOptionId) {
      setValidationError('⚠ Vui lòng chọn một đáp án trước khi kiểm tra.')
      return
    }
    setValidationError(null)
    setSubmitting(true)
    const isCorrect = selectedOptionId === currentQuestion.correctOptionId

    try {
      const record = await submitReviewAnswer.execute({
        itemType: currentQuestion.itemType,
        itemId: currentQuestion.itemId,
        isCorrect,
      })
      setOutcome({ isCorrect, saveStatus: 'saved', record })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setOutcome({
        isCorrect,
        saveStatus: 'error',
        errorMessage:
          error instanceof Error
            ? error.message
            : 'Không lưu được kết quả ôn tập lên PostgreSQL.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRetrySave() {
    if (!currentQuestion || !outcome || outcome.saveStatus !== 'error' || submitting) return
    setSubmitting(true)
    try {
      const record = await submitReviewAnswer.execute({
        itemType: currentQuestion.itemType,
        itemId: currentQuestion.itemId,
        isCorrect: outcome.isCorrect,
      })
      setOutcome({ isCorrect: outcome.isCorrect, saveStatus: 'saved', record })
    } catch (error) {
      setOutcome({
        isCorrect: outcome.isCorrect,
        saveStatus: 'error',
        errorMessage:
          error instanceof Error
            ? error.message
            : 'Chưa lưu được kết quả ôn tập lên PostgreSQL.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  function handleNextQuestion() {
    if (currentIndex + 1 >= questions.length) {
      setCompletedSession(true)
      setOutcome(null)
      setSelectedOptionId('')
      return
    }
    setCurrentIndex((prev) => prev + 1)
    setSelectedOptionId('')
    setOutcome(null)
    setValidationError(null)
  }

  return (
    <section className="page-content review-page" aria-labelledby="review-heading">
      <header className="lesson-header">
        <p className="eyebrow">Củng cố trí nhớ</p>
        <h1 id="review-heading">Ôn tập thông minh</h1>
        <p className="page-lead">
          Hệ thống chọn lọc các bài Hangeul và từ vựng đã học đến hạn ôn tập từ PostgreSQL.
        </p>
      </header>

      {loadState.status === 'loading' && (
        <p className="status-inline" role="status">
          Đang kiểm tra hàng đợi ôn tập từ PostgreSQL…
        </p>
      )}

      {loadState.status === 'error' && (
        <div className="status-panel error" role="alert">
          <p>⚠ {loadState.errorMessage}</p>
          <button type="button" className="button button-compact" onClick={() => { void handleRetryLoad() }}>
            Thử lại
          </button>
        </div>
      )}

      {loadState.status === 'unauthenticated' && (
        <div className="status-panel">
          <p>Bạn đang đăng xuất. Hãy bật phiên khách hoặc đăng nhập để xem lịch ôn tập.</p>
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

      {loadState.status === 'ready' && loadState.queue.totalEligibleCount === 0 && (
        <div className="status-panel">
          <p>
            Bạn chưa hoàn thành bài Hangeul hoặc từ vựng nào để đưa vào ôn tập. Hãy học trước một mục rồi quay lại nhé.
          </p>
          <div className="status-actions">
            <Link className="button" to="/learn">Mở lộ trình Hangeul</Link>
            <Link className="button button-secondary" to="/vocab">Học từ vựng</Link>
          </div>
        </div>
      )}

      {loadState.status === 'ready' &&
        loadState.queue.totalEligibleCount > 0 &&
        (questions.length === 0 || completedSession) && (
          <div className="status-panel success" role="status">
            <p>
              ✓ Bạn đã hoàn thành các mục ôn tập đến hạn ({loadState.queue.totalEligibleCount} mục đã học đang được theo dõi trên PostgreSQL).
            </p>
            <div className="status-actions">
              <button type="button" className="button button-compact" onClick={() => { void refreshQueue() }}>
                Làm mới hàng đợi
              </button>
              <Link className="button button-secondary button-compact" to="/vocab">
                Học thêm từ vựng
              </Link>
            </div>
          </div>
        )}

      {loadState.status === 'ready' && currentQuestion && (
        <div className="review-session">
          <div className="study-summary-progress">
            <div className="study-progress-meta">
              <span>Phiên ôn tập hôm nay</span>
              <strong>Câu {currentIndex + 1}/{questions.length}</strong>
            </div>
            <progress
              className="progress-meter"
              value={currentIndex + (outcome?.saveStatus === 'saved' ? 1 : 0)}
              max={questions.length}
              aria-label="Tiến độ phiên ôn tập"
            />
          </div>

          <form className="quiz-question review-card" onSubmit={(event) => { void handleSubmitAnswer(event) }}>
            <div className="stage-card-top">
              <span className="pill pill-ready">{currentQuestion.badgeLabel}</span>
              <span className="sample-label">Chuỗi đúng hiện tại: {currentQuestion.correctStreak}</span>
            </div>

            {currentQuestion.promptKo && (
              <p className="review-prompt-ko" lang="ko">{currentQuestion.promptKo}</p>
            )}
            {showRomanization && currentQuestion.romanization ? (
              <p className="vocab-roman">Phiên âm: <strong>{currentQuestion.romanization}</strong></p>
            ) : currentQuestion.romanization ? (
              <p className="lesson-note">Phiên âm Latinh đang tắt trong Cài đặt học tập.</p>
            ) : null}

            <fieldset className="review-fieldset">
              <legend className="quiz-legend">{currentQuestion.promptVi}</legend>
              <div className="quiz-options">
                {currentQuestion.options.map((option) => {
                  const isSelected = selectedOptionId === option.id
                  const isCorrectOpt = outcome && option.id === currentQuestion.correctOptionId
                  const isWrongSelected = outcome && isSelected && !outcome.isCorrect
                  const outcomeClass = isCorrectOpt && isSelected
                    ? 'is-correct'
                    : isWrongSelected
                      ? 'is-wrong'
                      : ''
                  return (
                    <label
                      key={option.id}
                      className={`quiz-option ${isSelected ? 'is-selected' : ''} ${outcomeClass}`}
                    >
                      <input
                        type="radio"
                        name="review-choice"
                        value={option.id}
                        checked={isSelected}
                        disabled={submitting || outcome !== null}
                        onChange={() => {
                          setSelectedOptionId(option.id)
                          setValidationError(null)
                        }}
                      />
                      <span
                        className={option.lang === 'ko' ? 'quiz-option-glyph' : 'review-option-text'}
                        lang={option.lang === 'ko' ? 'ko' : undefined}
                      >
                        {option.label}
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            {validationError && (
              <p className="quiz-field-error" role="alert">{validationError}</p>
            )}

            {!outcome && (
              <div className="quiz-actions">
                <button type="submit" className="button" disabled={submitting}>
                  {submitting ? 'Đang kiểm tra…' : 'Kiểm tra'}
                </button>
              </div>
            )}

            {outcome && (
              <div
                role={outcome.saveStatus === 'error' ? 'alert' : 'status'}
                className={`status-panel ${outcome.isCorrect && outcome.saveStatus === 'saved' ? 'status-panel-success' : 'status-panel-error'}`}
              >
                <p>
                  <strong>
                    {outcome.isCorrect ? '✓ Chính xác!' : '✕ Chưa đúng.'}
                  </strong>
                  {' '}
                  {currentQuestion.explanationVi}
                </p>

                {outcome.saveStatus === 'saved' && outcome.record && (
                  <p className="lesson-note">
                    Đã lưu PostgreSQL · Chuỗi đúng mới: {outcome.record.correctStreak}
                  </p>
                )}

                {outcome.saveStatus === 'error' && (
                  <p className="quiz-field-error">
                    ⚠ {outcome.errorMessage}
                  </p>
                )}

                <div className="status-actions">
                  {outcome.saveStatus === 'error' ? (
                    <button type="button" className="button button-compact" disabled={submitting} onClick={() => { void handleRetrySave() }}>
                      {submitting ? 'Đang lưu lại…' : 'Thử lưu lại'}
                    </button>
                  ) : (
                    <button type="button" className="button button-compact" onClick={handleNextQuestion}>
                      {currentIndex + 1 >= questions.length ? 'Hoàn tất phiên ôn tập' : 'Câu tiếp theo'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </form>
        </div>
      )}
    </section>
  )
}
