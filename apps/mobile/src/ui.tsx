import { useSession } from './session-context'
import { ConnectionStatus } from './connection-status'
import { usePreferences } from './preferences-context'
import { appearanceTokens } from '@haru/learning'
import { useColorScheme } from 'react-native'
import type { PropsWithChildren, RefObject } from 'react'
import { Link } from 'expo-router'
import type { Href } from 'expo-router'
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { LearningPathLesson } from '@haru/learning'

export const colors = {
  background: '#F8F7F2',
  surface: '#FFFFFF',
  brand: '#0E7490',
  brandDark: '#155E75',
  ink: '#172930',
  muted: '#41565E',
  soft: '#CFFAFE',
  subtle: '#ECFEFF',
  line: '#D6E2E3',
  accent: '#A5F3FC',
  errorInk: '#991B1B',
  errorBorder: '#C83232',
  errorBg: '#FDF1F0',
  successInk: '#166534',
  successBorder: '#4E8561',
  successBg: '#F0FDF4',
  todoBg: '#F1F5F6',
} as const

export function Screen({
  children,
  scrollRef,
  compact = false,
}: PropsWithChildren<{ scrollRef?: RefObject<ScrollViewInstance | null>; compact?: boolean }>) {
  const { styles } = useUi()

  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      ref={scrollRef}
      style={styles.screen}
      contentContainerStyle={[
        styles.screenContent,
        compact && { gap: 10 },
        { paddingBottom: Math.max(24, insets.bottom + 16) },
      ]}
    >
      <ConnectionStatus />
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
  const { styles } = useUi()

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
  const { styles } = useUi()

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
  label = 'Tiến độ lộ trình',
  noun = 'bài đã hoàn thành',
}: {
  completedCount: number
  totalCount: number
  label?: string
  noun?: string
}) {
  const { styles } = useUi()
  const { state: sessionState } = useSession()
  if (sessionState.status !== 'ready' || sessionState.user.isGuest) return null

  const ratio = totalCount > 0 ? Math.min(1, Math.max(0, completedCount / totalCount)) : 0
  return (
    <View
      style={styles.progressCard}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: totalCount, now: completedCount }}
    >
      <View style={styles.progressHeader}>
        <Text style={styles.progressTitle}>{label}</Text>
        <Text style={styles.progressCount}>{completedCount}/{totalCount} {noun}</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${ratio * 100}%` }]} />
      </View>
    </View>
  )
}

function getStatusBadge(item: LearningPathLesson, completedCount: number, styles: ReturnType<typeof useUi>['styles']) {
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
  showProgress = true,
}: {
  item: LearningPathLesson
  completedCount: number
  showProgress?: boolean
}) {
  const { styles } = useUi()

  const { lesson } = item
  const badge = getStatusBadge(item, completedCount, styles)
  const href = { pathname: '/learn/hangeul/[slug]', params: { slug: lesson.slug } } as const

  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${lesson.titleVi}. ${lesson.objectiveVi}${showProgress ? `. ${badge.label}` : ''}${lesson.status === 'draft' ? '. Bản xem trước.' : ''}`}
        style={styles.lessonCard}
      >
        <View style={styles.lessonIcon} accessible={false}>
          <Text style={styles.lessonIconText}>한</Text>
        </View>
        <View style={styles.lessonCopy}>
          <Text style={styles.lessonTitle}>{lesson.titleVi}</Text>
          <Text style={styles.body}>{lesson.objectiveVi}</Text>
          <View style={styles.badgeRow}>
            {showProgress && (
              <View style={[styles.badge, badge.style]}>
                <Text style={[styles.badgeText, badge.textStyle]}>{badge.label}</Text>
              </View>
            )}
            {lesson.status === 'draft' && <Text style={styles.sample}>Bản xem trước</Text>}
          </View>
        </View>
      </Pressable>
    </Link>
  )
}

export function MissingLesson() {
  const { styles } = useUi()

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Không tìm thấy trang</Text>
      <Text style={styles.body}>Bạn có thể chọn một bài từ lộ trình Hangeul.</Text>
      <PrimaryLink href="/learn" label="Về lộ trình" />
    </Screen>
  )
}

export const makestyles = (colors: ReturnType<typeof appearanceTokens>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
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
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  accentButton: { backgroundColor: colors.accent },
  accentText: { color: '#172930' },
  secondaryButton: { backgroundColor: colors.surface, borderColor: colors.brand },
  secondaryText: { color: colors.brandDark },
  darkOutlineButton: { backgroundColor: 'transparent', borderColor: colors.soft },
  darkOutlineText: { color: '#FFFFFF' },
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
    backgroundColor: colors.subtle,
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
  badgeDone: { backgroundColor: colors.successBg, borderColor: colors.successBorder },
  badgeDoneText: { color: colors.successInk },
  badgeNext: { backgroundColor: colors.soft, borderColor: colors.brand },
  badgeNextText: { color: colors.brandDark },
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
  statusPanelSuccess: { backgroundColor: colors.successBg, borderColor: colors.successBorder },
  statusErrorText: { color: colors.errorInk, fontSize: 16, lineHeight: 24, fontWeight: '600' },
  statusSuccessText: { color: colors.successInk, fontSize: 16, lineHeight: 24, fontWeight: '600' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
})

export function useUi() {
  const { appearance } = usePreferences()
  const tokens = appearanceTokens(appearance, useColorScheme() === 'dark')
  const family = appearance.interfaceFont === 'itim' ? 'Itim' : appearance.interfaceFont === 'baloo' ? 'Baloo2' : 'NotoSans'
  const base = makestyles(tokens)
  const themed = Object.fromEntries(Object.entries(base).map(([key, value]) => [key, { ...value, ...(family && ('fontSize' in value || 'fontWeight' in value || 'color' in value) ? { fontFamily: family } : {}) }])) as typeof base
  return { colors: { ...tokens, fontFamily: family }, styles: themed }
}

export const styles = makestyles(appearanceTokens({ showRomanization: true, audioSpeed: 1, textScale: 'default' }, false))

export function withInterfaceFont<T extends Record<string, object>>(sheet: T, family?: string): T {
  return Object.fromEntries(Object.entries(sheet).map(([key, value]) => [key, { ...value, ...(family && ('fontSize' in value || 'fontWeight' in value || 'color' in value) ? { fontFamily: family } : {}) }])) as T
}
