import type { PropsWithChildren, RefObject } from 'react'
import { Link } from 'expo-router'
import type { Href } from 'expo-router'
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { LearningPathLesson } from '@haru/learning'

export const colors = {
  background: '#F8F7F2',
  surface: '#FFFFFF',
  brand: '#087553',
  brandDark: '#07513C',
  ink: '#172822',
  muted: '#465B50',
  soft: '#EAF1E5',
  line: '#DCE4DA',
  accent: '#E1EDB3',
  errorInk: '#991B1B',
  errorBorder: '#C83232',
  errorBg: '#FDF1F0',
  nextBg: '#F2F7DC',
  nextInk: '#204224',
  nextBorder: '#A9C675',
  todoBg: '#F3F4F0',
} as const

export function Screen({
  children,
  scrollRef,
}: PropsWithChildren<{ scrollRef?: RefObject<ScrollViewInstance | null> }>) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      ref={scrollRef}
      style={styles.screen}
      contentContainerStyle={[
        styles.screenContent,
        { paddingBottom: Math.max(24, insets.bottom + 16) },
      ]}
    >
      {children}
    </ScrollView>
  )
}

export function PrimaryLink({
  href,
  label,
  accent = false,
  secondary = false,
}: {
  href: Href
  label: string
  accent?: boolean
  secondary?: boolean
}) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        style={StyleSheet.flatten([
          styles.button,
          accent && styles.accentButton,
          secondary && styles.secondaryButton,
        ])}
      >
        <Text
          style={[
            styles.buttonText,
            accent && styles.accentText,
            secondary && styles.secondaryText,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Link>
  )
}

export function ActionButton({
  label,
  onPress,
  disabled = false,
  secondary = false,
  outlineOnDark = false,
}: {
  label: string
  onPress: () => void
  disabled?: boolean
  secondary?: boolean
  outlineOnDark?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={StyleSheet.flatten([
        styles.button,
        secondary && styles.secondaryButton,
        outlineOnDark && styles.darkOutlineButton,
        disabled && styles.disabledButton,
      ])}
    >
      <Text
        style={[
          styles.buttonText,
          secondary && styles.secondaryText,
          outlineOnDark && styles.darkOutlineText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  )
}

export function ProgressSummary({
  completedCount,
  totalCount,
}: {
  completedCount: number
  totalCount: number
}) {
  const ratio = totalCount > 0 ? Math.min(1, Math.max(0, completedCount / totalCount)) : 0
  return (
    <View
      style={styles.progressCard}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Tiến độ lộ trình"
      accessibilityValue={{ min: 0, max: totalCount, now: completedCount }}
    >
      <View style={styles.progressHeader}>
        <Text style={styles.progressTitle}>Tiến độ lộ trình</Text>
        <Text style={styles.progressCount}>{completedCount}/{totalCount} bài đã hoàn thành</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${ratio * 100}%` }]} />
      </View>
    </View>
  )
}

function getStatusBadge(item: LearningPathLesson, completedCount: number) {
  if (item.completed) {
    return { label: '✓ Đã hoàn thành', style: styles.badgeDone, textStyle: styles.badgeDoneText }
  }
  if (item.isNext) {
    return {
      label: completedCount > 0 ? '→ Đang học' : '→ Tiếp theo',
      style: styles.badgeNext,
      textStyle: styles.badgeNextText,
    }
  }
  return { label: 'Chưa học', style: styles.badgeTodo, textStyle: styles.badgeTodoText }
}

export function LessonCard({
  item,
  completedCount,
}: {
  item: LearningPathLesson
  completedCount: number
}) {
  const { lesson } = item
  const badge = getStatusBadge(item, completedCount)
  const href = { pathname: '/learn/hangeul/[slug]', params: { slug: lesson.slug } } as const

  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${lesson.titleVi}. ${lesson.objectiveVi}. ${badge.label}${lesson.status === 'draft' ? '. Bản xem trước.' : ''}`}
        style={styles.lessonCard}
      >
        <View style={styles.lessonIcon} accessible={false}>
          <Text style={styles.lessonIconText}>한</Text>
        </View>
        <View style={styles.lessonCopy}>
          <Text style={styles.lessonTitle}>{lesson.titleVi}</Text>
          <Text style={styles.body}>{lesson.objectiveVi}</Text>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, badge.style]}>
              <Text style={[styles.badgeText, badge.textStyle]}>{badge.label}</Text>
            </View>
            {lesson.status === 'draft' && <Text style={styles.sample}>Bản xem trước</Text>}
          </View>
        </View>
      </Pressable>
    </Link>
  )
}

export function MissingLesson() {
  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Không tìm thấy trang</Text>
      <Text style={styles.body}>Bạn có thể chọn một bài từ lộ trình Hangeul.</Text>
      <PrimaryLink href="/learn" label="Về lộ trình" />
    </Screen>
  )
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: { padding: 20, gap: 16, maxWidth: 680, width: '100%', alignSelf: 'center' },
  title: { color: colors.ink, fontSize: 32, fontWeight: '800', letterSpacing: -0.9 },
  subtitle: { color: colors.ink, fontSize: 21, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  textLink: { color: colors.brandDark, textDecorationLine: 'underline' },
  button: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.brand,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  buttonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  accentButton: { backgroundColor: colors.accent },
  accentText: { color: colors.brandDark },
  secondaryButton: { backgroundColor: colors.surface, borderColor: colors.brand },
  secondaryText: { color: colors.brandDark },
  darkOutlineButton: { backgroundColor: 'transparent', borderColor: '#E2F2E8' },
  darkOutlineText: { color: colors.surface },
  disabledButton: { opacity: 0.65 },
  progressCard: {
    padding: 16,
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  progressHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  progressTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  progressCount: { color: colors.brandDark, fontSize: 15, fontWeight: '700' },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.soft,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.brand,
  },
  lessonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  lessonIcon: {
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.soft,
  },
  lessonIconText: { fontSize: 23, fontWeight: '700', color: colors.brandDark },
  lessonCopy: { flex: 1, gap: 4 },
  lessonTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: { fontSize: 13, fontWeight: '700' },
  badgeDone: { backgroundColor: colors.soft, borderColor: colors.brand },
  badgeDoneText: { color: colors.brandDark },
  badgeNext: { backgroundColor: colors.nextBg, borderColor: colors.nextBorder },
  badgeNextText: { color: colors.nextInk },
  badgeTodo: { backgroundColor: colors.todoBg, borderColor: colors.line },
  badgeTodoText: { color: colors.muted },
  sample: { color: colors.brandDark, fontSize: 14, fontWeight: '600' },
  statusPanel: {
    padding: 16,
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  statusPanelError: { backgroundColor: colors.errorBg, borderColor: colors.errorBorder },
  statusPanelSuccess: { backgroundColor: colors.soft, borderColor: colors.brand },
  statusErrorText: { color: colors.errorInk, fontSize: 16, lineHeight: 24, fontWeight: '600' },
  statusSuccessText: { color: colors.brandDark, fontSize: 16, lineHeight: 24, fontWeight: '600' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
})
