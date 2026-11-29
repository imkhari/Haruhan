import { Text, View } from 'react-native'
import { groupHangeulItems } from '@haru/learning'
import { lessonCatalog, lessonGroups } from '../../src/catalog'
import { useLearning } from '../../src/learning-context'
import { useSession } from '../../src/session-context'
import {
  ActionButton,
  LessonCard,
  PrimaryLink,
  ProgressSummary,
  Screen,
  colors,
  styles,
} from '../../src/ui'

export default function LearningPath() {
  const { state, refresh } = useLearning()
  const { startGuestSession } = useSession()
  const fallbackLessons = lessonCatalog.list()

  const items = state.status === 'ready'
    ? state.path.items
    : fallbackLessons.map((lesson) => ({ lesson, completed: false, isNext: false }))
  const groupedLessons = groupHangeulItems(lessonGroups, items)

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Lộ trình Hangeul</Text>
      <Text style={styles.body}>Bắt đầu nhận diện chữ Hàn, từng nhóm ký tự một.</Text>

      {state.status === 'loading' && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>Đang tải tiến độ…</Text>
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
        <View style={[styles.statusPanel, { borderColor: colors.line, backgroundColor: colors.surface }]}>
          <Text style={styles.body}>Bạn đang đăng xuất. Bật phiên khách hoặc đăng nhập để lưu tiến độ.</Text>
          <View style={styles.actionRow}>
            <ActionButton label="Học thử ngay (Khách)" onPress={() => { void startGuestSession() }} />
            <PrimaryLink href="/account" label="Đăng nhập" secondary />
          </View>
        </View>
      )}

      {state.status === 'ready' && state.path.totalCount > 0 && (
        <>
          <ProgressSummary
            completedCount={state.path.completedCount}
            totalCount={state.path.totalCount}
          />
          {state.path.nextLesson && (
            <PrimaryLink
              href={{ pathname: '/learn/hangeul/[slug]', params: { slug: state.path.nextLesson.slug } }}
              label={state.path.completedCount > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
            />
          )}
        </>
      )}

      {groupedLessons.length > 0 ? groupedLessons.map((group) => (
        <View key={group.id} style={{ gap: 8 }}>
          <Text accessibilityRole="header" style={styles.subtitle}>Nhóm {group.order} · {group.titleVi}</Text>
          {group.items.map((item) => (
            <LessonCard
              key={item.lesson.id}
              item={item}
              showProgress={state.status === 'ready'}
              completedCount={state.status === 'ready' ? state.path.completedCount : 0}
            />
          ))}
        </View>
      )) : (
        <Text style={styles.body}>Bài Hangeul đầu tiên đang được chuẩn bị.</Text>
      )}

      <PrimaryLink href="/alphabet" label="Mở bảng chữ cái" secondary />
    </Screen>
  )
}
