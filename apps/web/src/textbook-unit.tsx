import {
  buildUnitFlashcardDeck,
  buildUnitListeningQuiz,
  buildUnitVocabQuiz,
  createCompleteTextbookUnit,
  createGetTextbookUnitDetail,
  createQueueUnitForReview,
  createSaveUnitVocabState,
  evaluateTypedKoreanAnswer,
  type FlashcardDirection,
  type TextbookUnit,
  type TextbookVocabStatus,
  type TextbookVolume,
  type VocabPartOfSpeech,
} from '@haru/learning'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ApiRequestError, createHttpTextbookRepository } from './api'
import { findAudio, textbookUnits, textbookVolumes } from './catalog'
import { usePreferences } from './preferences-context'
import { Pronunciation, stopPronunciation } from './pronunciation'
import { useSession } from './session-context'

type SectionTab = 'vocab' | 'grammar'
type StudyMode = 'flashcard' | 'quiz' | 'typing' | 'listening'

type DetailLoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'unauthenticated' }
  | { readonly status: 'error'; readonly errorMessage: string }
  | {
      readonly status: 'ready'
      readonly completed: boolean
      readonly vocabStatesById: Readonly<Record<string, TextbookVocabStatus>>
    }

const PART_OF_SPEECH_VI: Record<VocabPartOfSpeech, string> = {
  noun: 'Danh từ',
  verb: 'Động từ',
  adjective: 'Tính từ',
  adverb: 'Phó từ',
  phrase: 'Cụm từ',
  number: 'Số từ',
}

export function TextbookUnitPage() {
  const { volume: volumeSlug, unitSlug } = useParams()
  const volume = useMemo<TextbookVolume | undefined>(
    () => textbookVolumes.find((entry) => entry.slug === volumeSlug),
    [volumeSlug],
  )
  const unit = useMemo<TextbookUnit | undefined>(
    () => textbookUnits.find((entry) => entry.volumeId === volume?.id && entry.slug === unitSlug),
    [volume?.id, unitSlug],
  )

  const { state: sessionState, apiClient, retryConnection, startGuestSession, handleUnauthorized } = useSession()
  const { state: preferencesState } = usePreferences()
  const showRomanization = preferencesState.preferences.showRomanization

  const repository = useMemo(() => createHttpTextbookRepository(apiClient), [apiClient])
  const getDetail = useMemo(() => createGetTextbookUnitDetail(textbookUnits, repository), [repository])
  const saveVocabState = useMemo(() => createSaveUnitVocabState(repository), [repository])
  const completeUnit = useMemo(() => createCompleteTextbookUnit(repository), [repository])
  const queueUnitReview = useMemo(() => createQueueUnitForReview(repository), [repository])

  const [loadState, setLoadState] = useState<DetailLoadState>({ status: 'loading' })
  const [sectionTab, setSectionTab] = useState<SectionTab>('vocab')
  const [studyMode, setStudyMode] = useState<StudyMode>('flashcard')
  const [direction, setDirection] = useState<FlashcardDirection>('ko-to-vi')
  const [shuffleSeed, setShuffleSeed] = useState<number | undefined>(undefined)
  const [cardIndex, setCardIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [savingAction, setSavingAction] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Quiz & Listening shared states
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizChoice, setQuizChoice] = useState('')
  const [quizChecked, setQuizChecked] = useState(false)
  const [quizScore, setQuizScore] = useState(0)

  // Typing mode states (accessible-error-announcement compliant)
  const [typingIndex, setTypingIndex] = useState(0)
  const [typingInput, setTypingInput] = useState('')
  const [typingError, setTypingError] = useState<string | null>(null)
  const [typingResult, setTypingResult] = useState<'correct' | 'wrong' | null>(null)
  const typingInputRef = useRef<HTMLInputElement>(null)
  const typingErrorId = useId()

  const vocabTabId = useId()
  const grammarTabId = useId()
  const flashcardTabId = useId()
  const quizTabId = useId()
  const typingTabId = useId()
  const listeningTabId = useId()

  const refresh = useCallback(async () => {
    if (!unit) return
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
    setActionError(null)
    try {
      const detail = await getDetail.execute(unit.id)
      if (!detail) {
        setLoadState({ status: 'error', errorMessage: 'Không tìm thấy chi tiết bài học.' })
        return
      }
      setLoadState({
        status: 'ready',
        completed: detail.completed,
        vocabStatesById: detail.vocabStatesById,
      })
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setLoadState({
        status: 'error',
        errorMessage: error instanceof Error ? error.message : 'Không tải được dữ liệu bài học.',
      })
    }
  }, [unit, sessionState, getDetail, handleUnauthorized])

  useEffect(() => {
    void refresh()
    return () => stopPronunciation()
  }, [refresh])

  const deck = useMemo(
    () => (unit ? buildUnitFlashcardDeck(unit, { shuffleSeed }) : []),
    [unit, shuffleSeed],
  )
  const quizQuestions = useMemo(() => (unit ? buildUnitVocabQuiz(unit) : []), [unit])
  const listeningQuestions = useMemo(
    () =>
      unit
        ? buildUnitListeningQuiz(unit, (audio) => {
            const resolved = findAudio(audio.src, audio.creditId)
            return resolved !== undefined && !resolved.credit.testOnly
          })
        : [],
    [unit],
  )

  if (!volume || !unit) {
    return (
      <section className="page-content not-found" aria-labelledby="missing-unit-title">
        <h1 id="missing-unit-title">Không tìm thấy bài giáo trình</h1>
        <p>Bài học bạn tìm chưa có hoặc đường dẫn không hợp lệ.</p>
        <Link className="button" to={volume ? `/textbook/${volume.slug}` : '/'}>
          Quay lại
        </Link>
      </section>
    )
  }

  const currentCard = deck[cardIndex]
  const vocabStatesById = loadState.status === 'ready' ? loadState.vocabStatesById : {}
  const knownCount = unit.vocab.filter((word) => vocabStatesById[word.id] === 'known').length

  function selectStudyMode(nextMode: StudyMode) {
    stopPronunciation()
    setStudyMode(nextMode)
    setQuizIndex(0)
    setQuizChoice('')
    setQuizChecked(false)
    setQuizScore(0)
    setTypingIndex(0)
    setTypingInput('')
    setTypingError(null)
    setTypingResult(null)
  }

  async function handleSetWordState(vocabId: string, status: TextbookVocabStatus, advanceCard = false) {
    if (savingAction) return
    setSavingAction(vocabId)
    setActionError(null)
    try {
      const saved = await saveVocabState.execute(vocabId, status)
      setLoadState((prev) =>
        prev.status === 'ready'
          ? {
              ...prev,
              vocabStatesById: {
                ...prev.vocabStatesById,
                [saved.vocabId]: saved.status,
              },
            }
          : prev,
      )
      if (advanceCard && deck.length > 1) {
        stopPronunciation()
        setIsFlipped(false)
        setCardIndex((prev) => (prev + 1) % deck.length)
      }
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setActionError(error instanceof Error ? error.message : 'Chưa lưu được trạng thái từ vựng.')
    } finally {
      setSavingAction(null)
    }
  }

  async function handleCompleteUnit() {
    if (!unit || savingAction) return
    setSavingAction('complete-unit')
    setActionError(null)
    setActionMessage(null)
    try {
      await completeUnit.execute(unit.id)
      setLoadState((prev) => (prev.status === 'ready' ? { ...prev, completed: true } : prev))
      setActionMessage('Đã đánh dấu hoàn thành bài học trên PostgreSQL.')
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setActionError(error instanceof Error ? error.message : 'Không lưu được tiến độ bài học.')
    } finally {
      setSavingAction(null)
    }
  }

  async function handleQueueReview() {
    if (!unit || savingAction) return
    setSavingAction('queue-review')
    setActionError(null)
    setActionMessage(null)
    try {
      const { queuedCount } = await queueUnitReview.execute(unit.id)
      setActionMessage(`Đã đưa ${queuedCount} từ vựng của bài vào lịch ôn tập (/review).`)
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setActionError(error instanceof Error ? error.message : 'Không thể thêm bài vào hàng đợi ôn tập.')
    } finally {
      setSavingAction(null)
    }
  }

  const activeQuestions = studyMode === 'listening' ? listeningQuestions : quizQuestions
  const activeQuestion = activeQuestions[quizIndex]

  function handleCheckQuiz(event: FormEvent) {
    event.preventDefault()
    if (!activeQuestion || !quizChoice || quizChecked) return
    setQuizChecked(true)
    if (quizChoice === activeQuestion.correctOptionId) {
      setQuizScore((prev) => prev + 1)
    }
  }

  const currentTypingWord = unit.vocab[typingIndex]

  function handleCheckTyping(event: FormEvent) {
    event.preventDefault()
    if (!currentTypingWord) return
    if (!typingInput.trim()) {
      setTypingError('Vui lòng gõ từ tiếng Hàn trước khi kiểm tra.')
      typingInputRef.current?.focus()
      return
    }
    setTypingError(null)
    const { isCorrect } = evaluateTypedKoreanAnswer(currentTypingWord.korean, typingInput)
    setTypingResult(isCorrect ? 'correct' : 'wrong')
    if (isCorrect) {
      void handleSetWordState(currentTypingWord.id, 'known')
    }
  }

  const currentCardAudio = currentCard?.audio
    ? findAudio(currentCard.audio.src, currentCard.audio.creditId)
    : undefined

  return (
    <section className="page-content textbook-unit-page" aria-labelledby="unit-heading">
      <Link className="back-link" to={`/textbook/${volume.slug}`}>&lt; Danh sách bài</Link>

      <header className="lesson-header">
        <div className="stage-card-top">
          <div className="unit-badge-row">
            <span className="pill pill-ready">Bài {unit.order}</span>
            <span className="sample-label">{unit.vocab.length} từ vựng · {unit.grammar.length} ngữ pháp</span>
          </div>
          {loadState.status === 'ready' && (
            <button
              type="button"
              className={loadState.completed ? 'button button-secondary button-compact' : 'button button-compact'}
              disabled={loadState.completed || savingAction === 'complete-unit'}
              onClick={() => { void handleCompleteUnit() }}
            >
              {loadState.completed
                ? '✓ Đã hoàn thành bài'
                : savingAction === 'complete-unit'
                  ? 'Đang lưu…'
                  : 'Đánh dấu hoàn thành bài'}
            </button>
          )}
        </div>
        <h1 id="unit-heading">
          <span lang="ko">{unit.titleKo}</span> — {unit.titleVi}
        </h1>
        <p className="page-lead">{unit.objectiveVi}</p>
        {unit.status === 'draft' && <p className="lesson-note">Nội dung đang được biên soạn.</p>}
      </header>

      {loadState.status === 'loading' && (
        <p className="status-inline" role="status">Đang đồng bộ trạng thái bài học từ PostgreSQL…</p>
      )}

      {loadState.status === 'error' && (
        <div className="status-panel error" role="alert">
          <p>⚠ {loadState.errorMessage}</p>
          <button
            type="button"
            className="button button-compact"
            onClick={() => { void (sessionState.status === 'error' ? retryConnection() : refresh()) }}
          >
            Thử lại
          </button>
        </div>
      )}

      {loadState.status === 'unauthenticated' && (
        <div className="status-panel">
          <p>Bạn đang đăng xuất. Bật phiên khách hoặc đăng nhập để lưu tiến độ Đã thuộc / Chưa thuộc.</p>
          <div className="status-actions">
            <button type="button" className="button button-compact" onClick={() => { void startGuestSession() }}>
              Học thử ngay (Khách)
            </button>
            <Link className="button button-secondary button-compact" to="/account">Đăng nhập</Link>
          </div>
        </div>
      )}

      {loadState.status === 'ready' && (
        <>
          <div className="study-summary-progress">
            <div className="study-progress-meta">
              <span>Từ vựng đã thuộc trong bài</span>
              <strong>{knownCount}/{unit.vocab.length} từ</strong>
            </div>
            <progress
              className="progress-meter"
              value={knownCount}
              max={unit.vocab.length}
              aria-label="Tiến độ thuộc từ vựng của bài"
            />
          </div>

          <div className="unit-section-tablist" role="tablist" aria-label="Nội dung bài học">
            <button
              id={vocabTabId}
              type="button"
              role="tab"
              aria-selected={sectionTab === 'vocab'}
              className="unit-tab"
              onClick={() => setSectionTab('vocab')}
            >
              Từ vựng ({unit.vocab.length})
            </button>
            <button
              id={grammarTabId}
              type="button"
              role="tab"
              aria-selected={sectionTab === 'grammar'}
              className="unit-tab"
              onClick={() => {
                stopPronunciation()
                setSectionTab('grammar')
              }}
            >
              Ngữ pháp ({unit.grammar.length})
            </button>
          </div>

          <div role="tabpanel" aria-labelledby={vocabTabId} hidden={sectionTab !== 'vocab'}>
            <div className="unit-panel-inner">
              <div className="flashcard-toolbar">
                <span className="sample-label" aria-live="polite">
                  {studyMode === 'flashcard' ? `${cardIndex + 1} / ${deck.length}` : `${unit.vocab.length} từ`}
                </span>
                <div className="status-actions">
                  <button
                    type="button"
                    className="button button-secondary button-compact"
                    onClick={() => {
                      setDirection((prev) => (prev === 'ko-to-vi' ? 'vi-to-ko' : 'ko-to-vi'))
                      setIsFlipped(false)
                    }}
                  >
                    {direction === 'ko-to-vi' ? 'KO → VI' : 'VI → KO'}
                  </button>
                  <button
                    type="button"
                    className="button button-secondary button-compact"
                    onClick={() => {
                      stopPronunciation()
                      setShuffleSeed((prev) => (prev ?? 0) + 1)
                      setCardIndex(0)
                      setIsFlipped(false)
                    }}
                  >
                    Xáo trộn
                  </button>
                </div>
              </div>

              {studyMode === 'flashcard' && currentCard && (
                <div className="flashcard-stage">
                  <button
                    type="button"
                    className={isFlipped ? 'flashcard-card is-flipped' : 'flashcard-card'}
                    aria-pressed={isFlipped}
                    onClick={() => setIsFlipped((prev) => !prev)}
                  >
                    {!isFlipped ? (
                      <div className="flashcard-face">
                        <span className="pill pill-upcoming">{PART_OF_SPEECH_VI[currentCard.partOfSpeech]}</span>
                        {direction === 'ko-to-vi' ? (
                          <p className="flashcard-korean" lang="ko">{currentCard.korean}</p>
                        ) : (
                          <p className="flashcard-meaning">{currentCard.meaningVi}</p>
                        )}
                        <span className="lesson-note">Nhấn hoặc bấm Enter/Space để lật thẻ</span>
                      </div>
                    ) : (
                      <div className="flashcard-face">
                        <p className="flashcard-korean" lang="ko">{currentCard.korean}</p>
                        <p className="flashcard-meaning"><strong>{currentCard.meaningVi}</strong></p>
                        {currentCard.hanjaVi && <p className="hanja-line">{currentCard.hanjaVi}</p>}
                        {showRomanization && currentCard.romanization ? (
                          <p className="vocab-roman">Phiên âm: <strong>{currentCard.romanization}</strong></p>
                        ) : currentCard.romanization ? (
                          <p className="lesson-note">Phiên âm Latinh đang tắt trong Cài đặt.</p>
                        ) : null}
                        <p className="vocab-example">
                          <span lang="ko">{currentCard.exampleKo}</span> — {currentCard.exampleVi}
                        </p>
                      </div>
                    )}
                  </button>

                  {currentCardAudio && (
                    <div className="flashcard-audio">
                      <Pronunciation
                        uri={currentCardAudio.uri}
                        credit={currentCardAudio.credit}
                        glyph={currentCard.korean}
                      />
                    </div>
                  )}

                  <div className="flashcard-controls">
                    <button
                      type="button"
                      className="button button-secondary button-compact"
                      onClick={() => {
                        stopPronunciation()
                        setIsFlipped(false)
                        setCardIndex((prev) => (prev - 1 + deck.length) % deck.length)
                      }}
                    >
                      &lt; Trước
                    </button>
                    <button
                      type="button"
                      className="button button-danger button-compact"
                      disabled={savingAction === currentCard.id}
                      onClick={() => { void handleSetWordState(currentCard.id, 'unknown', true) }}
                    >
                      ✕ Chưa thuộc
                    </button>
                    <button
                      type="button"
                      className="button button-compact"
                      disabled={savingAction === currentCard.id}
                      onClick={() => { void handleSetWordState(currentCard.id, 'known', true) }}
                    >
                      ✓ Đã thuộc
                    </button>
                    <button
                      type="button"
                      className="button button-secondary button-compact"
                      onClick={() => {
                        stopPronunciation()
                        setIsFlipped(false)
                        setCardIndex((prev) => (prev + 1) % deck.length)
                      }}
                    >
                      Sau &gt;
                    </button>
                  </div>
                </div>
              )}

              {(studyMode === 'quiz' || studyMode === 'listening') && (
                <div className="mode-practice-panel">
                  {activeQuestions.length === 0 ? (
                    <p className="status-panel">Chưa đủ câu hỏi có âm thanh cho chế độ này.</p>
                  ) : quizIndex >= activeQuestions.length ? (
                    <div className="status-panel success" role="status">
                      <p>
                        ✓ Hoàn thành {studyMode === 'listening' ? 'Luyện nghe' : 'Trắc nghiệm'}: <strong>{quizScore}/{activeQuestions.length} câu đúng</strong>.
                      </p>
                      <button
                        type="button"
                        className="button button-compact"
                        onClick={() => selectStudyMode(studyMode)}
                      >
                        Làm lại từ đầu
                      </button>
                    </div>
                  ) : activeQuestion && (
                    <form className="quiz-question" onSubmit={handleCheckQuiz}>
                      <div className="stage-card-top">
                        <span className="pill pill-ready">
                          {studyMode === 'listening' ? 'Luyện nghe' : 'Trắc nghiệm'} · Câu {quizIndex + 1}/{activeQuestions.length}
                        </span>
                        <span className="sample-label">Đúng: {quizScore}</span>
                      </div>

                      {activeQuestion.promptKo && (
                        <p className="review-prompt-ko" lang="ko">{activeQuestion.promptKo}</p>
                      )}
                      {activeQuestion.audio && (() => {
                        const resolved = findAudio(activeQuestion.audio.src, activeQuestion.audio.creditId)
                        return resolved ? (
                          <Pronunciation
                            uri={resolved.uri}
                            credit={resolved.credit}
                            glyph={`Câu ${quizIndex + 1}`}
                          />
                        ) : null
                      })()}

                      <fieldset className="review-fieldset">
                        <legend className="quiz-legend">{activeQuestion.promptVi}</legend>
                        <div className="quiz-options">
                          {activeQuestion.options.map((opt) => (
                            <label
                              key={opt.id}
                              className={`quiz-option ${quizChoice === opt.id ? 'is-selected' : ''} ${
                                quizChecked && opt.id === activeQuestion.correctOptionId
                                  ? 'is-correct'
                                  : quizChecked && quizChoice === opt.id
                                    ? 'is-wrong'
                                    : ''
                              }`}
                            >
                              <input
                                type="radio"
                                name={`unit-${studyMode}`}
                                value={opt.id}
                                checked={quizChoice === opt.id}
                                disabled={quizChecked}
                                onChange={() => setQuizChoice(opt.id)}
                              />
                              <span className={opt.lang === 'ko' ? 'quiz-option-glyph' : 'review-option-text'} lang={opt.lang}>
                                {opt.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </fieldset>

                      <div className="quiz-actions">
                        {!quizChecked ? (
                          <button type="submit" className="button button-compact" disabled={!quizChoice}>
                            Kiểm tra
                          </button>
                        ) : (
                          <>
                            <p role="status" className="lesson-note">{activeQuestion.explanationVi}</p>
                            <button
                              type="button"
                              className="button button-compact"
                              onClick={() => {
                                stopPronunciation()
                                setQuizIndex((prev) => prev + 1)
                                setQuizChoice('')
                                setQuizChecked(false)
                              }}
                            >
                              Câu tiếp theo
                            </button>
                          </>
                        )}
                      </div>
                    </form>
                  )}
                </div>
              )}

              {studyMode === 'typing' && currentTypingWord && (
                <form className="quiz-question mode-practice-panel" onSubmit={handleCheckTyping} noValidate>
                  <div className="stage-card-top">
                    <span className="pill pill-ready">
                      Gõ từ vựng · Từ {typingIndex + 1}/{unit.vocab.length}
                    </span>
                    <span className="sample-label">{PART_OF_SPEECH_VI[currentTypingWord.partOfSpeech]}</span>
                  </div>

                  <p className="flashcard-meaning"><strong>{currentTypingWord.meaningVi}</strong></p>
                  {currentTypingWord.hanjaVi && <p className="hanja-line">{currentTypingWord.hanjaVi}</p>}
                  <p className="vocab-example">{currentTypingWord.exampleVi}</p>

                  <div className="form-field">
                    <label htmlFor="typing-korean-input">Nhập từ tiếng Hàn (Hangul)</label>
                    <input
                      ref={typingInputRef}
                      id="typing-korean-input"
                      type="text"
                      lang="ko"
                      autoComplete="off"
                      aria-invalid={typingError !== null || typingResult === 'wrong' ? 'true' : 'false'}
                      aria-describedby={typingError ? typingErrorId : undefined}
                      value={typingInput}
                      onChange={(event) => {
                        setTypingInput(event.target.value)
                        if (typingError) setTypingError(null)
                      }}
                    />
                    {typingError && (
                      <p id={typingErrorId} className="quiz-field-error" role="alert">
                        {typingError}
                      </p>
                    )}
                  </div>

                  {typingResult && (
                    <div
                      role="status"
                      className={`status-panel ${typingResult === 'correct' ? 'status-panel-success' : 'status-panel-error'}`}
                    >
                      <p>
                        {typingResult === 'correct'
                          ? `✓ Chính xác! "${currentTypingWord.korean}" đã được đánh dấu Đã thuộc trên PostgreSQL.`
                          : `✕ Chưa khớp. Đáp án đúng là: ${currentTypingWord.korean} (${currentTypingWord.meaningVi}).`}
                      </p>
                    </div>
                  )}

                  <div className="status-actions">
                    <button type="submit" className="button button-compact">
                      Kiểm tra
                    </button>
                    <button
                      type="button"
                      className="button button-secondary button-compact"
                      onClick={() => {
                        setTypingIndex((prev) => (prev + 1) % unit.vocab.length)
                        setTypingInput('')
                        setTypingError(null)
                        setTypingResult(null)
                      }}
                    >
                      Từ tiếp theo
                    </button>
                  </div>
                </form>
              )}

              <section className="study-modes-bar" aria-label="Chọn chế độ học">
                <h2 className="study-modes-title">Chọn chế độ học</h2>
                <div className="unit-section-tablist" role="tablist" aria-label="Chế độ luyện tập từ vựng">
                  <button
                    id={flashcardTabId}
                    type="button"
                    role="tab"
                    aria-selected={studyMode === 'flashcard'}
                    className="unit-tab"
                    onClick={() => selectStudyMode('flashcard')}
                  >
                    Flashcard
                  </button>
                  <button
                    id={quizTabId}
                    type="button"
                    role="tab"
                    aria-selected={studyMode === 'quiz'}
                    className="unit-tab"
                    onClick={() => selectStudyMode('quiz')}
                  >
                    Trắc nghiệm
                  </button>
                  <button
                    id={typingTabId}
                    type="button"
                    role="tab"
                    aria-selected={studyMode === 'typing'}
                    className="unit-tab"
                    onClick={() => selectStudyMode('typing')}
                  >
                    Gõ từ vựng
                  </button>
                  <button
                    id={listeningTabId}
                    type="button"
                    role="tab"
                    aria-selected={studyMode === 'listening'}
                    className="unit-tab"
                    onClick={() => selectStudyMode('listening')}
                  >
                    Luyện nghe
                  </button>
                </div>

                <div className="unit-bulk-actions">
                  <button
                    type="button"
                    className="button button-compact"
                    disabled={savingAction === 'queue-review'}
                    onClick={() => { void handleQueueReview() }}
                  >
                    {savingAction === 'queue-review' ? 'Đang thêm…' : '★ Thêm cả bài vào ôn tập'}
                  </button>
                  {actionMessage && (
                    <span className="sample-label" role="status">
                      {actionMessage} <Link to="/review">Mở Ôn tập</Link>
                    </span>
                  )}
                </div>
                {actionError && (
                  <p className="quiz-field-error" role="alert">⚠ {actionError}</p>
                )}
              </section>

              <section className="unit-vocab-list-section" aria-labelledby="unit-vocab-list-heading">
                <h2 id="unit-vocab-list-heading">Danh sách từ vựng của bài ({unit.vocab.length})</h2>
                <ul className="vocab-grid">
                  {unit.vocab.map((word) => {
                    const status = vocabStatesById[word.id]
                    const isKnown = status === 'known'
                    const audio = word.audio ? findAudio(word.audio.src, word.audio.creditId) : undefined
                    return (
                      <li key={word.id}>
                        <article className={isKnown ? 'vocab-card is-learned' : 'vocab-card'}>
                          <div className="vocab-card-top">
                            <span className="pill pill-upcoming">
                              {word.order}. {PART_OF_SPEECH_VI[word.partOfSpeech]}
                            </span>
                            <button
                              type="button"
                              className={isKnown ? 'badge badge-done toggle-known-btn' : 'sample-label toggle-known-btn'}
                              disabled={savingAction === word.id}
                              onClick={() => {
                                void handleSetWordState(word.id, isKnown ? 'unknown' : 'known')
                              }}
                            >
                              {isKnown ? '✓ Đã thuộc' : status === 'unknown' ? '✕ Chưa thuộc' : 'Chưa đánh dấu'}
                            </button>
                          </div>

                          <h3 className="vocab-korean" lang="ko">{word.korean}</h3>
                          {word.hanjaVi && <p className="hanja-line">{word.hanjaVi}</p>}
                          <p className="vocab-meaning"><strong>{word.meaningVi}</strong></p>

                          {showRomanization && word.romanization ? (
                            <p className="vocab-roman">Phiên âm: <strong>{word.romanization}</strong></p>
                          ) : word.romanization ? (
                            <p className="lesson-note">Phiên âm Latinh đang tắt trong Cài đặt.</p>
                          ) : null}

                          <p className="vocab-example">
                            <span lang="ko">{word.exampleKo}</span> — {word.exampleVi}
                          </p>

                          {audio ? (
                            <Pronunciation uri={audio.uri} credit={audio.credit} glyph={word.korean} />
                          ) : (
                            <p className="lesson-note">Chưa có bản ghi phát âm.</p>
                          )}
                        </article>
                      </li>
                    )
                  })}
                </ul>
              </section>
            </div>
          </div>

          <div role="tabpanel" aria-labelledby={grammarTabId} hidden={sectionTab !== 'grammar'}>
            <div className="unit-panel-inner">
              <ol className="unit-grammar-list">
                {unit.grammar.map((point) => (
                  <li key={point.id} className="grammar-card">
                    <div className="stage-card-top">
                      <span className="pill pill-ready">Ngữ pháp {point.order}</span>
                      <span className="grammar-pattern" lang="ko">{point.pattern}</span>
                    </div>
                    <h2>{point.titleVi}</h2>
                    <p>{point.explanationVi}</p>
                    <ul className="grammar-examples">
                      {point.examples.map((example) => (
                        <li key={example.korean} className="grammar-example-item">
                          <p className="grammar-example-ko" lang="ko">{example.korean}</p>
                          {showRomanization && example.romanization && (
                            <p className="lesson-note">{example.romanization}</p>
                          )}
                          <p>{example.vietnamese}</p>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
