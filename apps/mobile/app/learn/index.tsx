import { Text, View } from 'react-native'
import { lessonCatalog } from '../../src/catalog'
import { useLearning } from '../../src/learning-context'
import {
  ActionButton,
  LessonCard,
  PrimaryLink,
  ProgressSummary,
  Screen,
  styles,
} from '../../src/ui'

export default function LearningPath() {
  const { state, refresh } = useLearning()
  const fallbackLessons = lessonCatalog.list()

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

      {state.status === 'ready' ? (
        state.path.items.length > 0 ? (
          state.path.items.map((item) => (
            <LessonCard
              key={item.lesson.id}
              item={item}
              completedCount={state.path.completedCount}
            />
          ))
        ) : (
          <Text style={styles.body}>Bài Hangeul đầu tiên đang được chuẩn bị.</Text>
        )
      ) : fallbackLessons.length > 0 ? (
        fallbackLessons.map((lesson, index) => (
          <LessonCard
            key={lesson.id}
            item={{ lesson, completed: false, isNext: index === 0 }}
            completedCount={0}
          />
        ))
      ) : (
        <Text style={styles.body}>Bài Hangeul đầu tiên đang được chuẩn bị.</Text>
      )}
    </Screen>
  )
}
