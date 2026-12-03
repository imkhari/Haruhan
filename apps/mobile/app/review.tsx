import {
  createGetReviewQueue,
  createSubmitReviewAnswer,
  type ReviewQueue,
  type ReviewRecord,
} from '@haru/learning'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import {
  ApiRequestError,
  createHttpProgressRepository,
  createHttpReviewRepository,
  createHttpVocabRepository,
} from '../src/api'
import { lessonCatalog, textbookUnits, vocabItems } from '../src/catalog'
import { usePreferences } from '../src/preferences-context'
import { useSession } from '../src/session-context'
import { ActionButton, PrimaryLink, ProgressSummary, Screen, useUi, withInterfaceFont } from '../src/ui'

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

export default function ReviewScreen() {
  const { colors, styles } = useUi()
  const reviewStyle = makereviewStyle(colors)

  const { state: sessionState, apiClient, retryConnection, startGuestSession, handleUnauthorized } = useSession()
  const { state: { preferences } } = usePreferences()
  const isLargeText = preferences.textScale === 'large'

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
  const [selectedOptionId, setSelectedOptionId] = useState('')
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
          error instanceof Error ? error.message : 'Không tải được hàng đợi ôn tập từ PostgreSQL.',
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

  async function handleSubmit() {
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
        errorMessage: error instanceof Error ? error.message : 'Không lưu được kết quả ôn tập.',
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
        errorMessage: error instanceof Error ? error.message : 'Chưa lưu được kết quả ôn tập.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  function handleNext() {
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
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Ôn tập thông minh</Text>
      <Text style={styles.body}>Luyện lại các bài Hangeul và từ vựng đã học đến hạn từ PostgreSQL.</Text>

      {loadState.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>Đang tải hàng đợi ôn tập…</Text>
      )}

      {loadState.status === 'error' && (
        <View style={[styles.statusPanel, styles.statusPanelError]}>
          <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>⚠ {loadState.errorMessage}</Text>
          <ActionButton label="Thử lại" onPress={() => { void handleRetryLoad() }} />
        </View>
      )}

      {loadState.status === 'unauthenticated' && (
        <View style={[styles.statusPanel, reviewStyle.card]}>
          <Text style={styles.body}>Bạn đang đăng xuất. Hãy bật phiên khách hoặc đăng nhập để ôn tập.</Text>
          <View style={styles.actionRow}>
            <ActionButton label="Học thử ngay (Khách)" onPress={() => { void startGuestSession() }} />
            <PrimaryLink href="/account" label="Đăng nhập" secondary />
          </View>
        </View>
      )}

      {loadState.status === 'ready' && loadState.queue.totalEligibleCount === 0 && (
        <View style={[styles.statusPanel, reviewStyle.card]}>
          <Text style={styles.body}>Bạn chưa hoàn thành bài học hoặc từ vựng nào để ôn tập.</Text>
          <View style={styles.actionRow}>
            <PrimaryLink href="/learn" label="Mở lộ trình Hangeul" />
            <PrimaryLink href="/vocab" label="Học từ vựng" secondary />
          </View>
        </View>
      )}

      {loadState.status === 'ready' &&
        loadState.queue.totalEligibleCount > 0 &&
        (questions.length === 0 || completedSession) && (
          <View style={[styles.statusPanel, styles.statusPanelSuccess]}>
            <Text accessibilityLiveRegion="polite" style={styles.statusSuccessText}>
              ✓ Bạn đã hoàn thành các mục ôn tập đến hạn ({loadState.queue.totalEligibleCount} mục đã học).
            </Text>
            <View style={styles.actionRow}>
              <ActionButton label="Làm mới hàng đợi" onPress={() => { void refreshQueue() }} />
              <PrimaryLink href="/vocab" label="Học thêm từ vựng" secondary />
            </View>
          </View>
        )}

      {loadState.status === 'ready' && currentQuestion && (
        <>
          <ProgressSummary
            completedCount={currentIndex + (outcome?.saveStatus === 'saved' ? 1 : 0)}
            totalCount={questions.length}
          />

          <View style={reviewStyle.card}>
            <View style={reviewStyle.topRow}>
              <View style={[styles.badge, styles.badgeDone]}>
                <Text style={[styles.badgeText, styles.badgeDoneText]}>{currentQuestion.badgeLabel}</Text>
              </View>
              <Text style={styles.sample}>Chuỗi đúng: {currentQuestion.correctStreak}</Text>
            </View>

            {currentQuestion.promptKo && (
              <Text accessibilityLanguage="ko-KR" style={[reviewStyle.promptKo, isLargeText && reviewStyle.promptKoLarge]}>
                {currentQuestion.promptKo}
              </Text>
            )}
            {preferences.showRomanization && currentQuestion.romanization ? (
              <Text style={styles.body}>Phiên âm: {currentQuestion.romanization}</Text>
            ) : currentQuestion.romanization ? (
              <Text style={styles.sample}>Phiên âm Latinh đang tắt trong Cài đặt học tập.</Text>
            ) : null}

            <Text style={styles.lessonTitle}>{currentQuestion.promptVi}</Text>

            <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
              {currentQuestion.options.map((option) => {
                const isSelected = selectedOptionId === option.id
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected, disabled: submitting || outcome !== null }}
                    disabled={submitting || outcome !== null}
                    onPress={() => {
                      setSelectedOptionId(option.id)
                      setValidationError(null)
                    }}
                    style={[reviewStyle.option, isSelected && reviewStyle.optionSelected]}
                  >
                    <Text style={reviewStyle.radioMark} aria-hidden>{isSelected ? '●' : '○'}</Text>
                    <Text
                      accessibilityLanguage={option.lang === 'ko' ? 'ko-KR' : undefined}
                      style={option.lang === 'ko' ? reviewStyle.optionKo : styles.lessonTitle}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                )
              })}
            </View>

            {validationError && (
              <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>{validationError}</Text>
            )}

            {!outcome && (
              <ActionButton
                label={submitting ? 'Đang kiểm tra…' : 'Kiểm tra'}
                disabled={submitting}
                onPress={() => { void handleSubmit() }}
              />
            )}

            {outcome && (
              <View
                style={[
                  styles.statusPanel,
                  outcome.isCorrect && outcome.saveStatus === 'saved'
                    ? styles.statusPanelSuccess
                    : styles.statusPanelError,
                ]}
              >
                <Text
                  accessibilityLiveRegion="polite"
                  style={outcome.isCorrect && outcome.saveStatus === 'saved' ? styles.statusSuccessText : styles.statusErrorText}
                >
                  {outcome.isCorrect ? '✓ Chính xác! ' : '✕ Chưa đúng. '}
                  {currentQuestion.explanationVi}
                </Text>

                {outcome.saveStatus === 'saved' && outcome.record && (
                  <Text style={styles.body}>
                    Đã lưu PostgreSQL · Chuỗi đúng mới: {outcome.record.correctStreak}
                  </Text>
                )}

                {outcome.saveStatus === 'error' && (
                  <Text style={styles.statusErrorText}>⚠ {outcome.errorMessage}</Text>
                )}

                <View style={styles.actionRow}>
                  {outcome.saveStatus === 'error' ? (
                    <ActionButton
                      label={submitting ? 'Đang lưu lại…' : 'Thử lưu lại'}
                      disabled={submitting}
                      onPress={() => { void handleRetrySave() }}
                    />
                  ) : (
                    <ActionButton
                      label={currentIndex + 1 >= questions.length ? 'Hoàn tất phiên ôn tập' : 'Câu tiếp theo'}
                      onPress={handleNext}
                    />
                  )}
                </View>
              </View>
            )}
          </View>
        </>
      )}
    </Screen>
  )
}

const makereviewStyle = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
  card: {
    padding: 16,
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  promptKo: {
    color: colors.brandDark,
    fontSize: 32,
    fontWeight: '700',
  },
  promptKoLarge: {
    fontSize: 40,
  },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  optionSelected: {
    backgroundColor: colors.soft,
    borderColor: colors.brand,
  },
  radioMark: {
    color: colors.brandDark,
    fontSize: 18,
    fontWeight: '700',
  },
  optionKo: {
    color: colors.brandDark,
    fontSize: 24,
    fontWeight: '700',
  },
}), colors.fontFamily)
