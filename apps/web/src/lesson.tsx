import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import type { AudioCredit, HangeulCharacter, HangeulLesson, SubmitQuizResult } from '@haru/learning'
import { findAudio } from './catalog'
import { useLearning } from './learning-context'

type Playback = 'idle' | 'loading' | 'playing' | 'error'

function Pronunciation({ uri, credit, glyph }: {
  uri: string
  credit: AudioCredit
  glyph: string
}) {
  const ref = useRef<HTMLAudioElement>(null)
  const attempt = useRef(0)
  const [playback, setPlayback] = useState<Playback>('idle')
  const active = playback === 'loading' || playback === 'playing'

  useEffect(() => {
    const player = ref.current
    return () => {
      attempt.current++
      player?.pause()
    }
  }, [])

  async function togglePlayback() {
    const player = ref.current
    if (!player) return
    const request = ++attempt.current

    if (active) {
      player.pause()
      setPlayback('idle')
      return
    }

    if (playback === 'error') player.load()
    if (player.currentTime > 0) player.currentTime = 0
    setPlayback('loading')
    try {
      await player.play()
      if (attempt.current === request) setPlayback('playing')
    } catch {
      if (attempt.current === request) setPlayback('error')
    }
  }

  const label = active ? 'Dừng nghe' : credit.testOnly ? 'Nghe âm thử' : 'Nghe phát âm'

  return (
    <div className="pronunciation">
      <audio
        ref={ref}
        src={uri}
        preload="none"
        onEnded={() => setPlayback('idle')}
        onError={() => setPlayback('error')}
      />
      <button className="button" type="button" aria-label={`${label} cho ${glyph}`} onClick={() => { void togglePlayback() }}>
        {label}
      </button>
      <p role="status">
        {playback === 'error' && 'Không phát được audio. Bạn có thể thử lại.'}
        {playback === 'loading' && 'Đang tải âm thanh…'}
        {playback === 'playing' && 'Đang phát âm thanh.'}
      </p>
      {credit.testOnly ? (
        <p className="lesson-note">Âm thử kỹ thuật. Dùng để kiểm tra nút nghe.</p>
      ) : (
        <p className="audio-credit">
          Audio của <a href={credit.sourceUrl}>{credit.author}</a>
          {' · '}{credit.licenseUrl ? <a href={credit.licenseUrl}>{credit.license}</a> : credit.license}
          {credit.changes && ` · ${credit.changes}`}
        </p>
      )}
    </div>
  )
}

function CharacterDetail({ character }: { character: HangeulCharacter }) {
  const source = character.audio && findAudio(character.audio.src, character.audio.creditId)

  return (
    <section className="character-detail" aria-labelledby="character-heading">
      <div className="character-heading">
        <h2 id="character-heading" lang="ko">{character.glyph}</h2>
        <div>
          {character.example && (
            <p>
              {character.kind === 'vowel' ? <>Ví dụ ghép với <span lang="ko">ㅇ</span></> : 'Ví dụ'}
              {': '}<strong lang="ko">{character.example}</strong>
            </p>
          )}
          {character.romanization && <p>Phiên âm: <strong>{character.romanization}</strong></p>}
        </div>
      </div>
      <p className="character-description">{character.descriptionVi}</p>
      {source ? <Pronunciation {...source} glyph={character.glyph} /> : (
        <p className="lesson-note">Chưa có bản ghi phát âm cho ký tự này.</p>
      )}
    </section>
  )
}

function LessonQuiz({ lesson }: { lesson: HangeulLesson }) {
  const { state, submitQuiz, retrySaveQuiz } = useLearning()
  const quizIdPrefix = useId()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [missingIds, setMissingIds] = useState<readonly string[]>([])
  const [result, setResult] = useState<SubmitQuizResult | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isRetryingSave, setIsRetryingSave] = useState(false)
  const pendingSave = useRef(false)
  const firstOptionRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const resultSummaryRef = useRef<HTMLDivElement>(null)
  const focusQuestionAfterSubmit = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (isSubmitting || !focusQuestionAfterSubmit.current) return
    firstOptionRefs.current[focusQuestionAfterSubmit.current]?.focus()
    focusQuestionAfterSubmit.current = undefined
  }, [isSubmitting, missingIds])

  const glyphByCharacterId = new Map(lesson.characters.map((character) => [character.id, character.glyph]))
  const isLocked = isSubmitting || result?.status === 'graded'
  const feedbackByQuestionId = new Map(
    result?.status === 'graded'
      ? result.feedback.map((entry) => [entry.questionId, entry])
      : [],
  )
  const nextLesson = state.status === 'ready' ? state.path.nextLesson : undefined

  function handleSelect(questionId: string, optionId: string) {
    if (pendingSave.current || isLocked) return
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }))
    setMissingIds((prev) => prev.filter((id) => id !== questionId))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pendingSave.current || isLocked) return

    pendingSave.current = true
    setIsSubmitting(true)
    try {
      const outcome = await submitQuiz(lesson, answers)
      if (outcome.status === 'incomplete') {
        setMissingIds(outcome.missingQuestionIds)
        setResult(null)
        focusQuestionAfterSubmit.current = outcome.missingQuestionIds[0]
        return
      }
      setMissingIds([])
      setResult(outcome)
      requestAnimationFrame(() => {
        resultSummaryRef.current?.focus()
      })
    } finally {
      pendingSave.current = false
      setIsSubmitting(false)
    }
  }

  async function handleRetrySave() {
    if (pendingSave.current || result?.status !== 'graded' || !result.passed || result.saveStatus !== 'error') {
      return
    }
    pendingSave.current = true
    setIsRetryingSave(true)
    try {
      const retry = await retrySaveQuiz(lesson.id)
      if (retry.ok) {
        setResult({
          status: 'graded',
          passed: true,
          correctCount: result.correctCount,
          totalCount: result.totalCount,
          feedback: result.feedback,
          saveStatus: 'saved',
          completion: retry.completion,
        })
      } else {
        setResult({
          ...result,
          errorMessage: retry.errorMessage,
        })
      }
    } finally {
      pendingSave.current = false
      setIsRetryingSave(false)
    }
  }

  function handleRetryQuiz() {
    if (pendingSave.current) return
    setAnswers({})
    setMissingIds([])
    setResult(null)
    const firstQuestion = lesson.questions[0]
    if (firstQuestion) {
      requestAnimationFrame(() => {
        firstOptionRefs.current[firstQuestion.id]?.focus()
      })
    }
  }

  return (
    <section id="lesson-quiz" className="quiz-section" aria-labelledby="quiz-heading">
      <div className="quiz-header">
        <h2 id="quiz-heading">Kiểm tra nhận diện</h2>
        <p className="lesson-note">Chọn một chữ Hàn cho mỗi câu hỏi rồi nhấn Nộp bài.</p>
      </div>

      <form className="quiz-form" noValidate onSubmit={(event) => { void handleSubmit(event) }}>
        {missingIds.length > 0 && (
          <div className="status-panel status-panel-error" role="alert">
            <p>⚠ Vui lòng chọn đáp án cho tất cả câu hỏi trước khi nộp.</p>
          </div>
        )}

        {lesson.questions.map((question, questionIndex) => {
          const isMissing = missingIds.includes(question.id)
          const missingErrorId = `${quizIdPrefix}-${question.id}-error`
          const feedback = feedbackByQuestionId.get(question.id)

          return (
            <fieldset
              key={question.id}
              className={`quiz-question ${isMissing ? 'quiz-question-invalid' : ''}`}
              aria-invalid={isMissing ? 'true' : 'false'}
              aria-describedby={isMissing ? missingErrorId : undefined}
            >
              <legend className="quiz-legend">
                Câu {questionIndex + 1}: {question.promptVi}
              </legend>

              <div className="quiz-options">
                {question.options.map((option, optionIndex) => {
                  const inputId = `${quizIdPrefix}-${question.id}-${option.id}`
                  const glyph = glyphByCharacterId.get(option.characterId) ?? ''
                  const isSelected = answers[question.id] === option.id
                  const isCorrectOption = feedback && option.id === feedback.correctOptionId
                  const isWrongSelected = feedback && isSelected && !feedback.isCorrect

                  const outcomeClass = isCorrectOption && isSelected
                    ? 'is-correct'
                    : isWrongSelected
                      ? 'is-wrong'
                      : ''

                  return (
                    <label
                      key={option.id}
                      htmlFor={inputId}
                      className={`quiz-option ${isSelected ? 'is-selected' : ''} ${outcomeClass}`}
                    >
                      <input
                        ref={optionIndex === 0 ? (el) => { firstOptionRefs.current[question.id] = el } : undefined}
                        id={inputId}
                        type="radio"
                        name={`${quizIdPrefix}-${question.id}`}
                        value={option.id}
                        checked={isSelected}
                        disabled={isLocked}
                        required
                        onChange={() => handleSelect(question.id, option.id)}
                      />
                      <span className="quiz-option-glyph" lang="ko">{glyph}</span>
                    </label>
                  )
                })}
              </div>

              {isMissing && (
                <p id={missingErrorId} className="quiz-field-error">
                  ⚠ Vui lòng chọn một ký tự cho câu này.
                </p>
              )}

              {feedback && (
                <p className={`quiz-feedback ${feedback.isCorrect ? 'quiz-feedback-pass' : 'quiz-feedback-fail'}`}>
                  <strong>
                    {feedback.isCorrect
                      ? `✓ Đúng (${feedback.selectedGlyph})`
                      : `✕ Chưa đúng (Bạn chọn ${feedback.selectedGlyph}, đáp án là ${feedback.correctGlyph})`}
                  </strong>
                  {' — '}
                  {feedback.explanationVi}
                </p>
              )}
            </fieldset>
          )
        })}

        {!result && (
          <div className="quiz-actions">
            <button type="submit" className="button" disabled={isSubmitting}>
              {isSubmitting ? 'Đang chấm và lưu…' : 'Nộp bài'}
            </button>
          </div>
        )}

        {result?.status === 'graded' && (
          <div
            ref={resultSummaryRef}
            tabIndex={-1}
            role={result.passed && result.saveStatus === 'error' ? 'alert' : 'status'}
            className={`status-panel ${result.passed && result.saveStatus === 'saved' ? 'status-panel-success' : 'status-panel-error'}`}
          >
            {!result.passed && (
              <>
                <p>
                  ✕ Bạn trả lời đúng {result.correctCount}/{result.totalCount} câu. Hãy xem giải thích và thử lại nhé.
                </p>
                <div className="status-actions">
                  <button type="button" className="button" onClick={handleRetryQuiz}>
                    Làm lại quiz
                  </button>
                </div>
              </>
            )}

            {result.passed && result.saveStatus === 'saved' && (
              <>
                <p>
                  ✓ Hoàn thành bài học ({result.correctCount}/{result.totalCount} câu đúng). Tiến độ đã được lưu.
                </p>
                <div className="status-actions">
                  {nextLesson && nextLesson.id !== lesson.id && (
                    <Link className="button" to={`/learn/hangeul/${nextLesson.slug}`}>
                      Sang bài tiếp theo
                    </Link>
                  )}
                  <Link className="button" to="/learn">Về lộ trình</Link>
                  <button type="button" className="button button-secondary" onClick={handleRetryQuiz}>
                    Làm lại quiz
                  </button>
                </div>
              </>
            )}

            {result.passed && result.saveStatus === 'error' && (
              <>
                <p>
                  ⚠ Bạn trả lời đúng {result.correctCount}/{result.totalCount} câu, nhưng chưa lưu được tiến độ ({result.errorMessage}). Vui lòng thử lưu lại.
                </p>
                <div className="status-actions">
                  <button
                    type="button"
                    className="button"
                    disabled={isRetryingSave}
                    onClick={() => { void handleRetrySave() }}
                  >
                    {isRetryingSave ? 'Đang thử lưu lại…' : 'Thử lưu lại'}
                  </button>
                  <button type="button" className="button button-secondary" disabled={isRetryingSave} onClick={handleRetryQuiz}>
                    Làm lại quiz
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </form>
    </section>
  )
}

export function LessonScreen({ lesson }: { lesson: HangeulLesson }) {
  const { state } = useLearning()
  const [selectedId, setSelectedId] = useState(lesson.characters[0].id)
  const selected = lesson.characters.find((character) => character.id === selectedId) ?? lesson.characters[0]
  const isCompleted = state.status === 'ready' && state.path.items.some(
    (item) => item.lesson.id === lesson.id && item.completed,
  )

  return (
    <section className="page-content lesson-page">
      <Link className="back-link" to="/learn">Về lộ trình</Link>
      <h1>{lesson.titleVi}</h1>
      <p>{lesson.objectiveVi}</p>
      <div className="lesson-badges">
        {lesson.status === 'draft' && <p className="draft-note">Bản xem trước · Đang chờ duyệt nội dung</p>}
        {isCompleted && <p className="status-badge status-done">✓ Đã hoàn thành bài học</p>}
        <a className="quiz-jump-link" href="#lesson-quiz">Đi tới quiz nhận diện</a>
      </div>
      <div className="lesson-layout">
        <div>
          <h2 className="glyph-title">Chọn một ký tự</h2>
          <ul className="glyph-grid">
            {lesson.characters.map((character) => (
              <li key={character.id}>
                <button type="button" aria-pressed={character.id === selected.id} onClick={() => setSelectedId(character.id)}>
                  <span lang="ko">{character.glyph}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <CharacterDetail key={selected.id} character={selected} />
      </div>
      <LessonQuiz key={lesson.id} lesson={lesson} />
    </section>
  )
}
