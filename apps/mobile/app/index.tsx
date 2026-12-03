import { resolveStudyResume } from '@haru/learning'
import { useStudy } from '../src/study-context'
import { ResumeCard } from '../src/resume-card'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { alphabetGroups, lessonCatalog, textbookUnits, textbookVolumes, vocabItems } from '../src/catalog'
import { useLearning } from '../src/learning-context'
import { useSession } from '../src/session-context'
import { ActionButton, PrimaryLink, ProgressSummary, Screen, colors, styles } from '../src/ui'

type StudyViewMode = 'path' | 'topic'

const STAGES = [
  {
    id: 'stage-1',
    tag: 'Chặng 1',
    title: 'Hangeul cơ bản',
    description: 'Học nguyên âm, phụ âm, cách ghép âm tiết, patchim và quy tắc phát âm.',
    href: '/learn' as const,
    active: true,
    cta: 'Mở lộ trình Hangeul',
  },
  {
    id: 'stage-2',
    tag: 'Tra cứu',
    title: 'Bảng chữ cái Hangeul',
    description: 'Xem cấu tạo chữ, cách đọc và mẫu ghép âm tiết.',
    href: '/alphabet' as const,
    active: alphabetGroups.length > 0,
    cta: 'Mở bảng chữ cái',
  },
  {
    id: 'stage-3',
    tag: 'Chặng 3',
    title: 'Từ vựng TOPIK I',
    description: 'Từ vựng nền tảng theo chủ đề giao tiếp hàng ngày.',
    href: '/vocab' as const,
    active: vocabItems.length > 0,
    cta: vocabItems.length > 0 ? 'Học từ vựng' : 'Xem mục từ vựng',
  },
  {
    id: 'stage-4',
    tag: 'Chặng 4',
    title: 'Ngữ pháp & Ghép câu',
    description: 'Cấu trúc câu cơ bản và luyện phản xạ đọc hiểu ngắn.',
    href: '/grammar' as const,
    active: textbookUnits.length > 0,
    cta: textbookUnits.length > 0 ? 'Học ngữ pháp' : 'Xem mục ngữ pháp',
  },
] as const

const TOPICS = [
  { id: 't-learn', title: 'Lộ trình Hangeul', href: '/learn' as const, active: true },
  { id: 't-alphabet', title: 'Bảng chữ cái', href: '/alphabet' as const, active: alphabetGroups.length > 0 },
  { id: 't-vocab', title: 'Từ vựng', href: '/vocab' as const, active: vocabItems.length > 0 },
  { id: 't-grammar', title: 'Ngữ pháp', href: '/grammar' as const, active: textbookUnits.length > 0 },
  { id: 't-review', title: 'Ôn tập', href: '/review' as const, active: lessonCatalog.list().length > 0 || vocabItems.length > 0 || textbookUnits.length > 0 },
  { id: 't-dict', title: 'Tra từ điển', href: '/dictionary' as const, active: false },
] as const

export default function HomeScreen() {
  const {resume}=useStudy()
  const resumeTarget=resolveStudyResume(resume.checkpoint,lessonCatalog.list(),textbookUnits,textbookVolumes)
  const { state, refresh } = useLearning()
  const { state: sessionState, startGuestSession } = useSession()
  const [viewMode, setViewMode] = useState<StudyViewMode>('path')

  const isReady = state.status === 'ready'
  const completedCount = isReady ? state.path.completedCount : 0
  const totalCount = isReady ? state.path.totalCount : 0
  const nextLesson = isReady ? state.path.nextLesson : undefined

  const ctaLabel = completedCount > 0 ? 'Tiếp tục học' : 'Bắt đầu học'

  return (
    <Screen>
      <View style={homeStyle.heroCard}>
        <Text style={homeStyle.eyebrow}>HỌC TIẾNG HÀN MỖI NGÀY</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Bắt đầu từng bước cùng Haru
        </Text>
        <Text style={styles.body}>
          Học Hangeul, nghe phát âm chuẩn và theo dõi tiến độ trên các thiết bị.
        </Text>

        {state.status === 'loading' && (
          <Text accessibilityLiveRegion="polite" style={styles.body}>
            Đang tải tiến độ học…
          </Text>
        )}

        {state.status === 'error' && (
          <View style={[styles.statusPanel, styles.statusPanelError]}>
            <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>
              ⚠ {state.errorMessage}
            </Text>
            <ActionButton label="Thử lại" onPress={() => { void refresh() }} />
          </View>
        )}

        {state.status === 'unauthenticated' && (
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

        {isReady && totalCount > 0 && (
          <ProgressSummary completedCount={completedCount} totalCount={totalCount} />
        )}

        {resumeTarget && <ResumeCard />}
        <View style={styles.actionRow}>
          {resumeTarget ? null : nextLesson ? (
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

      <View style={homeStyle.sectionHeader}>
        <Text accessibilityRole="header" style={styles.subtitle}>Chương trình học</Text>
        <View style={homeStyle.tabRow} accessibilityRole="tablist">
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: viewMode === 'path' }}
            style={[homeStyle.tabButton, viewMode === 'path' && homeStyle.tabButtonSelected]}
            onPress={() => setViewMode('path')}
          >
            <Text style={[homeStyle.tabText, viewMode === 'path' && homeStyle.tabTextSelected]}>
              {viewMode === 'path' ? '● ' : '○ '}Theo lộ trình
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: viewMode === 'topic' }}
            style={[homeStyle.tabButton, viewMode === 'topic' && homeStyle.tabButtonSelected]}
            onPress={() => setViewMode('topic')}
          >
            <Text style={[homeStyle.tabText, viewMode === 'topic' && homeStyle.tabTextSelected]}>
              {viewMode === 'topic' ? '● ' : '○ '}Theo chủ đề
            </Text>
          </Pressable>
        </View>
      </View>

      {viewMode === 'path' ? (
        <View style={homeStyle.grid}>
          {STAGES.map((stage) => (
            <View
              key={stage.id}
              style={[homeStyle.stageCard, stage.active && homeStyle.stageCardActive]}
            >
              <View style={homeStyle.cardTop}>
                <Text style={homeStyle.stageTag}>{stage.tag}</Text>
                <View style={[styles.badge, stage.active ? styles.badgeDone : styles.badgeTodo]}>
                  <Text style={[styles.badgeText, stage.active ? styles.badgeDoneText : styles.badgeTodoText]}>
                    {stage.active ? 'Đang mở' : 'Sắp ra mắt'}
                  </Text>
                </View>
              </View>
              <Text style={styles.lessonTitle}>{stage.title}</Text>
              <Text style={styles.body}>{stage.description}</Text>
              <PrimaryLink href={stage.href} label={stage.cta} secondary={!stage.active} />
            </View>
          ))}
        </View>
      ) : (
        <View style={homeStyle.grid}>
          {TOPICS.map((topic) => (
            <View
              key={topic.id}
              style={[homeStyle.stageCard, topic.active && homeStyle.stageCardActive]}
            >
              <View style={homeStyle.cardTop}>
                <Text style={styles.lessonTitle}>{topic.title}</Text>
                <View style={[styles.badge, topic.active ? styles.badgeDone : styles.badgeTodo]}>
                  <Text style={[styles.badgeText, topic.active ? styles.badgeDoneText : styles.badgeTodoText]}>
                    {topic.active ? 'Sẵn sàng' : 'Sắp ra mắt'}
                  </Text>
                </View>
              </View>
              <PrimaryLink
                href={topic.href}
                label={topic.active ? 'Vào học ngay' : 'Xem thông tin'}
                secondary={!topic.active}
              />
            </View>
          ))}
        </View>
      )}

      <View style={homeStyle.systemSection}>
        <Text accessibilityRole="header" style={styles.subtitle}>Tiếng Hàn tổng hợp (Quyển 1–6)</Text>
        <View style={styles.actionRow}>
          {textbookVolumes.map((volume) => (
            <PrimaryLink
              key={volume.id}
              href={{ pathname: '/textbook/[volume]', params: { volume: volume.slug } }}
              label={`Quyển ${volume.number}: ${volume.levelLabel}`}
              secondary={volume.status !== 'active'}
            />
          ))}
        </View>
      </View>

      <View style={homeStyle.systemSection}>
        <Text accessibilityRole="header" style={styles.subtitle}>Hệ thống & Cài đặt</Text>
        <Text style={styles.body}>
          {sessionState.status === 'ready'
            ? sessionState.user.isGuest
              ? 'Đang học với phiên khách.'
              : `Đã đồng bộ tài khoản: ${sessionState.user.email}`
            : 'Quản lý cài đặt học tập và đồng bộ tài khoản.'}
        </Text>
        <View style={styles.actionRow}>
          <PrimaryLink href="/settings" label="Cài đặt học tập" secondary />
          <PrimaryLink href="/account" label="Tài khoản" secondary />
        </View>
      </View>
    </Screen>
  )
}

const homeStyle = StyleSheet.create({
  heroCard: {
    padding: 18,
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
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
})
