import { useRef, useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { Pressable, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native'
import type { HangeulLesson, SubmitQuizResult } from '@haru/learning'
import { findAudio, lessonCatalog } from '../../../src/catalog'
import { useLearning } from '../../../src/learning-context'
import { Pronunciation } from '../../../src/pronunciation'
import {
  ActionButton,
  colors,
  MissingLesson,
  PrimaryLink,
  Screen,
  styles,
} from '../../../src/ui'

export default function LessonRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const lesson = typeof slug === 'string' ? lessonCatalog.findBySlug(slug) : undefined
  return lesson ? <LessonScreen key={lesson.id} lesson={lesson} /> : <MissingLesson />
}

function LessonScreen({ lesson }: { lesson: HangeulLesson }) {
  const { state, submitQuiz, retrySaveQuiz } = useLearning()
  const scrollRef = useRef<ScrollViewInstance | null>(null)
  const [quizY, setQuizY] = useState(0)
  const [selectedId, setSelectedId] = useState(lesson.characters[0].id)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [missingIds, setMissingIds] = useState<readonly string[]>([])
  const [result, setResult] = useState<SubmitQuizResult | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isRetryingSave, setIsRetryingSave] = useState(false)
  const pendingSave = useRef(false)

  const selected = lesson.characters.find((character) => character.id === selectedId) ?? lesson.characters[0]
  const audio = selected.audio && findAudio(selected.audio.src, selected.audio.creditId)
  const glyphByCharacterId = new Map(lesson.characters.map((character) => [character.id, character.glyph]))
  const isCompleted = state.status === 'ready' && state.path.items.some(
    (item) => item.lesson.id === lesson.id && item.completed,
  )
  const nextLesson = state.status === 'ready' ? state.path.nextLesson : undefined
  const isLocked = isSubmitting || result?.status === 'graded'
  const feedbackByQuestionId = new Map(
    result?.status === 'graded'
      ? result.feedback.map((entry) => [entry.questionId, entry])
      : [],
  )

  function handleSelectOption(questionId: string, optionId: string) {
    if (pendingSave.current || isLocked) return
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }))
    setMissingIds((prev) => prev.filter((id) => id !== questionId))
  }

  async function handleSubmitQuiz() {
    if (pendingSave.current || isLocked) return
    pendingSave.current = true
    setIsSubmitting(true)
    try {
      const outcome = await submitQuiz(lesson, answers)
      if (outcome.status === 'incomplete') {
        setMissingIds(outcome.missingQuestionIds)
        setResult(null)
        return
      }
      setMissingIds([])
      setResult(outcome)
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
  }

  return (
    <Screen scrollRef={scrollRef}>
      <Text accessibilityRole="header" style={styles.title}>{lesson.titleVi}</Text>
      <Text style={styles.body}>{lesson.objectiveVi}</Text>
      {lesson.status === 'draft' && <Text style={styles.sample}>Bản xem trước · Đang chờ duyệt nội dung</Text>}
      {isCompleted && (
        <View style={[styles.badge, styles.badgeDone]}>
          <Text style={[styles.badgeText, styles.badgeDoneText]}>✓ Đã hoàn thành bài học</Text>
        </View>
      )}
      <ActionButton
        label="Làm quiz nhận diện"
        secondary
        onPress={() => { scrollRef.current?.scrollTo({ y: quizY, animated: true }) }}
      />

      <Text accessibilityRole="header" style={styles.subtitle}>Chọn một ký tự</Text>
      <View style={lessonStyle.grid}>
        {lesson.characters.map((character) => (
          <Pressable
            key={character.id}
            accessibilityRole="button"
            accessibilityLabel={character.glyph}
            accessibilityLanguage="ko-KR"
            accessibilityState={{ selected: character.id === selected.id }}
            onPress={() => setSelectedId(character.id)}
            style={[lessonStyle.tile, character.id === selected.id && lessonStyle.selected]}
          >
            <Text style={lessonStyle.glyph}>{character.glyph}</Text>
          </Pressable>
        ))}
      </View>

      <View style={lessonStyle.detail}>
        <Text accessibilityRole="header" accessibilityLanguage="ko-KR" style={lessonStyle.glyph}>{selected.glyph}</Text>
        {selected.example && (
          <Text style={styles.body}>
            {selected.kind === 'vowel' ? 'Ví dụ ghép với ㅇ: ' : 'Ví dụ: '}
            <Text accessibilityLanguage="ko-KR" style={styles.lessonTitle}>{selected.example}</Text>
          </Text>
        )}
        {selected.romanization && <Text style={styles.body}>Phiên âm: <Text style={styles.lessonTitle}>{selected.romanization}</Text></Text>}
        <Text accessibilityLiveRegion="polite" style={styles.body}>{selected.descriptionVi}</Text>
        {audio ? <Pronunciation key={selected.id} {...audio} glyph={selected.glyph} /> : (
          <Text style={styles.body}>Chưa có bản ghi phát âm cho ký tự này.</Text>
        )}
      </View>

      <View
        style={lessonStyle.quizSection}
        onLayout={(event) => { setQuizY(event.nativeEvent.layout.y) }}
      >
        <Text accessibilityRole="header" style={styles.subtitle}>Kiểm tra nhận diện</Text>
        <Text style={styles.body}>Chọn một chữ Hàn cho mỗi câu hỏi rồi nhấn Nộp bài.</Text>

        {missingIds.length > 0 && (
          <View style={[styles.statusPanel, styles.statusPanelError]}>
            <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>
              ⚠ Vui lòng chọn đáp án cho tất cả câu hỏi trước khi nộp.
            </Text>
          </View>
        )}

        {lesson.questions.map((question, questionIndex) => {
          const isMissing = missingIds.includes(question.id)
          const feedback = feedbackByQuestionId.get(question.id)

          return (
            <View
              key={question.id}
              style={[lessonStyle.questionCard, isMissing && lessonStyle.questionInvalid]}
            >
              <Text style={lessonStyle.questionPrompt}>
                Câu {questionIndex + 1}: {question.promptVi}
              </Text>

              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={`Câu ${questionIndex + 1}: ${question.promptVi}`}
                style={lessonStyle.optionsRow}
              >
                {question.options.map((option) => {
                  const glyph = glyphByCharacterId.get(option.characterId) ?? ''
                  const isSelected = answers[question.id] === option.id
                  const isCorrectOption = feedback && option.id === feedback.correctOptionId
                  const isWrongSelected = feedback && isSelected && !feedback.isCorrect

                  return (
                    <Pressable
                      key={option.id}
                      accessibilityRole="radio"
                      accessibilityLabel={`Ký tự ${glyph}`}
                      accessibilityLanguage="ko-KR"
                      accessibilityState={{ checked: isSelected, disabled: isLocked }}
                      disabled={isLocked}
                      onPress={() => handleSelectOption(question.id, option.id)}
                      style={[
                        lessonStyle.optionCard,
                        isSelected && lessonStyle.optionSelected,
                        isCorrectOption && isSelected && lessonStyle.optionCorrect,
                        isWrongSelected && lessonStyle.optionWrong,
                      ]}
                    >
                      <Text style={lessonStyle.radioMark} aria-hidden>
                        {isSelected ? '●' : '○'}
                      </Text>
                      <Text style={lessonStyle.optionGlyph}>{glyph}</Text>
                    </Pressable>
                  )
                })}
              </View>

              {isMissing && (
                <Text style={styles.statusErrorText}>⚠ Vui lòng chọn một ký tự cho câu này.</Text>
              )}

              {feedback && (
                <View style={[styles.statusPanel, feedback.isCorrect ? styles.statusPanelSuccess : styles.statusPanelError]}>
                  <Text style={feedback.isCorrect ? styles.statusSuccessText : styles.statusErrorText}>
                    {feedback.isCorrect
                      ? `✓ Đúng (${feedback.selectedGlyph})`
                      : `✕ Chưa đúng (Bạn chọn ${feedback.selectedGlyph}, đáp án là ${feedback.correctGlyph})`}
                  </Text>
                  <Text style={styles.body}>{feedback.explanationVi}</Text>
                </View>
              )}
            </View>
          )
        })}

        {!result && (
          <ActionButton
            label={isSubmitting ? 'Đang chấm và lưu…' : 'Nộp bài'}
            disabled={isSubmitting}
            onPress={() => { void handleSubmitQuiz() }}
          />
        )}

        {result?.status === 'graded' && (
          <View
            style={[
              styles.statusPanel,
              result.passed && result.saveStatus === 'saved'
                ? styles.statusPanelSuccess
                : styles.statusPanelError,
            ]}
          >
            {!result.passed && (
              <>
                <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>
                  ✕ Bạn trả lời đúng {result.correctCount}/{result.totalCount} câu. Hãy xem giải thích và thử lại nhé.
                </Text>
                <ActionButton label="Làm lại quiz" onPress={handleRetryQuiz} />
              </>
            )}

            {result.passed && result.saveStatus === 'saved' && (
              <>
                <Text accessibilityLiveRegion="polite" style={styles.statusSuccessText}>
                  ✓ Hoàn thành bài học ({result.correctCount}/{result.totalCount} câu đúng). Tiến độ đã được lưu.
                </Text>
                <View style={styles.actionRow}>
                  {nextLesson && nextLesson.id !== lesson.id && (
                    <PrimaryLink
                      href={{ pathname: '/learn/hangeul/[slug]', params: { slug: nextLesson.slug } }}
                      label="Sang bài tiếp theo"
                    />
                  )}
                  <PrimaryLink href="/learn" label="Về lộ trình" />
                  <ActionButton label="Làm lại quiz" secondary onPress={handleRetryQuiz} />
                </View>
              </>
            )}

            {result.passed && result.saveStatus === 'error' && (
              <>
                <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>
                  ⚠ Bạn trả lời đúng {result.correctCount}/{result.totalCount} câu, nhưng chưa lưu được tiến độ ({result.errorMessage}). Vui lòng thử lưu lại.
                </Text>
                <View style={styles.actionRow}>
                  <ActionButton
                    label={isRetryingSave ? 'Đang thử lưu lại…' : 'Thử lưu lại'}
                    disabled={isRetryingSave}
                    onPress={() => { void handleRetrySave() }}
                  />
                  <ActionButton label="Làm lại quiz" secondary disabled={isRetryingSave} onPress={handleRetryQuiz} />
                </View>
              </>
            )}
          </View>
        )}
      </View>

      <PrimaryLink href="/learn" label="Về lộ trình" secondary />
    </Screen>
  )
}

const lessonStyle = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { minWidth: 60, minHeight: 64, flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 7, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 2, borderRadius: 12 },
  selected: { backgroundColor: colors.soft, borderColor: colors.brand },
  glyph: { color: colors.brandDark, fontSize: 34 },
  detail: { padding: 16, gap: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  quizSection: { gap: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  questionCard: { padding: 16, gap: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  questionInvalid: { borderColor: colors.errorBorder },
  questionPrompt: { color: colors.ink, fontSize: 17, fontWeight: '700', lineHeight: 24 },
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  optionCard: {
    flexGrow: 1,
    minWidth: 112,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  optionSelected: { backgroundColor: colors.soft, borderColor: colors.brand },
  optionCorrect: { backgroundColor: colors.soft, borderColor: colors.brand },
  optionWrong: { backgroundColor: colors.errorBg, borderColor: colors.errorBorder },
  radioMark: { color: colors.brandDark, fontSize: 18, fontWeight: '700' },
  optionGlyph: { color: colors.brandDark, fontSize: 28 },
})
