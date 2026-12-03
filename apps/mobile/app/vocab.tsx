import {
  createGetVocabProgress,
  createMarkVocabLearned,
  type VocabPartOfSpeech,
  type VocabProgressSummary,
} from '@haru/learning'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { ApiRequestError, createHttpVocabRepository } from '../src/api'
import { findAudio, vocabItems, vocabTopics } from '../src/catalog'
import { usePreferences } from '../src/preferences-context'
import { Pronunciation, stopPronunciation } from '../src/pronunciation'
import { useSession } from '../src/session-context'
import { ActionButton, PrimaryLink, ProgressSummary, Screen, useUi, withInterfaceFont } from '../src/ui'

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

export default function VocabScreen() {
  const { colors, styles } = useUi()
  const vocabStyle = makevocabStyle(colors)

  const { state: sessionState, apiClient, retryConnection, startGuestSession, handleUnauthorized } = useSession()
  const { state: { preferences } } = usePreferences()
  const isLargeText = preferences.textScale === 'large'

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
          error instanceof Error ? error.message : 'Không tải được tiến độ từ vựng từ PostgreSQL.',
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
      setSaveError(error instanceof Error ? error.message : 'Chưa lưu được tiến độ từ vựng.')
    } finally {
      setSavingId(null)
    }
  }

  const activeTopics = loadState.status === 'ready' ? loadState.summary.topics : []
  const activeTopic =
    activeTopics.find((entry) => entry.topic.id === selectedTopicId) ?? activeTopics[0]

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Từ vựng theo chủ đề</Text>
      <Text style={styles.body}>Học từ vựng TOPIK I theo chủ đề và lưu trực tiếp lên PostgreSQL.</Text>

      {loadState.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>Đang tải danh sách từ vựng…</Text>
      )}

      {loadState.status === 'error' && (
        <View style={[styles.statusPanel, styles.statusPanelError]}>
          <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>⚠ {loadState.errorMessage}</Text>
          <ActionButton label="Thử lại" onPress={() => { void handleRetry() }} />
        </View>
      )}

      {loadState.status === 'unauthenticated' && (
        <View style={[styles.statusPanel, vocabStyle.card]}>
          <Text style={styles.body}>Bạn đang đăng xuất. Hãy bật phiên khách hoặc đăng nhập để lưu tiến độ.</Text>
          <View style={styles.actionRow}>
            <ActionButton label="Học thử ngay (Khách)" onPress={() => { void startGuestSession() }} />
            <PrimaryLink href="/account" label="Đăng nhập" secondary />
          </View>
        </View>
      )}

      {loadState.status === 'ready' && vocabItems.length === 0 && (
        <View style={[styles.statusPanel, vocabStyle.card]}>
          <Text style={styles.body}>Nội dung từ vựng TOPIK I đang chờ duyệt xuất bản.</Text>
          <PrimaryLink href="/learn" label="Học lộ trình Hangeul" />
        </View>
      )}

      {loadState.status === 'ready' && loadState.summary.totalCount > 0 && (
        <>
          <ProgressSummary
            completedCount={loadState.summary.learnedCount}
            totalCount={loadState.summary.totalCount}
          />

          <View style={styles.actionRow}>
            {activeTopics.map(({ topic, learnedCount, totalCount }) => {
              const selected = activeTopic?.topic.id === topic.id
              return (
                <Pressable
                  key={topic.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[styles.button, styles.secondaryButton, selected && { backgroundColor: colors.soft }]}
                  onPress={() => {
                    stopPronunciation()
                    setSelectedTopicId(topic.id)
                  }}
                >
                  <Text style={styles.secondaryText}>
                    {topic.titleVi} ({learnedCount}/{totalCount})
                  </Text>
                </Pressable>
              )
            })}
          </View>

          {saveError && (
            <View style={[styles.statusPanel, styles.statusPanelError]}>
              <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>⚠ {saveError}</Text>
            </View>
          )}

          {activeTopic && (
            <View style={{ gap: 12 }}>
              <Text accessibilityRole="header" style={styles.subtitle}>{activeTopic.topic.titleVi}</Text>
              <Text style={styles.body}>{activeTopic.topic.descriptionVi}</Text>

              {activeTopic.items.map((entry) => (
                <View key={entry.item.id} style={[vocabStyle.card, entry.learned && vocabStyle.cardLearned]}>
                  <View style={vocabStyle.cardTop}>
                    <View style={[styles.badge, styles.badgeTodo]}>
                      <Text style={[styles.badgeText, styles.badgeTodoText]}>
                        {PART_OF_SPEECH_VI[entry.item.partOfSpeech]}
                      </Text>
                    </View>
                    <View style={[styles.badge, entry.learned ? styles.badgeDone : styles.badgeTodo]}>
                      <Text style={[styles.badgeText, entry.learned ? styles.badgeDoneText : styles.badgeTodoText]}>
                        {entry.learned ? '✓ Đã nhớ' : 'Chưa học'}
                      </Text>
                    </View>
                  </View>

                  <Text accessibilityLanguage="ko-KR" style={[vocabStyle.korean, isLargeText && vocabStyle.koreanLarge]}>
                    {entry.item.korean}
                  </Text>
                  <Text style={styles.lessonTitle}>{entry.item.meaningVi}</Text>

                  {preferences.showRomanization && entry.item.romanization ? (
                    <Text style={styles.body}>Phiên âm: {entry.item.romanization}</Text>
                  ) : entry.item.romanization ? (
                    <Text style={styles.sample}>Phiên âm Latinh đang tắt trong Cài đặt học tập.</Text>
                  ) : null}

                  <Text style={styles.body}>
                    <Text accessibilityLanguage="ko-KR" style={vocabStyle.exampleKo}>{entry.item.exampleKo}</Text>
                    {' — '}{entry.item.exampleVi}
                  </Text>

                  {(() => {
                    const audio = entry.item.audio
                      ? findAudio(entry.item.audio.src, entry.item.audio.creditId)
                      : undefined
                    return audio ? (
                      <Pronunciation
                        asset={audio.asset}
                        credit={audio.credit}
                        glyph={entry.item.korean}
                      />
                    ) : (
                      <Text style={styles.sample}>Chưa có bản ghi phát âm.</Text>
                    )
                  })()}

                  {!entry.learned && (
                    <ActionButton
                      label={savingId === entry.item.id ? 'Đang lưu…' : 'Đánh dấu đã nhớ'}
                      disabled={savingId === entry.item.id}
                      onPress={() => { void handleMarkLearned(entry.item.id) }}
                    />
                  )}
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  )
}

const makevocabStyle = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
  card: {
    padding: 16,
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  cardLearned: {
    borderColor: colors.successBorder,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  korean: {
    color: colors.brandDark,
    fontSize: 28,
    fontWeight: '700',
  },
  koreanLarge: {
    fontSize: 36,
  },
  exampleKo: {
    color: colors.ink,
    fontWeight: '700',
  },
}), colors.fontFamily)
