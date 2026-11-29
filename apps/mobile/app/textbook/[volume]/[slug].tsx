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
  type TextbookVocabStatus,
  type VocabPartOfSpeech,
} from '@haru/learning'
import { useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { ApiRequestError, createHttpTextbookRepository } from '../../../src/api'
import { findAudio, textbookUnits, textbookVolumes } from '../../../src/catalog'
import { usePreferences } from '../../../src/preferences-context'
import { Pronunciation, stopPronunciation } from '../../../src/pronunciation'
import { useSession } from '../../../src/session-context'
import { ActionButton, PrimaryLink, ProgressSummary, Screen, colors, styles } from '../../../src/ui'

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

export default function TextbookUnitScreen() {
  const { volume: volumeSlug, slug: unitSlug } = useLocalSearchParams<{ volume?: string; slug?: string }>()
  const volume = useMemo(
    () => textbookVolumes.find((entry) => entry.slug === volumeSlug),
    [volumeSlug],
  )
  const unit = useMemo(
    () => textbookUnits.find((entry) => entry.volumeId === volume?.id && entry.slug === unitSlug),
    [volume?.id, unitSlug],
  )

  const { state: sessionState, apiClient, retryConnection, startGuestSession, handleUnauthorized } = useSession()
  const { state: { preferences } } = usePreferences()
  const isLargeText = preferences.textScale === 'large'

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
  const [statusNote, setStatusNote] = useState<string | null>(null)
  const [errorNote, setErrorNote] = useState<string | null>(null)

  const [quizIndex, setQuizIndex] = useState(0)
  const [quizChoice, setQuizChoice] = useState('')
  const [quizChecked, setQuizChecked] = useState(false)
  const [quizScore, setQuizScore] = useState(0)

  const [typingIndex, setTypingIndex] = useState(0)
  const [typingInput, setTypingInput] = useState('')
  const [typingResult, setTypingResult] = useState<'correct' | 'wrong' | null>(null)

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
    setErrorNote(null)
    try {
      const detail = await getDetail.execute(unit.id)
      if (!detail) {
        setLoadState({ status: 'error', errorMessage: 'Không tải được bài giáo trình.' })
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
      <Screen>
        <Text accessibilityRole="header" style={styles.title}>Không tìm thấy bài học</Text>
        <PrimaryLink href="/" label="Về trang chủ" />
      </Screen>
    )
  }

  const currentCard = deck[cardIndex]
  const vocabStatesById = loadState.status === 'ready' ? loadState.vocabStatesById : {}
  const knownCount = unit.vocab.filter((word) => vocabStatesById[word.id] === 'known').length
  const activeQuestions = studyMode === 'listening' ? listeningQuestions : quizQuestions
  const activeQuestion = activeQuestions[quizIndex]
  const currentTypingWord = unit.vocab[typingIndex]

  function selectStudyMode(nextMode: StudyMode) {
    stopPronunciation()
    setStudyMode(nextMode)
    setQuizIndex(0)
    setQuizChoice('')
    setQuizChecked(false)
    setQuizScore(0)
    setTypingIndex(0)
    setTypingInput('')
    setTypingResult(null)
  }

  async function handleSetWordState(vocabId: string, status: TextbookVocabStatus, advance = false) {
    if (savingAction) return
    setSavingAction(vocabId)
    setErrorNote(null)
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
      if (advance && deck.length > 1) {
        stopPronunciation()
        setIsFlipped(false)
        setCardIndex((prev) => (prev + 1) % deck.length)
      }
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleUnauthorized()
        return
      }
      setErrorNote(error instanceof Error ? error.message : 'Chưa lưu được trạng thái từ vựng.')
    } finally {
      setSavingAction(null)
    }
  }

  async function handleCompleteUnit() {
    if (!unit || savingAction) return
    setSavingAction('complete-unit')
    setErrorNote(null)
    setStatusNote(null)
    try {
      await completeUnit.execute(unit.id)
      setLoadState((prev) => (prev.status === 'ready' ? { ...prev, completed: true } : prev))
      setStatusNote('Đã đánh dấu hoàn thành bài học trên PostgreSQL.')
    } catch (error) {
      setErrorNote(error instanceof Error ? error.message : 'Chưa lưu được tiến độ bài.')
    } finally {
      setSavingAction(null)
    }
  }

  async function handleQueueReview() {
    if (!unit || savingAction) return
    setSavingAction('queue-review')
    setErrorNote(null)
    setStatusNote(null)
    try {
      const { queuedCount } = await queueUnitReview.execute(unit.id)
      setStatusNote(`Đã đưa ${queuedCount} từ vào hàng đợi Ôn tập (/review).`)
    } catch (error) {
      setErrorNote(error instanceof Error ? error.message : 'Không thêm được vào ôn tập.')
    } finally {
      setSavingAction(null)
    }
  }

  const currentCardAudio = currentCard?.audio
    ? findAudio(currentCard.audio.src, currentCard.audio.creditId)
    : undefined

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Bài {unit.order}: {unit.titleKo} — {unit.titleVi}
      </Text>
      <Text style={styles.body}>{unit.objectiveVi}</Text>

      {loadState.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>Đang tải bài giáo trình…</Text>
      )}

      {loadState.status === 'error' && (
        <View style={[styles.statusPanel, styles.statusPanelError]}>
          <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>⚠ {loadState.errorMessage}</Text>
          <ActionButton
            label="Thử lại"
            onPress={() => { void (sessionState.status === 'error' ? retryConnection() : refresh()) }}
          />
        </View>
      )}

      {loadState.status === 'unauthenticated' && (
        <View style={[styles.statusPanel, unitStyle.card]}>
          <Text style={styles.body}>Bật phiên khách hoặc đăng nhập để lưu tiến độ học.</Text>
          <View style={styles.actionRow}>
            <ActionButton label="Học thử ngay (Khách)" onPress={() => { void startGuestSession() }} />
            <PrimaryLink href="/account" label="Đăng nhập" secondary />
          </View>
        </View>
      )}

      {loadState.status === 'ready' && (
        <>
          <ProgressSummary completedCount={knownCount} totalCount={unit.vocab.length} />

          <ActionButton
            label={loadState.completed ? '✓ Đã hoàn thành bài' : 'Đánh dấu hoàn thành bài'}
            disabled={loadState.completed || savingAction === 'complete-unit'}
            secondary={loadState.completed}
            onPress={() => { void handleCompleteUnit() }}
          />

          <View style={styles.actionRow}>
            <ActionButton
              label={`Từ vựng (${unit.vocab.length})`}
              secondary={sectionTab !== 'vocab'}
              onPress={() => setSectionTab('vocab')}
            />
            <ActionButton
              label={`Ngữ pháp (${unit.grammar.length})`}
              secondary={sectionTab !== 'grammar'}
              onPress={() => {
                stopPronunciation()
                setSectionTab('grammar')
              }}
            />
          </View>

          {sectionTab === 'vocab' ? (
            <View style={{ gap: 14 }}>
              <View style={styles.actionRow}>
                <ActionButton
                  label={direction === 'ko-to-vi' ? 'KO → VI' : 'VI → KO'}
                  secondary
                  onPress={() => {
                    setDirection((prev) => (prev === 'ko-to-vi' ? 'vi-to-ko' : 'ko-to-vi'))
                    setIsFlipped(false)
                  }}
                />
                <ActionButton
                  label="Xáo trộn"
                  secondary
                  onPress={() => {
                    stopPronunciation()
                    setShuffleSeed((prev) => (prev ?? 0) + 1)
                    setCardIndex(0)
                    setIsFlipped(false)
                  }}
                />
              </View>

              <View style={styles.actionRow}>
                {(
                  [
                    ['flashcard', 'Flashcard'],
                    ['quiz', 'Trắc nghiệm'],
                    ['typing', 'Gõ từ'],
                    ['listening', 'Luyện nghe'],
                  ] as const
                ).map(([mode, label]) => (
                  <ActionButton
                    key={mode}
                    label={label}
                    secondary={studyMode !== mode}
                    onPress={() => selectStudyMode(mode)}
                  />
                ))}
              </View>

              {studyMode === 'flashcard' && currentCard && (
                <View style={unitStyle.flashcardWrap}>
                  <Text style={styles.sample}>{cardIndex + 1} / {deck.length}</Text>
                  <Pressable
                    accessibilityRole="button"
                    style={unitStyle.flashcard}
                    onPress={() => setIsFlipped((prev) => !prev)}
                  >
                    <Text style={styles.sample}>{PART_OF_SPEECH_VI[currentCard.partOfSpeech]}</Text>
                    {!isFlipped ? (
                      <>
                        {direction === 'ko-to-vi' ? (
                          <Text accessibilityLanguage="ko-KR" style={[unitStyle.koreanHero, isLargeText && unitStyle.koreanHeroLarge]}>
                            {currentCard.korean}
                          </Text>
                        ) : (
                          <Text style={styles.lessonTitle}>{currentCard.meaningVi}</Text>
                        )}
                        <Text style={styles.sample}>Chạm để lật thẻ</Text>
                      </>
                    ) : (
                      <>
                        <Text accessibilityLanguage="ko-KR" style={unitStyle.koreanHero}>{currentCard.korean}</Text>
                        <Text style={styles.lessonTitle}>{currentCard.meaningVi}</Text>
                        {currentCard.hanjaVi && <Text style={unitStyle.hanja}>{currentCard.hanjaVi}</Text>}
                        {preferences.showRomanization && currentCard.romanization && (
                          <Text style={styles.body}>Phiên âm: {currentCard.romanization}</Text>
                        )}
                        <Text style={styles.body}>{currentCard.exampleKo} — {currentCard.exampleVi}</Text>
                      </>
                    )}
                  </Pressable>

                  {currentCardAudio && (
                    <Pronunciation
                      asset={currentCardAudio.asset}
                      credit={currentCardAudio.credit}
                      glyph={currentCard.korean}
                    />
                  )}

                  <View style={styles.actionRow}>
                    <ActionButton
                      label="< Trước"
                      secondary
                      onPress={() => {
                        stopPronunciation()
                        setIsFlipped(false)
                        setCardIndex((prev) => (prev - 1 + deck.length) % deck.length)
                      }}
                    />
                    <ActionButton
                      label="✕ Chưa thuộc"
                      secondary
                      disabled={savingAction === currentCard.id}
                      onPress={() => { void handleSetWordState(currentCard.id, 'unknown', true) }}
                    />
                    <ActionButton
                      label="✓ Đã thuộc"
                      disabled={savingAction === currentCard.id}
                      onPress={() => { void handleSetWordState(currentCard.id, 'known', true) }}
                    />
                    <ActionButton
                      label="Sau >"
                      secondary
                      onPress={() => {
                        stopPronunciation()
                        setIsFlipped(false)
                        setCardIndex((prev) => (prev + 1) % deck.length)
                      }}
                    />
                  </View>
                </View>
              )}

              {(studyMode === 'quiz' || studyMode === 'listening') && (
                <View style={unitStyle.card}>
                  {activeQuestions.length === 0 ? (
                    <Text style={styles.body}>Chưa có câu hỏi khả dụng.</Text>
                  ) : quizIndex >= activeQuestions.length ? (
                    <View style={{ gap: 10 }}>
                      <Text style={styles.lessonTitle}>Hoàn thành: {quizScore}/{activeQuestions.length} câu đúng</Text>
                      <ActionButton label="Làm lại" onPress={() => selectStudyMode(studyMode)} />
                    </View>
                  ) : activeQuestion && (
                    <View style={{ gap: 10 }}>
                      <Text style={styles.sample}>Câu {quizIndex + 1}/{activeQuestions.length}</Text>
                      {activeQuestion.promptKo && (
                        <Text accessibilityLanguage="ko-KR" style={unitStyle.koreanHero}>{activeQuestion.promptKo}</Text>
                      )}
                      {activeQuestion.audio && (() => {
                        const resolved = findAudio(activeQuestion.audio.src, activeQuestion.audio.creditId)
                        return resolved ? (
                          <Pronunciation asset={resolved.asset} credit={resolved.credit} glyph={`Câu ${quizIndex + 1}`} />
                        ) : null
                      })()}
                      <Text style={styles.lessonTitle}>{activeQuestion.promptVi}</Text>
                      {activeQuestion.options.map((opt) => (
                        <Pressable
                          key={opt.id}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: quizChoice === opt.id }}
                          disabled={quizChecked}
                          style={[unitStyle.optionBtn, quizChoice === opt.id && unitStyle.optionSelected]}
                          onPress={() => setQuizChoice(opt.id)}
                        >
                          <Text style={styles.body}>{opt.label}</Text>
                        </Pressable>
                      ))}
                      {!quizChecked ? (
                        <ActionButton
                          label="Kiểm tra"
                          disabled={!quizChoice}
                          onPress={() => {
                            setQuizChecked(true)
                            if (quizChoice === activeQuestion.correctOptionId) setQuizScore((prev) => prev + 1)
                          }}
                        />
                      ) : (
                        <>
                          <Text style={styles.body}>{activeQuestion.explanationVi}</Text>
                          <ActionButton
                            label="Câu tiếp theo"
                            onPress={() => {
                              stopPronunciation()
                              setQuizIndex((prev) => prev + 1)
                              setQuizChoice('')
                              setQuizChecked(false)
                            }}
                          />
                        </>
                      )}
                    </View>
                  )}
                </View>
              )}

              {studyMode === 'typing' && currentTypingWord && (
                <View style={unitStyle.card}>
                  <Text style={styles.sample}>Từ {typingIndex + 1}/{unit.vocab.length}</Text>
                  <Text style={styles.lessonTitle}>{currentTypingWord.meaningVi}</Text>
                  {currentTypingWord.hanjaVi && <Text style={unitStyle.hanja}>{currentTypingWord.hanjaVi}</Text>}
                  <Text style={styles.body}>{currentTypingWord.exampleVi}</Text>
                  <TextInput
                    style={unitStyle.input}
                    placeholder="Nhập chữ Hàn..."
                    value={typingInput}
                    onChangeText={setTypingInput}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  {typingResult && (
                    <Text style={typingResult === 'correct' ? styles.statusSuccessText : styles.statusErrorText}>
                      {typingResult === 'correct'
                        ? `✓ Chính xác! (${currentTypingWord.korean})`
                        : `✕ Chưa khớp. Đáp án: ${currentTypingWord.korean}`}
                    </Text>
                  )}
                  <View style={styles.actionRow}>
                    <ActionButton
                      label="Kiểm tra"
                      onPress={() => {
                        const { isCorrect } = evaluateTypedKoreanAnswer(currentTypingWord.korean, typingInput)
                        setTypingResult(isCorrect ? 'correct' : 'wrong')
                        if (isCorrect) void handleSetWordState(currentTypingWord.id, 'known')
                      }}
                    />
                    <ActionButton
                      label="Từ tiếp theo"
                      secondary
                      onPress={() => {
                        setTypingIndex((prev) => (prev + 1) % unit.vocab.length)
                        setTypingInput('')
                        setTypingResult(null)
                      }}
                    />
                  </View>
                </View>
              )}

              <ActionButton
                label="★ Thêm cả bài vào ôn tập"
                disabled={savingAction === 'queue-review'}
                onPress={() => { void handleQueueReview() }}
              />
              {statusNote && (
                <Text accessibilityLiveRegion="polite" style={styles.statusSuccessText}>{statusNote}</Text>
              )}
              {errorNote && (
                <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>⚠ {errorNote}</Text>
              )}

              {unit.vocab.map((word) => {
                const isKnown = vocabStatesById[word.id] === 'known'
                const audio = word.audio ? findAudio(word.audio.src, word.audio.creditId) : undefined
                return (
                  <View key={word.id} style={[unitStyle.card, isKnown && unitStyle.cardDone]}>
                    <View style={unitStyle.rowBetween}>
                      <Text style={styles.sample}>{word.order}. {PART_OF_SPEECH_VI[word.partOfSpeech]}</Text>
                      <ActionButton
                        label={isKnown ? '✓ Đã thuộc' : 'Đánh dấu thuộc'}
                        secondary={!isKnown}
                        onPress={() => { void handleSetWordState(word.id, isKnown ? 'unknown' : 'known') }}
                      />
                    </View>
                    <Text accessibilityLanguage="ko-KR" style={unitStyle.koreanWord}>{word.korean}</Text>
                    {word.hanjaVi && <Text style={unitStyle.hanja}>{word.hanjaVi}</Text>}
                    <Text style={styles.lessonTitle}>{word.meaningVi}</Text>
                    {preferences.showRomanization && word.romanization && (
                      <Text style={styles.body}>Phiên âm: {word.romanization}</Text>
                    )}
                    <Text style={styles.body}>{word.exampleKo} — {word.exampleVi}</Text>
                    {audio && (
                      <Pronunciation asset={audio.asset} credit={audio.credit} glyph={word.korean} />
                    )}
                  </View>
                )
              })}
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {unit.grammar.map((point) => (
                <View key={point.id} style={unitStyle.card}>
                  <Text style={styles.sample}>Ngữ pháp {point.order}</Text>
                  <Text accessibilityLanguage="ko-KR" style={unitStyle.koreanWord}>{point.pattern}</Text>
                  <Text style={styles.lessonTitle}>{point.titleVi}</Text>
                  <Text style={styles.body}>{point.explanationVi}</Text>
                  {point.examples.map((ex) => (
                    <View key={ex.korean} style={unitStyle.exampleBox}>
                      <Text accessibilityLanguage="ko-KR" style={styles.lessonTitle}>{ex.korean}</Text>
                      {preferences.showRomanization && ex.romanization && (
                        <Text style={styles.sample}>{ex.romanization}</Text>
                      )}
                      <Text style={styles.body}>{ex.vietnamese}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  )
}

const unitStyle = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    gap: 8,
  },
  cardDone: {
    borderColor: colors.successBorder,
  },
  flashcardWrap: {
    gap: 10,
  },
  flashcard: {
    padding: 24,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.brand,
    backgroundColor: colors.surface,
    alignItems: 'center',
    gap: 8,
  },
  koreanHero: {
    color: colors.brandDark,
    fontSize: 32,
    fontWeight: '800',
  },
  koreanHeroLarge: {
    fontSize: 40,
  },
  koreanWord: {
    color: colors.brandDark,
    fontSize: 26,
    fontWeight: '700',
  },
  hanja: {
    color: '#855124',
    fontSize: 13,
    fontWeight: '700',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  optionBtn: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  optionSelected: {
    borderColor: colors.brand,
    backgroundColor: colors.soft,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: 10,
    padding: 12,
    fontSize: 18,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  exampleBox: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.background,
    gap: 4,
  },
})
