import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { textbookUnits } from '../src/catalog'
import { usePreferences } from '../src/preferences-context'
import { PrimaryLink, Screen, colors, styles } from '../src/ui'

export default function GrammarScreen() {
  const { state: { preferences } } = usePreferences()
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all')

  const filtered = useMemo(
    () => (selectedUnitId === 'all' ? textbookUnits : textbookUnits.filter((unit) => unit.id === selectedUnitId)),
    [selectedUnitId],
  )

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>Ngữ pháp tiếng Hàn</Text>
      <Text style={styles.body}>Tổng hợp cấu trúc câu nền tảng kèm công thức ghép theo giáo trình Sơ cấp 1.</Text>

      <View style={styles.actionRow}>
        <Pressable
          accessibilityRole="button"
          style={[styles.button, styles.secondaryButton, selectedUnitId === 'all' && { backgroundColor: colors.soft }]}
          onPress={() => setSelectedUnitId('all')}
        >
          <Text style={styles.secondaryText}>Tất cả</Text>
        </Pressable>
        {textbookUnits.map((unit) => (
          <Pressable
            key={unit.id}
            accessibilityRole="button"
            style={[styles.button, styles.secondaryButton, selectedUnitId === unit.id && { backgroundColor: colors.soft }]}
            onPress={() => setSelectedUnitId(unit.id)}
          >
            <Text style={styles.secondaryText}>Bài {unit.order}</Text>
          </Pressable>
        ))}
      </View>

      {filtered.map((unit) => (
        <View key={unit.id} style={{ gap: 10 }}>
          <Text style={styles.subtitle}>Bài {unit.order}: {unit.titleKo} — {unit.titleVi}</Text>
          <PrimaryLink
            href={{ pathname: '/textbook/[volume]/[slug]', params: { volume: unit.volumeId, slug: unit.slug } }}
            label="Mở bài học"
            secondary
          />
          {unit.grammar.map((point) => (
            <View key={point.id} style={grammarStyle.card}>
              <Text accessibilityLanguage="ko-KR" style={grammarStyle.pattern}>{point.pattern}</Text>
              <Text style={styles.lessonTitle}>{point.titleVi}</Text>
              <Text style={styles.body}>{point.explanationVi}</Text>
              {point.examples.map((ex) => (
                <View key={ex.korean} style={grammarStyle.example}>
                  <Text accessibilityLanguage="ko-KR" style={styles.lessonTitle}>{ex.korean}</Text>
                  {preferences.showRomanization && ex.romanization && (
                    <Text style={styles.sample}>{ex.romanization}</Text>
                  )}
                  <Text style={styles.body}>{ex.vietnamese}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      ))}
    </Screen>
  )
}

const grammarStyle = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    gap: 8,
  },
  pattern: {
    color: colors.brandDark,
    fontSize: 18,
    fontWeight: '800',
  },
  example: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.background,
    gap: 4,
  },
})
