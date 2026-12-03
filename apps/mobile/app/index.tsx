import { Link } from 'expo-router'
import { resolveStudyResume } from '@haru/learning'
import { useStudy } from '../src/study-context'
import { ResumeCard } from '../src/resume-card'
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { alphabetGroups, lessonCatalog, textbookUnits, textbookVolumes, vocabItems } from '../src/catalog'
import { useLearning } from '../src/learning-context'
import { useSession } from '../src/session-context'
import { ActionButton, PrimaryLink, ProgressSummary, Screen, useUi, withInterfaceFont } from '../src/ui'

type StudyViewMode = 'path' | 'topic'

const TOPICS = [
  { id: 't-learn', title: 'Lộ trình Hangeul', href: '/learn' as const, active: true },
  { id: 't-alphabet', title: 'Bảng chữ cái', href: '/alphabet' as const, active: alphabetGroups.length > 0 },
  { id: 't-vocab', title: 'Từ vựng', href: '/vocab' as const, active: vocabItems.length > 0 },
  { id: 't-grammar', title: 'Ngữ pháp', href: '/grammar' as const, active: textbookUnits.length > 0 },
  { id: 't-review', title: 'Ôn tập', href: '/review' as const, active: lessonCatalog.list().length > 0 || vocabItems.length > 0 || textbookUnits.length > 0 },
  { id: 't-dict', title: 'Tra từ điển', href: '/dictionary' as const, active: false },
] as const

export default function HomeScreen() {
  const { colors, styles } = useUi()
  const { width } = useWindowDimensions()
  const columns = width >= 700 ? 3 : 2
  const homeStyle = makehomeStyle(colors)

  const {resume}=useStudy()
  const resumeTarget=resolveStudyResume(resume.checkpoint,lessonCatalog.list(),textbookUnits,textbookVolumes)
  const { state, refresh } = useLearning()
  const { startGuestSession, state: sessionState } = useSession()
  const [viewMode, setViewMode] = useState<StudyViewMode>('path')

  const isMember = sessionState.status === 'ready' && !sessionState.user.isGuest
  const isReady = state.status === 'ready'
  const completedCount = isReady ? state.path.completedCount : 0
  const totalCount = isReady ? state.path.totalCount : 0
  const nextLesson = isReady ? state.path.nextLesson : undefined

  const ctaLabel = completedCount > 0 ? 'Tiếp tục học' : 'Bắt đầu học'

  return (
    <Screen>
      <View style={homeStyle.heroCard}><HomeDecoration />
        <Text style={homeStyle.eyebrow}>HỌC TIẾNG HÀN MỖI NGÀY</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Học tiếng Hàn, từng bước mỗi ngày.
        </Text>
        <Text style={styles.body}>
          Học theo giáo trình, luyện tập và ôn lại cùng Haru.
        </Text>

        {!isMember && <Text style={styles.body}>Chọn giáo trình và bắt đầu theo nhịp của bạn.</Text>}
        {isMember && state.status === 'loading' && (
          <Text accessibilityLiveRegion="polite" style={styles.body}>
            Đang tải tiến độ học…
          </Text>
        )}

        {isMember && state.status === 'error' && (
          <View style={[styles.statusPanel, styles.statusPanelError]}>
            <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>
              ⚠ {state.errorMessage}
            </Text>
            <ActionButton label="Thử lại" onPress={() => { void refresh() }} />
          </View>
        )}

        {isMember && state.status === 'unauthenticated' && (
          <View style={[styles.statusPanel, homeStyle.neutralPanel]}>
            <Text style={styles.body}>
              Bạn đang đăng xuất. Khởi tạo phiên khách hoặc đăng nhập để lưu tiến độ.
            </Text>
            <View style={styles.actionRow}>
              <ActionButton label="Học thử ngay (Khách)" onPress={() => { void startGuestSession() }} />
              <PrimaryLink href="/account" label="Đăng nhập" secondary />
            </View>
          </View>
        )}

        {isMember && isReady && totalCount > 0 && (
          <ProgressSummary completedCount={completedCount} totalCount={totalCount} />
        )}

        {isMember && resumeTarget && <ResumeCard />}
        <View style={styles.actionRow}>
          {!isMember ? <PrimaryLink href="/learn" label="Bắt đầu học" /> : resumeTarget ? null : nextLesson ? (
            <PrimaryLink
              href={{ pathname: '/learn/hangeul/[slug]', params: { slug: nextLesson.slug } }}
              label={ctaLabel}
            />
          ) : (
            <PrimaryLink href="/learn" label="Mở lộ trình học" />
          )}
          <PrimaryLink href="/learn" label="Xem lộ trình" secondary />
        </View>
      </View>

      <View style={homeStyle.tabRow} accessibilityRole="tablist">
        {(['path', 'topic'] as const).map(mode => <Pressable key={mode} accessibilityRole="tab" accessibilityState={{ selected: viewMode === mode }} onPress={() => setViewMode(mode)} style={[homeStyle.tabButton, viewMode === mode && homeStyle.tabButtonSelected]}><Text style={[homeStyle.tabText, viewMode === mode && homeStyle.tabTextSelected]}>{mode === 'path' ? 'Theo giáo trình' : 'Theo chủ đề'}</Text></Pressable>)}
      </View>
      {viewMode === 'path' ? <View style={{ gap: 12 }}>
        <Text accessibilityRole="header" style={styles.subtitle}>Tiếng Hàn tổng hợp</Text>
        <Text style={styles.body}>Chọn quyển để học từ vựng và ngữ pháp theo từng bài.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {textbookVolumes.map((volume, index) => <View key={volume.id} style={{ width: `${(100 / columns) - 2}%` }}><BookLink volume={volume} index={index} /></View>)}
        </View>
      </View> : <View style={homeStyle.grid}>{TOPICS.map(topic => <PrimaryLink key={topic.id} href={topic.href} label={`${topic.title}${topic.active ? '' : ' · Sắp ra mắt'}`} secondary />)}</View>}

    </Screen>
  )
}

const makehomeStyle = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
  heroCard: {
    padding: 16,
    gap: 8,
    overflow: 'hidden',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.surface,
  },
  eyebrow: {
    color: colors.brandDark,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  neutralPanel: {
    borderColor: colors.line,
    backgroundColor: colors.background,
  },
  sectionHeader: {
    gap: 10,
  },
  tabRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tabButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  tabButtonSelected: {
    borderWidth: 2,
    borderColor: colors.brand,
    backgroundColor: colors.soft,
  },
  tabText: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '700',
  },
  tabTextSelected: {
    color: colors.brandDark,
  },
  grid: {
    gap: 12,
  },
  stageCard: {
    padding: 16,
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  stageCardActive: {
    borderColor: colors.brand,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  stageTag: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  systemSection: {
    padding: 16,
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
}), colors.fontFamily)

function BookLink({ volume, index }: { volume: typeof textbookVolumes[number]; index: number }) {
  const { colors, styles } = useUi()
  const count = textbookUnits.filter(unit => unit.volumeId === volume.id).length
  return <Link href={{ pathname: '/textbook/[volume]', params: { volume: volume.slug } }} asChild>
    <Pressable accessibilityRole="link" accessibilityLabel={`Quyển ${volume.number}: ${volume.levelLabel}${volume.status === 'active' ? `, ${count} bài học` : ', đang chuẩn bị'}`} style={{ aspectRatio: 4 / 5, padding: 14, borderRadius: 6, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.covers[index], justifyContent: 'space-between' }}>
      <Text style={[styles.sample, { color: index < 3 ? '#172930' : '#FFFFFF' }]}>Quyển {volume.number}</Text>
      <Text accessibilityLanguage="ko" style={{ fontSize: 44, color: index < 3 ? '#172930' : '#FFFFFF' }}>{volume.glyph}</Text>
      <View><Text style={[styles.lessonTitle, { color: index < 3 ? '#172930' : '#FFFFFF' }]}>{volume.levelLabel}</Text><Text style={[styles.sample, { color: index < 3 ? '#172930' : '#FFFFFF', fontSize: 11 }]}>{volume.status === 'active' ? `${count} bài học` : 'Đang chuẩn bị'}</Text></View>
    </Pressable>
  </Link>
}
function HomeDecoration() {
  const { colors } = useUi()
  const progress = useRef(new Animated.Value(0)).current
  const [reduced, setReduced] = useState(true)
  useEffect(() => { let live = true; void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (live) setReduced(value) }); const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced); return () => { live = false; listener.remove() } }, [])
  useEffect(() => {
    if (reduced) return
    const loop = Animated.timing(progress, { toValue: 1, duration: 4000, useNativeDriver: true })
    loop.start(); return () => loop.stop()
  }, [reduced, progress])
  return <Animated.View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ position: 'absolute', right: -100, top: -100, width: 240, height: 240, borderRadius: 120, borderWidth: 24, borderColor: colors.decoration, opacity: .10, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -30] }) }, { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 40] }) }] }} />
}
