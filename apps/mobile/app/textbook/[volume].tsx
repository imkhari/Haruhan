import { useStudy } from '../../src/study-context'
import { STUDY_MODE_LABELS } from '@haru/learning'
import {
  createGetTextbookOverview,
  type TextbookVolumeSummary,
} from '@haru/learning'
import { Link, useLocalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { ApiRequestError, createHttpTextbookRepository } from '../../src/api'
import { textbookUnits, textbookVolumes } from '../../src/catalog'
import { useSession } from '../../src/session-context'
import { ActionButton, PrimaryLink, ProgressSummary, Screen, useUi, withInterfaceFont } from '../../src/ui'

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'unauthenticated' }
  | { readonly status: 'error'; readonly errorMessage: string }
  | { readonly status: 'ready'; readonly summary: TextbookVolumeSummary }

export default function TextbookVolumeScreen() {
  const { colors, styles } = useUi()
  const volumeStyle = makevolumeStyle(colors)

  const {entries,entriesStatus,refreshEntries}=useStudy()
  useEffect(()=>{void refreshEntries().catch(()=>{})},[refreshEntries])
  const { volume: volumeSlug } = useLocalSearchParams<{ volume?: string }>()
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

  if (!volume) {
    return (
      <Screen>
        <Text accessibilityRole="header" style={styles.title}>Không tìm thấy quyển</Text>
        <PrimaryLink href="/" label="Về trang chủ" />
      </Screen>
    )
  }

  const summary = loadState.status === 'ready' ? loadState.summary : undefined

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>{volume.titleVi}</Text>
      <Text style={styles.body}>{volume.subtitleVi}</Text>

      {loadState.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>Đang tải tiến độ giáo trình…</Text>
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
        <View style={[styles.statusPanel, volumeStyle.card]}>
          <Text style={styles.body}>Bật phiên khách hoặc đăng nhập để lưu tiến độ học.</Text>
          <View style={styles.actionRow}>
            <ActionButton label="Học thử ngay (Khách)" onPress={() => { void startGuestSession() }} />
            <PrimaryLink href="/account" label="Đăng nhập" secondary />
          </View>
        </View>
      )}

      {entriesStatus==='error'&&<ActionButton label="Tải lại vị trí bài học" secondary onPress={()=>{void refreshEntries().catch(()=>{})}}/>}
      {summary && (
        <>
          <ProgressSummary
            completedCount={summary.completedUnitCount}
            totalCount={volume.plannedUnitCount}
          />

          {volume.status === 'upcoming' || summary.units.length === 0 ? (
            <View style={[styles.statusPanel, volumeStyle.card]}>
              <Text style={styles.body}>
                Quyển {volume.number} ({volume.levelLabel}) đang được biên soạn nội dung. Bạn có thể học trước Quyển 1 (Sơ cấp 1).
              </Text>
              <PrimaryLink
                href={{ pathname: '/textbook/[volume]', params: { volume: 'so-cap-1' } }}
                label="Mở Quyển 1 (Sơ cấp 1)"
              />
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {summary.units.map(({ unit, vocabCount, knownVocabCount, completed, hasVocabActivity }) => (
                <Link
                  key={unit.id}
                  href={{ pathname: '/textbook/[volume]/[slug]', params: { volume: volume.slug, slug: unit.slug } }}
                  asChild
                >
                  <Pressable style={[volumeStyle.card, completed && volumeStyle.cardDone]}>
                    <View style={volumeStyle.topRow}>
                      <View style={volumeStyle.numBadge}>
                        <Text style={volumeStyle.numText}>{unit.order}</Text>
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={volumeStyle.topRow}>
                          <Text accessibilityLanguage="ko-KR" style={volumeStyle.unitKo}>{unit.titleKo}</Text>
                          <View style={[styles.badge, completed ? styles.badgeDone : styles.badgeTodo]}>
                            <Text style={[styles.badgeText, completed ? styles.badgeDoneText : styles.badgeTodoText]}>
                              {completed?'✓ Hoàn thành':(hasVocabActivity||entries.some((c)=>c.module==='textbook'&&c.lessonId===unit.id))?'Đang học':entriesStatus==='ready'?'Chưa học':entriesStatus==='error'?'Chưa tải vị trí':'Đang tải vị trí…'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.lessonTitle}>{unit.titleVi}</Text>{(()=>{const cp=entries.find((c)=>c.module==='textbook'&&c.lessonId===unit.id);return cp?<Text style={styles.sample}>{STUDY_MODE_LABELS[cp.mode]}</Text>:null})()}
                        <Text style={styles.sample}>
                          {vocabCount} từ vựng · {unit.grammar.length} ngữ pháp · Đã thuộc {knownVocabCount}/{vocabCount}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                </Link>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  )
}

const makevolumeStyle = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  numBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 16,
  },
  unitKo: {
    color: colors.brandDark,
    fontWeight: '700',
    fontSize: 16,
  },
}), colors.fontFamily)
