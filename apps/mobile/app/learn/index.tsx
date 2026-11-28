import { Text } from 'react-native'
import { LessonCard, Screen, styles } from '../../src/ui'

export default function LearningPath() {
  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Lộ trình Hangeul</Text>
      <Text style={styles.body}>Bắt đầu nhận diện chữ Hàn, từng nhóm ký tự một.</Text>
      <LessonCard />
    </Screen>
  )
}
