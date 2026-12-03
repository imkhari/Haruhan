import { useStudyTracking } from './use-study-tracking'
import { CheckpointNotice } from './checkpoint-notice'
import { restoreStudyPosition, type StudyDraft } from '@haru/learning'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { findFollowingLesson, type HangeulLesson, type SubmitQuizResult } from '@haru/learning'
import { findAudio, lessonCatalog } from './catalog'
import { CharacterPicker } from './character-picker'
import { Pronunciation } from './pronunciation'
import { useLearning } from './learning-context'

function LessonQuiz({ lesson, onComplete, onEnter }: { lesson: HangeulLesson; onComplete:()=>void; onEnter:()=>void }) {
  const { submitQuiz, retrySaveQuiz } = useLearning()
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
  const nextLesson = findFollowingLesson(lessonCatalog.list(), lesson.id)

  function handleSelect(questionId: string, optionId: string) {
    if (pendingSave.current || isLocked) return
    onEnter()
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
      if(outcome.status==='graded'&&outcome.passed&&outcome.saveStatus==='saved')onComplete()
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
        onComplete()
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
        <p className="lesson-note">Chọn một đáp án cho mỗi câu hỏi rồi nhấn Nộp bài.</p>
      </div>

      <form onFocusCapture={()=>{if(result?.status!=='graded'||!result.passed||result.saveStatus!=='saved')onEnter()}} className="quiz-form" noValidate onSubmit={(event) => { void handleSubmit(event) }}>
        {missingIds.length > 0 && (
          <div className="status-panel status-panel-error" role="alert">
            <p>⚠ Vui lòng chọn đáp án cho tất cả câu hỏi trước khi nộp.</p>
          </div>
        )}

        {lesson.questions.map((question, questionIndex) => {
          const isMissing = missingIds.includes(question.id)
          const recording = lesson.characters.find(({ id }) => id === question.audioCharacterId)?.audio
          const questionAudio = recording && findAudio(recording.src, recording.creditId)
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

              {questionAudio && <Pronunciation {...questionAudio} glyph={`câu ${questionIndex + 1}`} />}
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
                  ⚠ Vui lòng chọn đáp án cho câu này.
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
  const [selectedCharacter,setSelectedCharacter]=useState(lesson.characters[0]?.id)
  const [studySection,setStudySection]=useState<'characters'|'hangeulQuiz'>('characters')
  const [studyIntent,setStudyIntent]=useState<'studying'|'completed'>('studying')
  const [restoredQuiz,setRestoredQuiz]=useState(false)
  const studyDraft:StudyDraft={schemaVersion:1,module:'hangeul',lessonId:lesson.id,mode:studySection,intent:studyIntent,positions:{characters:{itemId:selectedCharacter??lesson.characters[0].id,ordinal:Math.max(0,lesson.characters.findIndex((c)=>c.id===selectedCharacter))},hangeulQuiz:{itemId:lesson.id,ordinal:0}}}
  const tracking=useStudyTracking('hangeul',lesson.id,studyDraft,(checkpoint)=>{
    setSelectedCharacter(lesson.characters[restoreStudyPosition(lesson.characters.map((c)=>c.id),checkpoint?.positions.characters).index]?.id)
    setStudySection(checkpoint?.mode==='hangeulQuiz'?'hangeulQuiz':'characters');setStudyIntent(checkpoint?.intent??'studying');setRestoredQuiz(checkpoint?.mode==='hangeulQuiz')
  })
  function recordCharacter(id:string){tracking.touch();setStudyIntent('studying');setStudySection('characters');setSelectedCharacter(id)}
  function recordQuiz(){tracking.touch();setStudyIntent('studying');setStudySection('hangeulQuiz')}
  function recordCompleted(){tracking.touch();setStudyIntent('completed')}
  const { state } = useLearning()
  const isCompleted = state.status === 'ready' && state.path.items.some(
    (item) => item.lesson.id === lesson.id && item.completed,
  )

  useEffect(()=>{if(restoredQuiz){document.getElementById('lesson-quiz')?.scrollIntoView({block:'start'});setRestoredQuiz(false)}},[restoredQuiz])
  return (
    <section className="page-content lesson-page">
      <Link className="back-link" to="/learn">Về lộ trình</Link>
      <h1>{lesson.titleVi}</h1>
      <p>{lesson.objectiveVi}</p>
      <div className="lesson-badges">
        {lesson.status === 'draft' && <p className="draft-note">Bản xem trước · Đang chờ duyệt nội dung</p>}
        {isCompleted && <p className="status-badge status-done">✓ Đã hoàn thành bài học</p>}
        <a onClick={recordQuiz} className="quiz-jump-link" href="#lesson-quiz">Đi tới quiz nhận diện</a>
      </div>
      <CheckpointNotice tracking={tracking}/><p className="lesson-note">Chỉ lưu vị trí; đáp án quiz chưa nộp không được khôi phục sau khi đóng trang.</p>
      <CharacterPicker characters={lesson.characters} selectedId={selectedCharacter} onSelect={recordCharacter} />
      <LessonQuiz key={lesson.id} lesson={lesson} onComplete={recordCompleted} onEnter={recordQuiz} />
    </section>
  )
}
