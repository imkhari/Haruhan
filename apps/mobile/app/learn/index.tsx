import { Text } from 'react-native'
import { lessonCatalog } from '../../src/catalog'
import { LessonCard, Screen, styles } from '../../src/ui'

export default function LearningPath() {
  const lessons = lessonCatalog.list()
  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Lộ trình Hangeul</Text>
      <Text style={styles.body}>Bắt đầu nhận diện chữ Hàn, từng nhóm ký tự một.</Text>
      {lessons.length ? lessons.map((lesson) => <LessonCard key={lesson.id} lesson={lesson} />) : (
        <Text style={styles.body}>Bài Hangeul đầu tiên đang được chuẩn bị.</Text>
      )}
    </Screen>
  )
}
