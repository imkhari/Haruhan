import { StyleSheet, Text, View } from 'react-native'
import { lessonCatalog } from '../src/catalog'
import { colors, LessonCard, PrimaryLink, Screen, styles } from '../src/ui'

export default function Home() {
  const firstLesson = lessonCatalog.list()[0]
  return (
    <Screen>
      <View style={hero.panel}>
        <Text accessibilityRole="header" style={hero.title}>Học tiếng Hàn mỗi ngày.</Text>
        <Text style={hero.body}>Mỗi ngày một chút, bắt đầu từ bảng chữ cái Hangeul.</Text>
        <PrimaryLink href="/learn" label="Khám phá lộ trình" accent />
        <View style={hero.glyphs} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={hero.glyph}>ㅎ</Text>
          <Text style={hero.glyph}>ㅏ</Text>
        </View>
      </View>
      <Text accessibilityRole="header" style={styles.subtitle}>Bài đầu tiên</Text>
      {firstLesson ? <LessonCard lesson={firstLesson} /> : <Text style={styles.body}>Bài Hangeul đầu tiên đang được chuẩn bị.</Text>}
    </Screen>
  )
}

const hero = StyleSheet.create({
  panel: { backgroundColor: colors.brandDark, borderRadius: 22, padding: 22, gap: 16 },
  title: { color: colors.surface, fontSize: 38, fontWeight: '800', letterSpacing: -1.1 },
  body: { color: '#E2F2E8', fontSize: 16, lineHeight: 24 },
  glyphs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  glyph: { backgroundColor: colors.accent, color: colors.brandDark, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6, fontSize: 33, overflow: 'hidden' },
})
