import { useLocalSearchParams } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import { getLessonPreview } from '@haru/learning'
import { colors, MissingLesson, PrimaryLink, Screen, styles } from '../../../src/ui'

export default function Lesson() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const lesson = typeof slug === 'string' ? getLessonPreview(slug) : undefined

  if (!lesson) return <MissingLesson />

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>{lesson.title}</Text>
      <Text style={styles.body}>{lesson.objective}</Text>
      <View style={glyphStyle.grid}>
        {lesson.glyphs.map((glyph) => (
          <Text key={glyph} accessibilityLanguage="ko-KR" style={glyphStyle.glyph}>{glyph}</Text>
        ))}
      </View>
      <Text style={styles.body}>Đây là bài mẫu. Nội dung học và phần nghe đang được chuẩn bị.</Text>
      <PrimaryLink href="/learn" label="Về lộ trình" />
    </Screen>
  )
}

const glyphStyle = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  glyph: { minWidth: 66, flexGrow: 1, textAlign: 'center', padding: 10, color: colors.brandDark, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 12, overflow: 'hidden', fontSize: 36 },
})
