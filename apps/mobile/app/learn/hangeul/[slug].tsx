import { useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { HangeulLesson } from '@haru/learning'
import { findAudio, lessonCatalog } from '../../../src/catalog'
import { Pronunciation } from '../../../src/pronunciation'
import { colors, MissingLesson, PrimaryLink, Screen, styles } from '../../../src/ui'

export default function LessonRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const lesson = typeof slug === 'string' ? lessonCatalog.findBySlug(slug) : undefined
  return lesson ? <LessonScreen key={lesson.id} lesson={lesson} /> : <MissingLesson />
}

function LessonScreen({ lesson }: { lesson: HangeulLesson }) {
  const [selectedId, setSelectedId] = useState(lesson.characters[0].id)
  const selected = lesson.characters.find((character) => character.id === selectedId) ?? lesson.characters[0]
  const audio = selected.audio && findAudio(selected.audio.src, selected.audio.creditId)

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>{lesson.titleVi}</Text>
      <Text style={styles.body}>{lesson.objectiveVi}</Text>
      {lesson.status === 'draft' && <Text style={styles.sample}>Bản xem trước · Đang chờ duyệt nội dung</Text>}
      <Text accessibilityRole="header" style={styles.subtitle}>Chọn một ký tự</Text>
      <View style={lessonStyle.grid}>
        {lesson.characters.map((character) => (
          <Pressable
            key={character.id}
            accessibilityRole="button"
            accessibilityLabel={character.glyph}
            accessibilityLanguage="ko-KR"
            accessibilityState={{ selected: character.id === selected.id }}
            onPress={() => setSelectedId(character.id)}
            style={[lessonStyle.tile, character.id === selected.id && lessonStyle.selected]}
          >
            <Text style={lessonStyle.glyph}>{character.glyph}</Text>
          </Pressable>
        ))}
      </View>
      <View style={lessonStyle.detail}>
        <Text accessibilityRole="header" accessibilityLanguage="ko-KR" style={lessonStyle.glyph}>{selected.glyph}</Text>
        {selected.example && (
          <Text style={styles.body}>
            {selected.kind === 'vowel' ? 'Ví dụ ghép với ㅇ: ' : 'Ví dụ: '}
            <Text accessibilityLanguage="ko-KR" style={styles.lessonTitle}>{selected.example}</Text>
          </Text>
        )}
        {selected.romanization && <Text style={styles.body}>Phiên âm: <Text style={styles.lessonTitle}>{selected.romanization}</Text></Text>}
        <Text accessibilityLiveRegion="polite" style={styles.body}>{selected.descriptionVi}</Text>
        {audio ? <Pronunciation key={selected.id} {...audio} glyph={selected.glyph} /> : (
          <Text style={styles.body}>Chưa có bản ghi phát âm cho ký tự này.</Text>
        )}
      </View>
      <PrimaryLink href="/learn" label="Về lộ trình" />
    </Screen>
  )
}

const lessonStyle = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { minWidth: 60, minHeight: 64, flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 7, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 2, borderRadius: 12 },
  selected: { backgroundColor: colors.soft, borderColor: colors.brand },
  glyph: { color: colors.brandDark, fontSize: 34 },
  detail: { padding: 16, gap: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
})
