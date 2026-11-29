import { StyleSheet, Text, View } from 'react-native'
import { lessonCatalog } from '../src/catalog'
import { useLearning } from '../src/learning-context'
import {
  ActionButton,
  colors,
  LessonCard,
  PrimaryLink,
  ProgressSummary,
  Screen,
  styles,
} from '../src/ui'

export default function Home() {
  const { state, refresh } = useLearning()
  const firstFallback = lessonCatalog.list()[0]

  function renderHeroAction() {
    if (state.status === 'loading') {
      return (
        <Text accessibilityLiveRegion="polite" style={hero.loading}>
          Đang tải tiến độ…
        </Text>
      )
    }

    if (state.status === 'error') {
      return (
        <View style={styles.actionRow}>
          <PrimaryLink href="/learn" label="Khám phá lộ trình" accent />
          <ActionButton label="Thử lại" outlineOnDark onPress={() => { void refresh() }} />
        </View>
      )
    }

    const { path } = state
    if (path.totalCount === 0) {
      return <PrimaryLink href="/learn" label="Khám phá lộ trình" accent />
    }
    if (path.nextLesson) {
      return (
        <PrimaryLink
          href={{ pathname: '/learn/hangeul/[slug]', params: { slug: path.nextLesson.slug } }}
          label={path.completedCount > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
          accent
        />
      )
    }
    return <PrimaryLink href="/learn" label="Xem lộ trình" accent />
  }

  function renderContent() {
    if (state.status === 'loading') {
      return (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          Đang tải tiến độ học…
        </Text>
      )
    }

    if (state.status === 'error') {
      return (
        <View style={[styles.statusPanel, styles.statusPanelError]}>
          <Text accessibilityLiveRegion="polite" style={styles.statusErrorText}>
            ⚠ {state.errorMessage}
          </Text>
          <View style={styles.actionRow}>
            <ActionButton label="Thử lại" onPress={() => { void refresh() }} />
            {firstFallback && (
              <PrimaryLink
                href={{ pathname: '/learn/hangeul/[slug]', params: { slug: firstFallback.slug } }}
                label="Mở bài đầu tiên"
                secondary
              />
            )}
          </View>
        </View>
      )
    }

    const { path } = state
    if (path.totalCount === 0) {
      return <Text style={styles.body}>Bài Hangeul đầu tiên đang được chuẩn bị.</Text>
    }

    const featuredItem = path.items.find((item) => item.lesson.id === path.nextLesson?.id) ?? path.items[0]

    return (
      <>
        <ProgressSummary completedCount={path.completedCount} totalCount={path.totalCount} />
        {featuredItem && <LessonCard item={featuredItem} completedCount={path.completedCount} />}
      </>
    )
  }

  const sectionTitle = state.status === 'ready' && state.path.isCompletedAll
    ? 'Lộ trình đã hoàn thành'
    : state.status === 'ready' && state.path.completedCount > 0
      ? 'Bài tiếp theo'
      : 'Bài đầu tiên'

  return (
    <Screen>
      <View style={hero.panel}>
        <Text accessibilityRole="header" style={hero.title}>Học tiếng Hàn mỗi ngày.</Text>
        <Text style={hero.body}>Mỗi ngày một chút, bắt đầu từ bảng chữ cái Hangeul.</Text>
        {renderHeroAction()}
        <View style={hero.glyphs} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={hero.glyph}>ㅎ</Text>
          <Text style={hero.glyph}>ㅏ</Text>
        </View>
      </View>
      <Text accessibilityRole="header" style={styles.subtitle}>{sectionTitle}</Text>
      {renderContent()}
      <PrimaryLink href="/account" label="Tài khoản" secondary />
    </Screen>
  )
}

const hero = StyleSheet.create({
  panel: { backgroundColor: colors.brandDark, borderRadius: 22, padding: 22, gap: 16 },
  title: { color: colors.surface, fontSize: 38, fontWeight: '800', letterSpacing: -1.1 },
  body: { color: '#E2F2E8', fontSize: 16, lineHeight: 24 },
  loading: { color: '#E2F2E8', fontSize: 16, fontWeight: '600' },
  glyphs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  glyph: { backgroundColor: colors.accent, color: colors.brandDark, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6, fontSize: 33, overflow: 'hidden' },
})
